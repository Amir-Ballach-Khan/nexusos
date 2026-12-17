
"use client";

import { motion } from "motion/react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowUpRight, TrendingUp } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const projectPerformanceData = [
  { month: "Jul", completed: 18, created: 12 },
  { month: "Aug", completed: 24, created: 17 },
  { month: "Sep", completed: 21, created: 19 },
  { month: "Oct", completed: 32, created: 24 },
  { month: "Nov", completed: 38, created: 28 },
  { month: "Dec", completed: 46, created: 34 },
];

export function ProjectAnalytics() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="h-full"
    >
      <Card className="h-full border-slate-200/80 shadow-sm">
        <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 pb-2">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle>Project Performance</CardTitle>
              <span className="rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">
                DEMO DATA
              </span>
            </div>

            <CardDescription className="mt-1.5">
              Project activity and completion trends over time.
            </CardDescription>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-slate-600">
            Last 6 months
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          <div className="mb-5 flex flex-wrap items-center gap-5">
            <div>
              <p className="text-xs text-muted">Completed this month</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-2xl font-bold text-slate-950">
                  46
                </span>
                <span className="flex items-center gap-0.5 text-xs font-semibold text-emerald-600">
                  <ArrowUpRight className="size-3.5" />
                  21.1%
                </span>
              </div>
            </div>

            <div className="h-9 w-px bg-border" />

            <div>
              <p className="text-xs text-muted">Overall activity</p>
              <div className="mt-1 flex items-center gap-2">
                <TrendingUp className="size-4 text-primary" />
                <span className="text-sm font-semibold text-slate-800">
                  Growing
                </span>
              </div>
            </div>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={projectPerformanceData}
                margin={{
                  top: 8,
                  right: 8,
                  left: -20,
                  bottom: 0,
                }}
              >
                <defs>
                  <linearGradient
                    id="completedGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="#2563eb"
                      stopOpacity={0.22}
                    />
                    <stop
                      offset="95%"
                      stopColor="#2563eb"
                      stopOpacity={0}
                    />
                  </linearGradient>

                  <linearGradient
                    id="createdGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="#94a3b8"
                      stopOpacity={0.12}
                    />
                    <stop
                      offset="95%"
                      stopColor="#94a3b8"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  stroke="#e2e8f0"
                  strokeDasharray="4 4"
                  vertical={false}
                />

                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#94a3b8", fontSize: 12 }}
                  dy={10}
                />

                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#94a3b8", fontSize: 11 }}
                  tickMargin={12}
                />

                <Tooltip
                  cursor={{
                    stroke: "#cbd5e1",
                    strokeDasharray: "4 4",
                  }}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 8px 24px rgba(15,23,42,0.08)",
                    fontSize: "12px",
                  }}
                />

                <Area
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke="#94a3b8"
                  strokeWidth={2}
                  fill="url(#createdGradient)"
                  fillOpacity={1}
                  activeDot={{ r: 4 }}
                />

                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  fill="url(#completedGradient)"
                  fillOpacity={1}
                  activeDot={{
                    r: 5,
                    strokeWidth: 2,
                    stroke: "#ffffff",
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-6 border-t border-border pt-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="size-2.5 rounded-full bg-primary" />
              Completed projects
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="size-2.5 rounded-full bg-slate-400" />
              Created projects
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
