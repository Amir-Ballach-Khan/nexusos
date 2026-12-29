import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/api/config";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get("nexusos_session")?.value;
  if (!token) {
    return NextResponse.json({ detail: "Authentication required." }, { status: 401 });
  }
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/intelligence/overview`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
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
