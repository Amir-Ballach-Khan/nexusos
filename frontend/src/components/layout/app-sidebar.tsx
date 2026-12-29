"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Aperture,
  Bell,
  BriefcaseBusiness,
  Building2,
  CheckSquare,
  ChevronDown,
  Compass,
  Gauge,
  GitBranch,
  HelpCircle,
  LayoutDashboard,
  KeyRound,
  Settings2,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AuthenticatedUser } from "@/app/(dashboard)/layout";
// ---------------------------------------------
// Navigation Types
// ---------------------------------------------

type NavigationItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

type NavigationGroup = {
  label: string;
  items: NavigationItem[];
};

// ---------------------------------------------
// Sidebar Navigation Configuration
// ---------------------------------------------

const groups: NavigationGroup[] = [
  {
    label: "OVERVIEW",
    items: [
      {
        label: "Command center",
        href: "/dashboard",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: "WORKSPACE",
    items: [
      {
        label: "Projects",
        href: "/projects",
        icon: BriefcaseBusiness,
      },
      {
        label: "My tasks",
        href: "/tasks",
        icon: CheckSquare,
      },
      {
        label: "Support requests",
        href: "/support-requests",
        icon: HelpCircle,
      },
      {
        label: "Approvals",
        href: "/approvals",
        icon: ShieldCheck,
      },
      {
        label: "Notifications",
        href: "/notifications",
        icon: Bell,
      },
    ],
  },
  {
    label: "ORGANIZATION",
    items: [
      {
        label: "People & teams",
        href: "/organization",
        icon: Users,
      },
      {
        label: "Network graph",
        href: "/organization/network",
        icon: GitBranch,
      },
      {
        label: "Intelligence",
        href: "/intelligence",
        icon: Gauge,
      },
      {
        label: "Activity log",
        href: "/activity",
        icon: Activity,
      },
    ],
  },
];

// ---------------------------------------------
// App Sidebar Component
// ---------------------------------------------

type AppSidebarProps = {
  user: AuthenticatedUser;
  mobileOpen?: boolean;
  onClose?: () => void;
};

export function AppSidebar({
  user,
  mobileOpen = false,
  onClose = () => {},
}: AppSidebarProps) {
  const pathname = usePathname();

  const visibleGroups: NavigationGroup[] =
    user.role === "Admin"
      ? [
          ...groups,
          {
            label: "ADMINISTRATION",
            items: [
              {
                label: "User management",
                href: "/admin/users",
                icon: ShieldCheck,
              },
              {
                label: "Roles & Permissions",
                href: "/admin/roles",
                icon: KeyRound,
              },
            ],
          },
        ]
      : groups;

  const initials = user.full_name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  return (
    <>
      {/* Mobile navigation backdrop */}
      {mobileOpen && (
        <button
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col overflow-y-auto bg-[#101827] text-white shadow-2xl shadow-slate-950/10 transition-transform duration-300 lg:translate-x-0",
          mobileOpen
            ? "translate-x-0"
            : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Brand Header */}
        <div className="flex h-[76px] items-center justify-between border-b border-white/[.07] px-6">
          <Link
            href="/dashboard"
            onClick={onClose}
            className="flex items-center gap-3"
          >
            <span className="relative flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7185ff] to-[#4359e9] shadow-lg shadow-indigo-500/30">
              <Aperture size={20} strokeWidth={2.2} />

              <span className="absolute -right-1 -top-1 size-2 rounded-full border border-[#101827] bg-[#35c9d5]" />
            </span>

            <span>
              <span className="block text-[17px] font-semibold tracking-[-.04em]">
                Nexus<span className="text-[#8ea0ff]">OS</span>
              </span>

              <span className="block text-[9px] font-semibold uppercase tracking-[.2em] text-slate-500">
                Intelligence platform
              </span>
            </span>
          </Link>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-white/10 lg:hidden"
            aria-label="Close menu"
          >
            <X size={17} />
          </button>
        </div>

        {/* Workspace Selector */}
        <button className="mx-4 mt-5 flex items-center gap-3 rounded-xl border border-white/[.08] bg-white/[.045] p-3 text-left transition hover:bg-white/[.08]">
          <span className="flex size-8 items-center justify-center rounded-lg bg-[#273b5b] text-[#a8b8ff]">
            <Building2 size={16} />
          </span>

          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-semibold text-slate-100">
              Nexus Organization
            </span>

            <span className="mt-0.5 block text-[10px] text-slate-500">
              Internal workspace
            </span>
          </span>

          <ChevronDown size={14} className="text-slate-500" />
        </button>

        {/* Navigation Groups */}
        <nav className="flex-1 space-y-7 px-3 py-7">
          {visibleGroups.map((group) => (
            <div key={group.label}>
              <p className="mb-2 px-3 text-[9px] font-bold tracking-[.19em] text-slate-600">
                {group.label}
              </p>

              <div className="space-y-1">
                {group.items.map((item) => {
                  const active =
                    pathname === item.href ||
                    (item.href !== "/dashboard" &&
                      pathname.startsWith(item.href + "/"));

                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onClose}
                      className={cn(
                        "nav-link group flex items-center gap-3 rounded-xl px-3 py-[10px] text-[12px] font-medium",
                        active
                          ? "bg-gradient-to-r from-[#526dff]/25 to-[#526dff]/10 text-white shadow-inner shadow-white/[.03]"
                          : "text-slate-400 hover:bg-white/[.055] hover:text-slate-100"
                      )}
                    >
                      <Icon
                        size={16}
                        className={cn(
                          active
                            ? "text-[#9aabff]"
                            : "text-slate-500 group-hover:text-slate-300"
                        )}
                      />

                      <span className="flex-1">{item.label}</span>

                      {active && (
                        <span className="h-4 w-[2px] rounded-full bg-[#7d91ff]" />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Nexus Insight Panel */}
        <div className="mx-4 mb-4 rounded-2xl border border-[#526dff]/20 bg-gradient-to-br from-[#1b2b4a] to-[#172235] p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="eyebrow !text-[#8da1d4]">
              NEXUS INSIGHT
            </span>

            <span className="size-1.5 rounded-full bg-[#35c9d5] pulse-dot" />
          </div>

          <p className="text-[12px] font-semibold leading-5 text-white">
            See the signals behind your work.
          </p>

          <p className="mt-1 text-[10px] leading-4 text-slate-400">
            Explore organizational patterns and emerging bottlenecks.
          </p>

          <Link
            href="/intelligence"
            onClick={onClose}
            className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#aab8ff] hover:text-white"
          >
            Explore intelligence
            <Compass size={12} />
          </Link>
        </div>

        {/* User Profile Footer */}
        <div className="border-t border-white/[.07] p-4">
  <Link
    href="/settings"
    onClick={onClose}
    className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-white/[.06]"
  >
    <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7185ff] to-[#4359e9] text-[11px] font-bold text-white">
      {initials || "NU"}
    </span>

    <span className="min-w-0 flex-1">
      <span className="block truncate text-xs font-semibold text-slate-200">
        {user.full_name}
      </span>

      <span className="block truncate text-[10px] text-slate-500">
        {user.role}
      </span>
    </span>

    <Settings2 size={15} className="text-slate-500" />
  </Link>
</div>
      </aside>
    </>
  );
}
