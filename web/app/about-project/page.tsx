import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";

import { createPageMetadata, staticPageSeo } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata(staticPageSeo["/about-project"]);

const chapters = [
  ["pipeline", "Data pipeline"],
  ["signals", "Model inputs"],
  ["technology", "Technology"],
  ["limitations", "Limitations"]
] as const;

const stages = [
  ["Collect results", "The pipeline gathers ATP draws, match results, upcoming fixtures, player profiles and ranking snapshots."],
  ["Match records", "It reconciles names and player IDs so a ranking, a result and a tournament entry refer to the same player."],
  ["Split the matches", "Earlier results form the training set. Later results are kept for evaluation. Upcoming matches go into a separate file for predictions."],
  ["Build features", "For each pairing, the pipeline calculates differences in ranking, Elo, recent form and match statistics. It records the columns the model expects."],
  ["Evaluate candidates", "The training run compares XGBoost with a calibrated version. It saves the selected model, performance metrics and feature weights."],
  ["Estimate win probabilities", "The saved model reads the same set of columns for upcoming fixtures. Each player receives an estimated chance of winning."],
  ["Prepare the public data", "The pipeline exports selected results, rankings, player histories and diagnostics as CSV and JSON files. Raw records and model files stay offline."],
  ["Publish the site", "Next.js reads the exported files to build the pages. Vercel serves the app independently of the training process."]
];

const signals = [
  ["ATP rankings", "How far apart are the players in the official rankings and in points?"],
  ["Elo ratings", "How strong is each player overall and on this surface, given the opponents they have faced?"],
  ["Head to head", "Have these players met before, and how did those matches play out on this surface?"],
  ["Recent form", "How often has each player won over different windows of recent matches?"],
  ["Match statistics", "What do their recent service and return numbers tell us about the matchup?"]
];

const tools = [
  ["Data preparation", "Python, pandas and Selenium"],
  ["Machine learning", "scikit-learn and XGBoost"],
  ["Interface", "Next.js, React, TypeScript and Tailwind CSS"],
  ["Delivery", "Git, GitHub and Vercel"]
];

const sections = "grid scroll-mt-24 gap-6 border-t border-slate-900/20 py-10 md:grid-cols-[0.85fr_1.5fr] md:gap-12 md:py-16";
const heading = "text-3xl font-semibold leading-tight tracking-[-0.04em] text-slate-950 sm:text-4xl";
const linkStyle = "inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-950 underline decoration-lime-500 decoration-2 underline-offset-[6px] hover:text-lime-800";

function TextRows({ rows }: { rows: string[][] }) {
  return (
    <dl className="divide-y divide-slate-900/10">
      {rows.map(([name, description]) => (
        <div key={name} className="grid gap-1 py-4 first:pt-0 sm:grid-cols-[11rem_1fr] sm:gap-4">
          <dt className="font-semibold">{name}</dt>
          <dd className="leading-7 text-slate-600">{description}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function AboutProjectPage() {
  return (
    <article className="mx-auto max-w-6xl">
      <header className="grid items-center gap-8 pb-9 md:grid-cols-[0.92fr_1.08fr] lg:gap-16 lg:pb-12">
        <div>
          <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.15em] text-slate-700">
            <span className="h-0.5 w-8 bg-lime-500" aria-hidden="true" /> About the project
          </p>
          <h1 className="mt-4 text-[clamp(2.85rem,6.1vw,5.25rem)] font-semibold leading-[1.05] tracking-[-0.065em] text-slate-950">
            ATP Insight
          </h1>
          <p className="mt-5 max-w-md text-xl font-medium leading-snug tracking-tight text-slate-800 lg:text-2xl">
            How much does a player’s record on clay matter when they face a higher-ranked opponent?
          </p>
          <p className="mt-4 max-w-lg leading-7 text-slate-600">
            ATP Insight is a personal data science project about men’s singles tennis.
            You can compare players, trace their rankings and see how a model estimates their chances of winning.
          </p>
        </div>
        <div className="relative aspect-[16/9] md:aspect-auto md:h-full md:min-h-80">
          <Image
            src="/assets/home-motion/hero-court-poster.webp"
            alt="An empty tennis court in sunlight, seen from behind the baseline"
            fill
            unoptimized
            loading="eager"
            className="object-cover"
          />
        </div>
      </header>

      <nav aria-label="Project guide" className="grid grid-cols-2 gap-x-4 border-t border-slate-900/20 py-2 sm:flex sm:justify-between sm:py-3">
        {chapters.map(([id, title]) => (
          <a key={id} href={`#${id}`} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold hover:text-lime-800">
            {title}<ArrowDown aria-hidden="true" className="size-4 text-lime-700" />
          </a>
        ))}
      </nav>

      <section id="pipeline" className={sections}>
        <div className="self-start md:sticky md:top-28">
          <h2 className={heading}>Data pipeline</h2>
          <p className="mt-4 max-w-sm leading-7 text-slate-600">
            Follow a match from the tournament draw to the numbers you see on this site.
          </p>
          <Link className={`mt-3 ${linkStyle}`} href="/predictions">
            Open predictions <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <ol className="divide-y divide-slate-900/10">
          {stages.map(([title, description], index) => (
            <li key={title} className="flex gap-5 py-5 first:pt-0 last:pb-0 sm:gap-8">
              <span className="mt-1 font-mono text-sm font-medium text-lime-800" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div>
                <h3 className="text-xl font-semibold tracking-tight text-slate-950">{title}</h3>
                <p className="mt-1.5 leading-7 text-slate-600">{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="signals" className={sections}>
        <div>
          <h2 className={heading}>Model inputs</h2>
          <p className="mt-4 max-w-sm leading-7 text-slate-600">
            For a match on clay, surface Elo helps put the official ranking in context. The model also draws on recent results and past meetings.
          </p>
          <Link className={`mt-3 ${linkStyle}`} href="/feature-importance">
            View feature importance <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <TextRows rows={signals} />
      </section>

      <section id="technology" className={sections}>
        <h2 className={heading}>Technology</h2>
        <div>
          <p className="mb-6 leading-7 text-slate-700">
            Each release uses a snapshot of the data. This keeps the site independent of a live database
            and lets the same evaluation be reviewed alongside the predictions it produced.
          </p>
          <TextRows rows={tools} />
        </div>
      </section>

      <section id="limitations" className={sections}>
        <div>
          <h2 className={heading}>Limitations</h2>
          <Link className={`mt-3 ${linkStyle}`} href="/model">
            Inspect model performance <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="space-y-4 leading-7 text-slate-700">
          <p className="text-xl font-medium leading-snug tracking-tight text-slate-950">
            The predictions are experimental and should never guide a bet.
          </p>
          <p>
            Two Elo features in the historical evaluation include the result of the match being predicted.
            The same sample was also used to choose the model and report its scores.
            The published figures can therefore overstate how well it would perform before a match.
          </p>
          <p>
            Changes to source pages can interrupt collection, and rankings and draws may change between updates.
            A future evaluation will need to verify when each input became available and reserve a separate set of matches for the final test.
          </p>
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-900/20 py-8">
        <p className="text-xl font-medium tracking-tight">Explore the matchup yourself.</p>
        <Link className={linkStyle} href="/compare">Compare players <ArrowRight className="size-4" aria-hidden="true" /></Link>
      </footer>
    </article>
  );
}
