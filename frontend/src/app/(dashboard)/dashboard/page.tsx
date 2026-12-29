import { DashboardHeader } from "@/features/dashboard/components/dashboard-header";
import { CommandCenter } from "@/features/dashboard/components/command-center";
import { DashboardAnalyticsProvider } from "@/features/dashboard/components/dashboard-analytics-provider";

export default function DashboardPage() {
  return (
    <DashboardAnalyticsProvider>
      <DashboardHeader />
      <CommandCenter />
    </DashboardAnalyticsProvider>
  );
}
