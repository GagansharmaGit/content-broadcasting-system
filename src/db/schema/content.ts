import {
  pgTable,
  uuid,
  varchar,
  text,
  pgEnum,
  timestamp,
  integer,
} from "drizzle-orm/pg-core";
import { users } from "./users";

export const contentStatusEnum = pgEnum("content_status", [
  "uploaded",
  "pending",
  "approved",
  "rejected",
]);

export const content = pgTable("content", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  subject: varchar("subject", { length: 100 }).notNull(),
  fileUrl: text("file_url").notNull(),
  fileType: varchar("file_type", { length: 50 }).notNull(),
  fileSize: integer("file_size").notNull(),
  uploadedBy: uuid("uploaded_by")
    .notNull()
    .references(() => users.id),
  status: contentStatusEnum("status").notNull().default("pending"),
  rejectionReason: text("rejection_reason"),
  approvedBy: uuid("approved_by").references(() => users.id),
  approvedAt: timestamp("approved_at"),
  startTime: timestamp("start_time"),
  endTime: timestamp("end_time"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Content = typeof content.$inferSelect;
export type NewContent = typeof content.$inferInsert;
