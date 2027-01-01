"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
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
  const prefersReducedMotion = useReducedMotion();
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
    <div className="rounded-[24px] border border-[#DFD2C0] bg-[#FBF7F0] p-5 shadow-[0_14px_38px_-16px_rgba(43,33,28,0.12)] dark:border-[#F2E9DC]/10 dark:bg-[#1F1713] sm:rounded-[28px] sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-[family-name:var(--font-playfair)] text-lg font-bold text-[#2B211C] dark:text-[#F2E9DC]">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F2E9DC] text-[#C08045] dark:bg-[#C08045]/15 dark:text-[#E5AA6B]">
            <Bell className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>Notifications</span>
          {unreadCount > 0 ? (
            <span className="rounded-full bg-[#C08045] px-2 py-0.5 text-[10px] font-bold text-[#FBF7F0]">
              {unreadCount}
            </span>
          ) : null}
        </h3>

        {unreadCount > 0 ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void markAllRead()}
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1 rounded-full px-3 text-xs font-semibold text-[#C08045] transition-colors hover:bg-[#F2E9DC] disabled:opacity-50 dark:text-[#E5AA6B] dark:hover:bg-[#F2E9DC]/10"
          >
            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Mark all read</span>
          </button>
        ) : null}
      </div>

      {items.length > 0 ? (
        <ul className="mt-4 space-y-2.5">
          {items.slice(0, 6).map((n, index) => (
            <motion.li
              key={n.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: index * 0.04 }}
              className={`rounded-2xl border p-3.5 text-xs transition-colors ${
                n.isRead
                  ? "border-[#E6D9C7] bg-[#F5EDE1]/70 dark:border-[#F2E9DC]/8 dark:bg-[#261D18]/70"
                  : "border-[#D9B68C] bg-[#FBF1E3] shadow-2xs dark:border-[#C08045]/40 dark:bg-[#C08045]/12"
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
                  <p className="font-semibold text-[#2B211C] dark:text-[#F2E9DC]">
                    {n.title}
                  </p>
                  {n.body ? (
                    <p className="mt-0.5 text-[#6E5C4F] dark:text-[#CBBBA8]">
                      {n.body}
                    </p>
                  ) : null}
                </Link>
                {!n.isRead ? (
                  <button
                    type="button"
                    aria-label="Mark as read"
                    onClick={() => void markRead(n.id)}
                    className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#D9B68C] bg-[#FBF7F0] text-[#C08045] transition-all hover:bg-[#C08045] hover:text-white active:scale-95 dark:border-[#C08045]/40 dark:bg-[#2B211C] dark:text-[#E5AA6B]"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </motion.li>
          ))}
        </ul>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-[#DFD2C0] bg-[#F5EDE1]/65 p-5 text-center dark:border-[#F2E9DC]/12 dark:bg-[#261D18]/60">
          <p className="text-xs leading-relaxed text-[#6E5C4F] dark:text-[#CBBBA8]">
            All caught up. Borrow updates, swap proposals, and event
            registrations will appear here.
          </p>
        </div>
      )}
    </div>
  );
}
