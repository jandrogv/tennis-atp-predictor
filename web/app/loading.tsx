import { LoadingState } from "@/components/LoadingState";

export default function Loading() {
  return (
    <div className="min-h-[calc(100svh-7rem)] w-full">
      <LoadingState />
    </div>
  );
}
