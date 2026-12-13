/** Group consecutive CSV records as ranges. Decode only the requested players. */
export function indexHistory(text: string) {
  const headerEnd = text.indexOf("\n");
  const header = text.slice(0, headerEnd).trim();
  if (headerEnd < 0 || !header.startsWith("player_id,")) throw new Error("Missing history player identifier.");
  const ranges = new Map<string, { start: number; end: number }[]>();
  let last = "";
  let range: { start: number; end: number } | undefined;
  let start = headerEnd + 1;
  while (start < text.length) {
    const newline = text.indexOf("\n", start);
    const end = newline === -1 ? text.length : newline + 1;
    const comma = text.indexOf(",", start);
    if (comma >= start && comma < end) {
      const id = text.slice(start, comma).trim().replace(/\.0$/, "");
      if (id !== last || !range) {
        range = { start, end };
        const existing = ranges.get(id);
        if (existing) existing.push(range);
        else ranges.set(id, [range]);
        last = id;
      } else {
        range.end = end;
      }
    }
    start = end;
  }
  return (ids: Set<string>) => {
    const parts = [header, "\n"];
    ids.forEach(id => {
      for (const { start, end } of ranges.get(id) ?? []) {
        parts.push(text.slice(start, end), "\n");
      }
    });
    return parts.join("");
  };
}

export function createHistoryReader() {
  const indexes = new Map<string, { tag: string; select: ReturnType<typeof indexHistory> }>();
  return async (url: string, ids: Set<string>, signal: AbortSignal) => {
    const response = await fetch(url, { signal, cache: "no-cache" });
    if (!response.ok) throw new Error("Could not load Elo history.");
    const tag = response.headers.get("etag");
    const cached = indexes.get(url);
    if (cached && tag && tag === cached.tag) {
      await response.body?.cancel();
      return cached.select(ids);
    }
    const text = await response.text();
    signal.throwIfAborted();
    const select = indexHistory(text);
    if (tag) indexes.set(url, { tag, select });
    else indexes.delete(url);
    return select(ids);
  };
}
