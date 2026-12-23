import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { EditionArchive } from "@/components/tournaments/EditionArchive";
import { getTournamentCatalog, getTournamentMatches } from "@/lib/data/loaders";
import { createPageMetadata, staticPageSeo } from "@/lib/seo";
import { editionArchive } from "@/lib/tournaments/result-facts";

export const metadata: Metadata = createPageMetadata(staticPageSeo["/tournaments/archive"]);

export default async function ArchivePage() {
  const [catalog, matches] = await Promise.all([getTournamentCatalog(), getTournamentMatches()]);
  const rows = editionArchive(catalog, matches);
  return (
    <div className="space-y-6">
      <PageHeader title="Edition archive"
        description="Explore published results by season, tournament or finalist. Coverage varies by season. An absent edition may be missing from this release."
        actions={<Link href="/tournaments" className="atp-table-link inline-flex min-h-11 items-center gap-2 text-sm">
          <ArrowLeft size={16} aria-hidden /> Season calendar
        </Link>} />
      <EditionArchive editions={rows} />
    </div>
  );
}
