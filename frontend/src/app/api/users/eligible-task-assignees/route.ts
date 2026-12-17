import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/api/config";

export async function GET(request: NextRequest) {
  const projectId = request.nextUrl.searchParams.get("project_id");

  if (!projectId || !/^\d+$/.test(projectId) || Number(projectId) <= 0) {
    return NextResponse.json(
      { detail: "A valid project_id query parameter is required." },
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
      `${API_BASE_URL}/api/v1/users/eligible-task-assignees?project_id=${encodeURIComponent(projectId)}`,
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
