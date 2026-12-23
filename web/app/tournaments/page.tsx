import { createPageMetadata, staticPageSeo } from "@/lib/seo";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { Archive } from "lucide-react";
import { cache } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { TournamentsBoard } from "@/components/tournaments/TournamentsBoard";
import { getTournamentDetails } from "@/lib/data/loaders";
import { resolveTournamentYear } from "@/lib/tournaments/tournament-presentation";

const getCurrentDate = cache(() => new Date().toISOString().slice(0, 10));

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ year?: string | string[] }> }): Promise<Metadata> {
  await connection();
  const { year: requestedYear } = await searchParams;
  const year = resolveTournamentYear((Array.isArray(requestedYear) ? requestedYear[0] : requestedYear) ?? null, getCurrentDate());
  const definition = staticPageSeo["/tournaments"];

  return createPageMetadata({
    ...definition,
    title: year !== "all" ? `ATP Tournaments ${year}` : definition.title,
    description: year !== "all"
      ? `Browse the ${year} ATP tournament calendar, surfaces, draws, results, winners and available match coverage.`
      : definition.description
  });
}
export default async function TournamentsPage() {
  await connection();
  const currentDate = getCurrentDate();
  const tournaments = await getTournamentDetails();

  return (
    <div className="space-y-7">
      <PageHeader
        title="ATP tournaments"
        actions={<Link href="/tournaments/archive"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-950/10 bg-white/70 px-4 text-sm font-semibold shadow-sm hover:border-lime-400">
          <Archive size={16} aria-hidden /> Edition archive
        </Link>}
      />
      <TournamentsBoard tournaments={tournaments} currentDate={currentDate} />
    </div>
  );
}
