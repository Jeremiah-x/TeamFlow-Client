import { z } from "zod";

export const ORGANIZATION_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const createOrganizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Organization name is required.")
    .max(255, "Organization name must be at most 255 characters."),
  slug: z
    .string()
    .trim()
    .min(1, "Organization slug is required.")
    .max(255, "Organization slug must be at most 255 characters.")
    .regex(
      ORGANIZATION_SLUG_REGEX,
      "Slug may only contain lowercase letters, numbers, and single hyphens between words."
    ),
});

export type CreateOrganizationFormValues = z.infer<
  typeof createOrganizationSchema
>;

export const updateOrganizationSchema = createOrganizationSchema;
export type UpdateOrganizationFormValues = z.infer<
  typeof updateOrganizationSchema
>;
