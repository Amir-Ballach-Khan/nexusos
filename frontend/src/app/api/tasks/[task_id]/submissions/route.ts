
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { API_BASE_URL } from "@/lib/api/config";

type RouteContext = {
  params: Promise<{
    task_id: string;
  }>;
};

async function getSessionToken() {
  const cookieStore = await cookies();
  return cookieStore.get("nexusos_session")?.value;
}

async function proxyResponse(
  url: string,
  token: string,
  options: RequestInit = {}
) {
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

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

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  const token = await getSessionToken();

  if (!token) {
    return NextResponse.json(
      { detail: "Authentication required." },
      { status: 401 }
    );
  }

  const { task_id } = await context.params;

  return proxyResponse(
    `${API_BASE_URL}/api/v1/tasks/${task_id}/submissions`,
    token
  );
}

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  const token = await getSessionToken();

  if (!token) {
    return NextResponse.json(
      { detail: "Authentication required." },
      { status: 401 }
    );
  }

  const { task_id } = await context.params;

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { detail: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  return proxyResponse(
    `${API_BASE_URL}/api/v1/tasks/${task_id}/submissions`,
    token,
    {
      method: "POST",
      body: JSON.stringify(body),
    }
  );
}
