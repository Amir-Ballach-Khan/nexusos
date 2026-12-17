
import { NextRequest } from "next/server";

import { proxyNotificationRequest } from "@/lib/api/notification-proxy";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.toString();

  return proxyNotificationRequest(
    `/${query ? `?${query}` : ""}`,
    "GET",
  );
}
