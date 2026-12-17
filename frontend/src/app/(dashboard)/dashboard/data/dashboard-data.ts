
import {
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  Users,
} from "lucide-react";

export const dashboardMetrics = [
  {
    title: "Active Projects",
    value: "24",
    change: "+12.5%",
    description: "vs. last month",
    trend: "up" as const,
    icon: BriefcaseBusiness,
    iconStyle: "bg-blue-50 text-blue-600",
  },
  {
    title: "Team Members",
    value: "148",
    change: "+8.2%",
    description: "vs. last month",
    trend: "up" as const,
    icon: Users,
    iconStyle: "bg-violet-50 text-violet-600",
  },
  {
    title: "Completed Tasks",
    value: "386",
    change: "+18.4%",
    description: "vs. last month",
    trend: "up" as const,
    icon: CheckCircle2,
    iconStyle: "bg-emerald-50 text-emerald-600",
  },
  {
    title: "Pending Approvals",
    value: "12",
    change: "Needs attention",
    description: "awaiting review",
    trend: "neutral" as const,
    icon: Clock3,
    iconStyle: "bg-amber-50 text-amber-600",
  },
];
