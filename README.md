# Informed Picks RN Demo

React Native / Expo / TypeScript demo for browsing prediction-market-style player props using bundled static JSON data.

The project focuses on trust-sensitive mobile UI: searchable market lists, detail views, order-ticket validation, local favorites, accessibility-minded states, and DebugParity diagnostics for bundled data health.

**It is a frontend demo only:** no real-money betting, no live odds API, no authentication, no backend, no payments, and no production wagering functionality.

## Contents

- [Current status](#current-status)
- [What this demonstrates](#what-this-demonstrates)
- [Screenshots](#screenshots)
- [Getting started](#getting-started)
- [Validation](#validation)
- [Code map](#code-map)
- [DebugParity and reliability checks](#debugparity-and-reliability-checks)
- [Current feature set](#current-feature-set)
- [Scope and limitations](#scope-and-limitations)
- [More documentation](#more-documentation)
- [Additional notes](#additional-notes)

## Current status

This is a portfolio/demo React Native app built with Expo SDK 54 and TypeScript.

Bundled data keeps the demo deterministic and reviewable: the focus is mobile UI, state modeling, validation, and reliability boundaries rather than provider integration.

**Product paths:**

- Browse bundled market data
- Search and filter markets
- Open market detail views
- Use local order-ticket validation
- Save/read-later favorites locally

**Engineering/support paths:**

- Inspect DebugParity diagnostics
- Run automated tests for selectors, repository invariants, persistence, UI wiring, and debug invariants

**What is intentionally out of scope:**

- No real-money betting
- No live sportsbook or odds API
- No auth, accounts, backend, or payments
- No production wagering functionality

## What this demonstrates

**At a glance**

- React Native / Expo / TypeScript mobile UI with search, detail, favorites, and order-ticket validation
- DebugParity screen that ties UI back to explicit data invariants and tests
- 16 suites / 107 tests covering selectors, persistence, repository invariants, UI wiring, and DebugParity diagnostics

More specifically, this project demonstrates:

- React Native / Expo product UI with TypeScript
- Mobile list UX: search, filters, empty/no-results states, and detail navigation
- Trust-sensitive market data presentation with freshness and normalization cues
- Local persistence for favorites/watchlist-style interactions
- Clear separation between static data, selectors/view models, and UI components
- Debug/parity tooling for validating normalized data against raw source values
- Accessibility-minded interaction states and labels
- Test coverage for selectors, persistence, and product-state behavior

## Screenshots

Bundled static demo — freshness labels reflect persisted refresh time for the packaged sample data, not live production feeds.

### Market list and filters

<img src="docs/screenshots/week1-markets-search-austin-all-categories.png" width="320" alt="Markets list with search query, category chips, and grouped market rows" />

Search, category filtering, and empty/no-results states are modeled as explicit product states rather than ad hoc UI flags.

[More list states](docs/screenshots/week1-markets-category-longest-reception.png) · [No results example](docs/screenshots/week1-markets-no-results-austin-vs-interceptions.png) · [Additional screenshots](#additional-screenshots)

### Market detail and order ticket

*Earlier demo captures — Week 3 DebugParity screenshots below are current Expo Go captures.*

| Market detail (legacy capture) | Order ticket validation (legacy capture) |
| --- | --- |
| <img src="docs/screenshots/IMG_1707-4e14100b-4454-4c25-a8bc-248c334541ba.jpg" width="320" alt="Market detail with normalized probability, pricing context, and vig tooltip" /> | <img src="docs/screenshots/IMG_1706-83df22d0-6609-4ba7-bd78-fbc1f119d423.jpg" width="320" alt="Order ticket sheet with stake input and validation" /> |

### DebugParity

| Markets entry (debug access) | Invariant and observability report |
| --- | --- |
| <img src="docs/screenshots/week3-markets-debug-entry.png" width="320" alt="Markets screen with Debug button and cached data freshness banner" /> | <img src="docs/screenshots/week3-debug-parity-invariants.png" width="320" alt="Debug Parity screen showing data parity checks, invariant pass statuses, favorites count, freshness, and static market client label" /> |

DebugParity exposes data-health checks and read-only observability so the demo is diagnosable, not just “looks right” in the simulator.

Full-size: [markets entry](docs/screenshots/week3-markets-debug-entry.png) · [Debug Parity](docs/screenshots/week3-debug-parity-invariants.png)

## Getting started

Requires Node.js 20+ (tested with Node 22.x) and Expo Go compatible with **Expo SDK 54**.

```bash
npm install
npm start
```

Open the app in Expo Go (scan QR) or an iOS/Android simulator.

**Primary supported setup:** Expo Go on SDK 54 — no custom native build, full Xcode setup, or EAS dev build required. A newer Expo SDK / dev-build path may exist on other branches but is **experimental** compared with this path.

If your environment is on a newer Expo package set and you need to align to the supported runtime:

```bash
npx expo install expo@~54
npx expo install --fix
npx expo start -c --tunnel
```

[iOS demo video](https://drive.google.com/file/d/1v1twY8M87pcGgIHmnK4od6YjbCRfrCkk/view?usp=sharing) — walkthrough in Expo Go. The walkthrough uses the same bundled static sample data shown in the screenshots.

## Validation

```bash
npm run typecheck
npm test
```

Current validation: **16** test suites, **107** tests, **0** snapshots. *(No lint step is configured yet.)*

## Code map

| Area | Path |
| --- | --- |
| Screens | `src/screens/` |
| Components | `src/components/` |
| Navigation | `src/navigation/RootNavigator.tsx` |
| Market data, selectors, view models | `src/services/` |
| Favorites persistence | `src/services/favoritesStore.ts`, `src/hooks/useFavorites.tsx` |
| DebugParity diagnostics | `src/screens/DebugParityScreen.tsx`, `src/services/debugInvariants.ts` |
| Static demo data | `src/data/markets.json`, `src/data/timeseries.json` |
| Tests | Co-located `*.test.ts(x)` files under `src/` |

## DebugParity and reliability checks

The goal is to make bundled data and wiring diagnosable, not just “looks right in the simulator.”

All invariant **logic** lives in pure TypeScript ([`debugInvariants.ts`](src/services/debugInvariants.ts)); [`DebugParityScreen`](src/screens/DebugParityScreen.tsx) is the React Native consumer. Policies: [`docs/debug-gotchas.md`](docs/debug-gotchas.md). Full manual checklist: [`docs/testing.md`](docs/testing.md#debugparity-manual-checklist).

**DebugParity is support/debug tooling, not end-user remediation UI** — read-only observability; no client swap, favorites mutation, or force-refresh controls on this screen.

Open **Debug parity** from the markets header (debug icon).

DebugParity shows:

- validation counts from the market and time-series repositories
- invariant pass/fail rows from `runMarketDebugInvariants`
- app observability snapshots for favorites, freshness, and active client
- platform context such as OS, safe area, font scale, reduce motion, and color scheme

**Front-page rule:** the markets list does **not** show invariant failure banners to end users — only DebugParity surfaces the structured report.

### What the automated tests prove

The automated suites are small but deliberate; each one exists because it proves a specific contract between data, selectors, and UI wiring:

| Area             | Test file                                                                                 | Guarantees                                                                                                                                                                                            |
| ---------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Selectors        | `src/services/selectors.test.ts`                                                          | Normalized yes/no probabilities sum to ~1; even-odds idempotence; `selectSeriesBySide` partitions by side without re-sorting repository order                                                         |
| Repository       | `src/services/marketRepository.invariants.test.ts`                                        | List `categories`/`grouped` membership; `getValidationResults().total` matches client snapshot length; normalized rows are `isMarket`; duplicate `propid` in normalized data fails `duplicate_propid` |
| Debug invariants | `src/services/debugInvariants.test.ts`                                                    | Pure `runMarketDebugInvariants()` report: validation total, duplicate `propid`, orphan market/series direction, probability normalization (finite odds only)                                       |
| Order ticket     | `src/components/OrderTicketSheet.test.tsx`                                                | Empty stake shows validation error and disabled submit; valid stake clears error and enables submit (order math stays in `order.test.ts`)                                                             |
| Debug UI         | `src/screens/DebugParityScreen.test.tsx`, `src/components/DebugInvariantSummary.test.tsx` | Screen delegates to `runMarketDebugInvariants` and renders stable invariant **ids**; summary component shows id + pass/fail only (no summary prose)                                                   |

Manual E2E: list → detail favorite sync; DebugParity counts consistent with the repository. Automated device E2E with Detox/Maestro is not included — see [`docs/testing.md`](docs/testing.md).

## Current feature set

*For engineers who want more detail on product behavior and data boundaries. See also [`docs/architecture.md`](docs/architecture.md).*

### Markets list

**Search**

- Debounced text search (typing does not rebuild the list on every keystroke).
- Case-insensitive substring match across player name, category, question, and event label (after trimming input).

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

Partial validation issues are surfaced in **DebugParity**; they do not alone force the list into `error` if some markets are still valid.

**Pull-to-refresh and freshness**

The markets header adds a **static-data freshness trust layer** over the bundled snapshot: persisted “last refresh” time and in-session **“Cached data”** copy until the user refreshes. Network load failure with a retained snapshot behind an error banner remains future work.

### Favorites

Favorites are a watchlist of market `propid`s with optimistic UI and AsyncStorage persistence. A single `FavoritesProvider` keeps list and detail stars in sync; hydration is non-blocking and user toggles win over late storage reads.

Contributor notes: [`docs/favorites-gotchas.md`](docs/favorites-gotchas.md).

### Market data boundary

Market reads go through a typed `MarketClient` boundary (default: bundled static JSON). The repository owns loading, validation, caching, and time ordering; selectors partition already-sorted data for presentation. List filtering and layout use `buildMarketListViewModel(...)`; full-screen list state uses `deriveMarketListState(...)`.

See [`docs/markets-repository-gotchas.md`](docs/markets-repository-gotchas.md) for the client injection contract.

## Scope and limitations

- **Data:** bundled static JSON (`markets.json`, `timeseries.json`) — deterministic, not live.
- **Wagering:** order ticket validates stake input only; no bets are placed or settled.
- **Network:** no remote market feed, auth service, or payment integration in this demo.
- **Debug:** DebugParity is read-only; it does not mutate app state or fix data inline.
- **E2E:** automated device E2E is not included; see [`docs/testing.md`](docs/testing.md#manual-smoke-checklist).

## More documentation

- [Product scope](docs/product-scope.md) — product boundaries, in-scope paths, and explicit limits
- [Architecture overview](docs/architecture.md) — data flow, repositories, persistence, and DebugParity boundary
- [Testing strategy](docs/testing.md) — validation commands, test layers, and manual checklists

## Additional notes

### Engineering highlights

| Highlight | Why it matters |
| --- | --- |
| DebugParity diagnostics | Makes bundled data-health assumptions visible and testable |
| Favorites provider + persistence | Keeps list/detail state consistent across navigation |
| Explicit list states | Covers loading, empty, error, no-results, and ready paths |
| fontScale-aware list layout | Avoids fixed-height assumptions with Large Text |
| Order-ticket validation | Keeps CTA state and inline errors in sync |

### Accessibility

`getItemLayout` is enabled only when `fontScale <= 1.1`. With Large Text enabled, the list disables `getItemLayout` to avoid scroll-position issues from variable heights.

### Manual smoke checklist

Short version — full checklist in [`docs/testing.md`](docs/testing.md#manual-smoke-checklist).

- **Automated:** `npm run typecheck` and `npm test` pass; DebugParity invariant rows render without crashing.
- **Favorites:** list ↔ detail star stays in sync; persists across restart.
- **Markets list:** search, category chips, no-results, and pull-to-refresh preserve query/category/favorites.

### Additional screenshots

| What it shows | File |
| --- | --- |
| Category chip filter (**Longest Reception**) | [Open](docs/screenshots/week1-markets-category-longest-reception.png) |
| No results — query + category mismatch | [Open](docs/screenshots/week1-markets-no-results-austin-vs-interceptions.png) |
| No results with keyboard visible | [Open](docs/screenshots/week1-markets-no-results-maye-longest-reception.png) |
| Legacy markets list | [Open](docs/screenshots/IMG_1701-2fa663fc-1472-4a8f-87dc-9178bab88ae2.jpg) |
| Legacy debug parity | [Open](docs/screenshots/IMG_1710-e155fe7a-cc91-4cf0-a6be-6cb9de6dd5c6.jpg) |
| Price history chart | [Open](docs/screenshots/IMG_1703-f72566c0-d53d-4d5a-bd3a-3ad4137dd890.jpg) |

### Troubleshooting

- **Project incompatible with this version of Expo Go** → SDK mismatch (align SDK or downgrade via `expo install`).
- **Worklets mismatch** → Reanimated mismatch (fix with `npx expo install react-native-reanimated`).
- Metro/Babel issue around Reanimated: try removing the explicit `react-native-reanimated/plugin` entry and rely on Expo's preset.
