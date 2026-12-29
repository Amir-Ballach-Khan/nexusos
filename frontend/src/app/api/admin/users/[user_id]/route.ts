
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { API_BASE_URL } from "@/lib/api/config";

interface RouteContext {
  params: Promise<{
    user_id: string;
  }>;
}

async function getSessionToken() {
  const cookieStore = await cookies();
  return cookieStore.get("nexusos_session")?.value;
}

async function forwardResponse(
  response: Response
): Promise<NextResponse> {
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

function validateUserId(userId: string): boolean {
  return /^\d+$/.test(userId) && Number(userId) > 0;
}

// GET /api/admin/users/{user_id}
// Retrieves an individual workspace user.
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

  const { user_id } = await context.params;

  if (!validateUserId(user_id)) {
    return NextResponse.json(
      { detail: "Invalid user ID." },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/admin/users/${user_id}`,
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

// PATCH /api/admin/users/{user_id}
// Updates an individual workspace user.
export async function PATCH(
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

  const { user_id } = await context.params;

  if (!validateUserId(user_id)) {
    return NextResponse.json(
      { detail: "Invalid user ID." },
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
      `${API_BASE_URL}/api/v1/admin/users/${user_id}`,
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
