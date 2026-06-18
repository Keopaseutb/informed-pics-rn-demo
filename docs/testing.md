# Testing Strategy

This document summarizes the validation commands, automated test layers, and manual smoke paths used to verify the demo.

## Validation commands

```bash
npm run typecheck
npm test
```

Last recorded baseline: **16** test suites, **107** tests, **0** snapshots. No lint step is configured yet.

**Environment:** Node.js 20+; last verified with Node 22.x on Expo SDK 54.

## Test layers

| Layer | Examples | What it proves |
| --- | --- | --- |
| Pure utilities | `odds.test.ts`, `order.test.ts`, `isoInstant.test.ts` | Odds math, order stake rules, strict ISO parsing |
| Selectors | `selectors.test.ts` | Normalized probabilities, side partitioning without re-sort |
| Repository invariants | `marketRepository.invariants.test.ts`, `marketRepository.clientSwap.test.ts` | List shape, validation totals, client swap/reset discipline |
| Debug invariants | `debugInvariants.test.ts` | `runMarketDebugInvariants()` report contracts |
| Persistence | `favoritesStore.test.ts`, `useFavorites.test.tsx`, `marketDataFreshnessStore.test.ts` | AsyncStorage behavior, hydration races, freshness store |
| View models | `marketListViewModel.test.ts`, `marketsFreshness.test.ts` | List state derivation, freshness copy |
| UI wiring | `OrderTicketSheet.test.tsx`, `DebugParityScreen.test.tsx`, `DebugInvariantSummary.test.tsx` | Stake validation CTA behavior; DebugParity delegation to the invariants module and observability props |

README summarizes the highest-signal suites in [What the automated tests prove](../README.md#what-the-automated-tests-prove).

## Fixture-break discipline

Invariant failure modes are tested with **in-memory fakes** or injected clients — not by mutating bundled `src/data/*.json`. See [`debug-gotchas.md`](debug-gotchas.md#test-discipline).

## Manual smoke checklist

**Automated**

- `npm run typecheck` and `npm test` pass
- DebugParity invariant rows render for pass and fail without crashing the screen

**Favorites**

- Star toggle consistent on list and detail
- Favorites persist across app restart
- Toggle before hydration completes is not clobbered by late storage

**Markets list**

- Loading → populated list
- Search narrows after debounce; clear search restores full list
- Category chip filters; **All** shows every category with data
- No matches: “No markets found” below search and chips
- Pull-to-refresh preserves search, category, and favorites
- **Cached data** until refresh; **Last updated …** persists across restarts

**Detail and order**

- Detail opens from list; vig tooltip appears
- Order ticket: empty stake shows error and disabled submit; valid stake enables submit
- DebugParity loads validation counts, invariant rows, observability snapshots, platform checks

**Manual E2E**

- List → detail: favorite star stays in sync
- DebugParity validation counts consistent with repository state (see [DebugParity manual checklist](#debugparity-manual-checklist) below)

Automated device E2E with Detox/Maestro is **not included** in this demo — the scope is unit/wiring tests plus the manual paths above.

## DebugParity manual checklist

Open **Debug parity** from the markets header (debug icon). DebugParity is read-only support tooling — no client swap, favorites mutation, or force-refresh on this screen.

| Section | What you should see | If this looks wrong, check |
| --- | --- | --- |
| **Data parity checks** | Market/timeseries validation valid/total counts; orphan market/series counts | [`marketRepository`](../src/services/marketRepository.ts), [`timeSeriesRepository`](../src/services/timeSeriesRepository.ts); orphan counts from [`runMarketDebugInvariants`](../src/services/debugInvariants.ts) |
| **Data invariants** | One row per invariant **id** with `pass` or `fail` | [`debugInvariants.ts`](../src/services/debugInvariants.ts); [`DebugInvariantSummary`](../src/components/DebugInvariantSummary.tsx) |
| **App observability** | Favorites count; persisted last-refresh ISO or `none`; client `bundled static (markets.json)` | [`useFavorites`](../src/hooks/useFavorites.tsx), [`favoritesStore`](../src/services/favoritesStore.ts), [`marketDataFreshnessStore`](../src/services/marketDataFreshnessStore.ts), [`staticJsonMarketClient`](../src/services/staticJsonMarketClient.ts) |
| **Parity detail (sample)** | Per-market series point counts and raw/norm probability sums | [`selectMarketHeader`](../src/services/selectors.ts), [`getTimeSeriesForProp`](../src/services/timeSeriesRepository.ts) |
| **Platform parity checks** | OS, safe area, font scale, reduce motion, color scheme | Device / simulator settings |

## Contributor references

- Invariant policies: [`debug-gotchas.md`](debug-gotchas.md)
- Favorites edge cases: [`favorites-gotchas.md`](favorites-gotchas.md)
- MarketClient injection: [`markets-repository-gotchas.md`](markets-repository-gotchas.md)
