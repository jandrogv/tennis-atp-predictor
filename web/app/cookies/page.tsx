import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection } from "@/components/legal/LegalPage";
import { PRIVACY_NOTICE_STORAGE_KEY } from "@/lib/privacy";
import { COMPARISON_STORAGE_KEY, MAX_SAVED_COMPARISONS } from "@/lib/players/comparisons";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description: "Cookies and browser storage used by ATP Insight.",
  robots: { index: false, follow: true }
};

export default function CookiePage() {
  return (
    <LegalPage
      eyebrow="Privacy"
      title="Cookie Policy"
      updated="December 22, 2026"
      intro="ATP Insight uses browser storage for the privacy notice and comparisons you choose to save. The application does not set advertising or analytics cookies."
    >
      <LegalSection title="Current storage inventory">
        <div className="atp-table-shell mt-4" tabIndex={0} role="region" aria-label="Current storage inventory">
          <table className="atp-table atp-storage md:min-w-[760px]">
            <thead>
              <tr>
                <th className="px-4 py-3 text-left">Technology / key</th>
                <th className="px-4 py-3 text-left">Provider</th>
                <th className="px-4 py-3 text-left">Purpose</th>
                <th className="px-4 py-3 text-left">Duration</th>
                <th className="px-4 py-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td data-label="Technology" className="px-4 py-4 font-mono text-xs">localStorage: {PRIVACY_NOTICE_STORAGE_KEY}</td>
                <td data-label="Provider" className="px-4 py-4">ATP Insight</td>
                <td data-label="Purpose" className="px-4 py-4">Remember that the informational privacy notice was dismissed.</td>
                <td data-label="Duration" className="px-4 py-4">Until reset or browser storage is cleared.</td>
                <td data-label="Status" className="px-4 py-4">Local preference</td>
              </tr>
              <tr>
                <td data-label="Technology" className="px-4 py-4 font-mono text-xs">localStorage: {COMPARISON_STORAGE_KEY}</td>
                <td data-label="Provider" className="px-4 py-4">ATP Insight</td>
                <td data-label="Purpose" className="px-4 py-4">Reopen up to {MAX_SAVED_COMPARISONS} player selections with their surface and chart range.</td>
                <td data-label="Duration" className="px-4 py-4">Until removed or site data is cleared.</td>
                <td data-label="Status" className="px-4 py-4">On request</td>
              </tr>
            </tbody>
          </table>
        </div>
      </LegalSection>

      <LegalSection title="Technologies not used by the application">
        <ul className="list-disc space-y-2 pl-5">
          <li>Application cookies: none detected.</li>
          <li>Third-party advertising or analytics cookies: none detected.</li>
          <li>sessionStorage: not used.</li>
          <li>IndexedDB: not used.</li>
          <li>Application-managed Cache Storage: not used.</li>
          <li>Service workers or PWA storage: not used.</li>
          <li>The application code includes no Google Analytics, Google Tag Manager, Vercel Web Analytics or Vercel Speed Insights integrations.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Vercel delivery">
        <p>
          Vercel delivers and secures the site and may process technical request data. No <code>Set-Cookie</code> header was observed on the audited production pages on July 23, 2026, but infrastructure behavior may change. Any future cookie or optional storage will be reviewed before this policy is updated.
        </p>
      </LegalSection>

      <LegalSection title="How storage works">
        <p>
          Closing the notice saves the value <code>dismissed</code> when storage is available.
          The list of comparisons is created only when you choose Save comparison.
          The application does not use either entry for cross-site identification or profiling.
        </p>
      </LegalSection>

      <LegalSection title="Managing site data">
        <p>Remove individual selections under Saved comparisons on the <Link className="underline" href="/compare">Compare</Link> page.
          You can still copy links if saving is unavailable.</p>
        <p>
          Use <strong>Privacy settings</strong> in the footer to inspect or reset the notice. You can also clear site data through browser settings. If storage is blocked, the site remains available and the notice may reappear on your next visit.
        </p>
        <p>For broader context, read the <Link className="font-medium text-lime-800 underline underline-offset-4" href="/privacy">Privacy Policy</Link>.</p>
      </LegalSection>
    </LegalPage>
  );
}
