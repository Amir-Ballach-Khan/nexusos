
import type { ReactNode } from "react";
import { Suspense } from "react";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import { API_BASE_URL } from "@/lib/api/config";

export interface AuthenticatedUser {
  id: number;
  full_name: string;
  email: string;
  is_active: boolean;
  role: string;
}

interface DashboardLayoutProps {
  children: ReactNode;
}

async function AuthenticatedDashboard({
  children,
}: DashboardLayoutProps) {
  // Defer this authenticated workspace subtree until a real request.
  // This prevents request-time values such as Date.now() from being
  // evaluated during static prerendering.
  await connection();

  const cookieStore = await cookies();
  const token = cookieStore.get("nexusos_session")?.value;

  if (!token) {
    redirect("/login");
  }

  let user: AuthenticatedUser;

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/auth/me`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      redirect("/login");
    }

    user = (await response.json()) as AuthenticatedUser;

    if (!user.is_active) {
      redirect("/login");
    }
  } catch (error) {
    // Preserve Next.js redirect behaviour.
    if (
      error &&
      typeof error === "object" &&
      "digest" in error &&
      typeof error.digest === "string" &&
      error.digest.startsWith("NEXT_REDIRECT")
    ) {
      throw error;
    }

    redirect("/login");
  }

  return (
    <DashboardShell user={user}>
      {children}
    </DashboardShell>
  );
}

export default function DashboardLayout({
  children,
}: DashboardLayoutProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f5f6f8]">
          <div className="text-sm font-medium text-slate-500">
            Loading NexusOS workspace...
          </div>
        </div>
      }
    >
      <AuthenticatedDashboard>
        {children}
      </AuthenticatedDashboard>
    </Suspense>
  );
}
