import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TournamentMatchStatisticsDetail } from "@/components/tournaments/TournamentMatchStatisticsDetail";
import { getCurrentMatchStatisticsById, getTournamentDetails } from "@/lib/data/loaders";
import { getTournamentMatchDetailPath } from "@/lib/routes";
import { createPageMetadata, createUnavailableMetadata } from "@/lib/seo";

export async function generateMetadata({
  params
}: {
  params: Promise<{ tournamentId: string; matchId: string }>;
}): Promise<Metadata> {
  const resolvedParams = await params;
  const [tournaments, match] = await Promise.all([
    getTournamentDetails(),
    getCurrentMatchStatisticsById(resolvedParams.matchId).catch(() => undefined)
  ]);
  const tournament = tournaments.find(
    (row) => row.tournament_slug === resolvedParams.tournamentId || row.tournament_id === resolvedParams.tournamentId
  );
  const playerOne = match?.players.player1.name;
  const playerTwo = match?.players.player2.name;
  if (
    !tournament?.tournament_slug ||
    !match ||
    match.status !== "completed" ||
    match.year !== Number(tournament.year) ||
    match.tournament.id !== tournament.tournament_id ||
    match.tournament.slug !== tournament.tournament_slug ||
    !playerOne ||
    !playerTwo
  ) {
    return createUnavailableMetadata();
  }

  return createPageMetadata({
    title: `${playerOne} vs ${playerTwo} — Match Statistics`,
    description: `Compare official match statistics, pre-match Elo, ranking, head-to-head and model signals for ${playerOne} vs ${playerTwo}.`,
    path: getTournamentMatchDetailPath(tournament.tournament_slug, match.matchId)
  });
}
export default async function TournamentMatchStatisticsPage({
  params
}: {
  params: Promise<{ tournamentId: string; matchId: string }>;
}) {
  const resolvedParams = await params;
  const tournaments = await getTournamentDetails();
  const tournament = tournaments.find(
    (row) => row.tournament_slug === resolvedParams.tournamentId || row.tournament_id === resolvedParams.tournamentId
  );
  if (!tournament) notFound();

  // Project one match from the same server-side index used by metadata.
  const record = await getCurrentMatchStatisticsById(resolvedParams.matchId).catch(() => null);

  return (
    <TournamentMatchStatisticsDetail
      tournamentId={tournament.tournament_slug}
      tournamentName={tournament.tournament_name}
      loadFailed={record === null}
      record={record?.tournament.slug === tournament.tournament_slug &&
        record.tournament.id === tournament.tournament_id && record.year === Number(tournament.year) ? record : undefined}
    />
  );
}
