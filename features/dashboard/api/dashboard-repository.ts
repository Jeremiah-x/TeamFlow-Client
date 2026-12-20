import { DASHBOARD_DEMO_SNAPSHOT } from "@/features/dashboard/mocks/dashboard-fixtures";
import type { DashboardDemoSnapshot } from "@/features/dashboard/types/dashboard-types";

export interface DashboardRepository {
  getAggregates(organizationId: string): Promise<DashboardDemoSnapshot | null>;
}

export const demoDashboardRepository: DashboardRepository = {
  async getAggregates() {
    return DASHBOARD_DEMO_SNAPSHOT;
  },
};

export const liveDashboardRepository: DashboardRepository = {
  async getAggregates() {
    // Future endpoint: GET /organizations/{organization_id}/dashboard
    return null;
  },
};

export function isDashboardDemoModeEnabled(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE !== "false";
}

export function getDashboardRepository(): DashboardRepository {
  return isDashboardDemoModeEnabled()
    ? demoDashboardRepository
    : liveDashboardRepository;
}
