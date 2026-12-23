"use client";

import { EloChart, EloRangeControls } from "@/components/charts/EloChart";
import { useQueryValue } from "@/components/filters/useQueryValue";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { EloRange, EloSeries } from "@/lib/players/elo-series";

export function EloEvolutionCharts({ overall, surfaces }: {
  overall: EloSeries[];
  surfaces: EloSeries[];
}) {
  const [range, setRange] = useQueryValue<EloRange>("range", "all", ["all", "30", "10"]);

  return (
    <section className="space-y-4">
      <EloRangeControls value={range} onChange={setRange} />
      <div className="grid gap-6 xl:grid-cols-2">
        {[
          { title: "Overall Elo evolution", series: overall },
          { title: "Surface Elo evolution", series: surfaces }
        ].map(({ title, series }) => (
          <Card key={title} className="min-w-0 overflow-hidden">
            <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
            <CardContent>
              <EloChart key={range} series={series} range={range} title={title} />
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
