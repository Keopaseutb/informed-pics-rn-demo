# Week 3 Notes Archive

This file is retained as implementation history. For the current public project overview, see the [README](../README.md) and [`docs/product-scope.md`](../product-scope.md), [`docs/architecture.md`](../architecture.md), [`docs/testing.md`](../testing.md).

---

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

## Commit 7 validation

Recorded after README Week 3 section and `debug-gotchas.md` completion. Last verified: **2026-05-28**.

```bash
npm run typecheck
npm test
```

- `npm run typecheck` — **pass** (2026-05-28).
- `npm test` — **pass**; 16 suites, 107 tests, 0 snapshots (2026-05-28).

**Docs (Commit 7):** README explains what each Week 3 test file proves, links here and to `debug-gotchas.md`, and adds a Debug Parity manual “if wrong, check X” table. `debug-gotchas.md` adds invariant refactor checklist, diverge rule, and bad-test example.

### README maintenance (Week 3 → Week 4)

- **`docs/archive/week3-notes.md`** retains commit-by-commit narrative. Public overview lives in README and `docs/product-scope.md` / `docs/architecture.md` / `docs/testing.md`.
- **“What the automated tests prove” table:** informational only. When test files are renamed, split, or moved, update that README table in the same change (same discipline as renaming `MarketInvariantId` — see `debug-gotchas.md`).
- **Architecture boundary stays reviewer-facing:** keep the “pure TS invariants (`debugInvariants.ts`) vs RN consumer (`DebugParityScreen`)” callout in README even if other detail moves into docs — it’s part of the proof framing.
- **Week 4 packaging:** prefer shortening or linking the top-level README rather than expanding Week 3 prose inline; pull detail from this file instead.

## Commit 8 validation

Recorded after README Week 3 screenshot embeds. Last verified: **2026-05-29**.

```bash
npm run typecheck
npm test
```

- `npm run typecheck` — **pass** (2026-05-29).
- `npm test` — **pass**; 16 suites, 107 tests, 0 snapshots (2026-05-29).

**Portfolio (Commit 8):** README embeds `week3-markets-debug-entry.png` and `week3-debug-parity-invariants.png` inline (side-by-side table) for GitHub reviewers.

### Screenshot framing (README vs LinkedIn)

- **Debug Parity shot:** Strong for repo proof — shows invariant ids, parity counts, favorites count, persisted last-refresh ISO, and `[dev]` bundled client label. For LinkedIn, prefer this image (or a crop) with a caption that it is a **static demo debug surface**, not live production data.
- **Markets shot:** “Last updated 11d ago” and “Cached data” are correct for this app’s **bundled static** freshness model; fine in README. For LinkedIn hero imagery, prefer Debug Parity unless the post copy explicitly calls out static-data observability.

## Week 3 complete (commits 1–8)

**End state:** deterministic selector and repository contracts under test; one wiring-level `OrderTicketSheet` stake test; bundled data health centralized in `runMarketDebugInvariants()` and observable on Debug Parity (invariant ids, read-only favorites/freshness/client snapshots). Markets list does not surface invariant failures to end users. README includes embedded Week 3 screenshots.

**Mechanical gate:** `npm run typecheck` + `npm test` green; fixture-break tests use fake clients / inline broken data only.

**Manual gate:** Debug Parity checklist in README; list → detail favorite sync (E2E manual); portfolio screenshots embedded in README.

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
| 7 — README + debug-gotchas | Done | README Week 3 section; debug-gotchas refactor checklist |
| 8 — optional Week 4 pull-forward | Done | README embedded screenshots; `week3-*.png` in `docs/screenshots/` |
