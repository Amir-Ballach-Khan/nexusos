
"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Command,
  Menu,
  Plus,
  Search,
  Sparkles,
  Sun,
  ArrowUpRight,
  CornerDownLeft,
  LogOut,
} from "lucide-react";
import { toast } from "sonner";
import { NotificationBell } from "@/components/notifications/notification-bell";

const commands = [
  {
    label: "Command center",
    detail: "Overview and operational pulse",
    href: "/dashboard",
    keys: "⌘ 1",
  },
  {
    label: "Projects",
    detail: "Portfolio and delivery tracking",
    href: "/projects",
    keys: "⌘ 2",
  },
  {
    label: "My tasks",
    detail: "Assigned work and priorities",
    href: "/tasks",
    keys: "⌘ 3",
  },
  {
    label: "Support requests",
    detail: "Cross-team collaboration",
    href: "/support-requests",
  },
  {
    label: "Approvals",
    detail: "Decisions waiting for review",
    href: "/approvals",
  },
  {
    label: "People & teams",
    detail: "Explore your organization",
    href: "/organization",
  },
  {
    label: "Network graph",
    detail: "Visualize relationships",
    href: "/organization/network",
  },
  {
    label: "Intelligence",
    detail: "Signals and operational insights",
    href: "/intelligence",
  },
  {
    label: "Activity log",
    detail: "Organization event stream",
    href: "/activity",
  },
  {
    label: "Settings",
    detail: "Workspace preferences",
    href: "/settings",
  },
];

const titles: Record<string, string> = {
  "/dashboard": "Command center",
  "/projects": "Projects",
  "/tasks": "My tasks",
  "/support-requests": "Support requests",
  "/approvals": "Approvals",
  "/organization": "People & teams",
  "/organization/network": "Network graph",
  "/intelligence": "Intelligence",
  "/activity": "Activity log",
  "/settings": "Settings",
};

export function AppTopbar({
  onMenu = () => {},
}: {
  onMenu?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const router = useRouter();
  const pathname = usePathname();

  const filtered = useMemo(
    () =>
      commands.filter((command) =>
        (
          command.label +
          " " +
          command.detail
        )
          .toLowerCase()
          .includes(query.toLowerCase())
      ),
    [query]
  );

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "k"
      ) {
        e.preventDefault();
        setOpen((value) => !value);
      }

      if (
        (e.metaKey || e.ctrlKey) &&
        ["1", "2", "3"].includes(e.key)
      ) {
        e.preventDefault();

        const paths = [
          "/dashboard",
          "/projects",
          "/tasks",
        ];

        window.location.assign(
          paths[Number(e.key) - 1]
        );
      }

      if (e.key === "Escape") {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", handler);

    return () =>
      window.removeEventListener("keydown", handler);
  }, []);

  const go = (href: string) => {
    router.push(href);
    setOpen(false);
    setQuery("");
  };

  // Secure logout
  const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Unable to sign out.");
      }

      toast.success("Signed out successfully");

      setOpen(false);
      router.replace("/login");
      router.refresh();
    } catch (error) {
      toast.error("Sign-out failed", {
        description:
          error instanceof Error
            ? error.message
            : "Something went wrong. Please try again.",
      });
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-[#e7eaf0] bg-white/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            onClick={onMenu}
            className="rounded-xl border border-[#e7eaf0] p-2 text-slate-600 lg:hidden"
            aria-label="Open navigation"
          >
            <Menu size={17} />
          </button>

          <div className="hidden items-center gap-2 text-[11px] text-slate-400 sm:flex">
            <span>Workspace</span>
            <span className="text-slate-300">/</span>
            <span className="font-semibold text-slate-700">
              {titles[pathname] || "Workspace"}
            </span>
          </div>

          <span className="text-sm font-semibold sm:hidden">
            {titles[pathname] || "Workspace"}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Search */}
          <button
            onClick={() => setOpen(true)}
            className="flex h-9 w-[min(42vw,260px)] items-center gap-2 rounded-xl border border-[#e8ebf1] bg-[#f8f9fb] px-3 text-left text-[11px] text-slate-400 transition hover:border-[#cbd4ff] hover:bg-white"
          >
            <Search size={14} />

            <span className="flex-1 truncate">
              Search anything...
            </span>

            <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[9px] text-slate-400 sm:inline">
              ⌘ K
            </kbd>
          </button>

          {/* Notifications */}
          <NotificationBell />

          {/* Appearance */}
          <button
            onClick={() =>
              toast("Appearance preferences", {
                description:
                  "Theme preferences will be persisted when workspace settings are connected.",
              })
            }
            className="hidden rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100 sm:block"
            aria-label="Appearance preferences"
          >
            <Sun size={17} />
          </button>

          {/* Quick create */}
          <button
            onClick={() =>
              toast("Quick create", {
                description:
                  "Choose a workspace to create a project or task.",
              })
            }
            className="flex size-9 items-center justify-center rounded-xl bg-[#526dff] text-white shadow-lg shadow-[#526dff]/20 transition hover:-translate-y-0.5 hover:bg-[#4059ec]"
            aria-label="Quick create"
          >
            <Plus size={17} />
          </button>

          {/* User avatar */}
          <span className="hidden size-8 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-[#f2c4a1] to-[#bd7259] text-[10px] font-bold text-white shadow sm:flex">
            AK
          </span>

          {/* Logout */}
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="flex h-9 items-center gap-2 rounded-xl border border-[#e8ebf1] px-3 text-[11px] font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Sign out"
          >
            <LogOut size={15} />

            <span className="hidden sm:inline">
              {isLoggingOut
                ? "Signing out..."
                : "Sign out"}
            </span>
          </button>
        </div>
      </header>

      {/* Command palette */}
      {open && (
        <div
          className="command-backdrop fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[12vh]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setOpen(false);
            }
          }}
        >
          <div className="command-panel w-full max-w-[620px] overflow-hidden rounded-2xl border border-white/20 bg-white animate-rise">
            <div className="flex items-center gap-3 border-b border-slate-100 px-5">
              <Search
                size={18}
                className="text-[#526dff]"
              />

              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search pages, people, actions..."
                onKeyDown={(e) => {
                  if (e.key === "Enter" && filtered[0]) {
                    go(filtered[0].href);
                  }
                }}
                className="h-16 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
              />

              <button
                onClick={() => setOpen(false)}
                className="rounded-lg border border-slate-200 px-2 py-1 text-[10px] text-slate-400"
              >
                ESC
              </button>
            </div>

            <div className="px-3 py-3">
              <p className="eyebrow px-3 py-2">
                QUICK NAVIGATION
              </p>

              {filtered.length ? (
                filtered.map((item) => (
                  <button
                    key={item.href}
                    onClick={() => go(item.href)}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-[#f3f5ff]"
                  >
                    <span className="flex size-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                      <Command size={15} />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold text-slate-800">
                        {item.label}
                      </span>

                      <span className="mt-0.5 block text-[10px] text-slate-400">
                        {item.detail}
                      </span>
                    </span>

                    {item.keys && (
                      <kbd className="font-mono text-[10px] text-slate-400">
                        {item.keys}
                      </kbd>
                    )}

                    <ArrowUpRight
                      size={14}
                      className="text-slate-300"
                    />
                  </button>
                ))
              ) : (
                <div className="px-3 py-10 text-center text-xs text-slate-400">
                  No matching commands
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/80 px-5 py-3 text-[10px] text-slate-400">
              <span className="flex items-center gap-2">
                <Sparkles
                  size={12}
                  className="text-[#526dff]"
                />
                Nexus command interface
              </span>

              <span className="flex items-center gap-1">
                Navigate
                <CornerDownLeft size={11} />
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
