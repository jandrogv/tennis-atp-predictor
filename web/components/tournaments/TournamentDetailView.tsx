import { TournamentResultsExplorer } from "@/components/tournaments/TournamentResultsExplorer";
import Link from "next/link";
import { getTournamentDetailPath } from "@/lib/routes";
import type { DrawRanks } from "@/lib/tournaments/draw-paths";
import { TournamentVisualHeader } from "@/components/tournaments/TournamentVisualHeader";
import { EmptyState } from "@/components/EmptyState";
import type { TournamentDetail, TournamentMatch } from "@/lib/data/types";

export function TournamentDetailView({
  tournament,
  matches,
  loadError,
  ranks,
  editions,
  retry
}: {
  tournament: TournamentDetail;
  matches: TournamentMatch[] | null;
  loadError?: string | null;
  ranks: DrawRanks | null;
  editions: TournamentDetail[];
  retry: () => void;
}) {
  return (
    <div className="space-y-6">
      <TournamentVisualHeader
        tournament={tournament}
        completedMatches={loadError ? tournament.completed_matches_count : matches?.length ?? tournament.completed_matches_count}
      />
      <nav className="flex flex-wrap items-center gap-2 text-sm" aria-label="Tournament editions">
        <Link className="atp-table-link mr-2 inline-flex min-h-11 items-center" href="/tournaments/archive">
          Edition archive
        </Link>
        {editions.length > 1 && editions.map(edition => {
          const current = edition.tournament_id === tournament.tournament_id;
          return (
            <Link key={edition.tournament_id} href={getTournamentDetailPath(edition.tournament_slug)} prefetch={false}
              title={edition.tournament_name} aria-current={current ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-lg border px-3 font-semibold ${current ? "bg-slate-950 text-white" : "bg-white/70 hover:border-lime-400"}`}>
              {edition.year}
            </Link>
          );
        })}
      </nav>
      <div id="tournament-results" className="scroll-mt-24">
        {matches === null ? (
          <div className="atp-panel px-6 py-12 text-center" role="status" aria-live="polite">
            <p className="text-sm font-semibold text-slate-900">Loading tournament results</p>
            <p className="mt-2 text-sm text-slate-500">The selected draw and match table are loaded only for this tournament.</p>
          </div>
        ) : loadError ? (
          <EmptyState title="Tournament results unavailable" description={loadError}
            action={<button type="button" className="min-h-11 rounded px-4 font-semibold underline" onClick={retry}>Retry</button>} />
        ) : (
          <TournamentResultsExplorer matches={matches} ranks={ranks} />
        )}
      </div>
    </div>
  );
}
