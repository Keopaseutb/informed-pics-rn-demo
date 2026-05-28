import TestRenderer, { act } from "react-test-renderer";
import { Text, TextInput } from "react-native";
import { OrderTicketSheet } from "./OrderTicketSheet";

const makeProps = () => ({
  visible: true,
  onClose: jest.fn(),
  yesDecimalOdds: 1.9,
  noDecimalOdds: 2.1,
});

const findStakeInput = (root: TestRenderer.ReactTestRenderer) =>
  root.root.findByType(TextInput);

const findSubmitCta = (root: TestRenderer.ReactTestRenderer) =>
  root.root.findByProps({ accessibilityLabel: "order-ticket-submit" });

// Coupled to current validation copy; tweak if stake messaging changes often.
const findValidationError = (root: TestRenderer.ReactTestRenderer) =>
  root.root
    .findAllByType(Text)
    .find((text) => text.props.children === "Enter a valid stake amount");

describe("OrderTicketSheet stake validation", () => {
  it("shows validation error and disables submit for empty stake", () => {
    const props = makeProps();
    let root!: TestRenderer.ReactTestRenderer;
    act(() => {
      root = TestRenderer.create(<OrderTicketSheet {...props} />);
    });

    expect(findValidationError(root)).toBeDefined();
    expect(findSubmitCta(root).props.accessibilityState?.disabled).toBe(true);
    expect(findSubmitCta(root).props.onPress).toBeUndefined();
  });

  it("clears validation and enables submit for valid stake", () => {
    const props = makeProps();
    let root!: TestRenderer.ReactTestRenderer;
    act(() => {
      root = TestRenderer.create(<OrderTicketSheet {...props} />);
    });

    const stakeInput = findStakeInput(root);
    act(() => {
      stakeInput.props.onChangeText("25");
    });

    expect(findValidationError(root)).toBeUndefined();

    const submit = findSubmitCta(root);
    expect(submit.props.accessibilityState?.disabled).toBe(false);
    expect(submit.props.onPress).toEqual(expect.any(Function));

    act(() => {
      submit.props.onPress();
    });
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });
});
