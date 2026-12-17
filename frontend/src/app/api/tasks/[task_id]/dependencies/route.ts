
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { API_BASE_URL } from "@/lib/api/config";

type RouteContext = {
  params: Promise<{
    task_id: string;
  }>;
};

async function forwardResponse(response: Response) {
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
}

async function getSessionToken() {
  const cookieStore = await cookies();
  return cookieStore.get("nexusos_session")?.value;
}

function validateTaskId(taskId: string) {
  return /^\d+$/.test(taskId) && Number(taskId) > 0;
}

// GET /api/tasks/[task_id]/dependencies
export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  const { task_id } = await context.params;

  if (!validateTaskId(task_id)) {
    return NextResponse.json(
      { detail: "Invalid task ID." },
      { status: 400 }
    );
  }

  const token = await getSessionToken();

  if (!token) {
    return NextResponse.json(
      { detail: "Authentication required." },
      { status: 401 }
    );
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/tasks/${task_id}/dependencies`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      }
    );

    return forwardResponse(response);
  } catch {
    return NextResponse.json(
      { detail: "Unable to connect to the NexusOS API." },
      { status: 502 }
    );
  }
}

// POST /api/tasks/[task_id]/dependencies
export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  const { task_id } = await context.params;

  if (!validateTaskId(task_id)) {
    return NextResponse.json(
      { detail: "Invalid task ID." },
      { status: 400 }
    );
  }

  const token = await getSessionToken();

  if (!token) {
    return NextResponse.json(
      { detail: "Authentication required." },
      { status: 401 }
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { detail: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/tasks/${task_id}/dependencies`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
        cache: "no-store",
      }
    );

    return forwardResponse(response);
  } catch {
    return NextResponse.json(
      { detail: "Unable to connect to the NexusOS API." },
      { status: 502 }
    );
  }
}
