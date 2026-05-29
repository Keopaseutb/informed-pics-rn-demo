# Week 3 — Reliability, Testing, Debug

Notes for the Week 3 branch (`week3-Reliability-Testing-Debug`). Canonical before/after narrative for Week 4 packaging.

## Starting baseline

Recorded at Week 3 kickoff (Commit 1). Last verified: **2026-05-28**.

### Validation commands

```bash
npm run typecheck
npm test
```

### Results

- `npm run typecheck` — **pass** (2026-05-28).
- `npm test` — **pass**; 10 suites, 78 tests, 0 snapshots (2026-05-28).

### Environment

- Node: v22.17.0
- npm: 11.4.2
- Platform: macOS (Darwin)

### Branch context

- Week 3 branch starts from: `main` at `fbcc68f` (Week 2 merge: favorites, MarketClient, static freshness).
- Week 2 merged features: favorites provider, MarketClient boundary, static freshness banner.

**Gate before Commit 2:** typecheck and test must stay green. If either fails, fix or document blockers here before starting Commit 2.

## Commit 2 validation

Recorded after `selectors.test.ts` (selector contract tests). Last verified: **2026-05-28**.

```bash
npm run typecheck
npm test
```

- `npm run typecheck` — **pass** (2026-05-28).
- `npm test` — **pass**; 11 suites, 84 tests, 0 snapshots (2026-05-28).

**Selector guarantees (Commit 2):** market selectors guarantee normalized yes/no probabilities and stable partitioning of time series by side (repository order preserved; no re-sort).

**Gate before Commit 3:** typecheck and test must stay green.

## Commit 3 validation

Recorded after `marketRepository.invariants.test.ts` and `docs/debug-gotchas.md`. Last verified: **2026-05-28**.

```bash
npm run typecheck
npm test
```

- `npm run typecheck` — **pass** (2026-05-28).
- `npm test` — **pass**; 12 suites, 94 tests, 0 snapshots (2026-05-28).

**Repository guarantees (Commit 3):** list data categories match grouped markets; validation `total` matches client snapshot row count; normalized markets satisfy `isMarket`; duplicate `propid` in normalized data is invalid (test-local `duplicate_propid` check until Commit 5 `debugInvariants`).

**Gate before Commit 4:** typecheck and test must stay green.

## Commit 4 validation

Recorded after `OrderTicketSheet.test.tsx`. Last verified: **2026-05-28**.

```bash
npm run typecheck
npm test
```

- `npm run typecheck` — **pass** (2026-05-28).
- `npm test` — **pass**; 13 suites, 96 tests, 0 snapshots (2026-05-28).

**Component guarantee (Commit 4):** OrderTicketSheet shows stake validation for empty input and enables submit when stake is valid (wiring-level test; order math remains in `order.test.ts`).

**Gate before Commit 5:** typecheck and test must stay green.

## Commit 5 validation

Recorded after `debugInvariants.ts` and `debugInvariants.test.ts`. Last verified: **2026-05-28**.

```bash
npm run typecheck
npm test
```

- `npm run typecheck` — **pass** (2026-05-28).
- `npm test` — **pass**; 14 suites, 105 tests, 0 snapshots (2026-05-28).

**Debug guarantees (Commit 5):** `runMarketDebugInvariants()` centralizes validation total, duplicate `propid`, orphan market/series direction, and probability normalization; DebugParity consumes orphan counts from the report.

**Gate before Commit 6:** typecheck and test must stay green.

## Commit 6 validation

Recorded after DebugParity extensions and `DebugParityScreen.test.tsx`. Last verified: **2026-05-28**.

```bash
npm run typecheck
npm test
```

- `npm run typecheck` — **pass** (2026-05-28).
- `npm test` — **pass**; 16 suites, 107 tests, 0 snapshots (2026-05-28).

**DebugParity guarantees (Commit 6):** invariant summary rows from `runMarketDebugInvariants`; read-only favorites count, persisted freshness ISO, and bundled market client label; screen test mocks invariants/freshness/repos (no real AsyncStorage or client swap).

**Gate before Commit 7:** typecheck and test must stay green.

## E2E scope (Week 3)

- Simple E2E path in plan is **manual** verification only.
- Automated E2E (Detox, Maestro, etc.) is **not** in Week 3 scope.

## Talk track (reuse for interviews / LinkedIn)

> I tested deterministic selector/repository contracts, added one wiring-level component test, and made bundled data health observable through DebugParity.

## Commit log

| Commit | Status | Notes |
|--------|--------|-------|
| 1 — baseline + typecheck gate | Done | This file; no runtime changes |
| 2 — selector contracts | Done | `selectors.test.ts` — 6 contract tests |
| 3 — repository invariants | Done | `marketRepository.invariants.test.ts` — 10 tests; `docs/debug-gotchas.md` |
| 4 — OrderTicketSheet test | Done | `OrderTicketSheet.test.tsx` — 2 stake validation tests |
| 5 — debugInvariants module | Done | `debugInvariants.ts` + 9 tests; DebugParity orphan counts |
| 6 — DebugParity extensions | Done | invariant rows, observability section, `DebugParityScreen.test.tsx` |
| 7 — README + debug-gotchas | Pending | |
| 8 — optional Week 4 pull-forward | Optional | |
