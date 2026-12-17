
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { API_BASE_URL } from "@/lib/api/config";

type RouteContext = {
  params: Promise<{
    task_id: string;
  }>;
};

export async function GET(
  _request: Request,
  context: RouteContext
) {
  const { task_id } = await context.params;

  if (!/^\d+$/.test(task_id) || Number(task_id) <= 0) {
    return NextResponse.json(
      { detail: "Invalid task ID." },
      { status: 400 }
    );
  }

  const cookieStore = await cookies();
  const token = cookieStore.get("nexusos_session")?.value;

  if (!token) {
    return NextResponse.json(
      { detail: "Authentication required." },
      { status: 401 }
    );
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/tasks/${task_id}/blockers`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      }
    );

    const responseText = await response.text();

    let data: unknown = null;

    if (responseText) {
      try {
        data = JSON.parse(responseText);
      } catch {
        data = { detail: responseText };
      }
    }

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch {
    return NextResponse.json(
      { detail: "Unable to connect to the NexusOS API." },
      { status: 502 }
    );
  }
}
