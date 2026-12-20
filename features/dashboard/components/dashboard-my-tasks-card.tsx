"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Calendar, Circle } from "lucide-react";
import { DemoDataBadge } from "@/components/feedback/demo-data-badge";
import { Avatar } from "@/components/ui/avatar";
import { PriorityBadge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DemoTaskItem } from "@/features/dashboard/types/dashboard-types";
import type { TaskStatus } from "@/types/api";

type FilterTab = "all" | TaskStatus;

export function DashboardMyTasksCard({ tasks }: { tasks: DemoTaskItem[] }) {
  const [activeTab, setActiveTab] = React.useState<FilterTab>("all");

  const counts = React.useMemo(() => {
    return {
      all: tasks.length,
      in_progress: tasks.filter((t) => t.status === "in_progress").length,
      todo: tasks.filter((t) => t.status === "todo").length,
      in_review: tasks.filter((t) => t.status === "in_review").length,
      completed: tasks.filter((t) => t.status === "completed").length,
    };
  }, [tasks]);

  const filtered = React.useMemo(() => {
    if (activeTab === "all") return tasks;
    return tasks.filter((t) => t.status === activeTab);
  }, [tasks, activeTab]);

  const tabs: { key: FilterTab; label: string; count: number }[] = [
    { key: "all", label: "All", count: counts.all },
    { key: "in_progress", label: "In Progress", count: counts.in_progress },
    { key: "todo", label: "Todo", count: counts.todo },
    { key: "in_review", label: "Review", count: counts.in_review },
    { key: "completed", label: "Completed", count: counts.completed },
  ];

  return (
    <Card className="flex flex-col">
      <CardHeader className="items-center">
        <div className="flex items-center gap-2.5">
          <CardTitle>My Tasks</CardTitle>
          <DemoDataBadge />
        </div>
        <Link
          href="/app/tasks"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0091FF] hover:underline"
        >
          <span>View all</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="flex items-center gap-3 border-b border-[#E4EAF2] overflow-x-auto">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`whitespace-nowrap border-b-2 pb-2 text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? "border-[#0091FF] text-[#113264]"
                    : "border-transparent text-[#718096] hover:text-[#113264]"
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            );
          })}
        </div>

        <div className="divide-y divide-[#E4EAF2]">
          {filtered.map((task) => (
            <div
              key={task.id}
              className="flex items-center justify-between gap-3 py-2.5"
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <Circle
                  className="h-4 w-4 shrink-0 text-[#CBD5E1]"
                  aria-hidden
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#20334D]">
                    {task.title}
                  </p>
                  <p className="truncate text-[11px] text-[#718096]">
                    {task.projectName}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <PriorityBadge priority={task.priority} />
                <span className="hidden sm:inline-flex items-center gap-1 text-xs text-[#718096] w-20">
                  <Calendar className="h-3.5 w-3.5" aria-hidden />
                  <span>{task.dueLabel}</span>
                </span>
                <Avatar name={task.assigneeName} size="xs" />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
