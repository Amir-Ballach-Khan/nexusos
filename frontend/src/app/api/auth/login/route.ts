
import { NextRequest, NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/api/config";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const { email, password } = body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return NextResponse.json(
        { detail: "Email and password are required." },
        { status: 400 }
      );
    }

    const backendResponse = await fetch(
      `${API_BASE_URL}/api/v1/auth/login`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
        cache: "no-store",
      }
    );

    const data = await backendResponse.json();

    if (!backendResponse.ok) {
      return NextResponse.json(
        {
          detail:
            data.detail || "Authentication failed.",
        },
        { status: backendResponse.status }
      );
    }

    if (!data.access_token) {
      return NextResponse.json(
        { detail: "Invalid authentication response." },
        { status: 502 }
      );
    }

    const response = NextResponse.json({
      success: true,
    });

    response.cookies.set(
      "nexusos_session",
      data.access_token,
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
      }
    );

    return response;
  } catch {
    return NextResponse.json(
      {
        detail: "Unable to connect to the authentication service.",
      },
      { status: 502 }
    );
  }
}
