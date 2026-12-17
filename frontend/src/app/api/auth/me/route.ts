
import { NextRequest, NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/api/config";

export async function GET(request: NextRequest) {
  const token = request.cookies.get("nexusos_session")?.value;

  if (!token) {
    return NextResponse.json(
      { detail: "Not authenticated." },
      { status: 401 }
    );
  }

  try {
    const backendResponse = await fetch(
      `${API_BASE_URL}/api/v1/auth/me`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        cache: "no-store",
      }
    );

    const data = await backendResponse.json();

    if (!backendResponse.ok) {
      const response = NextResponse.json(
        { detail: data.detail || "Session expired." },
        { status: backendResponse.status }
      );

      if (backendResponse.status === 401) {
        response.cookies.set("nexusos_session", "", {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
          maxAge: 0,
        });
      }

      return response;
    }

    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { detail: "Authentication service unavailable." },
      { status: 502 }
    );
  }
}
