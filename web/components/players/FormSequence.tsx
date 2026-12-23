export function FormSequence({ results }: { results: string }) {
  const recent = results.slice(0, 5);
  return (
    <span className="inline-flex items-center gap-1">
      <span className="sr-only">Most recent first. {recent.split("").map(result => result === "W" ? "Win" : "Loss").join(", ")}</span>
      {recent.split("").map((result, index) => (
        <span key={index} aria-hidden="true"
          className={`inline-grid h-6 w-6 place-items-center rounded-md text-xs font-bold ${result === "W" ? "bg-lime-100 text-lime-950" : "bg-slate-100 text-slate-700"}`}>
          {result}
        </span>
      ))}
    </span>
  );
}
