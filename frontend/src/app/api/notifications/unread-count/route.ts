
import { proxyNotificationRequest } from "@/lib/api/notification-proxy";

export async function GET() {
  return proxyNotificationRequest("/unread-count", "GET");
}
