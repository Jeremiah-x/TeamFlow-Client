"use client";

import { AlertCircle, RefreshCw, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

interface ErrorStateProps {
  title?: string;
  message: string;
  status?: number;
  onRetry?: () => void;
  action?: React.ReactNode;
  className?: string;
}

export function ErrorState({
  title,
  message,
  status,
  onRetry,
  action,
  className,
}: ErrorStateProps) {
  const isForbidden = status === 403;
  const Icon = isForbidden ? ShieldAlert : AlertCircle;
  const resolvedTitle =
    title ??
    (isForbidden
      ? "Access restricted"
      : status === 404
        ? "Not found"
        : "Unable to load data");

  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-[#FECACA] bg-white px-6 py-10 text-center",
        className
      )}
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#FEF2F2] text-[#D9485F]">
        <Icon className="h-5 w-5" aria-hidden />
      </div>
      <h3 className="text-sm font-semibold text-[#113264]">{resolvedTitle}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-[#718096]">
        {message}
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {onRetry && !isForbidden && (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            <RefreshCw className="h-3.5 w-3.5" />
            Try again
          </Button>
        )}
        {action}
      </div>
    </div>
  );
}
