import { pgTable, uuid, varchar, timestamp } from "drizzle-orm/pg-core";

export const contentSlots = pgTable("content_slots", {
  id: uuid("id").primaryKey().defaultRandom(),
  subject: varchar("subject", { length: 100 }).notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type ContentSlot = typeof contentSlots.$inferSelect;
export type NewContentSlot = typeof contentSlots.$inferInsert;
