"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AntlersFooter } from "@/components/shell/AntlersFooter";
import { AntlersSidebar } from "@/components/shell/AntlersSidebar";
import { PageTransition } from "@/lib/motion/PageTransition";
import { ScrollProgressBar } from "@/lib/motion/ScrollProgressBar";

const SIDEBAR_STORAGE_KEY = "antlers_sidebar_collapsed";

export function AntlersShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isLanding = pathname === "/";
  const hideFooter = pathname === "/signin";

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
      data-theme={isLanding ? "dark" : undefined}
      className={
        isLanding
          ? "dark min-h-dvh w-full bg-[#120f0d] text-[#faf6f1]"
          : "flex min-h-dvh w-full flex-col bg-white text-[#29332D] dark:bg-[#120f0d] dark:text-[#faf6f1] lg:flex-row"
      }
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[120] focus:rounded-full focus:bg-[#244B38] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg dark:focus:bg-[#d99b52] dark:focus:text-[#120f0d]"
      >
        Skip to main content
      </a>

      <ScrollProgressBar />

      <AntlersSidebar
        isLanding={isLanding}
        collapsed={collapsed}
        onToggleCollapse={handleToggleCollapse}
        drawerOpen={drawerOpen}
        onSetDrawerOpen={setDrawerOpen}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 focus:outline-none">
          <PageTransition>{children}</PageTransition>
        </main>
        {!hideFooter ? <AntlersFooter /> : null}
      </div>
    </div>
  );
}
