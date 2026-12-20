export const routes = [
  { href: "/predictions", label: "Predictions" },
  { href: "/compare", label: "Compare" },
  { href: "/players", label: "Players" },
  { href: "/rankings/elo", label: "Elo Rankings" },
  { href: "/rankings/atp", label: "ATP Rankings" },
  { href: "/tournaments", label: "Tournaments" },
  { href: "/model", label: "Model Performance" },
  { href: "/feature-importance", label: "Feature Importance" }
];

export function normalizePlayerId(playerId: string | number): string {
  return String(playerId).trim().replace(/\.0$/, "");
}

export function getPlayerProfilePath(playerId: string | number): string {
  return `/players/${encodeURIComponent(normalizePlayerId(playerId))}`;
}

type ProfileIdentity = { player_id: string; profile_aliases?: string };

export function isProfilePlayer(profile: ProfileIdentity, requested: string): boolean {
  const id = normalizePlayerId(requested);
  return Boolean(id && (normalizePlayerId(profile.player_id) === id || profile.profile_aliases?.split("|").includes(id)));
}

export function resolvePlayerProfile<T extends ProfileIdentity>(
  profiles: T[], requested: string
): T | undefined {
  const id = normalizePlayerId(requested);
  if (!id) return undefined;
  const direct = profiles.find(row => normalizePlayerId(row.player_id) === id);
  if (direct) return direct;
  const matches = profiles.filter(row => isProfilePlayer(row, id));
  return matches.length === 1 ? matches[0] : undefined;
}

export function getPredictionDetailPath(matchId: string | number): string {
  return `/predictions/${encodeURIComponent(String(matchId).trim())}`;
}

export function getTournamentDetailPath(tournamentId: string | number): string {
  return `/tournaments/${encodeURIComponent(String(tournamentId).trim())}`;
}

export function getTournamentMatchDetailPath(tournamentId: string | number, matchId: string | number): string {
  return `/tournaments/${encodeURIComponent(String(tournamentId).trim())}/matches/${encodeURIComponent(String(matchId).trim())}`;
}
