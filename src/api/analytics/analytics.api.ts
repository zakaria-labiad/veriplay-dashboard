import { apiRequest } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import type { AdminDashboardAnalytics, AnalyticsDateRange } from "@/types/analytics.types";

export const analyticsApi = {
  adminDashboard(range: AnalyticsDateRange): Promise<AdminDashboardAnalytics> {
    const params = new URLSearchParams(range);
    return apiRequest<AdminDashboardAnalytics>(
      `${endpoints.analytics.adminDashboard}?${params.toString()}`
    );
  }
};
