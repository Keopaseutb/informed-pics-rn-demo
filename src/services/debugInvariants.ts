import { Market } from "../types/market";
import { selectMarketHeader } from "./selectors";

/**
 * Bundled data health invariants (pure; no repository or JSON imports).
 *
 * Orphan definitions (must match DebugParity / docs/debug-gotchas.md):
 * - `orphan_markets`: normalized market `propid` has no series in `seriesPropIds`
 * - `orphan_series`: `seriesPropIds` entry has no matching normalized market `propid`
 */

/** Pass when `|yesProbNorm + noProbNorm - 1| < tolerance` (same path as selectMarketHeader). */
export const PROBABILITY_NORMALIZATION_TOLERANCE = 0.01;

export type MarketInvariantId =
  | "validation_total_matches_snapshot"
  | "duplicate_propid"
  | "orphan_markets"
  | "orphan_series"
  | "probability_normalization";

export type InvariantCheck = {
  id: MarketInvariantId;
  pass: boolean;
  summary: string;
  details?: string;
};

export type MarketDebugReport = {
  checks: InvariantCheck[];
  orphanMarkets: number;
  orphanSeries: number;
};

export type MarketPropId = Market["propid"];

export type RunMarketDebugInvariantsArgs = {
  markets: readonly Market[];
  /** Distinct series keys from the timeseries bundle (caller-built; not recomputed here). */
  seriesPropIds: readonly MarketPropId[];
  /** Raw snapshot row count from the active MarketClient. */
  snapshotRowCount: number;
  /** `getValidationResults().total` from the repository (caller-read). */
  marketValidationTotal: number;
};

const hasFiniteOddsPair = (market: Market): boolean => {
  if (
    !Number.isFinite(market.yesdecimalodds) ||
    !Number.isFinite(market.nodecimalodds) ||
    market.yesdecimalodds <= 0 ||
    market.nodecimalodds <= 0
  ) {
    return false;
  }

  const header = selectMarketHeader(market);
  return (
    Number.isFinite(header.yesProbRaw) &&
    Number.isFinite(header.noProbRaw) &&
    header.yesProbRaw > 0 &&
    header.noProbRaw > 0
  );
};

const findDuplicatePropIds = (markets: readonly Market[]): number[] => {
  const seen = new Set<number>();
  const duplicates: number[] = [];
  for (const market of markets) {
    if (seen.has(market.propid)) {
      duplicates.push(market.propid);
    } else {
      seen.add(market.propid);
    }
  }
  return duplicates;
};

export const runMarketDebugInvariants = (
  args: RunMarketDebugInvariantsArgs
): MarketDebugReport => {
  const marketPropIds = new Set(args.markets.map((market) => market.propid));
  const seriesPropIdSet = new Set(args.seriesPropIds);

  const orphanMarketPropIds = args.markets
    .filter((market) => !seriesPropIdSet.has(market.propid))
    .map((market) => market.propid);

  const orphanSeriesPropIds = args.seriesPropIds.filter(
    (propId) => !marketPropIds.has(propId)
  );

  const duplicatePropIds = findDuplicatePropIds(args.markets);

  const validationTotalMatches =
    args.marketValidationTotal === args.snapshotRowCount;

  const probabilityFailures: number[] = [];
  let probabilityEvaluated = 0;
  for (const market of args.markets) {
    if (!hasFiniteOddsPair(market)) {
      continue;
    }
    probabilityEvaluated += 1;
    const header = selectMarketHeader(market);
    const normSum = header.yesProbNorm + header.noProbNorm;
    if (Math.abs(normSum - 1) >= PROBABILITY_NORMALIZATION_TOLERANCE) {
      probabilityFailures.push(market.propid);
    }
  }

  const checks: InvariantCheck[] = [
    {
      id: "validation_total_matches_snapshot",
      pass: validationTotalMatches,
      summary: validationTotalMatches
        ? "validation total matches snapshot row count"
        : "validation total does not match snapshot row count",
      details: validationTotalMatches
        ? undefined
        : `validation total ${args.marketValidationTotal} !== snapshot ${args.snapshotRowCount}`,
    },
    {
      id: "duplicate_propid",
      pass: duplicatePropIds.length === 0,
      summary:
        duplicatePropIds.length === 0
          ? "normalized markets have unique propid values"
          : "duplicate propid values in normalized markets",
      details:
        duplicatePropIds.length === 0
          ? undefined
          : `duplicate propid(s): ${[...new Set(duplicatePropIds)].join(", ")}`,
    },
    {
      id: "orphan_markets",
      pass: orphanMarketPropIds.length === 0,
      summary:
        orphanMarketPropIds.length === 0
          ? "every market has a matching series propId"
          : "markets exist without matching series",
      details:
        orphanMarketPropIds.length === 0
          ? undefined
          : `orphan market propid(s): ${orphanMarketPropIds.join(", ")}`,
    },
    {
      id: "orphan_series",
      pass: orphanSeriesPropIds.length === 0,
      summary:
        orphanSeriesPropIds.length === 0
          ? "every series propId has a matching market"
          : "series propIds exist without matching markets",
      details:
        orphanSeriesPropIds.length === 0
          ? undefined
          : `orphan series propId(s): ${orphanSeriesPropIds.join(", ")}`,
    },
    {
      id: "probability_normalization",
      pass: probabilityFailures.length === 0,
      summary:
        probabilityFailures.length === 0
          ? "normalized yes/no probabilities sum to ~1"
          : "probability normalization failed for one or more markets",
      details:
        probabilityFailures.length === 0
          ? probabilityEvaluated === 0
            ? "no markets with finite yes/no decimal odds evaluated"
            : undefined
          : `failed propid(s): ${probabilityFailures.join(", ")}`,
    },
  ];

  return {
    checks,
    orphanMarkets: orphanMarketPropIds.length,
    orphanSeries: orphanSeriesPropIds.length,
  };
};
