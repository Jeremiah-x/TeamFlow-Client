import { z } from "zod";

export const TASK_STATUSES = [
  "todo",
  "in_progress",
  "in_review",
  "completed",
  "cancelled",
] as const;

export const TASK_PRIORITIES = ["low", "medium", "high", "urgent"] as const;

export const taskFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Task title is required.")
    .max(255, "Task title must be at most 255 characters."),
  description: z.string().optional(),
  status: z.enum(TASK_STATUSES),
  priority: z.enum(TASK_PRIORITIES),
  assignee_id: z.string().nullable().optional(),
  due_date: z.string().nullable().optional(),
});

export type TaskFormValues = z.infer<typeof taskFormSchema>;

export const commentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Comment cannot be empty.")
    .max(4000, "Comment is too long."),
});

export type CommentFormValues = z.infer<typeof commentSchema>;
