import { db } from "../../config/db";
import { content } from "../../db/schema/content";
import { contentSlots } from "../../db/schema/content-slots";
import { contentSchedule } from "../../db/schema/content-schedule";
import { users } from "../../db/schema/users";
import { eq, and, lte, gte } from "drizzle-orm";

export class SchedulingService {
  /**
   * Returns the currently active content item for a given teacher.
   * Optionally filtered by subject.
   *
   * Rotation logic:
   *   1. Fetch all approved content for the teacher within the active time window.
   *   2. Group items by subject.
   *   3. For each subject, compute total cycle duration (sum of all durations).
   *   4. Using the current unix time, determine which item in the rotation is active.
   *   5. Return the first active item found (or null if none).
   */
  async getLiveContent(teacherId: string, subject?: string) {
    // Confirm teacher exists
    const teacher = await db.query.users.findFirst({
      where: eq(users.id, teacherId),
    });

    if (!teacher || teacher.role !== "teacher") {
      return null;
    }

    const now = new Date();

    // Build the base approved + within time window query
    const rawContent = await db.query.content.findMany({
      where: and(
        eq(content.uploadedBy, teacherId),
        eq(content.status, "approved"),
        lte(content.startTime, now),
        gte(content.endTime, now)
      ),
    });

    if (rawContent.length === 0) return null;

    // Filter by subject if provided
    const filtered = subject
      ? rawContent.filter((c) => c.subject === subject.toLowerCase())
      : rawContent;

    if (filtered.length === 0) return null;

    // Group by subject
    const subjectMap: Record<string, typeof filtered> = {};
    for (const item of filtered) {
      if (!subjectMap[item.subject]) subjectMap[item.subject] = [];
      subjectMap[item.subject].push(item);
    }

    const nowSeconds = Math.floor(Date.now() / 1000);

    // Iterate over subjects and find the active item
    for (const [subj, items] of Object.entries(subjectMap)) {
      // Get schedule entries for each item in this subject
      const scheduleEntries = await Promise.all(
        items.map(async (item) => {
          const entry = await db.query.contentSchedule.findFirst({
            where: eq(contentSchedule.contentId, item.id),
          });
          return { item, entry };
        })
      );

      // Keep only items that have a schedule entry
      const scheduled = scheduleEntries
        .filter((s) => s.entry !== undefined)
        .sort((a, b) => (a.entry!.rotationOrder - b.entry!.rotationOrder));

      if (scheduled.length === 0) continue;

      // Total cycle duration in seconds
      const totalCycleSeconds = scheduled.reduce(
        (sum, s) => sum + s.entry!.duration * 60,
        0
      );

      if (totalCycleSeconds === 0) continue;

      // Current position within the cycle
      const elapsed = nowSeconds % totalCycleSeconds;

      let cursor = 0;
      for (const { item, entry } of scheduled) {
        const durationSeconds = entry!.duration * 60;
        if (elapsed >= cursor && elapsed < cursor + durationSeconds) {
          return { subject: subj, content: item };
        }
        cursor += durationSeconds;
      }
    }

    return null;
  }
}
