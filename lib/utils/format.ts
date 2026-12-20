import { format, formatDistanceToNow, isPast, isToday, isTomorrow, parseISO } from "date-fns";

/**
 * Generates an organization URL-safe slug from a display name.
 * Strips leading/trailing hyphens and collapses repeated hyphens.
 */
export function slugifyName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Extracts up to two uppercase initials from a person's full name or email.
 */
export function getInitials(nameOrEmail?: string | null): string {
  if (!nameOrEmail) return "?";
  const trimmed = nameOrEmail.trim();
  if (!trimmed) return "?";
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return trimmed.slice(0, 2).toUpperCase();
}

export function formatRelativeTime(isoDate?: string | null): string {
  if (!isoDate) return "";
  try {
    return formatDistanceToNow(parseISO(isoDate), { addSuffix: true });
  } catch {
    return isoDate;
  }
}

export function formatShortDate(isoDate?: string | null): string {
  if (!isoDate) return "—";
  try {
    const parsed = parseISO(isoDate);
    if (isToday(parsed)) return "Today";
    if (isTomorrow(parsed)) return "Tomorrow";
    return format(parsed, "MMM d, yyyy");
  } catch {
    return isoDate;
  }
}

export function formatCompactDueDate(isoDate?: string | null): string {
  if (!isoDate) return "No due date";
  try {
    const parsed = parseISO(isoDate);
    if (isToday(parsed)) return "Today";
    if (isTomorrow(parsed)) return "Tomorrow";
    return format(parsed, "MMM d");
  } catch {
    return isoDate;
  }
}

export function isOverdue(isoDate?: string | null, status?: string): boolean {
  if (!isoDate || status === "completed" || status === "cancelled") return false;
  try {
    return isPast(parseISO(isoDate));
  } catch {
    return false;
  }
}

export function suggestSlugVariant(slug: string): string {
  const match = slug.match(/^(.*?)-(\d+)$/);
  if (match) {
    return `${match[1]}-${Number(match[2]) + 1}`;
  }
  return `${slug}-team`;
}
