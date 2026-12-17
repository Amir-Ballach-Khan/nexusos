
"use client";

import { motion } from "motion/react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const taskDistributionData = [
  { name: "Completed", value: 386, color: "#10b981" },
  { name: "In Progress", value: 124, color: "#3b82f6" },
  { name: "Pending", value: 58, color: "#f59e0b" },
  { name: "Overdue", value: 18, color: "#ef4444" },
];

const totalTasks = taskDistributionData.reduce(
  (total, item) => total + item.value,
  0
);

export function TaskDistribution() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="h-full"
    >
      <Card className="h-full border-slate-200/80 shadow-sm">
        <CardHeader className="space-y-1">
          <div className="flex items-center gap-2">
            <CardTitle>Task Distribution</CardTitle>
            <span className="rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">
              DEMO DATA
            </span>
          </div>

          <CardDescription>
            Current distribution of tasks across all statuses.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <div className="relative h-[245px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={taskDistributionData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={94}
                  paddingAngle={4}
                  stroke="none"
                  cornerRadius={5}
                >
                  {taskDistributionData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={entry.color}
                    />
                  ))}
                </Pie>

                <Tooltip
                  formatter={(value, name) => [
                    `${value} tasks`,
                    name,
                  ]}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 8px 24px rgba(15,23,42,0.08)",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold tracking-tight text-slate-950">
                {totalTasks}
              </span>
              <span className="mt-1 text-xs font-medium text-muted">
                Total Tasks
              </span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-border pt-5">
            {taskDistributionData.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between gap-2"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />

                  <span className="truncate text-xs text-slate-500">
                    {item.name}
                  </span>
                </div>

                <span className="text-sm font-semibold text-slate-800">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
