import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/api/config";

async function backendRequest(path: string, init: RequestInit = {}) {
  const cookieStore = await cookies();
  const token = cookieStore.get("nexusos_session")?.value;
  if (!token) {
    return NextResponse.json({ detail: "Authentication required." }, { status: 401 });
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/intelligence/ask${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...init.headers,
      },
      cache: "no-store",
    });
    const body = await response.text();
    let data: unknown = null;
    if (body) {
      try { data = JSON.parse(body); } catch { data = { detail: body }; }
    }
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json({ detail: "Unable to connect to the NexusOS API." }, { status: 502 });
  }
}

export async function GET() {
  return backendRequest("/status");
}

export async function POST(request: NextRequest) {
  const payload = await request.json().catch(() => null);
  if (!payload || typeof payload.question !== "string") {
    return NextResponse.json({ detail: "A question is required." }, { status: 400 });
  }
  return backendRequest("", { method: "POST", body: JSON.stringify({ question: payload.question }) });
}
