import { packRows } from "@/lib/data/columns";
import { createPageMetadata, staticPageSeo } from "@/lib/seo";
import type { Metadata } from "next";
import { MetricCard } from "@/components/cards/MetricCard";
import { PlayerComparator } from "@/components/compare/PlayerComparator";
import { PageHeader } from "@/components/layout/PageHeader";
import { getActiveComparePlayers, getSeasonForm } from "@/lib/data/loaders";
import { formatNumber } from "@/lib/formatters";

export const metadata: Metadata = createPageMetadata(staticPageSeo["/compare"]);

export default async function ComparePage() {
  const [players, form] = await Promise.all([getActiveComparePlayers(), getSeasonForm()]);
  const recent = Object.fromEntries(form.players.filter(player => player.active && player.history.Overall.results)
    .map(player => {
      const { results, gaps, start } = player.history.Overall;
      return [player.id, { results: results.slice(0, 5), skipped: gaps.filter(position => position < 5).length, start }];
    }));
  const rankedPlayers = players.filter((player) => player.atp_rank).length;
  const playersWithElo = players.filter((player) => player.elo).length;

  return (
    <div>
      <PageHeader
        title="Compare active players"
      />
      <section className="atp-summary atp-summary-three">
        <MetricCard label="Selectable players" value={formatNumber(players.length)} detail="Active profiles available" />
        <MetricCard label="With ATP rank" value={formatNumber(rankedPlayers)} detail="Current ranking signal" />
        <MetricCard label="With Elo" value={formatNumber(playersWithElo)} detail="Custom rating available" />
      </section>
      <PlayerComparator data={packRows(players)} recent={recent} season={form.season} />
    </div>
  );
}
