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

type Context = { params: Promise<{ request_id: string }> };
export async function GET(_request: NextRequest, context: Context) {
  const { request_id } = await context.params;
  if (!/^\d+$/.test(request_id) || Number(request_id) <= 0) return NextResponse.json({ detail: "Invalid request ID." }, { status: 400 });
  const token = await getToken();
  if (!token) return NextResponse.json({ detail: "Authentication required." }, { status: 401 });
  try { const response = await fetch(`${API_BASE_URL}/api/v1/department-work-requests/${request_id}/clarifications`, { headers: { Accept: "application/json", Authorization: `Bearer ${token}` }, cache: "no-store" }); return forward(response); }
  catch { return NextResponse.json({ detail: "Unable to connect to the NexusOS API." }, { status: 502 }); }
}

export async function POST(request: NextRequest, context: Context) {
  const { request_id } = await context.params;
  if (!/^\d+$/.test(request_id) || Number(request_id) <= 0) return NextResponse.json({ detail: "Invalid request ID." }, { status: 400 });
  const token = await getToken();
  if (!token) return NextResponse.json({ detail: "Authentication required." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ detail: "Invalid JSON request body." }, { status: 400 }); }
  const action = request.nextUrl.searchParams.get("action") === "respond" ? "respond" : "";
  const endpoint = `${API_BASE_URL}/api/v1/department-work-requests/${request_id}/clarifications${action ? "/respond" : ""}`;
  try { const response = await fetch(endpoint, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(body), cache: "no-store" }); return forward(response); }
  catch { return NextResponse.json({ detail: "Unable to connect to the NexusOS API." }, { status: 502 }); }
}
