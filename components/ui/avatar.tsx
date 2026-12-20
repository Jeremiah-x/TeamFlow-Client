import * as React from "react";
import { cn } from "@/lib/utils/cn";
import { getInitials } from "@/lib/utils/format";

const AVATAR_TONES = [
  "bg-[#113264] text-white",
  "bg-[#0091FF] text-white",
  "bg-[#8B5CF6] text-white",
  "bg-[#16A36A] text-white",
  "bg-[#E99A24] text-white",
  "bg-[#D9485F] text-white",
];

function getToneForName(name?: string | null): string {
  if (!name) return AVATAR_TONES[0];
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) {
    sum += name.charCodeAt(i);
  }
  return AVATAR_TONES[sum % AVATAR_TONES.length];
}

export interface AvatarProps extends React.HTMLAttributes<HTMLSpanElement> {
  name?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  tone?: "auto" | "navy" | "blue";
}

const sizeClasses = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-7 w-7 text-[11px]",
  md: "h-8 w-8 text-xs",
  lg: "h-10 w-10 text-sm",
};

export function Avatar({
  name,
  size = "md",
  tone = "auto",
  className,
  ...props
}: AvatarProps) {
  const toneClass =
    tone === "navy"
      ? "bg-[#113264] text-white"
      : tone === "blue"
        ? "bg-[#0091FF] text-white"
        : getToneForName(name);

  return (
    <span
      title={name ?? undefined}
      aria-label={name ?? "User avatar"}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold ring-2 ring-white select-none",
        sizeClasses[size],
        toneClass,
        className
      )}
      {...props}
    >
      {getInitials(name)}
    </span>
  );
}

export function AvatarStack({
  names,
  max = 3,
}: {
  names: string[];
  max?: number;
}) {
  const visible = names.slice(0, max);
  const remaining = names.length - visible.length;
  return (
    <div className="flex items-center -space-x-2">
      {visible.map((name, idx) => (
        <Avatar key={`${name}-${idx}`} name={name} size="sm" />
      ))}
      {remaining > 0 && (
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#EAF5FF] text-[11px] font-semibold text-[#113264] ring-2 ring-white">
          +{remaining}
        </span>
      )}
    </div>
  );
}
