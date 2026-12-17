
"use client";

import { motion } from "motion/react";
import { ArrowUpRight, FolderKanban, MoreHorizontal } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { recentProjects } from "@/features/dashboard/data/dashboard-activity-data";

const statusVariants = {
  progress: "primary",
  success: "success",
  warning: "warning",
} as const;

export function RecentProjects() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
    >
      <Card className="overflow-hidden border-slate-200/80 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle>Recent Projects</CardTitle>
              <Badge variant="outline">4 projects</Badge>
            </div>

            <CardDescription className="mt-1.5">
              Track project progress and upcoming milestones.
            </CardDescription>
          </div>

          <Button variant="ghost" size="sm" className="shrink-0 gap-1">
            View all
            <ArrowUpRight className="size-3.5" />
          </Button>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-y border-border bg-slate-50/80">
                  <th className="px-6 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Project
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Manager
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Progress
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Status
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Deadline
                  </th>
                  <th className="px-4 py-3">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {recentProjects.map((project) => (
                  <tr
                    key={project.id}
                    className="group transition-colors hover:bg-slate-50/80"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-light text-primary">
                          <FolderKanban className="size-4" />
                        </div>

                        <div className="min-w-0">
                          <p className="max-w-[220px] truncate text-sm font-semibold text-slate-800">
                            {project.name}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {project.department} · {project.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <span className="whitespace-nowrap text-sm text-slate-600">
                        {project.manager}
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      <div className="w-28">
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-700">
                            {project.progress}%
                          </span>
                        </div>

                        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-primary transition-all duration-500"
                            style={{ width: `${project.progress}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <Badge variant={statusVariants[project.statusType as keyof typeof statusVariants]}>
                        {project.status}
                      </Badge>
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-500">
                      {project.dueDate}
                    </td>

                    <td className="px-4 py-4">
                      <button
                        type="button"
                        aria-label={`More actions for ${project.name}`}
                        className="rounded-lg p-2 text-slate-400 opacity-0 transition-all hover:bg-slate-100 hover:text-slate-700 group-hover:opacity-100 focus:opacity-100"
                      >
                        <MoreHorizontal className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-border px-6 py-4">
            <p className="text-xs text-slate-400">
              Showing {recentProjects.length} demonstration projects
            </p>

            <Button variant="outline" size="sm">
              Explore projects
              <ArrowUpRight className="ml-1 size-3.5" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
