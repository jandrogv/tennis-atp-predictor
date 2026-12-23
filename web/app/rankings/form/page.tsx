import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { FormRankingsBoard } from "@/components/rankings/FormRankingsBoard";
import { getSeasonForm } from "@/lib/data/loaders";
import { createPageMetadata, staticPageSeo } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata(staticPageSeo["/rankings/form"]);

export default async function FormRankingsPage() {
  const form = await getSeasonForm();
  return (
    <div className="space-y-6">
      <PageHeader title="Form rankings"
        description="Compare wins over the same number of scored main-draw matches. Ties share a rank. The most recent result is on the left." />
      <FormRankingsBoard form={form} />
    </div>
  );
}
