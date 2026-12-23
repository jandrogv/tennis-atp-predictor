import { packRows } from "@/lib/data/columns";
import { createPageMetadata, staticPageSeo } from "@/lib/seo";
import type { Metadata } from "next";
import { AtpRankingsBoard } from "@/components/rankings/AtpRankingsBoard";
import { PageHeader } from "@/components/layout/PageHeader";
import { getAtpRankings, getInitialAtpRankingSnapshot, getPlayerProfiles } from "@/lib/data/loaders";
import { rankingProfileIds } from "@/lib/routes";

export const metadata: Metadata = createPageMetadata(staticPageSeo["/rankings/atp"]);

export default async function AtpRankingsPage() {
  const [snapshot, rankings, profiles] = await Promise.all([
    getInitialAtpRankingSnapshot(), getAtpRankings(), getPlayerProfiles()
  ]);

  return (
    <div className="space-y-7">
      <PageHeader
        title="ATP official rankings"
      />
      <AtpRankingsBoard
        data={packRows(snapshot.rankings)}
        profileIds={rankingProfileIds(rankings, profiles)}
        weekSizes={snapshot.weekSizes}
        initialDate={snapshot.selectedDate}
      />
    </div>
  );
}
