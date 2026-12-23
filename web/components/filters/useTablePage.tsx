import { useQueryValue } from "@/components/filters/useQueryValue";

const size = 50;

export function useTablePage<T>(rows: T[], tableId = "ranking-table", label = "Ranking pages") {
  const [value, setValue] = useQueryValue<string>("page", "1");
  const count = Math.ceil(rows.length / size);
  const page = Math.max(1, Math.min(Number.parseInt(value, 10) || 1, count));
  const start = (page - 1) * size;
  const items = rows.slice(start, start + size);

  function changePage(next: number) {
    setValue(String(next));
    document.getElementById(tableId)?.focus({ preventScroll: true });
    document.getElementById(tableId)?.scrollIntoView({ block: "start" });
  }

  const controls = count > 1 && (
    <nav aria-label={label} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
      <button className="min-h-11 rounded-lg border bg-white px-3 font-semibold disabled:opacity-50"
        disabled={page === 1} onClick={() => changePage(page - 1)}>Previous</button>
      <label>Page <select value={page} className="min-h-11 rounded-md border bg-white px-2"
        onChange={event => changePage(Number(event.target.value))}>
        {Array.from({ length: count }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
      </select> of {count}</label>
      <button className="min-h-11 rounded-lg border bg-white px-3 font-semibold disabled:opacity-50"
        disabled={page === count} onClick={() => changePage(page + 1)}>Next</button>
    </nav>
  );

  return { items, controls, range: count > 1 ? `${start + 1}–${start + items.length} of ${rows.length}` : rows.length };
}
