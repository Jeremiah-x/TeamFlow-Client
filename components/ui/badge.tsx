import * as React from "react";
import { cn } from "@/lib/utils/cn";
import type { OrganizationRole, TaskPriority, TaskStatus } from "@/types/api";

export type BadgeTone =
  | "neutral"
  | "blue"
  | "navy"
  | "success"
  | "warning"
  | "danger"
  | "purple";

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-[#F1F5F9] text-[#475569] border-[#E4EAF2]",
  blue: "bg-[#EAF5FF] text-[#0070CC] border-[#CBE5FF]",
  navy: "bg-[#EEF2F8] text-[#113264] border-[#D7E0EE]",
  success: "bg-[#ECFDF5] text-[#15803D] border-[#C6F0D8]",
  warning: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
  danger: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]",
  purple: "bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({
  className,
  tone = "neutral",
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        toneClasses[tone],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export const TASK_STATUS_META: Record<
  TaskStatus,
  { label: string; tone: BadgeTone; dotClass: string }
> = {
  todo: { label: "Todo", tone: "neutral", dotClass: "bg-[#718096]" },
  in_progress: { label: "In Progress", tone: "blue", dotClass: "bg-[#0091FF]" },
  in_review: { label: "In Review", tone: "purple", dotClass: "bg-[#8B5CF6]" },
  completed: { label: "Completed", tone: "success", dotClass: "bg-[#16A36A]" },
  cancelled: { label: "Cancelled", tone: "danger", dotClass: "bg-[#D9485F]" },
};

export const TASK_PRIORITY_META: Record<
  TaskPriority,
  { label: string; tone: BadgeTone }
> = {
  low: { label: "Low", tone: "success" },
  medium: { label: "Medium", tone: "warning" },
  high: { label: "High", tone: "warning" },
  urgent: { label: "Urgent", tone: "danger" },
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  const meta = TASK_STATUS_META[status] ?? {
    label: status,
    tone: "neutral" as const,
    dotClass: "bg-[#718096]",
  };
  return (
    <Badge tone={meta.tone}>
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dotClass)} aria-hidden />
      <span>{meta.label}</span>
    </Badge>
  );
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  const meta = TASK_PRIORITY_META[priority] ?? {
    label: priority,
    tone: "neutral" as const,
  };
  const customClass =
    priority === "high"
      ? "bg-[#FFF3E0] text-[#C25E00] border-[#FAD7A0]"
      : undefined;
  return (
    <Badge tone={meta.tone} className={customClass}>
      {meta.label}
    </Badge>
  );
}

export function RoleBadge({ role }: { role: OrganizationRole }) {
  const tone: BadgeTone =
    role === "admin" ? "navy" : role === "member" ? "blue" : "neutral";
  const label =
    role === "admin" ? "Admin" : role === "member" ? "Member" : "Viewer";
  return <Badge tone={tone}>{label}</Badge>;
}
