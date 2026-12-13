import { createPageMetadata, staticPageSeo } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { MetricCard } from "@/components/cards/MetricCard";
import { PageHeader } from "@/components/layout/PageHeader";
import { PredictionsBoard } from "@/components/predictions/PredictionsBoard";
import { EmptyState } from "@/components/EmptyState";
import { getMatchCards, getSanityCheckerPredictions } from "@/lib/data/loaders";
import { formatNumber } from "@/lib/formatters";

export const metadata: Metadata = createPageMetadata(staticPageSeo["/predictions"]);

export default async function PredictionsPage() {
  const [matches, sanityChecks] = await Promise.all([getMatchCards(), getSanityCheckerPredictions()]);
  const tournaments = new Set(matches.map((match) => match.tournament_name).filter(Boolean)).size;
  const surfaces = new Set(matches.map((match) => match.surface).filter(Boolean)).size;

  return (
    <div>
      <PageHeader
        title="Upcoming ATP match probabilities"
      />
      {matches.length > 0 && <section className="atp-summary atp-summary-three">
        <MetricCard label="Predicted matches" value={formatNumber(matches.length)} detail="Upcoming fixtures in the current publication" />
        <MetricCard label="Tournaments" value={formatNumber(tournaments)} detail="Events represented in current predictions" />
        <MetricCard label="Surfaces" value={formatNumber(surfaces)} detail="Surface contexts available" />
      </section>}
      {matches.length ? (
        <PredictionsBoard matches={matches} sanityChecks={sanityChecks} />
      ) : (
        <div className="space-y-5 text-center">
          <EmptyState title="No upcoming predictions" description="There are no upcoming matches in this publication. Past predictions are hidden once their tournaments end." />
          <Link className="inline-flex min-h-11 items-center rounded-full bg-slate-950 px-5 text-sm font-semibold text-white" href="/tournaments">Explore tournament results</Link>
        </div>
      )}
    </div>
  );
}
