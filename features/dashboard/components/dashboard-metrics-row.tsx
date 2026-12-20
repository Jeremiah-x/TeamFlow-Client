"use client";

import {
  CheckCircle2,
  CheckSquare,
  Clock,
  Folder,
  TrendingUp,
} from "lucide-react";
import { DemoDataBadge } from "@/components/feedback/demo-data-badge";
import { Card, CardContent } from "@/components/ui/card";
import type { DashboardMetricItem } from "@/features/dashboard/types/dashboard-types";

const METRIC_VISUALS: Record<
  DashboardMetricItem["id"],
  {
    icon: typeof Folder;
    iconBg: string;
    iconColor: string;
    stroke: string;
  }
> = {
  projects: {
    icon: Folder,
    iconBg: "bg-[#EAF5FF]",
    iconColor: "text-[#0091FF]",
    stroke: "#0091FF",
  },
  tasks: {
    icon: CheckSquare,
    iconBg: "bg-[#EAF5FF]",
    iconColor: "text-[#0091FF]",
    stroke: "#0091FF",
  },
  in_progress: {
    icon: Clock,
    iconBg: "bg-[#F5F3FF]",
    iconColor: "text-[#8B5CF6]",
    stroke: "#8B5CF6",
  },
  completed: {
    icon: CheckCircle2,
    iconBg: "bg-[#ECFDF5]",
    iconColor: "text-[#16A36A]",
    stroke: "#16A36A",
  },
};

function MiniSparkline({
  points,
  stroke,
}: {
  points: number[];
  stroke: string;
}) {
  if (points.length < 2) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const width = 64;
  const height = 22;

  const coords = points
    .map((val, index) => {
      const x = (index / (points.length - 1)) * width;
      const y = height - ((val - min) / span) * (height - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="overflow-visible"
      aria-hidden
    >
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords}
      />
    </svg>
  );
}

export function DashboardMetricsRow({
  metrics,
}: {
  metrics: DashboardMetricItem[];
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map((item) => {
        const visual = METRIC_VISUALS[item.id];
        const Icon = visual.icon;
        return (
          <Card key={item.id}>
            <CardContent className="pt-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <DemoDataBadge />
                <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#16A36A]">
                  <TrendingUp className="h-3 w-3" aria-hidden />
                  +{item.changePercent}%
                </span>
              </div>

              <div className="flex items-end justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${visual.iconBg} ${visual.iconColor}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <div>
                    <p className="text-2xl font-bold tracking-tight text-[#113264] leading-none">
                      {item.value}
                    </p>
                    <p className="mt-1.5 text-xs font-medium text-[#718096]">
                      {item.label}
                    </p>
                  </div>
                </div>

                <MiniSparkline points={item.sparkline} stroke={visual.stroke} />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
