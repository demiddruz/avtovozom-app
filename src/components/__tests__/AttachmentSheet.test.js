import React from "react";
import renderer, { act } from "react-test-renderer";
import { Modal } from "react-native";
import { AttachmentSheet } from "../AttachmentSheet";
jest.mock("../../utils/haptics", () => ({ feedback: jest.fn() }));
jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ top: 47, bottom: 34 }) }));
jest.mock("react-native-gesture-handler", () => {
  const { View } = require("react-native");
  const chain = { activeOffsetY: () => chain, onUpdate: () => chain, onEnd: () => chain, onFinalize: () => chain };
  return { GestureHandlerRootView: View, GestureDetector: View, Gesture: { Pan: () => chain } };
});
jest.mock("react-native-reanimated", () => {
  const mock = require("react-native-reanimated/mock");
  return { ...mock, useSharedValue: value => require("react").useRef({value}).current, useReducedMotion: () => false, ReduceMotion: { System: "system" }, runOnJS: fn => fn, withSpring: value => value, withTiming: (value, config, done) => { done?.(true); return value; } };
});

function button(tree, label) { return tree.root.findAll(node => node.props.accessibilityLabel === label && typeof node.props.onPress === "function")[0]; }
it("waits for native dismissal before presenting the selected iOS picker, and accepts only the first tap", () => {
  const onSelect = jest.fn(), onClose = jest.fn(); let tree;
  act(() => { tree = renderer.create(<AttachmentSheet visible onSelect={onSelect} onClose={onClose}/>); });
  const nativeDismiss = tree.root.findByType(Modal).props.onDismiss;
  const photo = button(tree, "Фото из медиатеки"), file = button(tree, "Прикрепить файл");
  act(() => { photo.props.onPress(); file.props.onPress(); });
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(tree.root.findByType(Modal).props.visible).toBe(false);
  expect(onSelect).not.toHaveBeenCalled();
  act(nativeDismiss);
  expect(onSelect).toHaveBeenCalledTimes(1);
  expect(onSelect).toHaveBeenCalledWith("photo");
  act(nativeDismiss);
  expect(onSelect).toHaveBeenCalledTimes(1);
  act(() => tree.unmount());
});
it("cancels without opening a picker when dismissed outside the panel", () => {
  const onSelect = jest.fn(), onClose = jest.fn(); let tree;
  act(() => { tree = renderer.create(<AttachmentSheet visible onSelect={onSelect} onClose={onClose}/>); });
  const nativeDismiss = tree.root.findByType(Modal).props.onDismiss;
  act(() => button(tree, "Закрыть панель вложений").props.onPress());
  act(nativeDismiss);
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(onSelect).not.toHaveBeenCalled();
  act(() => tree.unmount());
});
