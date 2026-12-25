"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/ui/StateViews";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error boundary caught:", error.message);
  }, [error]);

  return (
    <div className="flex min-h-[75vh] items-center justify-center px-6 pt-24">
      <ErrorState
        title="Something went off trail"
        description="We hit an unexpected issue while loading this view. You can try again safely."
        onRetry={reset}
      />
    </div>
  );
}
