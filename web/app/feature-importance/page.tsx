import { createPageMetadata, staticPageSeo } from "@/lib/seo";
import type { Metadata } from "next";
import { FeatureImportanceBoard } from "@/components/model/FeatureImportanceBoard";
import { getFeatureImportance, getModelSummary } from "@/lib/data/loaders";

export const metadata: Metadata = createPageMetadata(staticPageSeo["/feature-importance"]);

export default async function FeatureImportancePage() {
  const [features, summary] = await Promise.all([getFeatureImportance(), getModelSummary()]);

  return (
    <FeatureImportanceBoard features={features} summary={summary} />
  );
}
