# ATP Insight

**Explore ATP match history, player ratings and experimental win probabilities.**

[**Explore the live application →**](https://atpinsight-two.vercel.app/)

![ATP Insight home page](docs/assets/screenshots/Home.png)

## Project overview

ATP Insight is a personal portfolio project that brings data engineering, tennis analytics, machine learning and product design into one coherent experience. It transforms public historical match records into rankings, player profiles, tournament context and probabilistic previews for ATP men's singles.

The project is built around a practical question: how can a tennis prediction communicate more than a single number? Rankings are useful but incomplete; player strength evolves, changes by surface and depends on the quality and recency of the evidence. ATP Insight combines several perspectives and makes the resulting signals inspectable in the product.

| Dimension | What ATP Insight contributes |
|---|---|
| Data engineering | Acquisition, normalization, chronological processing and quality controls |
| Tennis analytics | General Elo, surface Elo, rankings, form, serve indicators and head-to-head context |
| Machine learning | Candidate comparison, calibration experiments and temporal leakage audits |
| Product development | Responsive exploration across matches, players, rankings, tournaments and model evidence |

## Alcaraz vs Sinner on clay

**Does the player with the higher overall rating also lead on clay?** Elo estimates a player’s strength from match results. Overall Elo uses matches across surfaces. Clay Elo focuses on matches played on clay.

[**Compare Alcaraz and Sinner on clay**](https://atpinsight-two.vercel.app/compare?players=207989%2C206173&surface=Clay) · [Choose other players](https://atpinsight-two.vercel.app/compare)

<a href="https://atpinsight-two.vercel.app/compare?players=207989%2C206173&amp;surface=Clay">
  <picture>
    <source media="(max-width: 520px)" srcset="docs/assets/screenshots/alcaraz-sinner-mobile.png">
    <img src="docs/assets/screenshots/alcaraz-sinner.png" alt="Jannik Sinner leads Carlos Alcaraz on overall Elo, while Alcaraz leads on clay.">
  </picture>
</a>

In the view captured on 15 December 2026, **Jannik Sinner led overall** by 119.5 Elo points, while **Carlos Alcaraz led on clay** by 34.4. Switch from **Clay** to **Hard** in the app to see how the comparison changes.

*The current charts align each player's latest published rating at the right. Earlier points follow the order of the saved readings. They can represent different dates and intervals.*

Choose **Last 10**, **Last 30** or **Full history** to inspect the ratings behind each line. **Save comparison** keeps a selection on this device. **Copy link** shares the players, surface and range. Both reopen with the latest published data.

## Explore results

- [Form rankings](https://atpinsight-two.vercel.app/rankings/form) compare wins over 5, 10 or 30 scored main-draw matches in the published season. Choose a surface or open a player’s latest event.
- [Edition archive](https://atpinsight-two.vercel.app/tournaments/archive) lists the available seasons, final scores and tournament draws. Open **Paths** in a draw to see each opponent and how many matches have a recorded ATP rank.

## Inside a match prediction

Surface ratings are one part of a match preview. Open a match to see the estimated win probabilities alongside each player’s ranking, recent form and head-to-head record. A short playing history gives the model less evidence to work with.

![ATP Insight prediction detail](docs/assets/screenshots/Predictions%20Detail.png)

<details>
<summary>Explore player profiles, tournament draws and model performance</summary>

### Player profiles and comparison

Player pages bring together ranking position, Elo by surface, recent results and historical context. The comparison view supports up to three active players.

![ATP Insight player detail](docs/assets/screenshots/Player_Detail.png)

### Tournament context

Tournament pages connect event information, match status, results and draw context so predictions remain grounded in the competition around them.

![ATP Insight tournament detail](docs/assets/screenshots/Tournaments_Details.png)

### Model transparency

The model area documents candidate performance, the ranking baseline, calibration and feature contribution. Metrics are presented with their evaluation context and known caveats.

![ATP Insight model performance](docs/assets/screenshots/Model.png)

</details>

## From match records to the app

I cleaned historical ATP results, matched player identities across tournaments and calculated ratings in match order. I compared models in Python, defined the requirements and designed the interface. I used Codex to implement it in Next.js and TypeScript. The app reads versioned data files. The published figures can lag behind recent results.

[Data pipeline](docs/data-pipeline.md) · [How Elo works](docs/rating-system.md) · [Architecture](docs/architecture.md)

~~~mermaid
flowchart LR
    A["Public ATP data"] --> B["Normalize and validate"]
    B --> C["Chronological match history"]
    C --> D["Pre-match features"]
    D --> E["Candidate models"]
    E --> F["Calibration and evaluation"]
    F --> G["Curated product data"]
    G --> H["ATP Insight web application"]
~~~

<details>
<summary>Data quality and tennis features</summary>

### Data and quality

Historical tournament, player, ranking and match records are standardized before analysis. The workflow resolves identifiers and names, aligns dates and surfaces, validates required fields and preserves chronological order. The data quality checks document coverage gaps and missing values.

### Tennis-specific signals

- ATP ranking position and ranking points
- General Elo and surface-specific Elo
- Recent results and historical match volume
- Head-to-head records available before the match
- Rolling serve and return indicators when coverage permits
- Tournament surface and matchup context

Elo provides a dynamic view of strength: ratings change after each result, with larger movements when the outcome is more surprising. Surface-specific ratings add context for hard, clay and grass courts while acknowledging that sparse histories create greater uncertainty.

</details>

## What the model scores can tell us

Two Elo features in the October 2026 evaluation included the result of the match being scored. Model selection and reporting also used the same matches. That makes the historical scores unsuitable for estimating performance on unseen matches or claiming an advantage over the ranking baseline.

[Inspect the model](https://atpinsight-two.vercel.app/model) · [Read the evaluation](docs/evaluation.md) · [Review the limitations](docs/limitations.md)

<details>
<summary>Historical results from 5 October 2026 and their limitations</summary>

The 5 October 2026 run compared two models on the same 1,146 matches and selected XGBoost without sigmoid calibration. **The evaluation contains outcome leakage.** Two Elo inputs include the result of the match being predicted, and model selection reused the reporting sample.

| Model | Accuracy | ROC AUC | Brier score | Log loss | ECE |
|---|---:|---:|---:|---:|---:|
| Selected XGBoost | 83.42% | 0.9191 | 0.1143 | 0.3624 | 0.0205 |
| Sigmoid-calibrated XGBoost | 82.55% | 0.9139 | 0.1202 | 0.3819 | 0.0451 |
| Higher-ranked-player baseline | 63.96% | 0.6850 | — | — | — |

These historical scores can overstate future performance. The [evaluation report](docs/evaluation.md) explains the sample changes since June and why the ranking comparison cannot establish a predictive advantage.

</details>

## Technology

| Layer | Technologies |
|---|---|
| Data and analysis | Python, pandas, NumPy |
| Modeling | scikit-learn, XGBoost and TensorFlow experimentation |
| Product | Next.js, React, TypeScript, Tailwind CSS and accessible UI primitives |
| Delivery | Static curated data, responsive visualization, SEO and Vercel |

<details>
<summary>Technical documentation</summary>

### Product and architecture

- [Project overview](docs/project-overview.md)
- [Architecture](docs/architecture.md)
- [Web application](docs/web-application.md)
- [Data pipeline](docs/data-pipeline.md)

### Analytics and evaluation

- [Feature engineering](docs/feature-engineering.md)
- [Rating system](docs/rating-system.md)
- [Modeling](docs/modeling.md)
- [Evaluation](docs/evaluation.md)
- [Data quality](docs/data-quality.md)

### Scope and stewardship

- [Limitations and responsible use](docs/limitations.md)
- [Future improvements](docs/future-improvements.md)
- [Asset attribution](docs/asset-attribution.md)

</details>

## Limitations and responsible use

Coverage varies across seasons, players, surfaces and match-stat fields. New or lower-ranked players have less historical evidence. Incomplete serve statistics reduce the coverage of some rolling features. Rankings and ratings cannot capture injuries, fatigue, travel, withdrawals or late lineup changes. Model quality can also shift as the tour evolves.

ATP Insight is an experimental analytics and portfolio project. Its probabilities are not betting or financial advice, and future results are not guaranteed. Read the full [limitations and responsible-use notes](docs/limitations.md).

## Roadmap

Priorities include a locked final test set, fully pre-match Elo validation, uncertainty intervals, stronger monitoring, richer tournament analytics and broader automated accessibility and performance checks. See the [technical roadmap](docs/future-improvements.md).

## Repository scope

This public repository presents the production web experience, approved web-ready data and portfolio documentation. Private data acquisition, training systems, credentials, full datasets and generated model artifacts are not published. No open-source license is granted by this repository.
