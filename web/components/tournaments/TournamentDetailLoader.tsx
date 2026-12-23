"use client";

import { useEffect, useState } from "react";
import { TournamentDetailView } from "@/components/tournaments/TournamentDetailView";
import { parseCsv } from "@/lib/data/csv-parser";
import type { TournamentDetail, TournamentMatch } from "@/lib/data/types";
import type { DrawRanks } from "@/lib/tournaments/draw-paths";
import { sameEdition } from "@/lib/tournaments/result-facts";

export function TournamentDetailLoader({ tournament, ranks, editions }: {
  tournament: TournamentDetail;
  ranks: DrawRanks | null;
  editions: TournamentDetail[];
}) {
  const [matches, setMatches] = useState<TournamentMatch[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setLoadError(null);
    setMatches(null);
    const controller = new AbortController();
    const partition = encodeURIComponent(tournament.tournament_slug);

    fetch(`/data/tournaments/${partition}.csv`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Tournament data returned ${response.status}`);
        return response.text();
      })
      .then((text) => {
        if (controller.signal.aborted) return;
        const rows = parseCsv(text) as TournamentMatch[];
        if (rows.length !== Number(tournament.completed_matches_count) || rows.some(row => !sameEdition(row, tournament))) {
          throw new Error("Tournament results do not match this edition.");
        }
        setMatches(rows);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setMatches([]);
        setLoadError("The results for this edition could not be verified. Please try again.");
      });

    return () => controller.abort();
  }, [tournament, attempt]);

  return <TournamentDetailView tournament={tournament} matches={matches} loadError={loadError}
    ranks={ranks} editions={editions} retry={() => setAttempt(value => value + 1)} />;
}
