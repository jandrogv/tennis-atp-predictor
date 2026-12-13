import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";

export function ModelHeader({ title, children, related }: { title: string; children: ReactNode; related: ReactNode }) {
  return (
    <header className="mb-4 grid gap-2 sm:mb-10 sm:grid-cols-[1fr_auto] sm:items-end sm:gap-x-6">
      <h1 className="text-[clamp(2.15rem,4.7vw,4rem)] font-semibold leading-[1.07] tracking-[-0.055em] text-slate-950">
        {title}
      </h1>
      <p className="max-w-2xl text-base leading-7 text-slate-600 sm:col-start-1">{children}</p>
      <div className="flex min-h-11 w-fit items-center gap-2 text-sm font-semibold text-slate-900 underline decoration-lime-500 decoration-2 underline-offset-[6px] hover:text-lime-800 sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:self-center [&_a]:py-3">
        {related}
        <ArrowRight className="size-4" aria-hidden="true" />
      </div>
    </header>
  );
}

export function modelName(model?: string | null) {
  return model?.replace(/^xgboost/i, "XGBoost").replace(/_/g, " ") || "Model unavailable";
}
