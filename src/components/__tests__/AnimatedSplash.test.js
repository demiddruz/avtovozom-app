import React from "react";
import renderer, { act } from "react-test-renderer";
import { AppState } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { AnimatedSplash } from "../AnimatedSplash";
import { OriginalBrandMark } from "../OriginalBrandMark";
import { SiteWordmark } from "../SiteWordmark";
import { startDriveHaptics } from "../../utils/driveHaptics";
import { colors } from "../../theme/colors";

jest.mock("../../utils/driveHaptics", () => ({ startDriveHaptics: jest.fn() }));
jest.mock("react-native-reanimated", () => {
  const mock = require("react-native-reanimated/mock");
  return {
    ...mock,
    useReducedMotion: jest.fn(),
    useSharedValue: value => require("react").useRef({ value }).current,
    withTiming: value => value, withDelay: (_, value) => value,
    ReduceMotion: { Never: "never" },
  };
});

const originalState = AppState.currentState;
let tree;
beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  AppState.currentState = "active";
  useReducedMotion.mockReturnValue(false);
});
afterEach(() => {
  act(() => tree?.unmount());
  AppState.currentState = originalState;
  jest.useRealTimers();
});

it("waits for the blue logo, plays once, then stops feedback on unmount", () => {
  const stop = jest.fn();
  startDriveHaptics.mockReturnValue(stop);
  const finish = jest.fn();
  act(() => { tree = renderer.create(<AnimatedSplash ready onFinish={finish} />); });
  const mark = tree.root.findByType(OriginalBrandMark);
  expect(mark.props.color).toBe(colors.accentHover);
  expect(tree.root.findByType(SiteWordmark).props.color).toBe(colors.accentHover);
  expect(startDriveHaptics).not.toHaveBeenCalled();
  act(() => mark.props.onReady());
  expect(startDriveHaptics).toHaveBeenCalledWith(1020);
  act(() => { jest.advanceTimersByTime(1600); });
  act(() => { tree.update(<AnimatedSplash ready onFinish={finish} />); });
  expect(startDriveHaptics).toHaveBeenCalledTimes(1);
  act(() => tree.unmount());
  expect(stop).toHaveBeenCalledTimes(1);
});

it("displays the full wordmark silently with reduced motion", () => {
  useReducedMotion.mockReturnValue(true);
  act(() => { tree = renderer.create(<AnimatedSplash ready onFinish={jest.fn()} />); });
  act(() => tree.root.findByType(OriginalBrandMark).props.onReady());
  expect(tree.root.findByType(SiteWordmark).props.width).toBeGreaterThan(0);
  expect(startDriveHaptics).not.toHaveBeenCalled();
});
