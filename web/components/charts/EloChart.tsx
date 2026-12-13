"use client";

import { useEffect, useRef, useState } from "react";
import { formatNumber } from "@/lib/formatters";

type ChartPoint = { x: number; y: number };
type ChartSeries = { label: string; color: string; points: ChartPoint[] };

export function MultiLineChart({
  series,
  xLabel,
  yLabel,
  alignXOrigin = false,
  variant = "compact"
}: {
  series: ChartSeries[];
  xLabel: string;
  yLabel: string;
  alignXOrigin?: boolean;
  variant?: "compact" | "expanded";
}) {
  const allPoints = series.flatMap((item) => item.points);
  const xMin = alignXOrigin ? 1 : Math.min(...allPoints.map((point) => point.x));
  const xMax = Math.max(...allPoints.map((point) => point.x), xMin + 1);
  const yMinRaw = Math.min(...allPoints.map((point) => point.y));
  const yMaxRaw = Math.max(...allPoints.map((point) => point.y));
  const yPadding = Math.max(20, (yMaxRaw - yMinRaw) * 0.08);
  const yMin = yMinRaw - yPadding;
  const yMax = yMaxRaw + yPadding;
  const expanded = variant === "expanded";
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(expanded ? 1040 : 640);
  const [showTable, setShowTable] = useState(false);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(220, Math.round(entry.contentRect.width))));
    if (frame.current) observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);
  const height = expanded ? (width < 480 ? 320 : 440) : 260;
  const patterns = ["none", "8 4", "2 4", "10 4 2 4"];
  const padding = expanded
    ? { top: 28, right: 28, bottom: 52, left: 66 }
    : { top: 18, right: 18, bottom: 38, left: 50 };

  return (
    <div>
      <div ref={frame} className="atp-chart-shell">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="block h-auto w-full"
          role="img"
          aria-label={`${yLabel} by ${xLabel}`}
        >
          <line x1={padding.left} y1={height - padding.bottom} x2={width - padding.right} y2={height - padding.bottom} stroke="#cbd5e1" />
          <line x1={padding.left} y1={padding.top} x2={padding.left} y2={height - padding.bottom} stroke="#cbd5e1" />
          {[0, 0.5, 1].map((tick) => {
            const y = padding.top + tick * (height - padding.top - padding.bottom);
            const value = yMax - tick * (yMax - yMin);
            return (
              <g key={tick}>
                <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke="#e2e8f0" />
                <text x={padding.left - 10} y={y + 4} textAnchor="end" className="fill-slate-500 text-[11px]">
                  {formatNumber(value, 0)}
                </text>
              </g>
            );
          })}
          {series.map((item, index) => (
            <path
              key={item.label}
              d={pathForPoints(item.points, xMin, xMax, yMin, yMax, width, height, padding)}
              fill="none"
              stroke={item.color}
              strokeDasharray={patterns[index]}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.4}
            />
          ))}
          <text x={padding.left} y={height - 10} className="fill-slate-500 text-[11px]">
            {xLabel}
          </text>
          <text x={padding.left} y={14} className="fill-slate-500 text-[11px]">
            {yLabel}
          </text>
        </svg>
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">
        {series.map((item, index) => {
          const lastPoint = item.points[item.points.length - 1];
          return (
            <span key={item.label} className="inline-flex items-center gap-2">
              <svg aria-hidden="true" width="28" height="8"><path d="M0 4H28" stroke={item.color} strokeWidth={3} strokeDasharray={patterns[index]} /></svg>
              {item.label}: {formatNumber(lastPoint?.y, 1)}
            </span>
          );
        })}
      </div>
      <button type="button" aria-expanded={showTable} className="mt-1 min-h-11 text-sm font-semibold underline underline-offset-4"
        onClick={() => setShowTable(!showTable)}>{showTable ? "Hide chart data" : "View chart data"}</button>
      {showTable && <div tabIndex={0} role="region" aria-label="Plotted data" className="max-h-64 overflow-auto">
        <table className="atp-table">
          <caption className="py-2 text-left">Values plotted in the chart</caption>
          <thead><tr><th scope="col">Series</th><th scope="col">{xLabel}</th><th scope="col">{yLabel}</th></tr></thead>
          <tbody>{series.map(item => item.points.map((point, index) => (
            <tr key={item.label + "-" + index}>
              <th scope="row">{item.label}</th><td>{formatNumber(point.x, 2)}</td><td>{formatNumber(point.y, 2)}</td>
            </tr>
          )))}</tbody>
        </table>
      </div>}
    </div>
  );
}

function pathForPoints(
  points: ChartPoint[],
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  width: number,
  height: number,
  padding: { top: number; right: number; bottom: number; left: number }
): string {
  return points
    .map((point, index) => {
      const xRange = xMax - xMin || 1;
      const yRange = yMax - yMin || 1;
      const x = padding.left + ((point.x - xMin) / xRange) * (width - padding.left - padding.right);
      const y = height - padding.bottom - ((point.y - yMin) / yRange) * (height - padding.top - padding.bottom);
      return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");
}
