import type { TaskPriority, TaskStatus } from "@/types/api";

export interface DashboardMetricItem {
  id: "projects" | "tasks" | "in_progress" | "completed";
  label: string;
  value: number;
  changePercent: number;
  sparkline: number[];
}

export interface DashboardMonthlyPoint {
  month: string;
  tasks: number;
  completed: number;
}

export interface DemoTaskItem {
  id: string;
  title: string;
  projectName: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueLabel: string;
  assigneeName: string;
  assignedToMe: boolean;
  overdue: boolean;
  dueSoon: boolean;
}

export interface DashboardDemoSnapshot {
  isDemo: true;
  metrics: DashboardMetricItem[];
  overviewSeries: DashboardMonthlyPoint[];
  myTasks: DemoTaskItem[];
}
