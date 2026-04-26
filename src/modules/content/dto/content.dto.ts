import { z } from "zod";

export const uploadContentDto = z.object({
  title: z.string().min(1).max(255),
  subject: z.string().min(1).max(100),
  description: z.string().optional(),
  startTime: z.string().datetime().optional(),
  endTime: z.string().datetime().optional(),
  rotationDuration: z.coerce.number().int().min(1).optional().default(5),
});

export const rejectContentDto = z.object({
  reason: z.string().min(1, "Rejection reason is required"),
});

export type UploadContentDto = z.infer<typeof uploadContentDto>;
export type RejectContentDto = z.infer<typeof rejectContentDto>;
