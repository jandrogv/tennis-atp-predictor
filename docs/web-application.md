# Web application

## Product architecture

ATP Insight is built with Next.js, React and TypeScript. The application uses the App Router and a combination of server-rendered pages and focused client components. Tailwind CSS provides the visual system, Radix primitives support accessible navigation behavior and Motion is used for restrained interface transitions.

The public site does not call a private model endpoint. It reads curated static datasets prepared before deployment, which makes pages deterministic and keeps credentials, raw data and model artifacts outside the browser.

## Main experiences

### Home

The landing page highlights the current analytical context, featured predictions, rankings and active tournaments.

### Predictions and match detail

Prediction cards show both player probabilities, surface, round and confidence context. Detail pages add ranking, Elo, head-to-head and explanation signals while emphasizing that probability is not certainty.

### Players and compare

The directory lets visitors search active and historical profiles. Profiles show official rank, Elo, surface performance, recent matches and rating history. The comparison page accepts up to three active players and includes their last five scored main-draw results across surfaces in the published season. A shorter sequence means fewer results are available.

Profile and comparison charts offer the full published series or the last 10 or 30 readings. Long histories are sampled at up to 180 readings per series. The right edge is the latest reading for each series. A step can span different numbers of matches and dates. High, low and net change cover the selected readings. A single observation has no net change. Visitors can inspect the lines with a pointer, use the keyboard-accessible slider, expand the chart or open the data table.

On `/compare`, **Save comparison** stores a selection of two or three players locally. **Copy link** creates a URL with the selected player IDs, surface and chart range. For example, [Alcaraz and Sinner on clay over 30 readings](https://atpinsight-two.vercel.app/compare?players=207989%2C206173&surface=Clay&range=30) reopens with the latest published values. Invalid or inactive IDs are flagged. An unavailable saved comparison can still be removed.

### Rankings

The ATP table loads one week at a time. A change of date shows the selected week's cached rows or a loading message. Each file must match its date and the row count in the index. A failed check offers a retry. Historic results remain visible even when the player has no current profile. A name links to a profile only when its ID resolves directly or through a unique alias.

An old profile link can still lead to the last available ranking week when its exact ID identifies a single player in the weekly tables. This limited view stays out of the sitemap. An unavailable tournament edition points visitors to the archive without switching seasons for them.

[Form rankings](https://atpinsight-two.vercel.app/rankings/form) compare wins over a complete window of 5, 10 or 30 scored main-draw matches. Results come from the season in the release manifest. A surface filter applies before building each window. Tied players share a competition rank. Search and pagination preserve those ranks.

Form excludes qualifying, walkovers, missing scores and unresolved results. A retirement with a score counts. The table flags missing scores inside the selected window. It shows the five latest scored results with the newest on the left. Events follow their start dates and matches within an event follow the draw. Reference dates can describe the event as a whole. Within a round they break ties, followed by published row order. The dates shown in the form table identify the start of the event. They can differ across players.

### Tournaments

The [edition archive](https://atpinsight-two.vercel.app/tournaments/archive) includes only published events with results. Filter by season or surface and search by name, location, code or finalist. Counts include qualifying and walkovers. A winner appears only when a single final identifies both players and the winner. In team events that final describes a singles match. Tournament pages connect seasons by an unambiguous numeric event code, including codes with different zero padding. Commercial names can change.

**Draw** shows the main draw, **Table** includes qualifying and **Paths** traces the recorded rounds of a selected player. Scored wins and losses exclude walkovers and missing scores. The median opponent rank, best rank faced and number of top-20 opponents use the available ATP ranks saved with the matches. Coverage is shown alongside the figures. A historical edition without those ranks still shows scores and progression. The difficulty measures are descriptive and depend on which opponents have a rank.

![Tournament detail](assets/screenshots/Tournaments_Details.png)

### Model transparency

The model area presents the selected candidate, classification metrics, ranking baseline, confusion matrix and calibration bins. Feature importance is shown as model usage rather than causal explanation.

![Model performance](assets/screenshots/Model.png)

## Data loading

Server-side loaders parse local, versioned data products. Large ranking and tournament histories use indexes and partitions to keep route payloads focused. Dynamic route identifiers are resolved against published records rather than used to construct database queries or arbitrary filesystem paths.

## Responsive behavior

Layouts adapt from mobile to wide desktop screens. Tables expose horizontal overflow where necessary, navigation offers keyboard-accessible menus, filters collapse into mobile panels and cards preserve readable hierarchy at smaller widths.

## Accessibility

The interface uses semantic headings, descriptive links, labelled controls, visible focus states and text alternatives for social metadata. Charts and ranking movement indicators retain textual values so color is not the only carrier of meaning.

Accessibility is an ongoing engineering constraint rather than a completed certification. Automated and manual audits remain part of the roadmap.

## SEO

Core pages provide canonical metadata, page-specific titles and descriptions, Open Graph and Twitter assets, robots directives and a deterministic sitemap. Representative player and tournament URLs are included without flooding the index with every transient prediction or match URL.

## Security and privacy

The production configuration applies Content Security Policy, HSTS, anti-framing, MIME-sniffing protection, referrer policy and restricted browser-permission headers. Production source maps are disabled.

The app uses no advertising or analytics trackers. It stores the dismissed notice flag separately from up to 12 comparisons saved on request. The versioned comparison list contains only public player IDs, surface and chart range. Users can delete each entry. Clearing the notice preference leaves comparisons intact. Blocked storage disables saving and a blocked clipboard exposes a selectable link. Opening a shared link sends the selection in the request URL.

## Deployment

The same GitHub repository and `main` branch are intended to continue driving the existing Vercel project. The public build requires only the web application, its approved data products and static assets. No change to the Vercel project, domain or environment configuration is required by the repository-history reset.
