import { Check } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export function TeamFlowLogo({
  dark = false,
  compact = false,
}: {
  dark?: boolean;
  compact?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0091FF] text-white shadow-xs">
        <Check className="h-5 w-5 stroke-[2.75]" aria-hidden />
      </span>
      {!compact && (
        <span
          className={cn(
            "text-lg font-bold tracking-tight",
            dark ? "text-[#113264]" : "text-white"
          )}
        >
          TeamFlow
        </span>
      )}
    </div>
  );
}
