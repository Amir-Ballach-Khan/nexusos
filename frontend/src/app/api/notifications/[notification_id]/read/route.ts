
import { NextResponse } from "next/server";

import { proxyNotificationRequest } from "@/lib/api/notification-proxy";

interface RouteContext {
  params: Promise<{
    notification_id: string;
  }>;
}

export async function PATCH(
  _request: Request,
  context: RouteContext,
) {
  const { notification_id } = await context.params;

  if (!/^\d+$/.test(notification_id)) {
    return NextResponse.json(
      { detail: "Invalid notification ID." },
      { status: 400 },
    );
  }

  return proxyNotificationRequest(
    `/${notification_id}/read`,
    "PATCH",
  );
}
