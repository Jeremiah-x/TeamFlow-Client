import { z } from "zod";

export const inviteMemberSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .max(255, "Email must be at most 255 characters."),
  role: z.enum(["admin", "member", "viewer"]),
});

export type InviteMemberFormValues = z.infer<typeof inviteMemberSchema>;
