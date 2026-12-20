import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PlayerProfileView } from "@/components/players/PlayerProfileView";
import {
  getMatchCards,
  getPlayerEloHistory,
  getPlayerProfiles,
  getPlayerRankings,
  getPlayerRecentMatches,
  getPlayerSurfaceSummary,
  getPlayerSurfaceEloHistory
} from "@/lib/data/loaders";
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
    notFound();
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
