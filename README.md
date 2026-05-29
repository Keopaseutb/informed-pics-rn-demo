# Informed Picks RN Demo

## Overview

The app uses static JSON exports for deterministic behavior and focuses on:

- correctness
- trust-sensitive UI
- cross-platform parity
- performance hygiene
- supportability / debug visibility

## What this project is

This demo is a frontend proof-point built to show production-shaped mobile product thinking, not just screen mockups.

It demonstrates:

- typed data boundaries
- repository / selector layering
- validate-once data loading
- probability normalization and trust cues
- mobile interaction patterns
- debug / parity surfaces for diagnosis

## Data contract

The repository layer owns data loading, validation, caching, and time ordering. Selectors receive repository data as already sorted and should only partition or shape it for presentation.

The markets list screen reads a single snapshot from `getMarketListData()` (markets, categories, grouped rows). **Filtering and flat list layout** are handled by the pure helper `buildMarketListViewModel(...)` in `src/services/marketListViewModel.ts`. **Which full-screen state to show** (`loading`, `error`, `empty`, `noResults`, `ready`) is decided by `deriveMarketListState(...)` from counts and a blocking-validation flag; the screen owns what counts as a blocking data error.

### MarketClient boundary (Week 2)

Market reads are now routed through a typed client boundary:

- The repository normalizes from the active `MarketClient` (default: bundled static JSON adapter).
- The repository API is still synchronous in Week 2, so injected clients must provide a sync bridge via `getSnapshotSync()` until the repo gains an async load path.
- See `docs/markets-repository-gotchas.md` for the transitional contract and testing discipline around module-level client injection.

## Markets list (Week 1)

**Search**

- Debounced text search (typing does not rebuild the list on every keystroke).
- Case-insensitive match after trim; internal spacing is left as typed.
- Fields matched: player name, category, question, event label (substring match, no fuzzy search in Week 1).

**Category filters**

- Chips are **All** plus every category from the full dataset (not narrowed by the current search).
- Single-select: one category or All.

**Product states**

| State       | When                                                       | Controls                                                           |
| ----------- | ---------------------------------------------------------- | ------------------------------------------------------------------ |
| `loading`   | Initial simulated load (`DEMO_LATENCY_MS`)                 | Search and chips hidden                                            |
| `error`     | Blocking validation: zero valid rows and validation errors | Full-screen message                                                |
| `empty`     | Repository returned no markets                             | Full-screen message                                                |
| `noResults` | Data exists but search/category yields no rows             | Search and chips stay visible; empty list shows “No markets found” |
| `ready`     | At least one visible row                                   | Normal list                                                        |

Partial validation issues are surfaced in **Debug parity**; they do not alone force the list into `error` if some markets are still valid.

**Pull-to-refresh (Week 2 freshness semantics)**

Week 2 adds a **static-data freshness trust layer** over the bundled snapshot: persisted “last refresh” time and in-session copy that the dataset has not been explicitly re-confirmed yet. It does **not** implement a broader async path (for example, network load failure while still showing a last-good snapshot behind an error banner—that remains future work).

- Preserves the current search text, selected category, and **favorites** (favorites live in app-level state, separate from this screen’s list snapshot).
- Simulates latency for demo purposes, then persists a canonical `toISOString()` timestamp as the “last updated” time.
- The header shows **Cached data** until the user completes a refresh in the current session (copy about the bundled payload, not a separate network cache tier).
- A persisted “Last updated …” label is shown across app restarts. The label updates only on rerenders (no timer tick in Week 2).

## Favorites (Week 2)

Favorites are a simple watchlist of market `propid`s with optimistic UI and async persistence:

- **List + detail consistency**: favorites are owned by a single `FavoritesProvider` mounted above navigation.
- **UI**: one-tap star toggle on market cards and on the detail header.
- **Persistence**: AsyncStorage-backed store; optimistic updates are written async and serialized.
- **Hydration**: non-blocking on app start; if a user toggles before hydration completes, the user action wins over late storage.
- Notes and constraints: `docs/favorites-gotchas.md`.

## Week 3 — Reliability, testing, debug

Canonical narrative and commit-by-commit validation: [`docs/week3-notes.md`](docs/week3-notes.md).  
Debug/data invariant policies and test discipline: [`docs/debug-gotchas.md`](docs/debug-gotchas.md).

All invariant **logic** lives in pure TypeScript ([`debugInvariants.ts`](src/services/debugInvariants.ts)); [`DebugParityScreen`](src/screens/DebugParityScreen.tsx) is the React Native consumer that renders the report.

### What the automated tests prove

_Informational index — update this table when Week 3 test files are renamed, split, or moved (see `docs/week3-notes.md`)._

| Area             | Test file                                                                                 | Guarantees                                                                                                                                                                                            |
| ---------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Selectors        | `src/services/selectors.test.ts`                                                          | Normalized yes/no probabilities sum to ~1; even-odds idempotence; `selectSeriesBySide` partitions by side without re-sorting repository order                                                         |
| Repository       | `src/services/marketRepository.invariants.test.ts`                                        | List `categories`/`grouped` membership; `getValidationResults().total` matches client snapshot length; normalized rows are `isMarket`; duplicate `propid` in normalized data fails `duplicate_propid` |
| Debug invariants | `src/services/debugInvariants.test.ts`                                                    | Pure `runMarketDebugInvariants()` report: validation total, duplicate `propid`, orphan market vs series direction, probability normalization (finite odds only)                                       |
| Order ticket     | `src/components/OrderTicketSheet.test.tsx`                                                | Empty stake shows validation error and disabled submit; valid stake clears error and enables submit (order math stays in `order.test.ts`)                                                             |
| Debug UI         | `src/screens/DebugParityScreen.test.tsx`, `src/components/DebugInvariantSummary.test.tsx` | Screen delegates to `runMarketDebugInvariants` and renders stable invariant **ids**; summary component shows id + pass/fail only (no summary prose)                                                   |

At least one fixture-break or explicit failure-path test covers each major invariant category — see [`docs/debug-gotchas.md`](docs/debug-gotchas.md#test-discipline) for what “fixture-break” means in this repo.

### Automated verification

```bash
npm run typecheck
npm test
```

### Debug Parity — manual checklist

Open **Debug parity** from the markets header (debug icon).

**Debug Parity is support/debug tooling, not end-user remediation UI** (no inline “fix it” buttons here; this screen explains problems, it doesn’t solve them). It is read-only observability only — no client swap, no favorites mutation, no force-refresh controls, and no surfacing invariant failures on the markets list. Do not treat it as a product surface or copy its report into `MarketsScreen`.

| Section                    | What you should see                                                                                                                      | If this looks wrong, check                                                                                                                                                                                                                                                                                           |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Data parity checks**     | Market/timeseries validation valid/total counts; orphan market/series counts                                                             | [`marketRepository`](src/services/marketRepository.ts), [`timeSeriesRepository`](src/services/timeSeriesRepository.ts); orphan counts come from [`runMarketDebugInvariants`](src/services/debugInvariants.ts) (`orphanMarkets` / `orphanSeries` on the report)                                                       |
| **Data invariants**        | One row per invariant **id** with `pass` or `fail` (e.g. `duplicate_propid`, `probability_normalization`)                                | [`debugInvariants.ts`](src/services/debugInvariants.ts) — DebugParity must not recompute orphan or probability logic inline; [`DebugInvariantSummary`](src/components/DebugInvariantSummary.tsx)                                                                                                                     |
| **App observability**      | Favorites count (optional “hydrating” until loaded); persisted last-refresh ISO or `none`; market client `bundled static (markets.json)` | Favorites: [`useFavorites`](src/hooks/useFavorites.tsx) / [`favoritesStore`](src/services/favoritesStore.ts). Freshness: [`marketDataFreshnessStore`](src/services/marketDataFreshnessStore.ts) (same key as markets list refresh). Client label: [`staticJsonMarketClient`](src/services/staticJsonMarketClient.ts) |
| **Parity detail (sample)** | Per-market series point counts and raw/norm probability sums                                                                             | [`selectMarketHeader`](src/services/selectors.ts), [`getTimeSeriesForProp`](src/services/timeSeriesRepository.ts)                                                                                                                                                                                                    |
| **Platform parity checks** | OS, safe area, font scale, reduce motion, color scheme                                                                                   | Runtime / device settings                                                                                                                                                                                                                                                                                            |

**Front-page rule:** the markets list does **not** show invariant failure banners to end users — only Debug Parity surfaces the structured report.

### E2E (Week 3 scope)

Manual only: list → detail favorite sync; Debug Parity validation counts consistent with the repository. Automated Detox/Maestro is out of scope for Week 3 (see `docs/week3-notes.md`).

**Week 4 packaging:** keep the top-level README concise; deeper Week 3 narrative stays in `docs/week3-notes.md` — avoid growing the README into a second canonical doc.

## Runtime support model

**Primary supported setup:** Expo Go on **Expo SDK 54**

This is the main supported path because the project prioritizes:

- reproducible setup
- fast reviewer onboarding
- reliable demo execution

In other words, this repo favors a stable “works now” path over chasing the newest Expo runtime immediately.

## Experimental path

A newer Expo SDK / dev-build path may be explored separately, but that is **not** the primary supported setup for this repo right now.

If you are evaluating or running this project, use the Expo Go + SDK 54 path first.

## Why SDK 54 is the default

The app is intended to be easy to run in Expo Go without requiring:

- a custom native build
- full Xcode simulator setup
- EAS/dev-build-only workflow

That tradeoff is intentional. For this demo, reproducibility is more important than newest-SDK adoption.

## Quick start

```
npm i
npm start
```

Open Expo Go → Scan QR.

## Expo Go / SDK 54 setup notes

If your environment is on a newer Expo package set and you need to align to the supported runtime:

```
npx expo install expo@~54
npx expo install --fix
npx expo start -c --tunnel
```

## Alternate run paths

If you want to experiment with a newer Expo SDK or a custom dev build, treat that as a separate branch/workstream.

That path is currently considered experimental compared with the primary Expo Go setup above.

## Demo video

[iOS demo](https://drive.google.com/file/d/1v1twY8M87pcGgIHmnK4od6YjbCRfrCkk/view?usp=sharing) — walkthrough of the app running in Expo Go.

## Feature → Why → JD Mapping

| Feature                                                         | Why it matters                                                                                                         | JD mapping             |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| Vig removal tooltip                                             | Pricing transparency                                                                                                   | Trust                  |
| DebugParity data checks                                         | Data diagnosis and confidence                                                                                          | Troubleshoot           |
| DebugParity platform checks                                     | Runtime environment diagnosis                                                                                          | Compatibility          |
| FlatList hygiene (memo, useCallback, getItemLayout, windowSize) | Perf and scalability                                                                                                   | Performance            |
| Platform.select shadows                                         | iOS vs Android styling                                                                                                 | Cross-platform parity  |
| Favorites persistence + provider                                | Cross-screen consistency and state durability                                                                          | Product / architecture |
| Order validation (disable CTA + inline error)                   | Product/UX maturity                                                                                                    | User experience        |
| Markets freshness banner + last-updated                         | Trust and clarity for the **bundled static** dataset (session + persisted last refresh), not network snapshot fallback | Trust / product        |
| odds.test.ts                                                    | Baseline correctness                                                                                                   | Quality                |
| Validate-once guards                                            | Efficient data loading                                                                                                 | Architecture           |
| fontScale-aware getItemLayout                                   | Accessible Large Text behavior                                                                                         | Accessibility          |
| removeClippedSubviews Android-only                              | Avoid iOS shadow clipping                                                                                              | Cross-platform parity  |
| Primitive props to MarketCard                                   | Correct memoization                                                                                                    | Performance            |
| Debounced search + category chips                               | Scalable list UX                                                                                                       | Product / performance  |
| Explicit list states (loading, empty, error, no-results, ready) | Clear unhappy-path behavior                                                                                            | Product thinking       |
| `buildMarketListViewModel` + unit tests                         | Testable list logic                                                                                                    | Quality / architecture |

## Accessibility note

`getItemLayout` is enabled only when `fontScale <= 1.1`. With Large Text enabled, the list disables `getItemLayout` to avoid scroll-position issues from variable heights. This is intentional and ensures accurate list behavior under accessibility settings.

## Testing checklist

**Week 3 (automated + Debug Parity manual)**

- `npm run typecheck` and `npm test` pass (see [Week 3](#week-3--reliability-testing-debug) table for what each suite proves)
- Debug Parity: invariant rows render for both pass and fail without crashing the screen
- Debug Parity: favorites count and last-refresh snapshot match expectations after hydrate/refresh on the markets list
- List → detail: favorite star stays in sync (manual E2E)

**Markets (Week 1)**

- Initial loading state, then list populates
- Search narrows results after debounce; clear search shows full list again
- Category chip filters to one section; **All** shows every category with data
- No matches: “No markets found” appears **below** search and chips; change query or chip to recover
- Pull-to-refresh runs without clearing search or selected category

**Week 2 additions**

- Favorite toggles show consistently on list and detail
- Favorites persist across restart (AsyncStorage) and do not clobber a user toggle that happens before hydration completes
- Pull-to-refresh updates freshness (timestamp + banner) **without** clearing search, selected category, or favorites
- Markets header shows **Cached data** until refresh; refresh persists a “Last updated …” label across restarts (static bundle semantics above—not a failed-network + retained-snapshot flow)

**Existing flows**

- Market detail opens from the list
- Vig tooltip appears on detail
- Order ticket validation works (empty stake, etc.)
- Debug parity screen loads (validation, invariant rows, observability snapshots, platform checks — see [Debug Parity manual checklist](#debug-parity--manual-checklist))

Automated checks: `npm run typecheck` and `npm test`.

**Week 2 suites:** `favoritesStore`, `useFavorites`, `marketRepository` client swap/reset, `marketDataFreshnessStore`, `marketsFreshness`, strict ISO helper.

**Week 3 suites:** `selectors.test.ts`, `marketRepository.invariants.test.ts`, `debugInvariants.test.ts`, `OrderTicketSheet.test.tsx`, `DebugParityScreen.test.tsx`, `DebugInvariantSummary.test.tsx`.

## Screenshots

### Week 3 — Debug Parity + observability

Bundled static demo: freshness labels reflect persisted refresh time for the packaged sample data, not live production feeds.

| User-facing entry point                                                                                                                          | Support/debug invariant surface                                                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <img src="docs/screenshots/week3-markets-debug-entry.png" width="320" alt="Markets screen with Debug button and cached data freshness banner" /> | <img src="docs/screenshots/week3-debug-parity-invariants.png" width="320" alt="Debug Parity screen showing data parity checks, invariant pass statuses, favorites count, freshness, and static market client label" /> |

Full-size: [markets entry](docs/screenshots/week3-markets-debug-entry.png) · [Debug Parity](docs/screenshots/week3-debug-parity-invariants.png)

### Week 1 — Markets search, filters, and no-results (manual verification)

These PNGs show the current markets header search row, category chips, and list / empty states.

| What it shows                                                                                                    | File                                                                          |
| ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Search **“austin”** with **All** selected — player match across multiple categories (e.g. Austin Hooper)         | [Open](docs/screenshots/week1-markets-search-austin-all-categories.png)       |
| **Longest Reception** chip only, empty search — category-scoped list and section header                          | [Open](docs/screenshots/week1-markets-category-longest-reception.png)         |
| **No results** — query **“Austin”** with **Interceptions Thrown** selected; message stays below search and chips | [Open](docs/screenshots/week1-markets-no-results-austin-vs-interceptions.png) |
| **No results** — query **“maye”** with **Longest Reception** selected; iOS keyboard with search return key       | [Open](docs/screenshots/week1-markets-no-results-maye-longest-reception.png)  |

### Earlier captures (list, detail, ticket, debug, history)

Older JPGs predate Week 1 list polish but still illustrate detail and supporting flows.

- [Markets list (legacy)](docs/screenshots/IMG_1701-2fa663fc-1472-4a8f-87dc-9178bab88ae2.jpg)
- [Market detail](docs/screenshots/IMG_1707-4e14100b-4454-4c25-a8bc-248c334541ba.jpg)
- [Order ticket](docs/screenshots/IMG_1706-83df22d0-6609-4ba7-bd78-fbc1f119d423.jpg)
- [Debug parity](docs/screenshots/IMG_1710-e155fe7a-cc91-4cf0-a6be-6cb9de6dd5c6.jpg)
- [Price history](docs/screenshots/IMG_1703-f72566c0-d53d-4d5a-bd3a-3ad4137dd890.jpg)

## Troubleshooting

- **Project incompatible with this version of Expo Go** → SDK mismatch (align SDK or downgrade via `expo install`).
- **Worklets mismatch** → Reanimated mismatch (fix with `npx expo install react-native-reanimated`).
- If you ever hit a Metro/Babel issue around Reanimated, try removing the explicit `react-native-reanimated/plugin` entry and rely on Expo's preset.
