import { StyleSheet, Text, View } from "react-native";
import type { InvariantCheck } from "../services/debugInvariants";
import { colors, spacing, typography } from "../theme";

export type DebugInvariantSummaryProps = {
  checks: readonly InvariantCheck[];
};

export const DebugInvariantSummary = ({ checks }: DebugInvariantSummaryProps) => (
  <View>
    {checks.map((check) => (
      <View key={check.id} style={styles.row}>
        <Text style={styles.id} accessibilityLabel={`debug-invariant-${check.id}`}>
          {check.id}
        </Text>
        <Text
          style={[styles.status, check.pass ? styles.pass : styles.fail]}
          accessibilityLabel={`debug-invariant-${check.id}-status`}
        >
          {check.pass ? "pass" : "fail"}
        </Text>
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.xs,
    gap: spacing.sm,
  },
  id: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1,
  },
  status: {
    ...typography.caption,
    fontWeight: "600",
    textTransform: "lowercase",
  },
  pass: {
    color: colors.yesGreen,
  },
  fail: {
    color: colors.noRed,
  },
});
