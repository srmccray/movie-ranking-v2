import type { components, operations } from "./schema.generated";

export type ActivityDay = components["schemas"]["ActivityDayDTO"];
export type WrappedResponse = components["schemas"]["WrappedResponseDTO"];
export type AnalyticsDashboardResponse = components["schemas"]["DashboardResponseDTO"];
export type DrilldownKind = components["schemas"]["DrilldownResponseDTO"]["kind"];
export type AnalyticsScope = components["schemas"]["DashboardResponseDTO"]["scope"];
export type WrappedScope = NonNullable<
  NonNullable<operations["get_wrapped_api_v1_analytics_wrapped_get"]["parameters"]["query"]>["scope"]
>;
export type AnalyticsDrilldownResponse = components["schemas"]["DrilldownResponseDTO"];

export interface AnalyticsClientDeps {
  apiFetch: <T>(path: string, init?: RequestInit, allowRefresh?: boolean) => Promise<T>;
  drilldownCache: Map<string, AnalyticsDrilldownResponse>;
}

export function createAnalyticsClient({ apiFetch, drilldownCache }: AnalyticsClientDeps) {
  return {
    getAnalyticsDashboard: (params?: { scope?: AnalyticsScope; year?: number }) => {
      const query = new URLSearchParams();
      if (params?.scope) query.set("scope", params.scope);
      if (params?.year !== undefined) query.set("year", String(params.year));
      const qs = query.toString();
      return apiFetch<AnalyticsDashboardResponse>(`/api/v1/analytics/dashboard${qs ? `?${qs}` : ""}`);
    },
    getAnalyticsDrilldown: async (params: {
      kind: DrilldownKind;
      value: string;
      scope?: AnalyticsScope;
      year?: number;
    }): Promise<AnalyticsDrilldownResponse> => {
      const query = new URLSearchParams({
        kind: params.kind,
        value: params.value,
        scope: params.scope ?? "all",
      });
      if (params.year !== undefined) query.set("year", String(params.year));
      const key = query.toString();
      const cached = drilldownCache.get(key);
      if (cached) return cached;
      const data = await apiFetch<AnalyticsDrilldownResponse>(`/api/v1/analytics/drilldown?${key}`);
      drilldownCache.set(key, data);
      return data;
    },
    getWrapped: (params?: { year?: number; scope?: WrappedScope }) => {
      const query = new URLSearchParams();
      if (params?.year !== undefined) query.set("year", String(params.year));
      if (params?.scope) query.set("scope", params.scope);
      const qs = query.toString();
      return apiFetch<WrappedResponse>(`/api/v1/analytics/wrapped${qs ? `?${qs}` : ""}`);
    },
  };
}
