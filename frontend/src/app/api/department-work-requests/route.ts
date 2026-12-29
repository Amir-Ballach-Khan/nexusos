import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/api/config";

async function getToken() {
  const store = await cookies();
  return store.get("nexusos_session")?.value;
}

async function forward(response: Response) {
  const raw = await response.text();
  let data: unknown = null;
  if (raw) {
    try { data = JSON.parse(raw); }
    catch { data = { detail: raw }; }
  }
  return NextResponse.json(data, { status: response.status });
}

export async function GET(request: NextRequest) {
  const token = await getToken();
  if (!token) return NextResponse.json({ detail: "Authentication required." }, { status: 401 });
  const query = request.nextUrl.searchParams.toString();
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/department-work-requests/${query ? `?${query}` : ""}`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, cache: "no-store",
    });
    return forward(response);
  } catch { return NextResponse.json({ detail: "Unable to connect to the NexusOS API." }, { status: 502 }); }
}

export async function POST(request: NextRequest) {
  const token = await getToken();
  if (!token) return NextResponse.json({ detail: "Authentication required." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); }
  catch { return NextResponse.json({ detail: "Invalid JSON request body." }, { status: 400 }); }
  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/department-work-requests/`, {
      method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body), cache: "no-store",
    });
    return forward(response);
  } catch { return NextResponse.json({ detail: "Unable to connect to the NexusOS API." }, { status: 502 }); }
}
