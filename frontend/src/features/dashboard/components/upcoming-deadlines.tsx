
"use client";

import { motion } from "motion/react";
import {
  ArrowUpRight,
  CalendarClock,
  Clock3,
  Flag,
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

import { upcomingDeadlines } from "@/features/dashboard/data/dashboard-activity-data";

const priorityStyles = {
  high: "danger",
  medium: "warning",
  low: "info",
} as const;

export function UpcomingDeadlines() {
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
              <CardTitle>Upcoming Deadlines</CardTitle>
              <Badge variant="outline">4 upcoming</Badge>
            </div>

            <CardDescription className="mt-1.5">
              Important work that requires attention.
            </CardDescription>
          </div>

          <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
            <CalendarClock className="size-5" />
          </div>
        </CardHeader>

        <CardContent>
          <div className="space-y-4">
            {upcomingDeadlines.map((deadline) => (
              <div
                key={deadline.id}
                className="group flex items-start gap-3 rounded-xl border border-transparent p-3 transition-all hover:border-slate-200 hover:bg-slate-50"
              >
                <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition-colors group-hover:bg-white">
                  <Flag className="size-4" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-slate-800">
                      {deadline.title}
                    </p>

                    <Badge variant={priorityStyles[deadline.priority as keyof typeof priorityStyles]}>
                      {deadline.priority} priority
                    </Badge>
                  </div>

                  <p className="mt-1 truncate text-xs text-slate-400">
                    {deadline.project}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <span className="flex items-center gap-1.5 text-xs text-slate-500">
                      <CalendarClock className="size-3.5" />
                      {deadline.dueDate}
                    </span>

                    <span className="flex items-center gap-1 text-xs font-medium text-amber-600">
                      <Clock3 className="size-3.5" />
                      {deadline.daysLeft} days left
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 border-t border-border pt-4">
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-center gap-1 text-muted"
            >
              View all deadlines
              <ArrowUpRight className="size-3.5" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
