"use client";

import { useQueryValue } from "@/components/filters/useQueryValue";
import Link from "next/link";
import { useMemo } from "react";

import { EmptyState } from "@/components/EmptyState";
import { FilterMenu } from "@/components/filters";
import { TopNSelect, type TopNValue } from "@/components/rankings/RankingControls";
import { ModelHeader, modelName } from "./ModelHeader";
import type { FeatureImportance, ModelSummary } from "@/lib/data/types";
import { formatNumber, formatPercent, toNumber } from "@/lib/formatters";

type FeatureGroup = "all" | "elo" | "atp" | "h2h" | "form" | "stats" | "other";
type SpecificFeatureGroup = Exclude<FeatureGroup, "all">;

type LearningInsight = {
  group: string;
  feature: string;
  rank: string;
  importance: string;
  interpretation: string;
};

type SignalFamily = {
  group: SpecificFeatureGroup;
  label: string;
  count: number;
};

const featureGroups: Array<{ value: FeatureGroup; label: string }> = [
  { value: "all", label: "All groups" },
  { value: "elo", label: "Elo" },
  { value: "atp", label: "ATP" },
  { value: "h2h", label: "H2H" },
  { value: "form", label: "Form" },
  { value: "stats", label: "Stats" },
  { value: "other", label: "Other" }
];

const highlightedFeatures = new Set(["ELO_PRE_DIFF", "ELO_SURFACE_PRE_DIFF", "ATP_RANK_DIFF", "ATP_POINT_DIFF"]);

export function FeatureImportanceBoard({
  features,
  summary
}: {
  features: FeatureImportance[];
  summary: ModelSummary | null;
}) {
  const [group, setGroup] = useQueryValue<FeatureGroup>("group", "all", featureGroups.map(item => item.value));
  const [topN, setTopN] = useQueryValue<TopNValue>("rows", "25", ["10", "25", "50", "all"]);

  const sortedFeatures = useMemo(
    () => features.slice().sort((a, b) => (toNumber(a.rank) ?? 99999) - (toNumber(b.rank) ?? 99999)),
    [features]
  );

  const filteredFeatures = useMemo(() => {
    const grouped = group === "all" ? sortedFeatures : sortedFeatures.filter((feature) => classifyFeature(feature.feature) === group);
    const limit = topN === "all" ? grouped.length : Number(topN);
    return grouped.slice(0, limit);
  }, [group, sortedFeatures, topN]);

  const learningInsights = useMemo(() => buildLearningInsights(sortedFeatures), [sortedFeatures]);
  const signalFamilies = useMemo(() => buildSignalFamilies(sortedFeatures), [sortedFeatures]);
  const topFeature = sortedFeatures[0] ?? null;
  const selectedGroupLabel = featureGroups.find((option) => option.value === group)?.label ?? "All groups";
  const maxImportance = Math.max(...filteredFeatures.map(row => toNumber(row.importance) ?? 0), 0);
  const hasLegacyInputs = features.some(row => row.feature === "ELO_DIFF" || row.feature === "ELO_SURFACE_DIFF");

  return (
    <div className="mx-auto max-w-6xl pb-8">
      <ModelHeader title="Feature importance" related={<Link href="/model">Model performance</Link>}>
        {summary?.selected_model ? modelName(summary.selected_model) : "The model"} ranks inputs by their overall contribution.
        These weights cannot establish cause or explain a single match.
      </ModelHeader>

      {!topFeature ? (
        <EmptyState title="No feature importance found" description="No published feature ranking is available." />
      ) : (
        <>
          <div className="flex flex-col gap-5 border-y border-slate-900/20 py-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <p className="text-sm text-slate-600">Highest weight across {formatNumber(features.length)} features</p>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-4 text-xl font-semibold tracking-tight sm:text-2xl">
                <span className="[overflow-wrap:anywhere]">{topFeature.feature}</span>
                <span className="text-lime-800">{formatPercent(topFeature.importance, 3)}</span>
              </p>
            </div>
            <div className="grid gap-3 min-[365px]:grid-cols-[1.4fr_1fr] sm:flex sm:items-end">
              <div className="sm:w-52">
                <FilterMenu label="Feature group" value={group} options={featureGroups} onChange={setGroup} />
              </div>
              <TopNSelect value={topN} onChange={setTopN} />
            </div>
          </div>
          {hasLegacyInputs && (
            <p className="mt-4 text-sm leading-6 text-slate-700" role="note">
              <strong>Legacy inputs.</strong> The post-match Elo values include outcome information.
              They cannot be used to predict a match in advance.
            </p>
          )}

          <section className="pt-8">
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-2xl font-semibold tracking-tight">Feature ranking</h2>
              <p role="status" className="text-sm text-slate-600">
                Showing <strong>{filteredFeatures.length}</strong> features · {selectedGroupLabel}
              </p>
            </div>
            {filteredFeatures.length > 0 ? (
              <table className="w-full table-fixed text-left text-xs sm:text-sm">
                <caption className="caption-bottom pt-3 text-left text-xs leading-5 text-slate-600">
                  Bars are relative to the highest visible weight. Ranks refer to the full model.
                </caption>
                <thead className="text-slate-600">
                  <tr>
                    <th scope="col" className="w-10 pb-3 font-medium sm:w-20">Rank</th>
                    <th scope="col" className="pb-3 font-medium">Feature</th>
                    <th scope="col" className="hidden w-[15%] pb-3 font-medium sm:table-cell">Group</th>
                    <th scope="col" className="w-24 pb-3 text-right font-medium sm:w-[34%]">Importance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900/10 border-y border-slate-900/15">
                  {filteredFeatures.map(row => {
                    const value = toNumber(row.importance);
                    const width = maxImportance > 0 ? Math.max(0, value ?? 0) * 100 / maxImportance : 0;
                    const label = featureGroupLabel(classifyFeature(row.feature));
                    return (
                      <tr key={row.feature} className="hover:bg-lime-100/40">
                        <td className="py-3 tabular-nums text-slate-600">{formatNumber(row.rank)}</td>
                        <th scope="row" className="py-3 pr-2 text-xs font-semibold normal-case tracking-normal text-slate-950 sm:text-sm [overflow-wrap:anywhere]">
                          {row.feature}
                          {highlightedFeatures.has(row.feature) && <span className="ml-2 text-xs font-medium text-lime-800">Tracked signal</span>}
                          <span className="mt-1 block font-normal text-slate-600 sm:hidden">{label}</span>
                        </th>
                        <td className="hidden text-slate-600 sm:table-cell">{label}</td>
                        <td>
                          <div className="flex flex-col-reverse items-end gap-1 sm:flex-row sm:items-center sm:gap-4">
                            <div className="h-1.5 w-full bg-slate-900/[0.07] sm:flex-1" aria-hidden="true">
                              <div className={`h-full ${value === maxImportance ? "bg-lime-500" : "bg-slate-800"}`} style={{ width: `${width}%` }} />
                            </div>
                            <span className="w-20 text-right font-semibold tabular-nums">{formatPercent(value, 3)}</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : <EmptyState title="No feature rows found" description="Try another group or Top N value." />}
          </section>

          <section className="my-12 grid gap-6 lg:grid-cols-[1fr_2fr]">
            <h2 className="text-2xl font-semibold tracking-tight">Leading signals</h2>
            <dl className="divide-y divide-slate-900/10">
              {learningInsights.map(item => (
                <div key={item.feature} className="py-5 first:pt-0">
                  <dt className="flex flex-wrap justify-between gap-2 font-semibold">
                    {item.group}
                    <span className="text-sm font-medium tabular-nums text-slate-600">#{item.rank} · {formatPercent(item.importance, 3)}</span>
                  </dt>
                  <dd className="mt-2 text-sm leading-6 text-slate-600 [overflow-wrap:anywhere]">{item.interpretation}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="grid gap-6 border-t border-slate-900/20 pt-10 lg:grid-cols-[1fr_2fr]">
            <h2 className="text-2xl font-semibold tracking-tight">Feature groups</h2>
            <dl className="divide-y divide-slate-900/10 text-sm">
              {signalFamilies.map(family => (
                <div key={family.group} className="grid gap-1 py-4 first:pt-0 sm:grid-cols-[8rem_1fr]">
                  <dt className="font-semibold leading-6">{family.label} · {family.count}</dt>
                  <dd className="leading-6 text-slate-600">{familyDescription(family.group)}</dd>
                </div>
              ))}
            </dl>
          </section>
        </>
      )}
    </div>
  );
}

function buildSignalFamilies(features: FeatureImportance[]): SignalFamily[] {
  const families = new Map<SpecificFeatureGroup, { count: number }>();

  for (const feature of features) {
    const group = classifyFeature(feature.feature);
    const current = families.get(group);
    if (!current) {
      families.set(group, { count: 1 });
      continue;
    }
    current.count += 1;
  }

  return featureGroups
    .filter((option): option is { value: SpecificFeatureGroup; label: string } => option.value !== "all")
    .map((option) => {
      const family = families.get(option.value);
      if (!family) return null;
      return {
        group: option.value,
        label: option.label,
        count: family.count
      };
    })
    .filter((family): family is SignalFamily => family !== null);
}

function buildLearningInsights(features: FeatureImportance[]) {
  const byGroup = new Map<SpecificFeatureGroup, FeatureImportance>();
  for (const feature of features) {
    const group = classifyFeature(feature.feature);
    if (!byGroup.has(group)) {
      byGroup.set(group, feature);
    }
  }

  const preferredOrder: SpecificFeatureGroup[] = ["elo", "form", "atp", "stats", "h2h", "other"];
  const insights: LearningInsight[] = [];
  for (const group of preferredOrder) {
    const feature = byGroup.get(group);
    if (!feature) continue;
    insights.push({
      group: narrativeGroupLabel(group),
      feature: feature.feature,
      rank: feature.rank,
      importance: feature.importance,
      interpretation: narrativeInterpretation(group, feature.feature)
    });
    if (insights.length >= 4) {
      break;
    }
  }
  if (insights.length === 0 && features[0]) {
    insights.push({
      group: "Top signal",
      feature: features[0].feature,
      rank: features[0].rank,
      importance: features[0].importance,
      interpretation: "This is the highest-ranked available feature in the current importance output."
    });
  }
  return insights;
}

function classifyFeature(feature: string): SpecificFeatureGroup {
  const normalized = feature.toUpperCase();
  if (normalized.includes("ELO")) return "elo";
  if (normalized.includes("ATP")) return "atp";
  if (normalized.includes("H2H")) return "h2h";
  if (normalized.includes("WIN_LAST")) return "form";
  if (
    normalized.includes("P_") ||
    normalized.includes("ACE") ||
    normalized.includes("DF") ||
    normalized.includes("1ST") ||
    normalized.includes("2ND") ||
    normalized.includes("BP")
  ) {
    return "stats";
  }
  return "other";
}

function featureGroupLabel(group: SpecificFeatureGroup): string {
  return featureGroups.find((option) => option.value === group)?.label ?? "Other";
}

function narrativeGroupLabel(group: SpecificFeatureGroup): string {
  if (group === "elo") return "Player strength";
  if (group === "form") return "Recent form";
  if (group === "atp") return "Ranking context";
  if (group === "stats") return "Match-stat context";
  if (group === "h2h") return "Head-to-head context";
  if (group === "other") return "Supporting context";
  return featureGroupLabel(group);
}

function narrativeInterpretation(group: SpecificFeatureGroup, feature: string): string {
  if (feature === "ELO_DIFF" || feature === "ELO_SURFACE_DIFF") {
    return `${feature} is a legacy post-match input that contains outcome information. It is excluded from the strict pre-match model contract.`;
  }
  if (group === "elo") {
    return `${feature} describes pre-match player strength, including surface-adjusted strength when present.`;
  }
  if (group === "atp") {
    return `${feature} adds official ranking or points context before the match.`;
  }
  if (group === "h2h") {
    return `${feature} captures available player-vs-player context when matchup history exists.`;
  }
  if (group === "form") {
    return `${feature} summarizes short-term player performance through recent match windows.`;
  }
  if (group === "stats") {
    return `${feature} brings serve, return or match-stat history into the global ranking.`;
  }
  return `${feature} contributes context beyond the main Elo, ATP, H2H, form and stat groups.`;
}

function familyDescription(group: SpecificFeatureGroup): string {
  if (group === "elo") return "Overall and surface-specific ratings based on the strength of previous opponents.";
  if (group === "atp") return "Official ranking and points context derived before the match.";
  if (group === "h2h") return "Player-vs-player and surface matchup context where history is available.";
  if (group === "form") return "Recent result windows that summarize short-term player performance.";
  if (group === "stats") return "Serve, return and match-stat history features used as supporting signals.";
  return "Other numeric model inputs that do not belong to the main tennis signal families.";
}
