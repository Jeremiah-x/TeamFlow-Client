"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DemoDataBadge } from "@/components/feedback/demo-data-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DashboardMonthlyPoint } from "@/features/dashboard/types/dashboard-types";

export function ProjectOverviewChart({
  data,
}: {
  data: DashboardMonthlyPoint[];
}) {
  const totalTasks = data.reduce((acc, d) => acc + d.tasks, 0);
  const totalCompleted = data.reduce((acc, d) => acc + d.completed, 0);

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex-wrap items-center">
        <div className="flex items-center gap-2.5">
          <CardTitle>Project Overview</CardTitle>
          <DemoDataBadge />
        </div>
        <div className="flex items-center gap-4 text-xs text-[#718096]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0091FF]" aria-hidden />
            <span>Tasks</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#113264]" aria-hidden />
            <span>Completed</span>
          </span>
        </div>
      </CardHeader>

      <CardContent className="flex-1">
        <div
          className="h-[240px] w-full"
          role="img"
          aria-label={`Monthly tasks vs completed chart. Total across 6 months: ${totalTasks} tasks and ${totalCompleted} completed.`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
              barGap={4}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#E4EAF2"
              />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#718096", fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#718096", fontSize: 12 }}
              />
              <RechartsTooltip
                cursor={{ fill: "#F5F8FC" }}
                contentStyle={{
                  borderRadius: "10px",
                  border: "1px solid #E4EAF2",
                  fontSize: "12px",
                  color: "#20334D",
                }}
              />
              <Bar
                dataKey="tasks"
                name="Tasks"
                fill="#0091FF"
                radius={[4, 4, 0, 0]}
                barSize={14}
              />
              <Bar
                dataKey="completed"
                name="Completed"
                fill="#113264"
                radius={[4, 4, 0, 0]}
                barSize={14}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="sr-only">
          Illustrative monthly summary across six months: {totalTasks} tasks and{" "}
          {totalCompleted} completed.
        </p>
      </CardContent>
    </Card>
  );
}
