import type { EloRange } from "./elo-series.ts";

export const COMPARISON_STORAGE_KEY = "atp-insight:comparisons:v1";
export const MAX_SAVED_COMPARISONS = 12;
export const MAX_SELECTED_PLAYERS = 3;
export const surfaces = ["Hard", "Clay", "Grass", "Carpet"] as const;
export type Surface = (typeof surfaces)[number];
export type Comparison = { ids: string[]; surface: Surface; range: EloRange };
type StorageAccess = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function comparisonParams({ ids, surface, range }: Comparison) {
  return { players: ids.join(","), surface, range };
}

export function comparisonPath(comparison: Comparison) {
  return `/compare?${new URLSearchParams(comparisonParams(comparison))}`;
}

export function comparisonSlots(raw: string, resolve: (id: string) => string | undefined) {
  const claimed = new Set<string>();
  const requested = raw.split(",");
  const slots = Array.from({ length: MAX_SELECTED_PLAYERS }, (_, index) => {
    const id = requested[index] && resolve(requested[index]);
    if (!id || claimed.has(id)) return "";
    claimed.add(id);
    return id;
  });
  return { slots, unavailable: requested.filter(Boolean).length - claimed.size };
}

function validComparison(entry: unknown): entry is Comparison {
  if (!entry || typeof entry !== "object") return false;
  const { ids, surface, range } = entry as Comparison;
  return Array.isArray(ids) && ids.length >= 2 && ids.length <= MAX_SELECTED_PLAYERS
    && ids.every(id => typeof id === "string" && /^\d{1,15}$/.test(id))
    && ids.length === new Set(ids).size && surfaces.includes(surface)
    && (range === "all" || range === "30" || range === "10");
}

// Keep invalid or inaccessible storage distinct from an empty collection.
// Never overwrite a list that could not be read.
export function readComparisons(storage?: StorageAccess): Comparison[] | null {
  try {
    const raw = (storage ?? window.localStorage).getItem(COMPARISON_STORAGE_KEY);
    if (raw === null) return [];
    const items: unknown = JSON.parse(raw);
    if (!Array.isArray(items) || items.length > MAX_SAVED_COMPARISONS || !items.every(validComparison)) return null;
    const keys = new Set(items.map(comparisonPath));
    if (keys.size !== items.length) return null;
    return items.map(({ ids, range, surface }) => ({ ids, range, surface }));
  } catch {
    return null;
  }
}

export function updateComparisons(action: "save" | "remove", entry: Comparison, storage?: StorageAccess) {
  const items = readComparisons(storage);
  if (!items || !validComparison(entry)) return null;
  const key = comparisonPath(entry);
  const next = items.filter(item => comparisonPath(item) !== key);
  if (action === "save") {
    if (next.length >= MAX_SAVED_COMPARISONS) return null;
    const { ids, range, surface } = entry;
    next.unshift({ ids, range, surface });
  }
  try {
    const target = storage ?? window.localStorage;
    if (next.length) target.setItem(COMPARISON_STORAGE_KEY, JSON.stringify(next));
    else target.removeItem(COMPARISON_STORAGE_KEY);
    return next;
  } catch {
    return null;
  }
}
