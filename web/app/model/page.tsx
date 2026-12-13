import { createPageMetadata, staticPageSeo } from "@/lib/seo";
import type { Metadata } from "next";
import { ModelPerformanceBoard } from "@/components/model/ModelPerformanceBoard";
import {
  getConfusionMatrix,
  getModelBaseline,
  getModelDiagnostics,
  getModelMetrics,
  getModelSummary,
  getProbabilityBins
} from "@/lib/data/loaders";

export const metadata: Metadata = createPageMetadata(staticPageSeo["/model"]);

export default async function ModelPage() {
  const [summary, metrics, baseline, confusionMatrix, probabilityBins, diagnostics] = await Promise.all([
    getModelSummary(),
    getModelMetrics(),
    getModelBaseline(),
    getConfusionMatrix(),
    getProbabilityBins(),
    getModelDiagnostics()
  ]);

  return (
    <ModelPerformanceBoard
      summary={summary}
      metrics={metrics}
      baseline={baseline}
      confusionMatrix={confusionMatrix}
      probabilityBins={probabilityBins}
      diagnostics={diagnostics}
    />
  );
}
