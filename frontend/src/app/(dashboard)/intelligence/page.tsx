
import { DashboardAnalyticsProvider } from "@/features/dashboard/components/dashboard-analytics-provider";
import { IntelligenceCommandCenter } from "@/features/intelligence/components/intelligence-command-center";

export default function IntelligencePage() {
  return (
    <DashboardAnalyticsProvider>
      <IntelligenceCommandCenter />
    </DashboardAnalyticsProvider>
  );
}
