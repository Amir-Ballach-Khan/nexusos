
"use client";

import { createContext, useContext } from "react";
import type { ReactNode } from "react";

import { useDashboardAnalytics } from "../hooks/use-dashboard-analytics";

type DashboardAnalyticsContextValue = ReturnType<
  typeof useDashboardAnalytics
>;

const DashboardAnalyticsContext =
  createContext<DashboardAnalyticsContextValue | null>(null);

export function DashboardAnalyticsProvider({
  children,
}: {
  children: ReactNode;
}) {
  const analyticsState = useDashboardAnalytics();

  return (
    <DashboardAnalyticsContext.Provider value={analyticsState}>
      {children}
    </DashboardAnalyticsContext.Provider>
  );
}

export function useDashboardAnalyticsContext() {
  const context = useContext(DashboardAnalyticsContext);

  if (!context) {
    throw new Error(
      "useDashboardAnalyticsContext must be used inside DashboardAnalyticsProvider."
    );
  }

  return context;
}
