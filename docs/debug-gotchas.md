# Debug and data invariants: gotchas for later development

Week 3 treats **bundled static market data** as observable and testable. This doc captures policies that tests and `debugInvariants.ts` enforce.

**Single source of truth:** stable invariant ids and check logic live in [`src/services/debugInvariants.ts`](../src/services/debugInvariants.ts) (`MarketInvariantId`, `runMarketDebugInvariants`). README and this file **link** here — do not duplicate full invariant tables in multiple places.

## Duplicate `propid` policy (locked for Week 3)

- After normalization, every row in `getMarkets()` must have a **unique** `propid`.
- Duplicate `propid` values in normalized app data are **invalid** — favorites, detail routing, and persistence all assume stable unique keys.
- Tolerating duplicates would require a separate identity model (out of scope for this demo).
- `validateMarkets()` today only checks **shape** (`isMarket`); it does **not** dedupe or reject duplicate `propid` rows. Week 3 tests use `runMarketDebugInvariants()` / `duplicate_propid` (see `marketRepository.invariants.test.ts` and `debugInvariants.test.ts`).
- Commit 5 centralizes this as invariant id `duplicate_propid` in `runMarketDebugInvariants()`; DebugParity (Commit 6) renders that report.

## Validation total vs snapshot

- `getValidationResults().total` must equal the active client snapshot row count (`getSnapshotSync()` length), including invalid rows.
- `getValidationResults().valid` is the count of shape-valid normalized markets only.
- Mismatch between `total` and snapshot length usually means the repository and client are out of sync or caches were not cleared after a client swap.

## List data shape (`getMarketListData`)

- `categories` must match the sorted keys of `grouped`.
- Every market in `markets` must appear **exactly once** across `grouped` buckets (checked by stable `market.id`, not just row counts). Duplicating one market in a bucket while omitting another can pass a naive count check but must fail `list_data_duplicate_grouped_market` / `list_data_missing_grouped_market`.
- Each bucket’s rows must share that bucket’s `category`.
- Tests use `assertMarketListDataCategoryConsistency`; do not mutate `src/data/markets.json` in place to simulate bad data — inject a fake `MarketClient` or build inline `MarketListData` in tests.

## Test discipline

- **Fixture-break** means breaking data **in tests only**: inject a fake `MarketClient`, build inline `MarketListData`, or construct synthetic markets in memory. **Never** mutate bundled `src/data/markets.json`, timeseries JSON, or other production snapshot files in place to simulate failures.
- Any suite that calls `setMarketRepositoryClient` must call `resetMarketRepositoryClient()` in `afterEach` (module-level client state).
- Prefer fake client rows over importing production JSON in invariant tests.
- One fixture-break test per major invariant is enough; avoid combinatorial malformed datasets.

## Error message format

- Test helpers throw `invariant_id: human-readable message` (first `:` separates id from detail).
- Commit 5 `MarketInvariantId` values should align with these ids; Commit 6 DebugParity can parse on `:` and show the id separately from the message.

## List-data membership errors

| Invariant id | Meaning |
| --- | --- |
| `list_data_duplicate_grouped_market` | Same `market.id` appears more than once across grouped buckets |
| `list_data_unknown_grouped_market` | Grouped row references an `id` not present in `markets` |
| `list_data_missing_grouped_market` | A market in `markets` never appears in grouped |
| `list_data_count_mismatch` | Flat grouped row count ≠ `markets.length` (coarse; membership checks run first) |

## Orphan market vs series (Commit 5+)

| Invariant id | Meaning |
| --- | --- |
| `orphan_markets` | A normalized market exists (`markets[]`) but its `propid` is not present in caller-supplied `seriesPropIds` (market without series). |
| `orphan_series` | A `seriesPropIds` entry has no matching normalized market `propid` (series without market). |

`runMarketDebugInvariants()` in `debugInvariants.ts` is the single production implementation. DebugParity reads `orphanMarkets` / `orphanSeries` counts from the report.

## Probability normalization

- Uses the same path as `selectMarketHeader` / `normalizeYesNo`.
- Only markets with finite yes/no decimal odds are evaluated; invalid one-sided rows are skipped.
- Pass when `|yesProbNorm + noProbNorm - 1| < 0.01` (`PROBABILITY_NORMALIZATION_TOLERANCE`).

## Commit 3 vs Commit 5

- Commit 3 proves invariants with **test-local** helpers in `marketRepository.invariants.test.ts` (called from tests only, not production render paths).
- Commit 5 moves reusable checks into `debugInvariants.ts` — do not maintain two production implementations of the same logic.
- When promoting: run invariants from DebugParity / debug entry points only — not on every screen render. Prefer `__DEV__` or an explicit debug flag so list-membership checks do not run as hot-path O(n) work in production.
- Branch-complete coverage for each invariant id can live in `debugInvariants.test.ts` in Commit 5; avoid over-building every branch in Commit 3 repository tests.

## DebugParity screen and tests (Commit 6+)

- **Invariant rows:** DebugParity renders `debugReport.checks` via `DebugInvariantSummary` — stable `id` plus `pass` / `fail` only. Do not duplicate orphan/probability logic inline in the screen.
- **Read-only:** favorites count and persisted last-refresh ISO are snapshots only (no toggles, no client swap, no writes on this screen).
- **`DebugParityScreen.test.tsx`:** mock `runMarketDebugInvariants`, `getMarketDataFreshnessStore().loadLastUpdatedAt`, and repository/time-series getters. Wrap with `FavoritesProvider` + in-memory store fake (`store={noopStore}` — assert `store.load` was called so the suite never falls back to real AsyncStorage). **Do not** use real `MarketClient`, `setMarketRepositoryClient`, or `AsyncStorage` in this suite.
- Assert invariant rows via `accessibilityLabel` (`debug-invariant-{id}`, `debug-invariant-{id}-status`), not generic text like `"fail"`. `DebugInvariantSummary.test.tsx` covers pass/fail rendering and asserts `summary` prose is not shown.
- **Renaming `MarketInvariantId`:** update `debugInvariants.ts`, `DebugInvariantSummary` accessibility labels, both DebugParity tests, and this doc together — IDs are the stable UI contract.
- **Read-only boundary:** do not add “clear favorites”, “force refresh”, client swap, or other mutation controls on DebugParity; observability snapshots only.

## DebugParity must not diverge from `debugInvariants`

If `debugInvariants` and DebugParity ever diverge (e.g. someone re-adds inline orphan counts, probability checks, or set diffs in the screen), that is a **bug**. DebugParity must consume `runMarketDebugInvariants()` for invariant rows and report orphan counts — **one** production implementation.

**Pure TS vs RN boundary:** `runMarketDebugInvariants()` is a pure TypeScript report builder; `DebugParityScreen` is the React Native consumer that renders that report (it should not re-implement invariant logic).

## `seriesPropIds` is caller-built

`seriesPropIds` must be built by the **caller** (DebugParity: distinct `propId` from `getAllTimeSeries()`) and passed into `runMarketDebugInvariants`. Do not import or call `timeSeriesRepository` inside `debugInvariants.ts` to recompute keys — that breaks purity and makes args decorative.

## When adding a new invariant

1. Add to `MarketInvariantId` in `debugInvariants.ts`.
2. Implement the check in `runMarketDebugInvariants` (pure, args-only — no repository/globals).
3. Add a unit test in `debugInvariants.test.ts` (fixture-break test if the failure mode matters).
4. Ensure DebugParity renders the new **id** via `DebugInvariantSummary` — no inline duplicate logic in the screen.
5. Update this doc with a one-line meaning (table or bullet), not a second implementation.

## Bad DebugParity test example (do not do this)

```typescript
// BAD: hits real AsyncStorage / slow I/O, couples test to device state
await AsyncStorage.setItem("@market-demo:favorites:v1", "...");
render(<DebugParityScreen />);
```

Prefer mocked `runMarketDebugInvariants`, mocked `loadLastUpdatedAt`, repository/time-series fakes, and `FavoritesProvider` with an in-memory store. Assert `store.load` was called when injecting a fake store.
