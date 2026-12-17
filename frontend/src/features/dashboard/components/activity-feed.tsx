
"use client";

import { motion } from "motion/react";
import {
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  FolderPlus,
  Headset,
  MoreHorizontal,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { recentActivities } from "@/features/dashboard/data/dashboard-activity-data";

const activityIcons = {
  completed: CheckCircle2,
  approval: ClipboardCheck,
  project: FolderPlus,
  support: Headset,
};

const activityStyles = {
  completed: "bg-emerald-50 text-emerald-600",
  approval: "bg-amber-50 text-amber-600",
  project: "bg-blue-50 text-blue-600",
  support: "bg-violet-50 text-violet-600",
};

export function ActivityFeed() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
    >
      <Card className="h-full border-slate-200/80 shadow-sm">
        <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle>Recent Activity</CardTitle>
              <Badge variant="outline">Live feed preview</Badge>
            </div>

            <CardDescription className="mt-1.5">
              Latest updates across your organization.
            </CardDescription>
          </div>

          <Button
            variant="ghost"
            size="icon"
            aria-label="Activity options"
          >
            <MoreHorizontal className="size-4" />
          </Button>
        </CardHeader>

        <CardContent>
          <div className="space-y-6">
            {recentActivities.map((activity, index) => {
              const Icon = activityIcons[activity.type as keyof typeof activityIcons];

              return (
                <div key={activity.id} className="relative flex gap-3">
                  {index !== recentActivities.length - 1 && (
                    <div className="absolute left-[17px] top-10 h-[calc(100%+8px)] w-px bg-slate-100" />
                  )}

                  <div
                    className={`relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full ${activityStyles[activity.type as keyof typeof activityStyles]}`}
                  >
                    <Icon className="size-4" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-6 text-slate-700">
                      <span className="font-semibold text-slate-900">
                        {activity.user}
                      </span>{" "}
                      {activity.action}
                    </p>

                    <p className="mt-0.5 truncate text-xs font-medium text-primary">
                      {activity.target}
                    </p>

                    <p className="mt-1.5 text-[11px] text-slate-400">
                      {activity.time}
                    </p>
                  </div>

                  <div className="hidden size-8 shrink-0 items-center justify-center rounded-full bg-slate-50 text-[10px] font-semibold text-slate-500 sm:flex">
                    {activity.initials}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 border-t border-border pt-4">
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-center gap-1 text-muted"
            >
              View all activity
              <ArrowUpRight className="size-3.5" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
