import Link from "next/link";
import { TeamFlowLogo } from "@/components/layout/teamflow-logo";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F5F8FC]">
      <header className="border-b border-[#E4EAF2] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="rounded-lg">
            <TeamFlowLogo dark />
          </Link>
          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="inline-flex h-9 items-center justify-center rounded-lg px-3.5 text-sm font-medium text-[#113264] transition-colors hover:bg-[#EAF5FF]"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex h-9 items-center justify-center rounded-lg bg-[#0091FF] px-4 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#007EE0]"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>
      <main className="flex-1 flex flex-col">{children}</main>
    </div>
  );
}
