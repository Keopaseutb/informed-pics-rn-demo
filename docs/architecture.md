# Architecture Overview

This document explains the main module boundaries and data flow so reviewers can quickly map the app from bundled data to React Native screens.

## Navigation

Native stack (`src/navigation/RootNavigator.tsx`):

| Screen | Route | Role |
| --- | --- | --- |
| Markets | `Markets` | Searchable list, category chips, freshness banner, debug entry |
| Market detail | `MarketDetail` | Header, chart, vig tooltip, order ticket, favorite toggle |
| DebugParity | `DebugParity` | Read-only diagnostics (not product remediation UI) |

`FavoritesProvider` wraps navigation so list and detail share favorite state.

## Data flow (static demo)

```
src/data/*.json
       ↓
MarketClient (default: staticJsonMarketClient)
       ↓
marketRepository / timeSeriesRepository  (load, validate, cache, sort)
       ↓
selectors + marketListViewModel          (partition / filter / list state)
       ↓
screens + components                     (React Native UI)
```

- **Repositories** own validate-once loading and normalized market rows.
- **Selectors** receive already-sorted repository data; they partition or shape for presentation only.
- **Screens** call repositories/selectors; they do not re-implement normalization or invariant logic.

## MarketClient boundary

Market reads go through `MarketClient` (default: bundled static JSON via `getSnapshotSync()`). The repository normalizes from the active client. In this demo the client boundary is **synchronous**; a future async network client is a v2 direction (see [`product-scope.md`](product-scope.md)).

Tests can inject fake clients; see [`markets-repository-gotchas.md`](markets-repository-gotchas.md).

List layout and filtering: `buildMarketListViewModel(...)` and `deriveMarketListState(...)` in `src/services/marketListViewModel.ts`.

## Favorites persistence

- **Store:** `src/services/favoritesStore.ts` (AsyncStorage)
- **Provider:** `src/hooks/useFavorites.tsx` mounted above navigation
- Optimistic toggles, async serialized writes, non-blocking hydration (user action wins over late storage)

See [`favorites-gotchas.md`](favorites-gotchas.md) for edge cases.

## Freshness

`marketDataFreshnessStore` persists a canonical ISO timestamp on pull-to-refresh. Markets header shows session **Cached data** copy until refresh; **Last updated …** survives restarts. Labels reflect **persisted last-refresh time for the bundled sample data**, not a live feed.

## DebugParity and invariants

**Pure TypeScript:** `runMarketDebugInvariants()` in `src/services/debugInvariants.ts` — args only, no repository imports.

**React Native consumer:** `DebugParityScreen` builds `seriesPropIds` from time-series data, calls the report, renders invariant rows via `DebugInvariantSummary` (stable ids + pass/fail only). The screen may assemble inputs for the report, but invariant definitions and pass/fail logic stay in `debugInvariants.ts`.

The markets list does **not** surface invariant failures to end users.

Policies and invariant ids: [`debug-gotchas.md`](debug-gotchas.md). Manual DebugParity expectations: [`testing.md`](testing.md#debugparity-manual-checklist).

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
| Tests | Co-located `*.test.ts(x)` under `src/` |
