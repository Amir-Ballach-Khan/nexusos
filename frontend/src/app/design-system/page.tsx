
"use client";

import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  FolderKanban,
  Plus,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const metrics = [
  {
    title: "Active Projects",
    value: "24",
    change: "+12.5%",
    icon: FolderKanban,
    color: "bg-blue-50 text-blue-600",
  },
  {
    title: "Team Members",
    value: "148",
    change: "+8.2%",
    icon: Users,
    color: "bg-violet-50 text-violet-600",
  },
  {
    title: "Completed Tasks",
    value: "386",
    change: "+18.4%",
    icon: CheckCircle2,
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    title: "Pending Reviews",
    value: "12",
    change: "Needs attention",
    icon: Clock3,
    color: "bg-amber-50 text-amber-600",
  },
];

export default function DesignSystemPage() {
  return (
    <main className="min-h-screen bg-background px-6 py-10 sm:px-10 lg:px-16">
      <div className="mx-auto max-w-7xl space-y-12">

        {/* Page heading */}
        <header className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary">
              NEXUSOS UI
            </span>
            <span className="text-xs text-muted">Design System · v1.0</span>
          </div>

          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                Design System
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted sm:text-base">
                A consistent foundation for the NexusOS enterprise
                operations experience.
              </p>
            </div>

            <Button onClick={() => toast.success("NexusOS is looking good!")}>
              <Plus className="size-4" />
              Test notification
            </Button>
          </div>
        </header>

        {/* Metrics */}
        <section className="space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Dashboard metrics
            </h2>
            <p className="mt-1 text-sm text-muted">
              Reusable metric cards for operational dashboards.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map((metric) => {
              const Icon = metric.icon;

              return (
                <Card key={metric.title}>
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted">
                          {metric.title}
                        </p>
                        <p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
                          {metric.value}
                        </p>
                      </div>

                      <div className={`rounded-xl p-3 ${metric.color}`}>
                        <Icon className="size-5" />
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      <span className="text-xs font-semibold text-emerald-600">
                        {metric.change}
                      </span>
                      <span className="text-xs text-muted">
                        vs. last month
                      </span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Buttons */}
        <section className="space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Buttons
            </h2>
            <p className="mt-1 text-sm text-muted">
              Consistent actions with accessible interaction states.
            </p>
          </div>

          <Card>
            <CardContent className="flex flex-wrap items-center gap-3 p-6">
              <Button onClick={() => toast.success("Changes saved successfully.")}>
                Primary action
              </Button>

              <Button variant="secondary">
                Secondary
              </Button>

              <Button variant="outline">
                Outline
              </Button>

              <Button variant="ghost">
                Ghost
              </Button>

              <Button variant="destructive">
                Destructive
              </Button>

              <Button size="sm">
                Small
              </Button>

              <Button size="lg">
                Large
              </Button>

              <Button size="icon" aria-label="Add item">
                <Plus className="size-4" />
              </Button>
            </CardContent>
          </Card>
        </section>

        {/* Status badges */}
        <section className="space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Status indicators
            </h2>
            <p className="mt-1 text-sm text-muted">
              Visual indicators for projects, tasks, and approvals.
            </p>
          </div>

          <Card>
            <CardContent className="flex flex-wrap items-center gap-3 p-6">
              <Badge variant="default">Draft</Badge>
              <Badge variant="primary">In Progress</Badge>
              <Badge variant="success">Completed</Badge>
              <Badge variant="warning">Pending Review</Badge>
              <Badge variant="danger">Overdue</Badge>
              <Badge variant="info">Under Review</Badge>
              <Badge variant="outline">Archived</Badge>
            </CardContent>
          </Card>
        </section>

        {/* Inputs */}
        <section className="space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Form elements
            </h2>
            <p className="mt-1 text-sm text-muted">
              Consistent input styling for enterprise workflows.
            </p>
          </div>

          <Card>
            <CardContent className="grid gap-5 p-6 md:grid-cols-2">
              <div className="space-y-2">
                <label
                  htmlFor="project-name"
                  className="text-sm font-medium text-slate-700"
                >
                  Project name
                </label>
                <Input
                  id="project-name"
                  placeholder="e.g. Enterprise Resource Planning"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="project-manager"
                  className="text-sm font-medium text-slate-700"
                >
                  Project manager
                </label>
                <Input
                  id="project-manager"
                  placeholder="Enter manager name"
                />
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Example project card */}
        <section className="space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Project preview
            </h2>
            <p className="mt-1 text-sm text-muted">
              A preview of how reusable components work together.
            </p>
          </div>

          <Card className="max-w-2xl">
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="mb-3 flex items-center gap-2">
                    <div className="rounded-lg bg-primary-light p-2 text-primary">
                      <Activity className="size-5" />
                    </div>
                    <Badge variant="success">On Track</Badge>
                  </div>

                  <CardTitle>Enterprise Transformation</CardTitle>
                  <CardDescription className="mt-1">
                    Internal systems modernization and workflow automation.
                  </CardDescription>
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Open project"
                  onClick={() => toast.info("Project preview selected.")}
                >
                  <ArrowUpRight className="size-4" />
                </Button>
              </div>
            </CardHeader>

            <CardContent>
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-slate-700">
                  Project progress
                </span>
                <span className="font-semibold text-slate-900">72%</span>
              </div>

              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full w-[72%] rounded-full bg-primary" />
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-xs text-muted">
                <span>12 team members</span>
                <span>Due 28 December 2026</span>
              </div>
            </CardContent>
          </Card>
        </section>

      </div>
    </main>
  );
}
