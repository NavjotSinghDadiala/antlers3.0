"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AntlersSidebar } from "@/components/shell/AntlersSidebar";
import { PageTransition } from "@/lib/motion/PageTransition";
import { ScrollProgressBar } from "@/lib/motion/ScrollProgressBar";

const SIDEBAR_STORAGE_KEY = "antlers_sidebar_collapsed";

export function AntlersShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isLanding = pathname === "/";

  // Sidebar starts collapsed by default on desktop; users can expand manually
  const [collapsed, setCollapsed] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Restore saved desktop sidebar rail preference after mount (avoids SSR hydration mismatch)
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === "false") setCollapsed(false);
    } catch {
      // Ignore storage access errors in restricted contexts
    }
  }, []);

  const handleToggleCollapse = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  return (
    <div
      className={
        isLanding
          ? "min-h-dvh w-full bg-[#120f0d] text-[#faf6f1]"
          : "flex min-h-dvh w-full flex-col bg-[#120f0d] text-[#faf6f1] lg:flex-row"
      }
    >
      <ScrollProgressBar />

      <AntlersSidebar
        isLanding={isLanding}
        collapsed={collapsed}
        onToggleCollapse={handleToggleCollapse}
        drawerOpen={drawerOpen}
        onSetDrawerOpen={setDrawerOpen}
      />

      <main className="min-w-0 flex-1">
        <PageTransition>{children}</PageTransition>
      </main>
    </div>
  );
}
