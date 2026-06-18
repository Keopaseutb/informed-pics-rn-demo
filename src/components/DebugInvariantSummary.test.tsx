import TestRenderer, { act } from "react-test-renderer";
import { DebugInvariantSummary } from "./DebugInvariantSummary";

describe("DebugInvariantSummary", () => {
  it("renders invariant ids and pass/fail status labels", () => {
    let root!: TestRenderer.ReactTestRenderer;
    act(() => {
      root = TestRenderer.create(
        <DebugInvariantSummary
          checks={[
            { id: "duplicate_propid", pass: false, summary: "ignored" },
            {
              id: "validation_total_matches_snapshot",
              pass: true,
              summary: "ignored",
            },
          ]}
        />
      );
    });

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
        accessibilityLabel: "debug-invariant-validation_total_matches_snapshot-status",
      }).props.children
    ).toBe("pass");

    // Presentational contract: id + pass/fail only — never render check.summary prose.
    expect(() =>
      root.root.findByProps({ children: "ignored" })
    ).toThrow();
  });
});
