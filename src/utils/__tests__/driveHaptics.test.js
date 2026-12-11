import { AppState } from "react-native";
import * as Haptics from "expo-haptics";
import { startDriveHaptics } from "../driveHaptics";
jest.mock("expo-haptics", () => ({ impactAsync: jest.fn().mockResolvedValue(undefined), ImpactFeedbackStyle: { Heavy: "heavy", Medium: "medium", Light: "light", Soft: "soft" } }));
beforeEach(() => { jest.useFakeTimers(); jest.clearAllMocks(); AppState.currentState = "active"; });
afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks(); });
it("stops remaining startup beats when the app goes to the background", () => {
  let change; const remove = jest.fn();
  jest.spyOn(AppState, "addEventListener").mockImplementation((event, listener) => { change = listener; return { remove }; });
  const cancel = startDriveHaptics();
  jest.advanceTimersByTime(100);
  expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
  change("background"); jest.runAllTimers();
  expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
  cancel(); expect(remove).toHaveBeenCalled();
});
it("cancels all pending beats when the splash is unmounted", () => {
  jest.spyOn(AppState, "addEventListener").mockReturnValue({ remove: jest.fn() });
  const cancel = startDriveHaptics(); cancel(); jest.runAllTimers();
  expect(Haptics.impactAsync).not.toHaveBeenCalled();
});
