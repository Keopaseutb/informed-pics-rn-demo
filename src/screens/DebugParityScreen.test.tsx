import TestRenderer, { act } from "react-test-renderer";
import { FavoritesProvider } from "../hooks/useFavorites";
import { runMarketDebugInvariants } from "../services/debugInvariants";
import { DebugParityScreen } from "./DebugParityScreen";

jest.mock("../services/debugInvariants", () => ({
  ...jest.requireActual("../services/debugInvariants"),
  runMarketDebugInvariants: jest.fn(),
}));

jest.mock("../services/marketRepository", () => ({
  getCategories: jest.fn(() => []),
  getMarkets: jest.fn(() => []),
  getValidationResults: jest.fn(() => ({
    valid: 0,
    total: 0,
    errors: [],
  })),
}));

jest.mock("../services/timeSeriesRepository", () => ({
  getAllTimeSeries: jest.fn(() => []),
  getTimeSeriesForProp: jest.fn(() => []),
  getValidationResults: jest.fn(() => ({
    valid: 0,
    total: 0,
    errors: [],
  })),
}));

jest.mock("../services/staticJsonMarketClient", () => ({
  staticJsonMarketClient: {
    getSnapshotSync: () => [],
  },
}));

const mockLoadLastUpdatedAt = jest.fn().mockResolvedValue(null);

jest.mock("../services/marketDataFreshnessStore", () => ({
  getMarketDataFreshnessStore: jest.fn(() => ({
    loadLastUpdatedAt: mockLoadLastUpdatedAt,
    saveLastUpdatedAt: jest.fn(),
  })),
}));

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

const noopFavoritesStore = {
  load: jest.fn().mockResolvedValue(null),
  save: jest.fn().mockResolvedValue(undefined),
  clear: jest.fn().mockResolvedValue(undefined),
};

describe("DebugParityScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLoadLastUpdatedAt.mockResolvedValue(null);
    (runMarketDebugInvariants as jest.Mock).mockReturnValue({
      checks: [
        {
          id: "duplicate_propid",
          pass: false,
          summary: "duplicate propid values in normalized markets",
          details: "duplicate propid(s): 1",
        },
        {
          id: "validation_total_matches_snapshot",
          pass: true,
          summary: "validation total matches snapshot row count",
        },
      ],
      orphanMarkets: 2,
      orphanSeries: 1,
    });
  });

  it("renders invariant rows from runMarketDebugInvariants report", async () => {
    let root!: TestRenderer.ReactTestRenderer;

    await act(async () => {
      root = TestRenderer.create(
        <FavoritesProvider store={noopFavoritesStore}>
          <DebugParityScreen />
        </FavoritesProvider>
      );
      await Promise.resolve();
    });

    expect(runMarketDebugInvariants).toHaveBeenCalled();
    expect(noopFavoritesStore.load).toHaveBeenCalled();
    expect(mockLoadLastUpdatedAt).toHaveBeenCalled();

    expect(
      root.root.findByProps({
        accessibilityLabel: "debug-invariant-duplicate_propid",
      }).props.children
    ).toBe("duplicate_propid");

    expect(
      root.root.findByProps({
        accessibilityLabel: "debug-invariant-duplicate_propid-status",
      }).props.children
    ).toBe("fail");

    expect(
      root.root.findByProps({
        accessibilityLabel: "debug-invariant-validation_total_matches_snapshot",
      }).props.children
    ).toBe("validation_total_matches_snapshot");
  });
});
