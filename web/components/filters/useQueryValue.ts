"use client";

import { useSyncExternalStore } from "react";

function subscribe(update: () => void) {
  window.addEventListener("popstate", update);
  window.addEventListener("atp-filter", update);
  return () => {
    window.removeEventListener("popstate", update);
    window.removeEventListener("atp-filter", update);
  };
}

export function updateQuery(values: Record<string, string | null>) {
  const url = new URL(location.href);
  for (const [key, value] of Object.entries(values)) {
    if (value === null) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  if (location.href === url.href) return;
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event("atp-filter"));
}

// Keep filter changes in the current history entry. Back returns to the previous page.
export function useQueryValue<T extends string = string>(
  key: string, initial: T, options?: readonly string[], resetPage = false
): [T, (next: T) => void] {
  const value = useSyncExternalStore(subscribe, () => new URLSearchParams(location.search).get(key), () => null);
  const valid = value !== null && (!options || options.includes(value));
  return [valid ? value as T : initial, (next) => updateQuery({
    ...(resetPage ? { page: null } : {}),
    [key]: next === initial ? null : next
  })];
}
