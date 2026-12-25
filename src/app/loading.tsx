import { LoadingState } from "@/components/ui/StateViews";

export default function GlobalLoading() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-6 pt-24">
      <LoadingState label="Preparing Antlers..." />
    </div>
  );
}
