
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/api/config";

export async function GET(
  _request: Request,
  context: { params: Promise<{ task_id: string }> }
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
      `${API_BASE_URL}/api/v1/tasks/${task_id}/assignments`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        cache: "no-store",
      }
    );

    const data = await response.json().catch(() => null);

    return NextResponse.json(
      data ?? { detail: "Empty backend response." },
      { status: response.status }
    );
  } catch {
    return NextResponse.json(
      { detail: "Unable to connect to the NexusOS backend." },
      { status: 502 }
    );
  }
}
