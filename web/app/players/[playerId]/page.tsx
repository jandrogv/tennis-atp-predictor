import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { PlayerProfileView } from "@/components/players/PlayerProfileView";
import {
  getAtpRankings,
  getInitialAtpRankingSnapshot,
  getMatchCards,
  getPlayerEloHistory,
  getPlayerProfiles,
  getPlayerRankings,
  getPlayerRecentMatches,
  getPlayerSurfaceSummary,
  getPlayerSurfaceEloHistory
} from "@/lib/data/loaders";
import { lastPublishedRanking } from "@/lib/data/ranking-snapshot";
import { getPlayerProfilePath, isProfilePlayer, normalizePlayerId, resolvePlayerProfile } from "@/lib/routes";
import { createPageMetadata, createUnavailableMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ playerId: string }> }): Promise<Metadata> {
  const resolvedParams = await params;
  const playerId = normalizePlayerId(resolvedParams.playerId);
  const profiles = await getPlayerProfiles();
  const profile = resolvePlayerProfile(profiles, playerId);
  if (!profile?.player_name) {
    return createUnavailableMetadata();
  }

  return createPageMetadata({
    title: `${profile.player_name} — ATP Ranking, Elo & Recent Form`,
    description: `View ${profile.player_name}'s ATP ranking, Elo rating, recent form, surface performance and match history on ATP Insight.`,
    path: getPlayerProfilePath(profile.player_id)
  });
}
export default async function PlayerProfilePage({ params }: { params: Promise<{ playerId: string }> }) {
  const resolvedParams = await params;
  const playerId = normalizePlayerId(resolvedParams.playerId);
  const [profiles, rankings, matchCards, eloHistory, surfaceEloHistory, recentMatches, surfaceSummary] = await Promise.all([
    getPlayerProfiles(),
    getPlayerRankings(),
    getMatchCards(),
    getPlayerEloHistory(playerId),
    getPlayerSurfaceEloHistory(playerId),
    getPlayerRecentMatches(playerId),
    getPlayerSurfaceSummary(playerId)
  ]);
  const profile = resolvePlayerProfile(profiles, playerId);
  if (!profile) {
    if (!/^\d+$/.test(playerId) || profiles.some(player => isProfilePlayer(player, playerId))) notFound();
    const [weeks, atp] = await Promise.all([getInitialAtpRankingSnapshot(), getAtpRankings()]);
    const last = lastPublishedRanking(playerId, atp, weeks.weekSizes);
    if (!last) notFound();
    return (
      <section className="atp-panel p-6">
        <PageHeader title={last.player_name}
          description="This player appears in the weekly ATP rankings. A full profile is unavailable in this release." />
        <Link prefetch={false} className="atp-table-link inline-flex min-h-11 items-center text-sm font-semibold"
          href={{ pathname: "/rankings/atp", query: { date: last.ranking_date, q: playerId } }}>
          View last listed ATP ranking · {last.ranking_date}
        </Link>
      </section>
    );
  }
  if (normalizePlayerId(profile.player_id) !== playerId) {
    redirect(getPlayerProfilePath(profile.player_id));
  }
  const ranking = rankings.find((player) => normalizePlayerId(player.player_id) === playerId);
  const opponents = new Set(recentMatches.map(match => normalizePlayerId(match.opponent_id)));
  const playerNameById: Record<string, string> = {};
  for (const collection of [profiles, rankings]) {
    for (const player of collection) {
      const id = normalizePlayerId(player.player_id);
      if (opponents.has(id) && player.player_name) playerNameById[id] = player.player_name;
    }
  }
  const relatedMatches = matchCards.filter(
    (match) => isProfilePlayer(profile, match.player_1_id) || isProfilePlayer(profile, match.player_2_id)
  );

  return (
    <div>
      <PlayerProfileView
        profile={profile}
        ranking={ranking}
        relatedMatches={relatedMatches}
        eloHistory={eloHistory}
        surfaceEloHistory={surfaceEloHistory}
        recentMatches={recentMatches}
        surfaceSummary={surfaceSummary}
        playerNameById={playerNameById}
      />
    </div>
  );
}
