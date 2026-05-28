import { Market } from "../types/market";
import { ParsedTimePoint } from "../types/timeseries";
import { decimalToImpliedProb } from "../utils/odds";
import { selectMarketHeader, selectSeriesBySide } from "./selectors";

const makeMarket = (overrides: Partial<Market> = {}): Market => ({
  id: "market-1",
  line: 25.5,
  unit: "yards",
  sport: "NFL",
  gameid: 1,
  propid: 101,
  category: "Receiving Yards",
  question: "Fixture Player Receiving Yards O/U 25.5",
  startsat: "2026-02-08T23:30:00",
  eventlabel: "Fixture Event",
  playername: "Fixture Player",
  nodecimalodds: 2.1,
  noamericanodds: 110,
  yesdecimalodds: 1.9,
  yesamericanodds: -110,
  ...overrides,
});

const makePoint = (
  overrides: Partial<ParsedTimePoint> & Pick<ParsedTimePoint, "rn" | "side">
): ParsedTimePoint => ({
  line: 25.5,
  unit: "yards",
  propId: 101,
  recordedAt: "2026-02-08T20:00:00Z",
  oddsDecimal: 1.9,
  oddsAmerican: -110,
  epochMs: 1_700_000_000_000,
  ...overrides,
});

describe("selectMarketHeader", () => {
  it("normalizes implied probabilities to ~1", () => {
    const market = makeMarket();
    const header = selectMarketHeader(market);

    expect(header.yesProbNorm + header.noProbNorm).toBeCloseTo(1, 6);
    expect(header.yesProbRaw).toBeCloseTo(
      decimalToImpliedProb(market.yesdecimalodds),
      6
    );
    expect(header.noProbRaw).toBeCloseTo(
      decimalToImpliedProb(market.nodecimalodds),
      6
    );
    expect(header.yesProbRaw + header.noProbRaw).not.toBeCloseTo(1, 6);
    expect(header.yesProbNorm).not.toBeCloseTo(header.yesProbRaw, 6);
    expect(header.noProbNorm).not.toBeCloseTo(header.noProbRaw, 6);
  });

  it("keeps normalized probabilities equal to raw probabilities when decimal odds are even", () => {
    const market = makeMarket({
      yesdecimalodds: 2,
      nodecimalodds: 2,
    });
    const header = selectMarketHeader(market);

    expect(header.yesProbRaw).toBeCloseTo(0.5, 6);
    expect(header.noProbRaw).toBeCloseTo(0.5, 6);
    expect(header.yesProbNorm).toBeCloseTo(header.yesProbRaw, 6);
    expect(header.noProbNorm).toBeCloseTo(header.noProbRaw, 6);
  });

  it("passes through display fields (structure only)", () => {
    const market = makeMarket();
    const header = selectMarketHeader(market);

    expect(header).toEqual({
      yesProbRaw: expect.any(Number),
      noProbRaw: expect.any(Number),
      yesProbNorm: expect.any(Number),
      noProbNorm: expect.any(Number),
      displayTitle: market.question,
      playerName: market.playername,
      line: market.line,
      unit: market.unit,
    });
  });
});

describe("selectSeriesBySide", () => {
  it("preserves repository ordering when partitioning", () => {
    const points: ParsedTimePoint[] = [
      makePoint({ rn: 1, side: "over", epochMs: 300 }),
      makePoint({ rn: 2, side: "under", epochMs: 100 }),
      makePoint({ rn: 3, side: "over", epochMs: 200 }),
      makePoint({ rn: 4, side: "under", epochMs: 400 }),
    ];

    const { overPoints, underPoints } = selectSeriesBySide(points);

    expect(overPoints.map((p) => p.rn)).toEqual([1, 3]);
    expect(underPoints.map((p) => p.rn)).toEqual([2, 4]);
    expect(overPoints.every((p) => p.side === "over")).toBe(true);
    expect(underPoints.every((p) => p.side === "under")).toBe(true);
  });

  it("does not sort by time when partitioning over points", () => {
    const points = [
      makePoint({ rn: 2, side: "over", epochMs: 200 }),
      makePoint({ rn: 1, side: "over", epochMs: 100 }),
    ];

    const { overPoints } = selectSeriesBySide(points);

    expect(overPoints.map((p) => p.rn)).toEqual([2, 1]);
  });

  it("returns empty partitions safely", () => {
    const overOnly = [
      makePoint({ rn: 1, side: "over" }),
      makePoint({ rn: 2, side: "over" }),
    ];
    const underOnly = [makePoint({ rn: 3, side: "under" })];

    expect(selectSeriesBySide(overOnly)).toEqual({
      overPoints: overOnly,
      underPoints: [],
    });
    expect(selectSeriesBySide(underOnly)).toEqual({
      overPoints: [],
      underPoints: underOnly,
    });
    expect(selectSeriesBySide([])).toEqual({
      overPoints: [],
      underPoints: [],
    });
  });
});
