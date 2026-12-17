
"use client";

import { motion } from "motion/react";
import {
  ArrowDownRight,
  ArrowUpRight,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  Users,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const metricIcons = {
  briefcase: BriefcaseBusiness,
  users: Users,
  "check-circle": CheckCircle2,
  clock: Clock3,
};

type MetricIcon = keyof typeof metricIcons;

type MetricCardProps = {
  title: string;
  value: string;
  change: string;
  description: string;
  trend: "up" | "down" | "neutral";
  icon: MetricIcon;
  iconStyle: string;
  delay?: number;
};

export function MetricCard({
  title,
  value,
  change,
  description,
  trend,
  icon,
  iconStyle,
  delay = 0,
}: MetricCardProps) {
  const Icon = metricIcons[icon];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: "easeOut" }}
    >
      <Card className="group h-full overflow-hidden border-slate-200/80 shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 hover:shadow-md">
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-500">
                {title}
              </p>

              <p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
                {value}
              </p>
            </div>

            <div
              className={cn(
                "flex size-11 shrink-0 items-center justify-center rounded-xl",
                iconStyle
              )}
            >
              <Icon className="size-5" strokeWidth={2} />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold",
                trend === "up" && "bg-emerald-50 text-emerald-700",
                trend === "down" && "bg-red-50 text-red-700",
                trend === "neutral" && "bg-slate-100 text-slate-600"
              )}
            >
              {trend === "up" && (
                <ArrowUpRight className="size-3.5" />
              )}

              {trend === "down" && (
                <ArrowDownRight className="size-3.5" />
              )}

              {change}
            </span>

            <span className="text-xs text-slate-400">
              {description}
            </span>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
