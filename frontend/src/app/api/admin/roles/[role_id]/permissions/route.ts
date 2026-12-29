
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { API_BASE_URL } from "@/lib/api/config";

interface RouteContext {
  params: Promise<{
    role_id: string;
  }>;
}

async function getAuthenticatedToken() {
  const cookieStore = await cookies();
  return cookieStore.get("nexusos_session")?.value;
}

async function parseResponse(response: Response) {
  const responseText = await response.text();

  if (!responseText) {
    return null;
  }

  try {
    return JSON.parse(responseText);
  } catch {
    return { detail: responseText };
  }
}

export async function GET(
  _request: Request,
  context: RouteContext
) {
  const token = await getAuthenticatedToken();

  if (!token) {
    return NextResponse.json(
      { detail: "Authentication required." },
      { status: 401 }
    );
  }

  const { role_id } = await context.params;

  if (!/^\d+$/.test(role_id)) {
    return NextResponse.json(
      { detail: "Invalid role ID." },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/admin/roles/${role_id}/permissions`,
      {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      }
    );

    const data = await parseResponse(response);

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

export async function PUT(
  request: Request,
  context: RouteContext
) {
  const token = await getAuthenticatedToken();

  if (!token) {
    return NextResponse.json(
      { detail: "Authentication required." },
      { status: 401 }
    );
  }

  const { role_id } = await context.params;

  if (!/^\d+$/.test(role_id)) {
    return NextResponse.json(
      { detail: "Invalid role ID." },
      { status: 400 }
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
      `${API_BASE_URL}/api/v1/admin/roles/${role_id}/permissions`,
      {
        method: "PUT",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
        cache: "no-store",
      }
    );

    const data = await parseResponse(response);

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
