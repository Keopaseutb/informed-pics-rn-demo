/**
 * Repository normalization and list-data invariants (Week 3 Commit 3).
 *
 * Uses injected fake MarketClient rows — never mutates bundled JSON imports.
 * Helpers here are test-local until Commit 5 promotes shared checks to debugInvariants.ts.
 */
import { isMarket } from "../utils/guards";
import { Market } from "../types/market";
import type { MarketClient, RawMarketItem } from "./marketClient";
import type { MarketListData } from "./marketRepository";
import {
  getMarketListData,
  getMarkets,
  getValidationResults,
  resetMarketRepositoryClient,
  setMarketRepositoryClient,
} from "./marketRepository";

const makeValidRow = (
  overrides: Partial<Record<string, unknown>> = {}
): RawMarketItem => ({
  id: "inv-test-market",
  line: 1.5,
  // Bundled JSON includes null units; isMarket allows unit === null.
  unit: null,
  sport: "NFL",
  gameid: 1,
  propid: 700001,
  category: "Test Category A",
  question: "Invariant test question",
  startsat: "2026-02-08T23:30:00",
  eventlabel: "Home @ Away",
  playername: "Invariant Tester",
  nodecimalodds: 1.9,
  noamericanodds: -110,
  yesdecimalodds: 1.9,
  yesamericanodds: -110,
  ...overrides,
});

const makeFakeClient = (rows: RawMarketItem[]): MarketClient => ({
  list: () => Promise.resolve(rows),
  getSnapshotSync: () => rows,
});

const makeFixtureMarket = (overrides: Partial<Market> = {}): Market => ({
  id: "fixture-market",
  line: 1.5,
  unit: "yards",
  sport: "NFL",
  gameid: 1,
  propid: 700001,
  category: "Test Category A",
  question: "Fixture market question",
  startsat: "2026-02-08T23:30:00",
  eventlabel: "Home @ Away",
  playername: "Fixture Player",
  nodecimalodds: 1.9,
  noamericanodds: -110,
  yesdecimalodds: 1.9,
  yesamericanodds: -110,
  ...overrides,
});

// Test-only invariant helpers; see docs/debug-gotchas.md and Commit 5 (debugInvariants.ts).
// Errors use `invariant_id: human-readable message` so Commit 5/6 can split on the first `:`.

/** Week 3 policy: duplicate propid in normalized data is invalid (see docs/debug-gotchas.md). */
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

const assertUniquePropIds = (markets: readonly Market[]): void => {
  const duplicates = findDuplicatePropIds(markets);
  if (duplicates.length > 0) {
    throw new Error(
      `duplicate_propid: normalized markets contain duplicate propid(s): ${[
        ...new Set(duplicates),
      ].join(", ")}`
    );
  }
};

const assertValidationTotalMatchesSnapshot = (
  validationTotal: number,
  snapshotRowCount: number
): void => {
  if (validationTotal !== snapshotRowCount) {
    throw new Error(
      `validation_total_mismatch: validation total ${validationTotal} !== snapshot row count ${snapshotRowCount}`
    );
  }
};

const assertMarketListDataCategoryConsistency = (
  data: MarketListData
): void => {
  const groupedKeys = Object.keys(data.grouped).sort();
  if (data.categories.join("|") !== groupedKeys.join("|")) {
    throw new Error(
      "list_data_category_mismatch: categories do not match grouped keys"
    );
  }

  const flatFromGrouped = Object.values(data.grouped).flat();

  for (const category of data.categories) {
    const rows = data.grouped[category] ?? [];
    if (!rows.every((market) => market.category === category)) {
      throw new Error(
        `list_data_category_rows_mismatch: grouped[${category}] contains wrong category`
      );
    }
  }

  const marketIds = new Set(data.markets.map((market) => market.id));
  const groupedIds = flatFromGrouped.map((market) => market.id);

  if (new Set(groupedIds).size !== groupedIds.length) {
    throw new Error(
      "list_data_duplicate_grouped_market: grouped contains duplicate market ids"
    );
  }

  for (const id of groupedIds) {
    if (!marketIds.has(id)) {
      throw new Error(
        "list_data_unknown_grouped_market: grouped contains market id not in markets"
      );
    }
  }

  if (groupedIds.length !== marketIds.size) {
    throw new Error(
      "list_data_missing_grouped_market: grouped does not contain every market exactly once"
    );
  }

  if (flatFromGrouped.length !== data.markets.length) {
    throw new Error(
      "list_data_count_mismatch: grouped market count does not match markets array"
    );
  }
};

describe("marketRepository invariants", () => {
  afterEach(() => {
    resetMarketRepositoryClient();
  });

  it("getMarketListData keeps categories consistent with grouped markets", () => {
    const rows = [
      makeValidRow({ propid: 700101, category: "Test Category A", id: "a1" }),
      makeValidRow({ propid: 700102, category: "Test Category B", id: "b1" }),
      makeValidRow({ propid: 700103, category: "Test Category A", id: "a2" }),
    ];

    setMarketRepositoryClient(makeFakeClient(rows));
    const listData = getMarketListData();

    expect(() => assertMarketListDataCategoryConsistency(listData)).not.toThrow();
    expect(listData.categories).toEqual(["Test Category A", "Test Category B"]);
    expect(listData.grouped["Test Category A"]).toHaveLength(2);
    expect(listData.grouped["Test Category B"]).toHaveLength(1);
  });

  it("fails loudly when list data categories disagree with grouped keys", () => {
    // Intentional invariant break: categories vs grouped keys.
    const inconsistent: MarketListData = {
      markets: [],
      categories: ["Only In Categories"],
      grouped: { "Only In Grouped": [] },
    };

    expect(() => assertMarketListDataCategoryConsistency(inconsistent)).toThrow(
      /list_data_category_mismatch/
    );
  });

  it("fails loudly when grouped markets duplicate one row and omit another", () => {
    const marketA = makeFixtureMarket({
      id: "grp-a",
      propid: 700801,
      category: "Cat A",
    });
    const marketB = makeFixtureMarket({
      id: "grp-b",
      propid: 700802,
      category: "Cat A",
    });
    // Intentional invariant break: marketA twice in grouped, marketB missing.
    // Fails on duplicate first; see missing-only test below for list_data_missing_grouped_market.
    const broken: MarketListData = {
      markets: [marketA, marketB],
      categories: ["Cat A"],
      grouped: { "Cat A": [marketA, marketA] },
    };

    expect(() => assertMarketListDataCategoryConsistency(broken)).toThrow(
      /list_data_duplicate_grouped_market/
    );
  });

  it("fails loudly when grouped markets omit a market", () => {
    const marketA = makeFixtureMarket({
      id: "grp-a",
      propid: 700811,
      category: "Cat A",
    });
    const marketB = makeFixtureMarket({
      id: "grp-b",
      propid: 700812,
      category: "Cat A",
    });
    // Intentional invariant break: marketB in markets but not in grouped.
    const broken: MarketListData = {
      markets: [marketA, marketB],
      categories: ["Cat A"],
      grouped: { "Cat A": [marketA] },
    };

    expect(() => assertMarketListDataCategoryConsistency(broken)).toThrow(
      /list_data_missing_grouped_market/
    );
  });

  it("getMarkets stays shape-valid while corrupted list data fails list invariant", () => {
    const rows = [
      makeValidRow({ propid: 700501, id: "mem-a" }),
      makeValidRow({ propid: 700502, id: "mem-b", question: "Second market" }),
    ];

    setMarketRepositoryClient(makeFakeClient(rows));
    const markets = getMarkets();

    expect(markets).toHaveLength(2);
    for (const market of markets) {
      expect(isMarket(market)).toBe(true);
    }

    const marketA = markets[0]!;
    const marketB = markets[1]!;
    const corrupted: MarketListData = {
      markets,
      categories: [marketA.category],
      grouped: { [marketA.category]: [marketA, marketA] },
    };

    expect(() => assertMarketListDataCategoryConsistency(corrupted)).toThrow(
      /list_data_duplicate_grouped_market/
    );
    expect(() => assertMarketListDataCategoryConsistency(getMarketListData())).not.toThrow();
  });

  it("getValidationResults total aligns with client snapshot row count", () => {
    const rows = [
      makeValidRow({ propid: 700201 }),
      makeValidRow({ propid: 700202, id: "row-2" }),
      { not: "a market" },
    ];

    setMarketRepositoryClient(makeFakeClient(rows));
    const snapshot = rows;
    const validation = getValidationResults();

    expect(() =>
      assertValidationTotalMatchesSnapshot(validation.total, snapshot.length)
    ).not.toThrow();
    expect(validation.total).toBe(3);
    expect(validation.valid).toBe(2);
  });

  it("fails loudly when validation total does not match snapshot row count", () => {
    expect(() => assertValidationTotalMatchesSnapshot(2, 3)).toThrow(
      /validation_total_mismatch/
    );
  });

  it("getMarkets returns only rows that satisfy isMarket", () => {
    const rows = [makeValidRow({ propid: 700301 }), { invalid: true }];

    setMarketRepositoryClient(makeFakeClient(rows));

    for (const market of getMarkets()) {
      expect(isMarket(market)).toBe(true);
    }
    expect(getMarkets()).toHaveLength(1);
  });

  it("bundled normalized markets have unique propid values", () => {
    const markets = getMarkets();
    expect(markets.length).toBeGreaterThan(0);
    expect(() => assertUniquePropIds(markets)).not.toThrow();
  });

  it("duplicate_propid fails loudly when normalized markets contain duplicate propids", () => {
    const duplicatePropId = 700401;
    const rows = [
      makeValidRow({ propid: duplicatePropId, id: "dup-a" }),
      makeValidRow({
        propid: duplicatePropId,
        id: "dup-b",
        question: "Second row same propid",
      }),
    ];

    setMarketRepositoryClient(makeFakeClient(rows));
    const markets = getMarkets();

    expect(markets).toHaveLength(2);
    expect(() => assertUniquePropIds(markets)).toThrow(/duplicate_propid/);
  });
});
