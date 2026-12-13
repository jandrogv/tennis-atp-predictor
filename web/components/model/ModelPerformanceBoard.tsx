import Link from "next/link";
import { TriangleAlert } from "lucide-react";

import { EmptyState } from "@/components/EmptyState";
import { ModelHeader, modelName } from "./ModelHeader";
import type {
  ConfusionMatrixCell,
  ModelBaseline,
  ModelDiagnostics,
  ModelMetric,
  ModelSummary,
  ProbabilityBin
} from "@/lib/data/types";
import { formatNumber, formatPercent, toNumber } from "@/lib/formatters";

const primaryMetrics = [
  { key: "roc_auc", label: "ROC AUC", detail: "How well scores separate winners from losers." },
  { key: "accuracy", label: "Accuracy", detail: "Share of matches where the model picked the winner." },
  { key: "precision", label: "Precision", detail: "Share of positive predictions that were correct." },
  { key: "recall", label: "Recall", detail: "Share of actual positives the model identified." },
  { key: "f1", label: "F1", detail: "Harmonic mean of precision and recall." }
] as const;

type PrimaryMetricKey = (typeof primaryMetrics)[number]["key"];

function getCalibrationLabel(model: string | null | undefined) {
  if (!model) return "Calibration status unavailable";
  const lower = model.toLowerCase();
  if (lower.includes("calibrated_sigmoid")) return "Sigmoid calibrated probabilities";
  if (lower.includes("calibrated")) return "Calibrated probabilities";
  return "Raw model probabilities";
}

export function ModelPerformanceBoard({
  summary,
  metrics,
  baseline,
  confusionMatrix,
  probabilityBins,
  diagnostics
}: {
  summary: ModelSummary | null;
  metrics: ModelMetric[];
  baseline: ModelBaseline[];
  confusionMatrix: ConfusionMatrixCell[];
  probabilityBins: ProbabilityBin[];
  diagnostics: ModelDiagnostics | null;
}) {
  const header = (
    <ModelHeader title="Model performance" related={<Link href="/feature-importance">Feature importance</Link>}>
      Compare historical results with a baseline that picks the higher-ranked player.
    </ModelHeader>
  );

  if (!summary && metrics.length === 0) {
    return <>{header}<EmptyState title="Model data unavailable" description="Published model data is not available for this release." /></>;
  }

  const baselineRow = baseline[0] ?? null;
  const selectedModel = summary?.selected_model ?? diagnostics?.selected_model ?? baselineRow?.selected_model ?? metrics[0]?.model ?? "";
  const includesPostMatchElo = [summary?.top_1_feature, summary?.top_2_feature, summary?.top_3_feature].some(
    (feature) => feature === "ELO_DIFF" || feature === "ELO_SURFACE_DIFF"
  );

  const current = metrics.find((row) => row.model === selectedModel);

  return (
    <div className="mx-auto max-w-6xl pb-8">
      {header}
      {includesPostMatchElo && (
        <aside role="note" className="mb-6 sm:mb-9 flex items-start gap-3 text-sm leading-6 text-slate-700">
          <TriangleAlert className="mt-1 size-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p className="max-w-4xl">
            <strong className="font-semibold text-slate-950">Legacy evaluation — experimental results. </strong>
            The Elo inputs include the match result. The same matches were used to select and score the model.
            Both can inflate these scores. An independent pre-match evaluation is still pending.
          </p>
        </aside>
      )}

      <section aria-label="Historical evaluation metrics" className="border-y border-slate-900/20 py-6 sm:py-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-950">{modelName(selectedModel)}</h2>
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
            <span>{formatNumber(summary?.n_train_rows ?? current?.n_train)} training rows</span>
            <span>{formatNumber(summary?.n_test_rows ?? current?.n_test)} test rows</span>
            <span>{formatNumber(summary?.n_features)} features</span>
          </p>
        </div>
        <dl className="mt-7 grid grid-cols-6 gap-y-6 md:grid-cols-5 md:gap-x-5">
          {primaryMetrics.map(({ key, label, detail }, index) => (
            <div key={key} className={index < 2 ? "col-span-3 md:col-span-1" : "col-span-2 md:col-span-1"}>
              <dt className="text-sm font-medium text-slate-600">{label}</dt>
              <dd className="mt-1">
                <span className={`text-[clamp(1.45rem,4vw,3.2rem)] font-semibold leading-tight tracking-[-0.055em] ${index === 0 ? "text-lime-800" : "text-slate-950"}`}>
                  {formatPercent(getPrimaryMetricValue(summary, metrics, selectedModel, key))}
                </span>
                <span className="mt-2 block max-w-[24ch] pr-2 text-xs leading-5 text-slate-600 max-md:sr-only">{detail}</span>
              </dd>
            </div>
          ))}
        </dl>
        <details className="mt-4 text-sm md:hidden">
          <summary className="cursor-pointer py-3 font-semibold">How to read the scores</summary>
          {primaryMetrics.map(({ label, detail }) => <p key={label} className="mb-2"><strong>{label}. </strong>{detail}</p>)}
        </details>
      </section>

      <div className="grid gap-12 py-10 lg:grid-cols-[1.15fr_1fr] lg:gap-20 lg:py-14">
        <BaselineComparison baseline={baselineRow} diagnostics={diagnostics} selectedModel={selectedModel} />
        <ConfusionMatrixView cells={confusionMatrix} />
      </div>
      <Calibration bins={probabilityBins} />
      <Candidates metrics={metrics} selectedModel={selectedModel} />
      <section className="grid gap-4 border-t border-slate-900/20 pt-8 md:grid-cols-[1fr_2fr]">
        <h2 className="text-2xl font-semibold tracking-tight">Evaluation method</h2>
        <div className="space-y-3 leading-7 text-slate-600">
          <p>Training, evaluation and prediction run offline. The later matches in the evaluation sample were used
            for both model selection and reporting. The scores describe that sample only.</p>
          <p>{getCalibrationLabel(selectedModel)} are used for {modelName(selectedModel)}.
            Accuracy describes the final pick. ROC AUC measures ranking across thresholds.
            Calibration shows how closely probabilities match observed frequencies.</p>
          <Link className="inline-block py-2 font-semibold text-slate-950 underline decoration-lime-500 underline-offset-4" href="/about-project#pipeline">How the data is prepared</Link>
        </div>
      </section>
    </div>
  );
}

function getPrimaryMetricValue(
  summary: ModelSummary | null,
  metrics: ModelMetric[],
  selectedModel: string,
  key: PrimaryMetricKey
) {
  const summaryValue = toNumber(summary?.[key]);
  if (summaryValue !== null) return summaryValue;
  const selectedMetric = metrics.find((metric) => metric.model === selectedModel) ?? metrics[0];
  return toNumber(selectedMetric?.[key]);
}

function BaselineComparison({
  baseline,
  diagnostics,
  selectedModel
}: {
  baseline: ModelBaseline | null;
  diagnostics: ModelDiagnostics | null;
  selectedModel: string;
}) {
  if (!baseline && !diagnostics) {
    return <EmptyState title="Baseline comparison unavailable" description="This run did not publish baseline metrics." />;
  }

  const baselineName = baseline?.baseline_name ?? "Higher ATP ranked player";
  const modelAccuracy = diagnostics?.accuracy ?? baseline?.model_accuracy;
  const modelRocAuc = diagnostics?.roc_auc ?? baseline?.model_roc_auc;
  const baselineAccuracy = diagnostics?.baseline_accuracy ?? baseline?.accuracy;
  const baselineRocAuc = diagnostics?.baseline_roc_auc ?? baseline?.roc_auc;
  const accuracyLift = diagnostics?.accuracy_lift ?? baseline?.accuracy_lift;
  const rocAucLift = diagnostics?.roc_auc_lift ?? baseline?.roc_auc_lift;
  const rows = diagnostics?.n_test_rows ?? baseline?.n_test_rows;

  const comparisons = [
    { label: "Accuracy", model: modelAccuracy, reference: baselineAccuracy, difference: accuracyLift },
    { label: "ROC AUC", model: modelRocAuc, reference: baselineRocAuc, difference: rocAucLift }
  ];

  return (
    <section>
      <h2 className="text-2xl font-semibold tracking-tight">Model vs. ATP ranking</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        The gaps below are in percentage points and apply only to these {formatNumber(rows)} test rows.
      </p>
      {comparisons.map(({ label, model, reference, difference }) => {
        const lift = toNumber(difference);
        return (
          <div className="mt-6" key={label}>
            <h3 className="flex justify-between gap-2 font-semibold">
              {label}
              <span className="text-sm tabular-nums">{lift === null ? "n/a" : `${lift > 0 ? "+" : ""}${(lift * 100).toFixed(1)} pp`}</span>
            </h3>
            <dl className="mt-2 space-y-2 text-sm">
              {[model, reference].map((value, i) => (
                <div key={i} className="grid grid-cols-[minmax(0,40%)_1fr_auto] items-center gap-3">
                  <dt className="text-slate-600">{i ? baselineName : modelName(selectedModel)}</dt>
                  <dd className="col-span-2 flex items-center gap-3 font-semibold tabular-nums">
                    <Bar value={value} accent={!i} />
                    <span className="w-14 text-right">{formatPercent(value)}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        );
      })}
      {(baseline?.notes || diagnostics?.notes) && (
        <details className="mt-3 text-sm text-slate-600">
          <summary className="cursor-pointer py-3 font-medium">Ranking rule and exclusions</summary>
          <p className="leading-6">{baseline?.notes || diagnostics?.notes}</p>
        </details>
      )}
    </section>
  );
}

function Bar({ value, accent }: { value?: string; accent: boolean }) {
  const width = Math.min(100, Math.max(0, (toNumber(value) ?? 0) * 100));
  return (
    <span aria-hidden="true" className="block h-2 flex-1 bg-slate-900/[0.07]">
      <span className={`block h-full ${accent ? "bg-lime-500" : "bg-slate-700"}`} style={{ width: `${width}%` }} />
    </span>
  );
}

function ConfusionMatrixView({ cells }: { cells: ConfusionMatrixCell[] }) {
  return (
    <section>
      <h2 className="text-2xl font-semibold tracking-tight">Confusion matrix</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">Rows show actual outcomes. The shaded diagonal marks correct predictions.</p>
      {!cells.length ? <EmptyState title="Confusion matrix unavailable" description="No confusion matrix rows were published." /> : (
        <table className="mt-5 w-full table-fixed text-center text-xs sm:text-sm">
          <thead className="text-slate-600">
            <tr><td /><th scope="col" className="pb-3 font-medium">Predicted 0</th><th scope="col" className="pb-3 font-medium">Predicted 1</th></tr>
          </thead>
          <tbody>
            {["0", "1"].map((actual) => (
              <tr key={actual} className="border-t border-slate-900/10">
                <th scope="row" className="text-left font-medium text-slate-600">Actual {actual}</th>
                {["0", "1"].map((predicted) => {
                  const value = cells.find((cell) => String(cell.actual_class) === actual && String(cell.predicted_class) === predicted);
                  const correct = actual === predicted;
                  return (
                    <td key={predicted} className={`py-5 ${correct ? "bg-lime-300/30" : ""}`}>
                      <span className="block text-3xl font-semibold tracking-tight">{formatNumber(value?.count)}</span>
                      <span className="text-xs text-slate-600">{correct ? "True" : "False"} {predicted === "1" ? "positive" : "negative"}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function Calibration({ bins }: { bins: ProbabilityBin[] }) {
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const points = bins.flatMap((bin) => {
    const x = toNumber(bin.mean_probability);
    const y = toNumber(bin.actual_positive_rate);
    if (x === null || y === null || x < 0 || y < 0 || x > 1 || y > 1) return [];
    return [{ x: 48 + 400 * x, y: 272 - 252 * y, bin }];
  }).sort((a, b) => a.x - b.x);

  return (
    <section className="border-y border-slate-900/20 py-10 lg:py-14">
      <h2 className="text-2xl font-semibold tracking-tight">Probability calibration</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
        When the model assigns a 70% chance, how often does the outcome occur?
        Each point compares the average prediction in a range with the observed positive rate.
      </p>
      {!bins.length ? <EmptyState title="Probability bins unavailable" description="No probability distribution rows were published." /> : (
        <div className="mt-7 grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
          {points.length > 0 && (
            <figure className="mx-auto w-full max-w-xl">
              <figcaption className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-600">
                <span>Observed rate ↑</span>
                <span className="flex items-center gap-2"><span className="w-6 border-t border-dashed border-slate-500" /> Perfect calibration</span>
              </figcaption>
              <svg role="img" aria-label="Observed rates against predicted probabilities. Values are listed in the calibration table." viewBox="0 0 476 306" className="w-full">
                {ticks.map(tick => (
                  <g key={tick} fontSize="14" fill="#475569">
                    <path d={`M48 ${272 - tick * 252}h400 M${48 + tick * 400} 20v252`} stroke="#0f172a" strokeOpacity=".12" />
                    <text x="40" y={277 - tick * 252} textAnchor="end">{tick * 100}%</text>
                    <text x={48 + tick * 400} y="298" textAnchor="middle">{tick * 100}%</text>
                  </g>
                ))}
                <path d="M48 272L448 20" fill="none" stroke="#64748b" strokeWidth="1.5" strokeDasharray="5 5" />
                <polyline points={points.map(p => `${p.x},${p.y}`).join(" ")} fill="none" stroke="#0f172a" strokeWidth="2" />
                {points.map(({ x, y, bin }) => (
                  <circle key={bin.probability_bin} cx={x} cy={y} r="5" fill="#bef264" stroke="#0f172a" strokeWidth="2">
                    <title>{`${formatPercent(bin.mean_probability)} predicted, ${formatPercent(bin.actual_positive_rate)} observed`}</title>
                  </circle>
                ))}
              </svg>
              <p className="mt-2 text-right text-xs font-medium text-slate-600">Predicted probability →</p>
            </figure>
          )}
          <div className="overflow-x-auto" role="region" aria-label="Calibration by probability range" tabIndex={0}>
            <table className="w-full whitespace-nowrap text-right text-xs tabular-nums sm:text-sm">
              <thead className="text-slate-600">
                <tr>{["Range", "Rows", "Predicted", "Observed", "Accuracy"].map(label => (
                  <th scope="col" key={label} className="pb-3 pl-3 font-medium first:pl-0 first:text-left">{label}</th>
                ))}</tr>
              </thead>
              <tbody>
                {bins.map(bin => (
                  <tr key={bin.probability_bin} className="border-t border-slate-900/10 hover:bg-lime-100/40">
                    <th scope="row" className="py-2 text-left text-xs font-normal tracking-normal text-slate-600 sm:text-sm">{bin.probability_bin}</th>
                    <td>{formatNumber(bin.rows)}</td>
                    <td>{formatPercent(bin.mean_probability)}</td>
                    <td className="font-semibold">{formatPercent(bin.actual_positive_rate)}</td>
                    <td>{formatPercent(bin.accuracy)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

function Candidates({ metrics, selectedModel }: { metrics: ModelMetric[]; selectedModel: string }) {
  return (
    <section className="py-10 lg:py-14">
      <h2 className="text-2xl font-semibold tracking-tight">Candidate models</h2>
      <p className="mt-2 text-sm text-slate-600">All candidates were evaluated on the same historical sample.</p>
      {!metrics.length ? <EmptyState title="Model comparison unavailable" description="No candidate model metrics were published for this run." /> : (
        <div className="mt-6 overflow-x-auto" role="region" aria-label="Candidate metrics" tabIndex={0}>
          <table className="w-full text-right text-sm tabular-nums">
            <thead className="text-slate-600">
              <tr>
                {["Model", ...primaryMetrics.map(item => item.label), "Train", "Test"].map(label => (
                  <th scope="col" className="whitespace-nowrap pb-3 pl-6 font-medium first:pl-0 first:text-left" key={label}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {metrics.map(row => (
                <tr key={row.model} className="border-t border-slate-900/10">
                  <th scope="row" className="min-w-36 py-5 text-left text-sm font-semibold normal-case tracking-normal text-slate-950">
                    {modelName(row.model)}
                    {row.model === selectedModel && <span className="block text-xs text-lime-800">Selected</span>}
                  </th>
                  {primaryMetrics.map(({ key }) => (
                    <td className="pl-6" key={key}>
                      {formatPercent(row[key])}
                      {(key === "accuracy" || key === "roc_auc") && (
                        <div className="mt-1 flex min-w-20"><Bar value={row[key]} accent={row.model === selectedModel} /></div>
                      )}
                    </td>
                  ))}
                  <td className="pl-6">{formatNumber(row.n_train)}</td>
                  <td className="pl-6">{formatNumber(row.n_test)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
