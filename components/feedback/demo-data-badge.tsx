"use client";

import { Info } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function DemoDataBadge({
  label = "Demo data",
  tooltip = "Illustrative data. Connects to live workspace data when the required endpoint is available.",
}: {
  label?: string;
  tooltip?: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          tabIndex={0}
          className="inline-flex items-center gap-1 rounded-md border border-[#CBE5FF] bg-[#EAF5FF] px-2 py-0.5 text-[11px] font-medium text-[#0070CC] cursor-help"
        >
          <Info className="h-3 w-3 shrink-0" aria-hidden />
          <span>{label}</span>
        </span>
      </TooltipTrigger>
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  );
}
