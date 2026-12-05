import { z } from "zod";

export const taskIdSchema = z.strictObject({
  id: z.uuid(),
});

export const createTaskSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional(),
});

export const updateTaskSchema = z
  .strictObject({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    done: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "Send at least one field to update" });

export const listTasksQuerySchema = z.strictObject({
  page: z.coerce.number().int().min(1).max(9_999_999).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  done: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
});

export type TTaskId = z.infer<typeof taskIdSchema>;
export type TCreateTask = z.infer<typeof createTaskSchema>;
export type TUpdateTask = z.infer<typeof updateTaskSchema>;
export type TListTasksQuery = z.infer<typeof listTasksQuerySchema>;

export type TTask = {
  id: string;
  title: string;
  description: string | null;
  done: boolean;
  createdAt: string;
  updatedAt: string;
};

export type TPage<T> = {
  items: T[];
  pageInfo: { page: number; limit: number; total: number; totalPages: number };
};
