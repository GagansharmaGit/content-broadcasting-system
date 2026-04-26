import {
  pgTable,
  uuid,
  integer,
  timestamp,
} from "drizzle-orm/pg-core";
import { content } from "./content";
import { contentSlots } from "./content-slots";

export const contentSchedule = pgTable("content_schedule", {
  id: uuid("id").primaryKey().defaultRandom(),
  contentId: uuid("content_id")
    .notNull()
    .references(() => content.id, { onDelete: "cascade" }),
  slotId: uuid("slot_id")
    .notNull()
    .references(() => contentSlots.id, { onDelete: "cascade" }),
  rotationOrder: integer("rotation_order").notNull(),
  duration: integer("duration").notNull().default(5), // minutes
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type ContentSchedule = typeof contentSchedule.$inferSelect;
export type NewContentSchedule = typeof contentSchedule.$inferInsert;
