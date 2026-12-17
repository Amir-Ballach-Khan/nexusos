
"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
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

type StatusFilter = "all" | "unread";

const PAGE_SIZE = 10;

const typeStyles: Record<string, string> = {
  info: "bg-blue-50 text-blue-700 ring-blue-600/20",
  success: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  warning: "bg-amber-50 text-amber-700 ring-amber-600/20",
  error: "bg-red-50 text-red-700 ring-red-600/20",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function toUtcStartOfDay(value: string) {
  if (!value) return "";
  return new Date(`${value}T00:00:00`).toISOString();
}

function toUtcEndOfDay(value: string) {
  if (!value) return "";
  return new Date(`${value}T23:59:59.999`).toISOString();
}

function isValidInternalUrl(value: string) {
  return value.startsWith("/") && !value.startsWith("//");
}

export function NotificationCenter() {
  const router = useRouter();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [type, setType] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        page: String(page),
        page_size: String(PAGE_SIZE),
      });

      if (status === "unread") {
        params.set("unread_only", "true");
      }

      if (type) {
        params.set("notification_type", type);
      }

      if (dateFrom) {
        params.set("date_from", toUtcStartOfDay(dateFrom));
      }

      if (dateTo) {
        params.set("date_to", toUtcEndOfDay(dateTo));
      }

      const response = await fetch(
        `/api/notifications/?${params.toString()}`,
        { cache: "no-store" },
      );

      if (!response.ok) {
        throw new Error("Unable to load notifications.");
      }

      const data: NotificationListResponse = await response.json();

      setNotifications(data.items);
      setTotal(data.total);
      setUnreadCount(data.unread_count);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Something went wrong.";

      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [page, status, type, dateFrom, dateTo]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleStatusChange = (nextStatus: StatusFilter) => {
    setStatus(nextStatus);
    setPage(1);
  };

  const handleTypeChange = (value: string) => {
    setType(value);
    setPage(1);
  };

  const handleDateFromChange = (value: string) => {
    setDateFrom(value);
    setPage(1);
  };

  const handleDateToChange = (value: string) => {
    setDateTo(value);
    setPage(1);
  };

  const handleResetFilters = () => {
    setStatus("all");
    setType("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const handleMarkAsRead = async (notificationId: number) => {
    try {
      const response = await fetch(
        `/api/notifications/${notificationId}/read`,
        { method: "PATCH" },
      );

      if (!response.ok) {
        throw new Error("Unable to mark notification as read.");
      }

      toast.success("Notification marked as read.");
      await loadNotifications();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to update notification.",
      );
    }
  };

  const handleOpenNotification = (item: NotificationItem) => {
    if (!item.action_url) {
      toast.error("This notification has no destination.");
      return;
    }

    if (!isValidInternalUrl(item.action_url)) {
      toast.error("Invalid notification destination.");
      return;
    }

    router.push(item.action_url);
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

      toast.success("All notifications marked as read.");
      await loadNotifications();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Unable to update notifications.",
      );
    } finally {
      setIsMarkingAll(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters = Boolean(type || dateFrom || dateTo);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Bell size={21} />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                Notification Center
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Stay informed about activity across your workspace.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadNotifications}
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={14}
                className={isLoading ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={handleMarkAllAsRead}
              disabled={unreadCount === 0 || isMarkingAll}
              className="inline-flex items-center gap-2 rounded-xl bg-[#526dff] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#4059ec] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isMarkingAll ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <CheckCheck size={14} />
              )}
              Mark all as read
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <p className="text-xs font-medium text-slate-500">
              Total matching notifications
            </p>

            <p className="mt-1 text-2xl font-bold text-slate-900">
              {total}
            </p>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <p className="text-xs font-medium text-slate-500">
              Unread notifications
            </p>

            <p className="mt-1 text-2xl font-bold text-indigo-600">
              {unreadCount}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => handleStatusChange("all")}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                  status === "all"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                All
              </button>

              <button
                type="button"
                onClick={() => handleStatusChange("unread")}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
                  status === "unread"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Unread
              </button>
            </div>

            <p className="text-xs text-slate-400">
              {total === 0
                ? "No results"
                : `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(
                    page * PAGE_SIZE,
                    total,
                  )} of ${total}`}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="notification-type"
                className="mb-1.5 block text-xs font-semibold text-slate-600"
              >
                Notification type
              </label>

              <select
                id="notification-type"
                value={type}
                onChange={(event) => handleTypeChange(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="">All types</option>
                <option value="info">Information</option>
                <option value="success">Success</option>
                <option value="warning">Warning</option>
                <option value="error">Error</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="notification-date-from"
                className="mb-1.5 block text-xs font-semibold text-slate-600"
              >
                From date
              </label>

              <input
                id="notification-date-from"
                type="date"
                value={dateFrom}
                max={dateTo || undefined}
                onChange={(event) =>
                  handleDateFromChange(event.target.value)
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label
                htmlFor="notification-date-to"
                className="mb-1.5 block text-xs font-semibold text-slate-600"
              >
                To date
              </label>

              <input
                id="notification-date-to"
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(event) =>
                  handleDateToChange(event.target.value)
                }
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={handleResetFilters}
                disabled={!hasFilters && status === "all"}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Reset filters
              </button>
            </div>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 px-5 py-16 text-sm text-slate-400">
              <Loader2 size={18} className="animate-spin" />
              Loading notifications...
            </div>
          ) : error ? (
            <div className="px-5 py-14 text-center">
              <p className="text-sm font-semibold text-red-600">
                {error}
              </p>

              <button
                type="button"
                onClick={loadNotifications}
                className="mt-3 text-xs font-semibold text-indigo-600 hover:underline"
              >
                Try again
              </button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Bell size={22} />
              </div>

              <h3 className="mt-4 text-sm font-bold text-slate-800">
                No notifications found
              </h3>

              <p className="mt-1 text-xs text-slate-400">
                Try changing your filters or check back later.
              </p>
            </div>
          ) : (
            notifications.map((item) => (
              <article
                key={item.id}
                className={`flex gap-3 px-4 py-4 transition sm:px-5 ${
                  item.is_read ? "bg-white" : "bg-indigo-50/40"
                }`}
              >
                <div className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                  <Bell size={16} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-800">
                      {item.title}
                    </h3>

                    <span
                      className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ring-1 ring-inset ${
                        typeStyles[item.type] ?? typeStyles.info
                      }`}
                    >
                      {item.type}
                    </span>

                    {!item.is_read && (
                      <span className="size-1.5 rounded-full bg-indigo-500" />
                    )}
                  </div>

                  <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-500">
                    {item.message}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-[11px] text-slate-400">
                      {formatDate(item.created_at)}
                    </span>

                    <div className="flex items-center gap-4">
                      {!item.is_read && (
                        <button
                          type="button"
                          onClick={() => handleMarkAsRead(item.id)}
                          className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
                        >
                          Mark as read
                        </button>
                      )}

                      {item.action_url &&
                        isValidInternalUrl(item.action_url) && (
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenNotification(item)
                            }
                            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
                          >
                            Open task →
                          </button>
                        )}
                    </div>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-4 sm:px-5">
          <p className="text-xs text-slate-400">
            Page {page} of {totalPages}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setPage((current) => Math.max(1, current - 1))
              }
              disabled={page <= 1 || isLoading}
              aria-label="Previous page"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} />
            </button>

            <button
              type="button"
              onClick={() =>
                setPage((current) =>
                  Math.min(totalPages, current + 1),
                )
              }
              disabled={page >= totalPages || isLoading}
              aria-label="Next page"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
