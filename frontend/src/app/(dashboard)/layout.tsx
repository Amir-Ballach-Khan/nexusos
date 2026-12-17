
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import { API_BASE_URL } from "@/lib/api/config";
export const instant = false;
interface DashboardLayoutProps {
  children: ReactNode;
}

export default async function DashboardLayout({
  children,
}: DashboardLayoutProps) {
  const cookieStore = await cookies();
  const token = cookieStore.get("nexusos_session")?.value;

  if (!token) {
    redirect("/login");
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/auth/me`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      }
    );

    if (!response.ok) {
      redirect("/login");
    }
  } catch {
    redirect("/login");
  }

  return <DashboardShell>{children}</DashboardShell>;
}
