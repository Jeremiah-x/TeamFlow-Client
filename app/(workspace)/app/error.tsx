"use client";

import Link from "next/link";
import { ErrorState } from "@/components/feedback/error-state";

export default function WorkspaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="py-10">
      <ErrorState
        title="Workspace encountered an error"
        message={
          error.message ||
          "An unexpected error occurred while rendering this page."
        }
        onRetry={reset}
        action={
          <Link
            href="/app"
            className="inline-flex h-8 items-center justify-center rounded-lg bg-[#0091FF] px-3 text-xs font-medium text-white hover:bg-[#007EE0]"
          >
            Return to dashboard
          </Link>
        }
      />
    </div>
  );
}
