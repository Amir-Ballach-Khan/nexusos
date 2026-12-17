
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

interface NotificationItem {
  id: number;
  title: string;
  message: string;
  action_url: string | null;
  type: string;
  is_read: boolean;
  created_at: string;
  read_at: string | null;
}

interface NotificationListResponse {
  items: NotificationItem[];
  total: number;
  unread_count: number;
  page: number;
  page_size: number;
}

function isValidInternalUrl(value: string) {
  return value.startsWith("/") && !value.startsWith("//");
}

export function NotificationBell() {
  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [openingNotificationId, setOpeningNotificationId] = useState<
    number | null
  >(null);

  const loadNotifications = useCallback(async () => {
    setIsLoading(true);

    try {
      const response = await fetch(
        "/api/notifications/?page=1&page_size=5",
        { cache: "no-store" },
      );

      if (!response.ok) {
        throw new Error("Unable to load notifications.");
      }

      const data: NotificationListResponse = await response.json();

      setNotifications(data.items);
      setUnreadCount(data.unread_count);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load notifications.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();

    const interval = window.setInterval(() => {
      loadNotifications();
    }, 60000);

    return () => window.clearInterval(interval);
  }, [loadNotifications]);

  const handleToggle = () => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);

    if (nextOpen) {
      loadNotifications();
    }
  };

  const handleMarkAsRead = async (notificationId: number) => {
    const notification = notifications.find(
      (item) => item.id === notificationId,
    );

    if (!notification || notification.is_read) return;

    try {
      const response = await fetch(
        `/api/notifications/${notificationId}/read`,
        { method: "PATCH" },
      );

      if (!response.ok) {
        throw new Error("Unable to mark notification as read.");
      }

      setNotifications((current) =>
        current.map((item) =>
          item.id === notificationId
            ? {
                ...item,
                is_read: true,
                read_at: new Date().toISOString(),
              }
            : item,
        ),
      );

      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update notification.",
      );
      throw error;
    }
  };

  const handleOpenNotification = async (item: NotificationItem) => {
    if (!item.action_url) {
      toast.error("This notification has no destination.");
      return;
    }

    if (!isValidInternalUrl(item.action_url)) {
      toast.error("Invalid notification destination.");
      return;
    }

    if (openingNotificationId !== null) return;

    setOpeningNotificationId(item.id);

    try {
      if (!item.is_read) {
        await handleMarkAsRead(item.id);
      }

      setIsOpen(false);
      router.push(item.action_url);
    } catch {
      // Keep the dropdown open if marking as read fails.
    } finally {
      setOpeningNotificationId(null);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0 || isMarkingAll) return;

    setIsMarkingAll(true);

    try {
      const response = await fetch("/api/notifications/read-all", {
        method: "PATCH",
      });

      if (!response.ok) {
        throw new Error("Unable to mark all notifications as read.");
      }

      const readAt = new Date().toISOString();

      setNotifications((current) =>
        current.map((item) => ({
          ...item,
          is_read: true,
          read_at: readAt,
        })),
      );

      setUnreadCount(0);
      toast.success("All notifications marked as read.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update notifications.",
      );
    } finally {
      setIsMarkingAll(false);
    }
  };

  const formatDate = (value: string) =>
    new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));

  const typeColor = (type: string) => {
    switch (type) {
      case "success":
        return "bg-emerald-100 text-emerald-700";
      case "warning":
        return "bg-amber-100 text-amber-700";
      case "error":
        return "bg-red-100 text-red-700";
      default:
        return "bg-blue-100 text-blue-700";
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleToggle}
        className="relative rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
        aria-label={`Notifications${
          unreadCount > 0 ? `, ${unreadCount} unread` : ""
        }`}
        aria-expanded={isOpen}
      >
        <Bell size={17} />

        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex min-h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-[#f18b54] px-1 text-[9px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <button
            type="button"
            aria-label="Close notifications"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setIsOpen(false)}
          />

          <div className="absolute right-0 z-50 mt-3 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Notifications
                </h3>

                <p className="mt-0.5 text-[11px] text-slate-400">
                  {unreadCount} unread
                </p>
              </div>

              <button
                type="button"
                onClick={handleMarkAllAsRead}
                disabled={unreadCount === 0 || isMarkingAll}
                className="flex items-center gap-1.5 text-[11px] font-semibold text-[#526dff] hover:text-[#4059ec] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isMarkingAll ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <CheckCheck size={14} />
                )}
                Mark all read
              </button>
            </div>

            <div className="max-h-[390px] overflow-y-auto">
              {isLoading && notifications.length === 0 ? (
                <div className="flex items-center justify-center gap-2 px-4 py-10 text-xs text-slate-400">
                  <Loader2 size={15} className="animate-spin" />
                  Loading notifications...
                </div>
              ) : notifications.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <Bell
                    size={24}
                    className="mx-auto text-slate-300"
                  />

                  <p className="mt-3 text-xs font-semibold text-slate-600">
                    You're all caught up
                  </p>

                  <p className="mt-1 text-[11px] text-slate-400">
                    New notifications will appear here.
                  </p>
                </div>
              ) : (
                notifications.map((item) => (
                  <div
                    key={item.id}
                    className={`border-b border-slate-100 px-4 py-3 transition ${
                      item.is_read ? "bg-white" : "bg-[#f7f8ff]"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 rounded-full px-2 py-1 text-[9px] font-bold uppercase ${typeColor(
                          item.type,
                        )}`}
                      >
                        {item.type}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-slate-800">
                          {item.title}
                        </p>

                        <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                          {item.message}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[10px] text-slate-400">
                            {formatDate(item.created_at)}
                          </span>

                          <div className="flex items-center gap-3">
                            {!item.is_read && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleMarkAsRead(item.id)
                                }
                                className="text-[10px] font-semibold text-[#526dff] hover:underline"
                              >
                                Mark read
                              </button>
                            )}

                            {item.action_url &&
                              isValidInternalUrl(item.action_url) && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOpenNotification(item)
                                  }
                                  disabled={
                                    openingNotificationId !== null
                                  }
                                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#526dff] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {openingNotificationId === item.id ? (
                                    <Loader2
                                      size={11}
                                      className="animate-spin"
                                    />
                                  ) : (
                                    <ExternalLink size={11} />
                                  )}
                                  Open task
                                </button>
                              )}
                          </div>
                        </div>
                      </div>

                      {!item.is_read && (
                        <span className="mt-1 size-2 shrink-0 rounded-full bg-[#526dff]" />
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                router.push("/notifications");
              }}
              className="flex w-full items-center justify-center gap-2 bg-slate-50 px-4 py-3 text-[11px] font-semibold text-[#526dff] transition hover:bg-[#f3f5ff]"
            >
              View all notifications
              <ExternalLink size={13} />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
