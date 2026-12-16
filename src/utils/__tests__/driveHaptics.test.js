import { AppState, NativeModules } from "react-native";
import * as Haptics from "expo-haptics";
import { startDriveHaptics } from "../driveHaptics";

jest.mock("expo-haptics", () => ({
  impactAsync: jest.fn().mockResolvedValue(undefined),
  ImpactFeedbackStyle: { Soft: "soft" },
}));

const original = NativeModules.AVDriveFeedback;
const originalState = AppState.currentState;
beforeEach(() => {
  jest.clearAllMocks();
  AppState.currentState = "active";
  NativeModules.AVDriveFeedback = { play: jest.fn(), stop: jest.fn() };
});
afterEach(() => {
  NativeModules.AVDriveFeedback = original;
  AppState.currentState = originalState;
});

it("sends exactly one native request with the animation duration and stops on cleanup", () => {
  const engine = NativeModules.AVDriveFeedback;
  const stop = startDriveHaptics(1020);
  expect(engine.play).toHaveBeenCalledTimes(1);
  expect(engine.play).toHaveBeenCalledWith(1.02);
  expect(Haptics.impactAsync).not.toHaveBeenCalled();
  stop();
  expect(engine.stop).toHaveBeenCalledTimes(1);
});

it("does not start while inactive", () => {
  AppState.currentState = "inactive";
  startDriveHaptics(1020)();
  expect(NativeModules.AVDriveFeedback.play).not.toHaveBeenCalled();
  expect(Haptics.impactAsync).not.toHaveBeenCalled();
});

it("uses just one soft cue without the native plugin", () => {
  NativeModules.AVDriveFeedback = undefined;
  startDriveHaptics(1020)();
  expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
  expect(Haptics.impactAsync).toHaveBeenCalledWith("soft");
});
