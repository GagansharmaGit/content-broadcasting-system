import { db } from "../../config/db";
import { content } from "../../db/schema/content";
import { contentSlots } from "../../db/schema/content-slots";
import { contentSchedule } from "../../db/schema/content-schedule";
import { users } from "../../db/schema/users";
import { eq, and, count, desc, asc } from "drizzle-orm";
import { ApiError } from "../../common/api-error";
import { paginate, type PaginationParams } from "../../utils/pagination.util";
import type { UploadContentDto, RejectContentDto } from "./dto/content.dto";

export class ContentService {
  async upload(dto: UploadContentDto, file: Express.Multer.File, uploadedBy: string) {
    const fileUrl = `${process.env.UPLOAD_DIR || "uploads"}/${file.filename}`;

    const [newContent] = await db
      .insert(content)
      .values({
        title: dto.title,
        subject: dto.subject.toLowerCase(),
        description: dto.description,
        fileUrl,
        fileType: file.mimetype,
        fileSize: file.size,
        uploadedBy,
        status: "pending",
        startTime: dto.startTime ? new Date(dto.startTime) : undefined,
        endTime: dto.endTime ? new Date(dto.endTime) : undefined,
      })
      .returning();

    // Ensure a slot exists for this subject
    let slot = await db.query.contentSlots.findFirst({
      where: eq(contentSlots.subject, newContent.subject),
    });

    if (!slot) {
      const [created] = await db
        .insert(contentSlots)
        .values({ subject: newContent.subject })
        .returning();
      slot = created;
    }

    // Determine next rotation order for this subject
    const existing = await db.query.contentSchedule.findMany({
      where: eq(contentSchedule.slotId, slot.id),
    });
    const rotationOrder = existing.length + 1;

    await db.insert(contentSchedule).values({
      contentId: newContent.id,
      slotId: slot.id,
      rotationOrder,
      duration: dto.rotationDuration ?? 5,
    });

    return newContent;
  }

  async getMyContent(uploadedBy: string, pagination: PaginationParams) {
    const { page, limit } = pagination;
    const offset = (page - 1) * limit;

    const [items, [{ value: total }]] = await Promise.all([
      db.query.content.findMany({
        where: eq(content.uploadedBy, uploadedBy),
        limit,
        offset,
        orderBy: [desc(content.createdAt)],
      }),
      db.select({ value: count() }).from(content).where(eq(content.uploadedBy, uploadedBy)),
    ]);

    return paginate(items, Number(total), pagination);
  }

  async getAllContent(pagination: PaginationParams) {
    const { page, limit } = pagination;
    const offset = (page - 1) * limit;

    const [items, [{ value: total }]] = await Promise.all([
      db.query.content.findMany({
        limit,
        offset,
        orderBy: [desc(content.createdAt)],
      }),
      db.select({ value: count() }).from(content),
    ]);

    return paginate(items, Number(total), pagination);
  }

  async getPendingContent(pagination: PaginationParams) {
    const { page, limit } = pagination;
    const offset = (page - 1) * limit;

    const [items, [{ value: total }]] = await Promise.all([
      db.query.content.findMany({
        where: eq(content.status, "pending"),
        limit,
        offset,
        orderBy: [asc(content.createdAt)],
      }),
      db.select({ value: count() }).from(content).where(eq(content.status, "pending")),
    ]);

    return paginate(items, Number(total), pagination);
  }

  async approve(contentId: string, approvedBy: string) {
    const item = await db.query.content.findFirst({
      where: eq(content.id, contentId),
    });

    if (!item) throw ApiError.notFound("Content not found");
    if (item.status !== "pending") {
      throw ApiError.badRequest("Only pending content can be approved");
    }

    const [updated] = await db
      .update(content)
      .set({ status: "approved", approvedBy, approvedAt: new Date(), rejectionReason: null })
      .where(eq(content.id, contentId))
      .returning();

    return updated;
  }

  async reject(contentId: string, dto: RejectContentDto, rejectedBy: string) {
    const item = await db.query.content.findFirst({
      where: eq(content.id, contentId),
    });

    if (!item) throw ApiError.notFound("Content not found");
    if (item.status !== "pending") {
      throw ApiError.badRequest("Only pending content can be rejected");
    }

    const [updated] = await db
      .update(content)
      .set({ status: "rejected", rejectionReason: dto.reason })
      .where(eq(content.id, contentId))
      .returning();

    return updated;
  }
}
