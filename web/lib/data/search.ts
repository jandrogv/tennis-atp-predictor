/** Fold diacritics and punctuation for lookup only. Keep the published spelling for display. */
export function searchKey(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/['’]/g, "").replace(/[-\s]+/g, " ").trim();
}

export function directoryName(row: { player_id: string; player_name: string }) {
  return row.player_name.trim() || `Player ${row.player_id}`;
}
