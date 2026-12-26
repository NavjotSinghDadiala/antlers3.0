"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, Check, CheckCheck } from "lucide-react";

export interface NotificationRecord {
  id: string;
  title: string;
  body: string;
  href?: string;
  isRead: boolean;
  createdAt: string;
}

export function NotificationCenter({
  initialNotifications,
}: {
  initialNotifications: NotificationRecord[];
}) {
  const [items, setItems] = useState<NotificationRecord[]>(initialNotifications);
  const [busy, setBusy] = useState(false);

  const unreadCount = items.filter((n) => !n.isRead).length;

  const markRead = async (id: string) => {
    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => undefined);
  };

  const markAllRead = async () => {
    if (unreadCount === 0) return;
    setBusy(true);
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#CBE2E5] bg-[#ECF5F6] p-6 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-[family-name:var(--font-playfair)] text-lg font-bold text-[#1a1d1a]">
          <Bell className="h-4 w-4 text-[#356F76]" aria-hidden="true" />
          <span>Notifications</span>
          {unreadCount > 0 ? (
            <span className="rounded-full bg-[#356F76] px-2 py-0.5 text-[10px] font-bold text-white">
              {unreadCount}
            </span>
          ) : null}
        </h3>

        {unreadCount > 0 ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void markAllRead()}
            className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-[#2f523e] hover:bg-[#e7f0ea] disabled:opacity-50"
          >
            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Mark all read</span>
          </button>
        ) : null}
      </div>

      {items.length > 0 ? (
        <ul className="mt-4 space-y-2.5">
          {items.slice(0, 6).map((n) => (
            <li
              key={n.id}
              className={`rounded-xl border p-3 text-xs transition-colors ${
                n.isRead
                  ? "border-[#efeae1] bg-[#faf8f4]"
                  : "border-[#c4d9cb] bg-[#f1f7f3]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <Link
                  href={n.href || "/dashboard"}
                  onClick={() => {
                    if (!n.isRead) void markRead(n.id);
                  }}
                  className="min-w-0 flex-1 break-words no-underline"
                >
                  <p className="font-semibold text-[#1a1d1a]">{n.title}</p>
                  {n.body ? (
                    <p className="mt-0.5 text-[#5d615c]">{n.body}</p>
                  ) : null}
                </Link>
                {!n.isRead ? (
                  <button
                    type="button"
                    aria-label="Mark as read"
                    onClick={() => void markRead(n.id)}
                    className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#c4d9cb] bg-white text-[#2f523e] hover:bg-[#e7f0ea]"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-xs leading-relaxed text-[#5d615c]">
          All caught up. Borrow updates, swap proposals, and event registrations
          will appear here.
        </p>
      )}
    </div>
  );
}
