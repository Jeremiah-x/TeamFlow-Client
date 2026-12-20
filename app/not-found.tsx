import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F8FC] px-4 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF5FF] text-[#0091FF]">
        <Compass className="h-6 w-6" aria-hidden />
      </div>
      <h1 className="text-2xl font-bold text-[#113264]">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-[#718096]">
        The page or workspace resource you requested does not exist or you may
        not have access to view it.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Link
          href="/app"
          className="inline-flex h-10 items-center justify-center rounded-lg bg-[#0091FF] px-4 text-sm font-medium text-white hover:bg-[#007EE0]"
        >
          Go to workspace
        </Link>
        <Link
          href="/"
          className="inline-flex h-10 items-center justify-center rounded-lg border border-[#E4EAF2] bg-white px-4 text-sm font-medium text-[#113264] hover:bg-[#F5F8FC]"
        >
          Home
        </Link>
      </div>
    </div>
  );
}
