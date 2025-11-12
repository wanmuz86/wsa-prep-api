import { z } from 'zod';

export const createCommentSchema = z.object({
  videoId: z.string().uuid(),
  text: z.string().min(1, 'Comment cannot be empty').max(500, 'Comment must be 500 characters or less'),
  displayName: z.string().optional(),
});

export type CreateCommentInput = z.infer<typeof createCommentSchema>;

