# Checking a web release

This is a manual review plan. It does not schedule a refresh, configure a service or authorize a deployment. Record the revision, data manifest, dependency lock, environment, test results and previous known-good release together.

## What a checkout can verify

A frontend maintainer starts from a clean checkout with Node 24 and the dependencies specified by the lockfile. In a **fresh** environment install them with `npm ci`. That command replaces the installed dependencies. Keep a working installation and any running build separate.

From `web/`, in an isolated checkout with the dependencies installed, run the following commands in order.

```sh
npm test
npm run build
node node_modules/typescript/bin/tsc --noEmit --incremental false
```

On Windows use `npm.cmd`. The build creates `.next/`. Check the process exit status at each step. A missing input, failed test, type error or incomplete build stops the release. The security and metadata suites can also be run with `npm run test:security` and `npm run test:seo`.

| Owner | Scope | What to check |
|---|---|---|
| Frontend | Runtime and routes | Exercise the packaged app, including direct links, empty predictions, a player, a tournament, a match and an unknown ID. Check keyboard navigation, blocked storage, reduced motion and a mobile viewport. Verify that detail data stays lazy. |
| Frontend | Published data | [The checkout tests](../web/lib/data/delivery-contract.test.ts) compare the export season, statistics IDs, edition links, player totals and partition contents. Match every tournament partition and the latest 30 ranking dates. Preserve unlinked matches explicitly. Reject partial deliveries even if the UI can still read an older export. |
| Release reviewer | Files actually shipping | List the committed files in the release tree, compare them with the tested copy and review every new asset and attribution. A locally ignored file in `public/` can still be served locally. Keep backups, logs, private inputs, models and credentials outside the package. |
| Release reviewer | Dependencies and secrets | Review package and lock changes together, including installation scripts, source, integrity and licensing. Use an approved secret scanner on the candidate and its history, suppressing values. Review advisories in an approved environment before publishing. Report unperformed checks as unknown. Do not send project files or dependency inventories to a service without authorization. |
| Site owner | Discovery | Inspect the generated robots file and sitemap, canonical host, unique URLs, crawl rules and representative pages. Check that the sitemap contains only supported routes, without private or preview URLs, query strings or fragments. |

### Measuring size and latency

Compare the same routes, data season, compiler and cache state with the last accepted release. Record uncompressed artifact sizes separately from network transfer and browser timings. Proposed review thresholds are an increase over 10% in total client JavaScript, the largest chunk, a static route's HTML or exported data bytes. For browser tests compare the median of five cold runs and five warm runs under the same network and device profile. Review a slowdown over 20% in the main content render or first interaction. A threshold prompts investigation and a recorded decision. Legitimate season growth can change the data budget.

## Checks reserved for the local data operator

The public checkout omits the private preparation scripts, inputs and model artifacts. A passing checkout test alone cannot establish source provenance, agenda freshness or predictive eligibility.

1. With the writer lock respected, inspect the run record and input fingerprints. Separate collection failures, a confirmed empty agenda and an expired or blocked prediction set. Keep the last working package available.
2. In a new staging directory, verify the input inventory, coverage and statistics reconciliation. Run the full private verifier against that directory and compare identifiers with the previous export. Review year changes, duplicates, incomplete statistics, walkovers, ranking dates and calibration metadata. Resolve every unexplained warning.
3. Build the staged app and check its actual files, route responses and data fingerprints. Compare its revision and manifest with the reviewed candidate. Mismatches require a new check. The operator records the outcome privately. A separate release decision belongs to the owner.

## Failure notification and recovery

- **Notification.** The proposed owner is the data operator for failed or stale refreshes and the frontend maintainer for a failing checkout. A private notification would contain only a run identifier, UTC time, phase, reason code, age of the last good export and whether the previous release is still serving. Deduplicate repeats for the same run and phase. Acknowledge and record recovery. Keep paths, raw logs, credentials and player rows out of notifications. No channel is connected by this plan.
- **Before activation.** Keep the previous package in use. Preserve the failed candidate and diagnostics separately. Reproduce in a new directory. A failed build never authorizes a data-only swap.
- **Interrupted local exchange.** Check the lock, journal and fingerprints with the operator. Follow [local delivery recovery](recarga-automatica.md#entrega-local-recuperable) for an incomplete exchange. Stop on competing writes. That recovery does not undo a completed release or revert a model.
- **Bad data after activation.** Validate the previous complete export against the intended frontend in isolation. Rebuild and smoke-test the pair, including retained links and prediction expiry. Restore the reviewed pair only with the owner's authorization. Avoid mixing a single old CSV with current partitions.
- **Bad frontend after publication.** The owner selects the previous verified deployment and its matching data after confirming schema compatibility. Confirm the revision, host, representative pages, empty states and sitemap after the authorized reversal. Preserve a record of both releases and diagnose the regression separately.

## Search Console

Ownership verification, submission and indexing are separate manual checks for the site owner. Generated verification metadata cannot establish account status. After an authorized release the owner can [verify the exact property](https://support.google.com/webmasters/answer/9008080?hl=en) and check the [Sitemaps report](https://support.google.com/webmasters/answer/7451001?hl=en). Record the check date, property, submission state and last read privately. Keep credentials and verification material out of reports.
