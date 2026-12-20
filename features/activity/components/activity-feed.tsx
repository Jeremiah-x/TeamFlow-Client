"use client";

import Link from "next/link";
import { Clock } from "lucide-react";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { CardListSkeleton } from "@/components/feedback/loading-skeleton";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { formatActivityItem } from "@/features/activity/api/activity-api";
import { getErrorMessage, isApiError } from "@/lib/api/errors";
import { formatRelativeTime } from "@/lib/utils/format";
import type { ActivityResponseDTO } from "@/types/api";

interface ActivityFeedProps {
  items: ActivityResponseDTO[];
  total: number;
  isLoading: boolean;
  isFetchingMore?: boolean;
  error: unknown;
  onRetry: () => void;
  onLoadMore?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  compact?: boolean;
}

export function ActivityFeed({
  items,
  total,
  isLoading,
  isFetchingMore = false,
  error,
  onRetry,
  onLoadMore,
  emptyTitle = "No activity yet",
  emptyDescription = "Actions performed in this workspace will appear here chronologically.",
  compact = false,
}: ActivityFeedProps) {
  if (isLoading) {
    return <CardListSkeleton rows={compact ? 3 : 5} />;
  }

  if (error) {
    return (
      <ErrorState
        message={getErrorMessage(error, "Unable to load activity feed.")}
        status={isApiError(error) ? error.status : undefined}
        onRetry={onRetry}
      />
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Clock}
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }

  const hasMore = items.length < total;

  return (
    <div className="space-y-4">
      <ol className="relative space-y-4 before:absolute before:left-[15px] before:top-2 before:bottom-2 before:w-px before:bg-[#E4EAF2]">
        {items.map((item) => {
          const formatted = formatActivityItem(item);
          return (
            <li key={item.id} className="relative flex items-start gap-3 pl-0.5">
              <div className="relative z-10 flex items-center gap-2 shrink-0">
                <span className="h-2.5 w-2.5 rounded-full bg-[#0091FF] ring-4 ring-white" aria-hidden />
                <Avatar name={formatted.actor} size="sm" />
              </div>

              <div className="min-w-0 flex-1 flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
                <p className="text-xs sm:text-sm text-[#20334D] leading-snug">
                  <span className="font-semibold text-[#113264]">
                    {formatted.actor}
                  </span>{" "}
                  {formatted.summary}
                  {formatted.href && (
                    <>
                      {" "}
                      <Link
                        href={formatted.href}
                        className="font-medium text-[#0091FF] hover:underline"
                      >
                        View
                      </Link>
                    </>
                  )}
                </p>
                <span className="text-[11px] text-[#718096] shrink-0">
                  {formatRelativeTime(item.created_at)}
                </span>
              </div>
            </li>
          );
        })}
      </ol>

      {hasMore && onLoadMore && (
        <div className="pt-1 text-center">
          <Button
            variant="secondary"
            size="sm"
            loading={isFetchingMore}
            onClick={onLoadMore}
          >
            Load more activity ({total - items.length} remaining)
          </Button>
        </div>
      )}
    </div>
  );
}
