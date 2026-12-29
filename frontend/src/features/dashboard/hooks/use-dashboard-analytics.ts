
"use client";

import { useCallback, useEffect, useState } from "react";
import type { DashboardAnalytics } from "../types/dashboard-analytics";

interface DashboardAnalyticsState {
  analytics: DashboardAnalytics | null;
  loading: boolean;
  error: string | null;
}

export function useDashboardAnalytics() {
  const [state, setState] = useState<DashboardAnalyticsState>({
    analytics: null,
    loading: true,
    error: null,
  });

  const loadAnalytics = useCallback(
    async (signal?: AbortSignal) => {
      setState((current) => ({
        ...current,
        loading: true,
        error: null,
      }));

      try {
        const response = await fetch("/api/analytics/dashboard", {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
          cache: "no-store",
          signal,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data?.detail || "Unable to load dashboard analytics."
          );
        }

        setState({
          analytics: data as DashboardAnalytics,
          loading: false,
          error: null,
        });
      } catch (err) {
        if (signal?.aborted) return;

        setState((current) => ({
          ...current,
          loading: false,
          error:
            err instanceof Error
              ? err.message
              : "Something went wrong while loading dashboard analytics.",
        }));
      }
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();

    void loadAnalytics(controller.signal);

    return () => controller.abort();
  }, [loadAnalytics]);

  const refresh = useCallback(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  return {
    ...state,
    refresh,
  };
}
