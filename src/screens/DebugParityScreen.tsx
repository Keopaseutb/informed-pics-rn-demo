import { useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  PixelRatio,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColorScheme } from "react-native";
import { DebugInvariantSummary } from "../components/DebugInvariantSummary";
import { useFavorites } from "../hooks/useFavorites";
import { colors, spacing, typography } from "../theme";
import { runMarketDebugInvariants } from "../services/debugInvariants";
import {
  getCategories,
  getMarkets,
  getValidationResults as getMarketValidation,
} from "../services/marketRepository";
import { getMarketDataFreshnessStore } from "../services/marketDataFreshnessStore";
import { staticJsonMarketClient } from "../services/staticJsonMarketClient";
import {
  getAllTimeSeries,
  getTimeSeriesForProp,
  getValidationResults as getSeriesValidation,
} from "../services/timeSeriesRepository";
import { selectMarketHeader } from "../services/selectors";

const BUNDLED_MARKET_CLIENT_LABEL = "bundled static (markets.json)";

export const DebugParityScreen = () => {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
  const { favorites, isHydrated: favoritesHydrated } = useFavorites();
  const [lastUpdatedAtIso, setLastUpdatedAtIso] = useState<string | null>(null);
  const [freshnessLoaded, setFreshnessLoaded] = useState(false);
  const isMountedRef = useRef(true);

  const marketFreshnessStore = useMemo(() => getMarketDataFreshnessStore(), []);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const iso = await marketFreshnessStore.loadLastUpdatedAt();
        if (!cancelled && isMountedRef.current) {
          setLastUpdatedAtIso(iso);
          setFreshnessLoaded(true);
        }
      } catch (err) {
        if (__DEV__) {
          console.warn("[debug-parity] Failed to load last refresh time.", err);
        }
        if (!cancelled && isMountedRef.current) {
          setLastUpdatedAtIso(null);
          setFreshnessLoaded(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [marketFreshnessStore]);

  const markets = getMarkets();
  const series = getAllTimeSeries();
  const marketValidation = getMarketValidation();
  const seriesValidation = getSeriesValidation();

  const parityRows = useMemo(() => {
    return markets.map((market) => {
      const points = getTimeSeriesForProp(market.propid);
      const header = selectMarketHeader(market);
      const rawSum = header.yesProbRaw + header.noProbRaw;
      const normSum = header.yesProbNorm + header.noProbNorm;
      return {
        propId: market.propid,
        label: market.question,
        count: points.length,
        rawSum,
        normSum,
      };
    });
  }, [markets]);

  const debugReport = useMemo(() => {
    const seriesPropIds = [...new Set(series.map((point) => point.propId))];
    const snapshotRowCount =
      staticJsonMarketClient.getSnapshotSync?.()?.length ??
      marketValidation.total;

    return runMarketDebugInvariants({
      markets,
      seriesPropIds,
      snapshotRowCount,
      marketValidationTotal: marketValidation.total,
    });
  }, [markets, series, marketValidation.total]);

  const orphanMarkets = debugReport.orphanMarkets;
  const orphanSeries = debugReport.orphanSeries;

  const freshnessDisplay = !freshnessLoaded
    ? "..."
    : lastUpdatedAtIso ?? "none";

  const platformRows = [
    { label: "Platform", value: `${Platform.OS} ${Platform.Version}` },
    {
      label: "Safe area (top/bottom)",
      value: `${Math.round(insets.top)} / ${Math.round(insets.bottom)}`,
    },
    {
      label: "Safe area (left/right)",
      value: `${Math.round(insets.left)} / ${Math.round(insets.right)}`,
    },
    { label: "Font scale", value: `${PixelRatio.getFontScale().toFixed(2)}` },
    {
      label: "Reduce motion",
      value: reduceMotion === null ? "..." : reduceMotion ? "true" : "false",
    },
    { label: "Color scheme", value: colorScheme ?? "unknown" },
    {
      label: "Shadow method",
      value: Platform.OS === "android" ? "elevation" : "shadow props",
    },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Debug parity</Text>

      <Text style={styles.sectionTitle}>Data parity checks</Text>
      <View style={styles.card}>
        <Text style={styles.rowText}>
          Markets: {marketValidation.valid} / {marketValidation.total}
        </Text>
        <Text style={styles.rowText}>
          Market validation errors: {marketValidation.errors.length}
        </Text>
        <Text style={styles.rowText}>
          Timeseries: {seriesValidation.valid} / {seriesValidation.total}
        </Text>
        <Text style={styles.rowText}>
          Timeseries validation errors: {seriesValidation.errors.length}
        </Text>
        <Text style={styles.rowText}>
          Categories: {getCategories().length}
        </Text>
        <Text style={styles.rowText}>
          Orphan markets: {orphanMarkets}
        </Text>
        <Text style={styles.rowText}>
          Orphan series: {orphanSeries}
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Data invariants</Text>
      <View style={styles.card}>
        <DebugInvariantSummary checks={debugReport.checks} />
      </View>

      <Text style={styles.sectionTitle}>App observability</Text>
      <View style={styles.card}>
        <Text style={styles.rowText}>
          Favorites: {favorites.ids.length}
          {favoritesHydrated ? "" : " (hydrating)"}
        </Text>
        <Text style={styles.rowText}>
          Last refresh (persisted): {freshnessDisplay}
        </Text>
        <Text style={styles.rowText}>
          Market client: {BUNDLED_MARKET_CLIENT_LABEL}
          {__DEV__ ? " [dev]" : ""}
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Parity detail (sample)</Text>
      <View style={styles.card}>
        {parityRows.slice(0, 12).map((row) => (
          <View key={row.propId} style={styles.parityRow}>
            <Text style={styles.rowLabel} numberOfLines={1}>
              {row.label}
            </Text>
            <Text
              style={[
                styles.rowValue,
                row.count === 0 ? { color: colors.noRed } : { color: colors.yesGreen },
              ]}
            >
              {row.count} pts
            </Text>
            <Text style={styles.rowValue}>
              raw {row.rawSum.toFixed(2)}
            </Text>
            <Text style={styles.rowValue}>
              norm {row.normSum.toFixed(2)}
            </Text>
          </View>
        ))}
      </View>

      <Text style={styles.sectionTitle}>Platform parity checks</Text>
      <View style={styles.card}>
        {platformRows.map((row) => (
          <View key={row.label} style={styles.parityRow}>
            <Text style={styles.rowLabel}>{row.label}</Text>
            <Text style={styles.rowValue}>{row.value}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  title: {
    ...typography.title,
    color: colors.textPrimary,
  },
  sectionTitle: {
    ...typography.subtitle,
    color: colors.textPrimary,
    marginTop: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowText: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  parityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.xs,
    gap: spacing.sm,
  },
  rowLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1,
    marginRight: spacing.sm,
  },
  rowValue: {
    ...typography.caption,
    color: colors.textPrimary,
  },
});
