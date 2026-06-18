# Product Scope

This document defines the product boundaries of the demo: what is implemented, what is intentionally out of scope, and why the app uses bundled static data.

## What this demo models

Informed Picks RN Demo is a **mobile product engineering sample** for trust-sensitive prediction-market style player props: searchable lists, detail views, order-ticket validation, local favorites, freshness cues, and a DebugParity diagnostics surface.

It is aimed at reviewers evaluating React Native / Expo UI craft, state modeling, persistence, and testable data boundaries — not at live wagering users.

## Current product paths

- Browse bundled market and time-series data
- Search and filter markets by text and category
- Open market detail (normalized probability, pricing context, vig tooltip, price history)
- Validate stake input on a local order ticket (no bet placement)
- Toggle and persist favorites across list and detail
- Pull-to-refresh with static-data freshness labels (**Cached data**, **Last updated …**)
- Open DebugParity for read-only data-health and observability snapshots

## Intentionally out of scope

- Real-money betting or settlement
- Live sportsbook or odds API integration
- Authentication, accounts, backend services, or payments
- Production wagering functionality
- **Advice:** no betting advice, recommendations, or real-money wagering decisions
- Automated device E2E (Detox/Maestro) — manual smoke paths only (see [`testing.md`](testing.md#manual-smoke-checklist))

## Why static bundled data

Markets and time series ship as **bundled JSON** (`src/data/markets.json`, `src/data/timeseries.json`). That keeps the demo:

- **Deterministic** — reviewers see the same data and invariants on every run
- **Reviewable** — DebugParity and unit tests can assert contracts without network flakiness
- **Focused** — the proof is mobile UI, state, persistence, and reliability boundaries, not provider integration

Freshness UI reflects **persisted last-refresh time** for the packaged sample data, not a live feed.

## Possible v2 directions (not implemented)

- Async `MarketClient` with network fetch, error banners, and retained last-good snapshot
- Filtered favorites view or dedicated watchlist screen
- Automated E2E on a pinned Expo dev build
- Optional lint/format CI gate

For architecture and testing detail, see [`architecture.md`](architecture.md) and [`testing.md`](testing.md).
