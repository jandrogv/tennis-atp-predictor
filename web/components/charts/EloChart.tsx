"use client";

import { useEffect, useRef, useState } from "react";
import { ZoomableChartFrame } from "@/components/charts/ChartZoom";
import { EmptyState } from "@/components/EmptyState";
import { RankingTypeTabs } from "@/components/rankings/RankingControls";
import { eloWindow, type EloRange, type EloSeries } from "@/lib/players/elo-series";
import { formatNumber } from "@/lib/formatters";

export function EloRangeControls({ value, onChange }: { value: EloRange; onChange: (range: EloRange) => void }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h3 className="text-lg font-semibold tracking-tight text-slate-950">Elo evolution</h3>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
          Each line ends at its latest published rating. Longer histories are sampled at up to 180 readings.
          The spacing between readings varies by player and surface.
        </p>
      </div>
      <div className="shrink-0 space-y-1" role="group" aria-label="Elo history range">
        <p className="atp-filter-label">Published readings</p>
        <RankingTypeTabs value={value} onChange={onChange} options={[
          { value: "all", label: "Full history" }, { value: "30", label: "Last 30" }, { value: "10", label: "Last 10" }
        ]} />
      </div>
    </div>
  );
}

export function EloChart({ series, range, title }: { series: EloSeries[]; range: EloRange; title: string }) {
  const lines = eloWindow(series, range);
  const missing = series.filter(line => !line.points.length);
  if (!lines.length) return <EmptyState title={`No published history for ${title.toLowerCase()}.`} />;
  const description = "Steps count saved ratings back from the latest reading. Changes, highs and lows cover the selected range.";
  return (
    <>
      <ZoomableChartFrame title={title} description={description}
        expandedContent={<MultiLineChart lines={lines} expanded />}>
        <MultiLineChart lines={lines} />
      </ZoomableChartFrame>
      {missing.length > 0 && <p className="mt-2 text-sm text-slate-600">
        No published history for {missing.map(item => item.label).join(", ")}.
      </p>}
    </>
  );
}

const patterns = ["none", "8 4", "2 4", "10 4 2 4"];

function MultiLineChart({ lines, expanded = false }: {
  lines: ReturnType<typeof eloWindow>;
  expanded?: boolean;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(expanded ? 1040 : 640);
  const [showTable, setShowTable] = useState(false);
  const [offset, setOffset] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const steps = Math.max(...lines.map(line => line.points.length)) - 1;
  const back = Math.min(steps, hover ?? offset);
  const high = Math.max(...lines.map(line => line.peak));
  const low = Math.min(...lines.map(line => line.low));
  const margin = Math.max(20, (high - low) * 0.08);
  const top = 24;
  const bottom = expanded && width > 480 ? 375 : 202;
  const left = 44;
  const right = width - 12;
  const x = (ago: number) => right - (ago / (steps || 1)) * (right - left);
  const y = (rating: number) => top + (high + margin - rating) * (bottom - top) / (high - low + margin * 2);
  const atCursor = lines.map(line => line.points[line.points.length - 1 - back]);
  const position = back === 0 ? "Latest" : `${back} reading${back === 1 ? "" : "s"} back`;

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(160, Math.round(entry.contentRect.width))));
    if (frame.current) observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-w-0">
      <div ref={frame} className="atp-chart-shell">
        <svg viewBox={`0 0 ${width} ${bottom + 30}`} height={bottom + 30} className="block w-full" role="img"
          aria-label="Elo by published reading, latest at right" onPointerLeave={() => setHover(null)}
          onPointerMove={event => {
            if (event.pointerType === "touch") return;
            const rect = event.currentTarget.getBoundingClientRect();
            const px = (event.clientX - rect.left) * width / rect.width;
            setHover(Math.round(steps * Math.max(0, Math.min(1, (right - px) / (right - left)))));
          }}>
          {[0, 0.5, 1].map(tick => {
            const row = top + tick * (bottom - top);
            return (
              <g key={tick}>
                <line x1={left} y1={row} x2={right} y2={row} stroke="#dce4e9" />
                <text x={left - 6} y={row + 4} textAnchor="end" className="fill-slate-600 text-[11px]">
                  {formatNumber(high + margin - tick * (high - low + margin * 2))}
                </text>
              </g>
            );
          })}
          <line x1={x(back)} y1={top - 8} x2={x(back)} y2={bottom} stroke="#64748b" strokeDasharray="3 3" />
          {lines.map((line, i) => {
            const last = line.points.length - 1;
            const point = atCursor[i];
            const path = line.points.map((p, index) =>
              `${index === 0 ? "M" : "L"} ${x(last - index).toFixed(2)} ${y(p).toFixed(2)}`
            ).join(" ");
            return (
              <g key={i}>
                <path d={path} fill="none" stroke={line.color} strokeDasharray={patterns[i]}
                  strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} />
                <circle cx={x(0)} cy={y(line.latest)} fill={line.color} r={3} />
                {point !== undefined && <circle cx={x(back)} cy={y(point)} r={5} fill={line.color} stroke="white" strokeWidth={2} />}
              </g>
            );
          })}
          {steps > 0 && <text x={left} y={bottom + 20} className="fill-slate-600 text-[11px]">{steps} back</text>}
          <text x={right} y={bottom + 20} textAnchor="end" className="fill-slate-600 text-[11px]">Latest</text>
        </svg>
      </div>
      {steps > 0 && (
        <label className="flex min-h-11 items-center gap-3 text-xs font-medium text-slate-700">
          <input type="range" min={0} max={steps} value={steps - back}
            aria-label="Inspect Elo readings"
            aria-valuetext={[position, ...lines.map((line, i) => `${line.label} ${formatNumber(atCursor[i], 1)}`)].join(", ")}
            onChange={event => { setHover(null); setOffset(steps - Number(event.target.value)); }}
            className="h-8 min-w-0 flex-1 cursor-pointer accent-slate-950" />
          <span className="min-w-[7rem] text-right tabular-nums">{position}</span>
        </label>
      )}
      <ul className="divide-y divide-slate-950/[0.07] text-xs text-slate-600">
        {lines.map((line, i) => (
          <li key={i} className="py-2">
            <div className="flex items-center justify-between gap-2 text-sm font-semibold text-slate-950">
              <span className="inline-flex items-center gap-2">
                <svg className="shrink-0" aria-hidden="true" width="24" height="8">
                  <path d="M0 4H24" stroke={line.color} strokeWidth={3} strokeDasharray={patterns[i]} />
                </svg>
                {line.label}
              </span>
              <span className="tabular-nums">{formatNumber(atCursor[i], 1)}</span>
            </div>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
              <span>{line.points.length} {line.points.length === 1 ? "reading" : "readings"}</span>
              <span>Low {formatNumber(line.low, 1)}</span>
              <span>High {formatNumber(line.peak, 1)}</span>
              <span>Net {line.change !== null && line.change > 0 ? "+" : ""}{formatNumber(line.change, 1)}</span>
            </div>
          </li>
        ))}
      </ul>
      <button type="button" aria-expanded={showTable} className="min-h-11 text-sm font-semibold underline underline-offset-4"
        onClick={() => setShowTable(!showTable)}>{showTable ? "Hide chart data" : "View chart data"}</button>
      {showTable && <div tabIndex={0} role="region" aria-label="Plotted data" className="max-h-64 overflow-auto">
        <table className="atp-table text-right">
          <caption className="py-2 text-left">Published ratings in the selected range. Zero is the latest reading.</caption>
          <thead><tr><th scope="col" className="text-left">Series</th><th scope="col">Steps back</th><th scope="col">Elo</th></tr></thead>
          <tbody>{lines.map((line, i) => line.points.map((point, index) => (
            <tr key={i + "-" + index}>
              <th scope="row" className="text-left">{line.label}</th><td>{line.points.length - index - 1}</td><td>{formatNumber(point, 2)}</td>
            </tr>
          )))}</tbody>
        </table>
      </div>}
    </div>
  );
}
