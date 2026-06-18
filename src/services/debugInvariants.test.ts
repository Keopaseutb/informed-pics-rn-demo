import { Market } from "../types/market";
import * as selectors from "./selectors";
import {
  type MarketInvariantId,
  PROBABILITY_NORMALIZATION_TOLERANCE,
  runMarketDebugInvariants,
} from "./debugInvariants";

const makeMarket = (overrides: Partial<Market> = {}): Market => ({
  id: "debug-market",
  line: 1.5,
  unit: "yards",
  sport: "NFL",
  gameid: 1,
  propid: 900001,
  category: "Test",
  question: "Debug invariant market",
  startsat: "2026-02-08T23:30:00",
  eventlabel: "Home @ Away",
  playername: "Player",
  nodecimalodds: 2.1,
  noamericanodds: 110,
  yesdecimalodds: 1.9,
  yesamericanodds: -110,
  ...overrides,
});

const checkById = (
  report: ReturnType<typeof runMarketDebugInvariants>,
  id: MarketInvariantId
) => report.checks.find((row) => row.id === id);

describe("runMarketDebugInvariants", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("passes validation_total_matches_snapshot when totals align", () => {
    const report = runMarketDebugInvariants({
      markets: [makeMarket()],
      seriesPropIds: [900001],
      snapshotRowCount: 10,
      marketValidationTotal: 10,
    });

    expect(checkById(report, "validation_total_matches_snapshot")).toEqual(
      expect.objectContaining({ id: "validation_total_matches_snapshot", pass: true })
    );
  });

  it("fails validation_total_matches_snapshot when totals diverge", () => {
    const report = runMarketDebugInvariants({
      markets: [makeMarket()],
      seriesPropIds: [900001],
      snapshotRowCount: 10,
      marketValidationTotal: 9,
    });

    expect(checkById(report, "validation_total_matches_snapshot")).toEqual(
      expect.objectContaining({ id: "validation_total_matches_snapshot", pass: false })
    );
  });

  it("passes duplicate_propid when propids are unique", () => {
    const report = runMarketDebugInvariants({
      markets: [
        makeMarket({ propid: 900101, id: "a" }),
        makeMarket({ propid: 900102, id: "b" }),
      ],
      seriesPropIds: [900101, 900102],
      snapshotRowCount: 2,
      marketValidationTotal: 2,
    });

    expect(checkById(report, "duplicate_propid")).toEqual(
      expect.objectContaining({ id: "duplicate_propid", pass: true })
    );
  });

  it("fails duplicate_propid when normalized markets share a propid", () => {
    const report = runMarketDebugInvariants({
      markets: [
        makeMarket({ propid: 900201, id: "dup-a" }),
        makeMarket({ propid: 900201, id: "dup-b" }),
      ],
      seriesPropIds: [900201],
      snapshotRowCount: 2,
      marketValidationTotal: 2,
    });

    expect(checkById(report, "duplicate_propid")).toEqual(
      expect.objectContaining({ id: "duplicate_propid", pass: false })
    );
  });

  it("fails orphan_markets while orphan_series passes when a market has no series", () => {
    const report = runMarketDebugInvariants({
      markets: [makeMarket({ propid: 900301 })],
      seriesPropIds: [],
      snapshotRowCount: 1,
      marketValidationTotal: 1,
    });

    expect(checkById(report, "orphan_markets")).toEqual(
      expect.objectContaining({ id: "orphan_markets", pass: false })
    );
    expect(checkById(report, "orphan_series")).toEqual(
      expect.objectContaining({ id: "orphan_series", pass: true })
    );
    expect(report.orphanMarkets).toBe(1);
    expect(report.orphanSeries).toBe(0);
  });

  it("fails orphan_series while orphan_markets passes when series lacks a market", () => {
    const report = runMarketDebugInvariants({
      markets: [makeMarket({ propid: 900401 })],
      seriesPropIds: [900401, 900499],
      snapshotRowCount: 1,
      marketValidationTotal: 1,
    });

    expect(checkById(report, "orphan_markets")).toEqual(
      expect.objectContaining({ id: "orphan_markets", pass: true })
    );
    expect(checkById(report, "orphan_series")).toEqual(
      expect.objectContaining({ id: "orphan_series", pass: false })
    );
    expect(report.orphanMarkets).toBe(0);
    expect(report.orphanSeries).toBe(1);
  });

  it("excludes markets with missing or invalid one-sided odds from probability_normalization", () => {
    const report = runMarketDebugInvariants({
      markets: [
        makeMarket({
          propid: 900501,
          yesdecimalodds: 0,
          nodecimalodds: 2.1,
        }),
      ],
      seriesPropIds: [900501],
      snapshotRowCount: 1,
      marketValidationTotal: 1,
    });

    expect(checkById(report, "probability_normalization")).toEqual(
      expect.objectContaining({
        id: "probability_normalization",
        pass: true,
      })
    );
    expect(checkById(report, "probability_normalization")?.details).toContain(
      "no markets with finite yes/no decimal odds"
    );
  });

  it("passes probability_normalization for markets with finite yes/no odds", () => {
    const report = runMarketDebugInvariants({
      markets: [makeMarket({ yesdecimalodds: 1.9, nodecimalodds: 2.1 })],
      seriesPropIds: [900001],
      snapshotRowCount: 1,
      marketValidationTotal: 1,
    });

    expect(checkById(report, "probability_normalization")).toEqual(
      expect.objectContaining({ id: "probability_normalization", pass: true })
    );
    expect(PROBABILITY_NORMALIZATION_TOLERANCE).toBe(0.01);
  });

  it("fails probability_normalization when normalized probabilities do not sum to ~1", () => {
    jest.spyOn(selectors, "selectMarketHeader").mockReturnValue({
      yesProbRaw: 0.6,
      noProbRaw: 0.6,
      yesProbNorm: 0.6,
      noProbNorm: 0.5,
      displayTitle: "mock",
      playerName: "mock",
      line: 1.5,
      unit: "yards",
    });

    const report = runMarketDebugInvariants({
      markets: [makeMarket()],
      seriesPropIds: [900001],
      snapshotRowCount: 1,
      marketValidationTotal: 1,
    });

    expect(checkById(report, "probability_normalization")).toEqual(
      expect.objectContaining({ id: "probability_normalization", pass: false })
    );
  });
});
