
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { API_BASE_URL } from "@/lib/api/config";

interface RouteContext {
  params: Promise<{
    project_id: string;
  }>;
}

async function getToken() {
  const cookieStore = await cookies();
  return cookieStore.get("nexusos_session")?.value;
}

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

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  const token = await getToken();

  if (!token) {
    return NextResponse.json(
      { detail: "Authentication required." },
      { status: 401 }
    );
  }

  const { project_id } = await context.params;

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/projects/${project_id}`,
      {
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

export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  const token = await getToken();

  if (!token) {
    return NextResponse.json(
      { detail: "Authentication required." },
      { status: 401 }
    );
  }

  const { project_id } = await context.params;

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
      `${API_BASE_URL}/api/v1/projects/${project_id}`,
      {
        method: "PATCH",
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
