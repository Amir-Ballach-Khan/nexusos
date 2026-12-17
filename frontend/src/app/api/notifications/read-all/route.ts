
import { proxyNotificationRequest } from "@/lib/api/notification-proxy";

export async function PATCH() {
  return proxyNotificationRequest("/read-all", "PATCH");
}
