
"use client";

import { useState } from "react";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppTopbar } from "@/components/layout/app-topbar";

import type { AuthenticatedUser } from "@/app/(dashboard)/layout";

interface DashboardShellProps {
  children: React.ReactNode;
  user: AuthenticatedUser;
}

export function DashboardShell({
  children,
  user,
}: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#f5f6f8] text-[#101828]">
      <AppSidebar
        user={user}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />

      <div className="min-h-screen lg:pl-[264px]">
        <AppTopbar
          onMenu={() => setMobileOpen(true)}
        />

        <main className="app-grid min-h-[calc(100vh-72px)] px-4 pb-10 pt-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1600px]">
            {children}
          </div>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e7eaf0] bg-white/70 px-6 py-4 text-[11px] text-[#98a2b3] lg:px-8">
          <span>
            © 2026 NexusOS · Organizational operating system
          </span>

          <span className="font-mono tracking-wide">
            SYSTEM STATUS{" "}
            <span className="text-emerald-600">
              ● NOMINAL
            </span>
          </span>
        </footer>
      </div>
    </div>
  );
}
