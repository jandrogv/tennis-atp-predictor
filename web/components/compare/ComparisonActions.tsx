"use client";

import { useEffect, useRef, useState } from "react";
import { Bookmark, Check, Copy, Trash2 } from "lucide-react";
import { updateQuery } from "@/components/filters/useQueryValue";
import {
  COMPARISON_STORAGE_KEY, MAX_SAVED_COMPARISONS, comparisonParams, comparisonPath,
  readComparisons, updateComparisons, type Comparison
} from "@/lib/players/comparisons";

const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-950/10 bg-white/80 px-3 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-lime-400 disabled:cursor-not-allowed disabled:opacity-50 xl:min-h-9";

export function ComparisonActions({ current, playerLabel }: {
  current: Comparison;
  playerLabel: (id: string) => string | undefined;
}) {
  const [saved, setSaved] = useState<Comparison[] | null>([]);
  const [message, setMessage] = useState("");
  const [manualLink, setManualLink] = useState("");
  const panel = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  const fallback = useRef<HTMLInputElement>(null);
  const copyRequest = useRef(0);
  const path = comparisonPath(current);
  const isSaved = saved?.some(item => comparisonPath(item) === path);
  const full = saved?.length === MAX_SAVED_COMPARISONS;

  useEffect(() => {
    setSaved(readComparisons());
    function sync(event: StorageEvent) {
      if (event.key === null || event.key === COMPARISON_STORAGE_KEY) setSaved(readComparisons());
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => {
    copyRequest.current++;
    setManualLink("");
    setMessage("");
  }, [path]);

  useEffect(() => {
    if (manualLink) fallback.current?.select();
  }, [manualLink]);

  function update(action: "save" | "remove", entry: Comparison) {
    const next = updateComparisons(action, entry);
    if (!next) {
      setMessage("Could not change saved comparisons. Check browser storage or copy the link.");
      return;
    }
    setSaved(next);
    setMessage(action === "save" ? "Saved in this browser." : "Comparison removed.");
    if (action === "remove") summary.current?.focus();
  }

  async function copy() {
    const request = ++copyRequest.current;
    const link = new URL(path, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(link);
      if (request !== copyRequest.current) return;
      setManualLink("");
      setMessage("Link copied.");
    } catch {
      if (request !== copyRequest.current) return;
      setManualLink(link);
      setMessage("Select and copy the link below.");
    }
  }

  return (
    <div className="space-y-2 border-t border-slate-950/[0.07] pt-4 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={button} disabled={!saved || current.ids.length < 2 || isSaved || full}
          onClick={() => update("save", current)}>
          {isSaved ? <Check size={16} aria-hidden /> : <Bookmark size={16} aria-hidden />}
          {isSaved ? "Saved" : "Save comparison"}
        </button>
        <button type="button" className={button} disabled={!current.ids.length} onClick={copy}>
          <Copy size={16} aria-hidden /> Copy link
        </button>
        <button type="button" className="ml-auto min-h-11 rounded px-2 font-semibold text-slate-600 hover:text-slate-950 disabled:opacity-50"
          disabled={!current.ids.length} onClick={() => updateQuery({ players: null })}>Clear selection</button>
      </div>
      <p className="text-xs leading-5 text-slate-600">
        {current.ids.length > 0 && <strong className="mr-1 text-slate-800">
          {current.surface} · {current.range === "all" ? "Full history" : "Last " + current.range + " readings"}.
        </strong>}
        {!saved ? "Local storage is unavailable. You can still copy links." : full
          ? `All ${MAX_SAVED_COMPARISONS} slots are full. Remove one to save a new comparison.`
          : "Save two or three players in this browser. Links and saves reopen the chosen surface and range with the latest data."}
      </p>
      <p role="status" className="text-sm font-medium text-slate-800 empty:hidden">{message}</p>
      {manualLink && <input ref={fallback} className="control-surface h-11 w-full px-3" aria-label="Comparison link"
        readOnly value={manualLink} onFocus={event => event.currentTarget.select()} />}
      {saved && <details ref={panel} className="group">
        <summary ref={summary} className="w-fit cursor-pointer rounded py-3 font-semibold text-slate-800">
          Saved comparisons ({saved.length})
        </summary>
        {saved.length === 0 && <p className="pb-2 text-sm text-slate-600">No comparisons saved in this browser yet.</p>}
        <ul className="divide-y divide-slate-950/[0.07]">
          {saved.map(item => {
            const names = item.ids.map(playerLabel);
            const label = names.map((name, i) => name || `Player ${item.ids[i]} (unavailable)`).join(" / ");
            const subtitle = `${item.surface} · ${item.range === "all" ? "Full history" : "Last " + item.range + " readings"}`;
            return (
              <li key={comparisonPath(item)} className="flex items-center gap-2 py-1">
                <button type="button" className="flex-1 rounded-lg px-2 py-2 text-left hover:bg-lime-50 disabled:opacity-60"
                  disabled={names.some(name => !name)}
                  onClick={() => {
                    updateQuery(comparisonParams(item));
                    if (panel.current) panel.current.open = false;
                    summary.current?.focus();
                  }}>
                  <span className="block font-semibold text-slate-950">{label}</span>
                  <span className="text-xs text-slate-600">{subtitle}</span>
                </button>
                <button type="button" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-slate-600 hover:bg-red-50 hover:text-red-800"
                  aria-label={`Remove ${label}, ${subtitle}`} onClick={() => update("remove", item)}>
                  <Trash2 size={16} aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      </details>}
    </div>
  );
}
