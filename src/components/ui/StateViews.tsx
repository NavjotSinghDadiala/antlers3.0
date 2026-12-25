import { AlertTriangle, Inbox, Loader2, RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 py-12 text-center"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#faf6f1]/12 bg-[#faf6f1]/[0.05] text-[#d99b52]">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
      </div>
      <p className="text-sm font-medium text-[#cfc3b6]">{label}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="glass-panel mx-auto flex max-w-md flex-col items-center rounded-3xl px-8 py-12 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#faf6f1]/12 bg-[#faf6f1]/[0.05] text-[#7ea384]">
        <Inbox className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="font-[family-name:var(--font-playfair)] text-xl font-bold text-[#faf6f1]">
        {title}
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-[#cfc3b6]">
        {description}
      </p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description = "Please try again in a moment.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="glass-panel mx-auto flex max-w-md flex-col items-center rounded-3xl px-8 py-12 text-center"
    >
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#d99b52]/25 bg-[#d99b52]/12 text-[#ecc086]">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="font-[family-name:var(--font-playfair)] text-xl font-bold text-[#faf6f1]">
        {title}
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-[#cfc3b6]">
        {description}
      </p>
      {onRetry ? (
        <Button onClick={onRetry} variant="outline" className="mt-6">
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Try again
        </Button>
      ) : null}
    </div>
  );
}
