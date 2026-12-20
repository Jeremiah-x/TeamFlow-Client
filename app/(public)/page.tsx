"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, FolderKanban, ShieldCheck, Users } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/use-auth";

const HIGHLIGHTS = [
  {
    icon: FolderKanban,
    title: "Multi-tenant workspaces",
    description:
      "Isolate projects, tasks, members, and activity cleanly across every organization.",
  },
  {
    icon: CheckCircle2,
    title: "Structured task tracking",
    description:
      "Filter by status, priority, and assignee with inline updates, comments, and audit history.",
  },
  {
    icon: Users,
    title: "Role-based collaboration",
    description:
      "Invite teammates with Admin, Member, or Viewer roles enforced end-to-end by the Go API.",
  },
];

export default function HomePage() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-12 sm:px-6 lg:py-20">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#CBE5FF] bg-[#EAF5FF] px-3 py-1 text-xs font-medium text-[#0070CC]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
            <span>Multi-tenant project &amp; task management</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-[#113264] sm:text-5xl sm:leading-[1.12]">
            Keep every project, task, and teammate aligned in one workspace.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-[#718096]">
            TeamFlow gives product and engineering teams a fast, structured home
            to manage workspaces, track deliverables, collaborate in task
            threads, and monitor organization activity.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {!isLoading && isAuthenticated ? (
              <Link
                href="/app"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#0091FF] px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#007EE0]"
              >
                <span>Open your workspace</span>
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            ) : (
              <>
                <Link
                  href="/register"
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#0091FF] px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#007EE0]"
                >
                  <span>Create free account</span>
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex h-11 items-center justify-center rounded-lg border border-[#E4EAF2] bg-white px-5 text-sm font-semibold text-[#113264] shadow-2xs transition-colors hover:bg-[#F5F8FC]"
                >
                  Sign in
                </Link>
              </>
            )}
            <Link
              href="/invite/accept"
              className="inline-flex h-11 items-center justify-center rounded-lg px-3 text-sm font-medium text-[#0091FF] hover:underline"
            >
              Have an invitation token?
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-[#E4EAF2] bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-[#E4EAF2] pb-3">
              <div>
                <p className="text-sm font-semibold text-[#113264]">
                  Built for real teams
                </p>
                <p className="text-xs text-[#718096]">
                  Connected to TeamFlow Go REST API
                </p>
              </div>
              <span className="h-2.5 w-2.5 rounded-full bg-[#16A36A]" aria-hidden />
            </div>
            <div className="space-y-4">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF5FF] text-[#0091FF]">
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <div>
                      <h2 className="text-sm font-semibold text-[#113264]">
                        {item.title}
                      </h2>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#718096]">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
