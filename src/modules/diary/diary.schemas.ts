import { z } from 'zod';

export const collectionSchema = z.object({
  entityType: z.enum(['video', 'photo']),
  entityId: z.string(),
  action: z.enum(['add', 'remove']),
});

export type CollectionInput = z.infer<typeof collectionSchema>;

