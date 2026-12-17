import React from "react";
import renderer, { act } from "react-test-renderer";
import { AppState } from "react-native";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { router, useRootNavigationState } from "expo-router";
import { useAuth } from "../../auth/AuthContext";
import { api } from "../../api/client";
import { pushRoute, usePushNotifications } from "../push";
import { disconnectPush, retryPushRegistration, usePushStatus } from "../registration";

const mockCache = { invalidateQueries: jest.fn() };
const mockStore = new Map();
jest.mock("@tanstack/react-query", () => ({ useQueryClient: () => mockCache }));
jest.mock("expo-router", () => ({ router: { navigate: jest.fn() }, useRootNavigationState: jest.fn() }));
jest.mock("expo-constants", () => ({ expoConfig: { extra: { eas: {} } } }));
jest.mock("expo-device", () => ({ isDevice: true }));
jest.mock("expo-secure-store", () => ({
  getItemAsync: async key => mockStore.get(key),
  setItemAsync: async (key, value) => mockStore.set(key, value),
  deleteItemAsync: async key => mockStore.delete(key),
}));
jest.mock("../../auth/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("../../auth/storage", () => ({ getAccessToken: async () => "test-session" }));
jest.mock("../../api/client", () => ({ api: { registerPushDevice: jest.fn(), unregisterPushDevice: jest.fn() } }));
jest.mock("expo-notifications", () => ({
  DEFAULT_ACTION_IDENTIFIER: "tap",
  IosAuthorizationStatus: { PROVISIONAL: 3 },
  setNotificationHandler: jest.fn(),
  useLastNotificationResponse: jest.fn(),
  clearLastNotificationResponseAsync: jest.fn(async () => {}),
  addNotificationReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  addPushTokenListener: jest.fn(() => ({ remove: jest.fn() })),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getDevicePushTokenAsync: jest.fn(),
  getExpoPushTokenAsync: jest.fn(),
}));

const projectId = "00000000-0000-4000-8000-000000000001";
const native = { type: "ios", data: "test-native" };
const user = { me: { id: 17 }, locked: false, loading: false };
const granted = { granted: true, status: "granted" };
let tree, status, active;
function TestApp() {
  usePushNotifications();
  status = usePushStatus();
  return null;
}
async function render() {
  await act(async () => {
    if (!tree) tree = renderer.create(<TestApp />);
    else tree.update(<TestApp />);
  });
}
function notification(data) {
  return { actionIdentifier: "tap", notification: { request: { identifier: "id1", content: { data } } } };
}
beforeEach(() => {
  jest.clearAllMocks();
  mockStore.clear();
  Constants.expoConfig.extra.eas.projectId = projectId;
  Constants.easConfig = null;
  useAuth.mockReturnValue(user);
  useRootNavigationState.mockReturnValue({key: "ready"});
  Notifications.useLastNotificationResponse.mockReturnValue(null);
  Notifications.getPermissionsAsync.mockResolvedValue(granted);
  Notifications.getDevicePushTokenAsync.mockResolvedValue(native);
  Notifications.getExpoPushTokenAsync.mockResolvedValue({ data: "test-expo" });
  api.registerPushDevice.mockResolvedValue({ok: true});
  api.unregisterPushDevice.mockResolvedValue({ok: true});
  jest.spyOn(AppState, "addEventListener").mockImplementation((_, listener) => {
    active = () => listener("active");
    return { remove: jest.fn() };
  });
});
afterEach(() => {
  act(() => tree?.unmount());
  tree = null;
  jest.restoreAllMocks();
});

test("no permission prompt or registration for guests or a missing ID", async () => {
  useAuth.mockReturnValue({ me: null });
  await render();
  expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
  useAuth.mockReturnValue(user);
  Constants.expoConfig.extra.eas.projectId = "";
  await render();
  expect(status).toBe("unconfigured");
  expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  expect(api.registerPushDevice).not.toHaveBeenCalled();
});

test("first permission, EAS fallback, registration, no duplicates on resume", async () => {
  Constants.expoConfig.extra.eas.projectId = "";
  Constants.easConfig = {projectId};
  Notifications.getPermissionsAsync.mockResolvedValueOnce({status: "undetermined",canAskAgain:true});
  Notifications.requestPermissionsAsync.mockResolvedValueOnce(granted);
  await render();
  expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalledWith({projectId,devicePushToken:native});
  expect(api.registerPushDevice).toHaveBeenCalledWith("ios","test-expo","test-session");
  expect(status).toBe("registered");
  await act(async () => active());
  expect(api.registerPushDevice).toHaveBeenCalledTimes(1);
});

test("permission denial, settings return, revocation and recovery", async () => {
  const denied = {status:"denied",granted:false,canAskAgain:false};
  Notifications.getPermissionsAsync.mockResolvedValueOnce(denied);
  await render();
  expect(status).toBe("disabled");
  expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
  await act(async () => active());
  expect(status).toBe("registered");
  Notifications.getPermissionsAsync.mockResolvedValueOnce(denied);
  await act(async () => active());
  expect(api.unregisterPushDevice).toHaveBeenCalledWith("test-expo","test-session");
  expect(status).toBe("disabled");
  await act(async () => active());
  expect(status).toBe("registered");
});

test("Expo and API failures are visible and retryable", async () => {
  Notifications.getExpoPushTokenAsync.mockRejectedValueOnce(new Error("offline"));
  api.registerPushDevice.mockResolvedValueOnce({ok:false});
  await render();
  expect(status).toBe("error");
  await act(async () => retryPushRegistration());
  expect(status).toBe("error");
  await act(async () => retryPushRegistration());
  expect(status).toBe("registered");
});

test("token replacement never asks the device to emit another token", async () => {
  await render();
  const rotated = { type:"ios", data:"rotated" };
  Notifications.getExpoPushTokenAsync.mockResolvedValueOnce({data:"another"});
  await act(async () => Notifications.addPushTokenListener.mock.calls[0][0](rotated));
  expect(Notifications.getDevicePushTokenAsync).toHaveBeenCalledTimes(1);
  expect(Notifications.getExpoPushTokenAsync).toHaveBeenLastCalledWith({projectId,devicePushToken:rotated});
  expect(api.unregisterPushDevice).toHaveBeenCalledWith("test-expo","test-session");
  expect(api.registerPushDevice).toHaveBeenLastCalledWith("ios","another","test-session");
});

test("late Expo result after logout is discarded", async () => {
  let resolve;
  Notifications.getExpoPushTokenAsync.mockReturnValueOnce(new Promise(r => { resolve=r; }));
  await render();
  await act(async () => { await disconnectPush(17); resolve({data:"stale"}); });
  expect(api.registerPushDevice).not.toHaveBeenCalled();
});

test("sign out unlinks before a second account registers", async () => {
  await render();
  await act(async () => { await disconnectPush(17); });
  expect(mockStore.size).toBe(0);
  expect(api.unregisterPushDevice).toHaveBeenCalledWith("test-expo","test-session");
  useAuth.mockReturnValue({me:{id:19}});
  await render();
  expect(mockStore.get("avt_push_19")).toBe("test-expo");
  expect(api.registerPushDevice).toHaveBeenCalledTimes(2);
});

test("cold launch waits for session and navigation, then routes once", async () => {
  useRootNavigationState.mockReturnValue(undefined);
  useAuth.mockReturnValue({loading:true});
  Notifications.useLastNotificationResponse.mockReturnValue(notification({chat_id:"42"}));
  await render();
  expect(router.navigate).not.toHaveBeenCalled();
  useAuth.mockReturnValue(user);
  await render();
  expect(router.navigate).not.toHaveBeenCalled();
  useRootNavigationState.mockReturnValue({key:"ready"});
  await render();
  await render();
  expect(router.navigate.mock.calls).toEqual([["/(tabs)/messages/42"]]);
  expect(Notifications.clearLastNotificationResponseAsync).toHaveBeenCalledTimes(1);
  expect(mockCache.invalidateQueries).toHaveBeenCalledWith({queryKey:["chats-unread"]});
});

test("locked account opens the offer only after unlock", async () => {
  useAuth.mockReturnValue({...user,locked:true});
  Notifications.useLastNotificationResponse.mockReturnValue(notification({request_id:23}));
  await render();
  expect(router.navigate.mock.calls).toEqual([["/(tabs)/profile"]]);
  useAuth.mockReturnValue(user);
  await render();
  expect(router.navigate).toHaveBeenLastCalledWith("/my-requests");
  expect(mockCache.invalidateQueries).toHaveBeenCalledWith({queryKey:["my-requests"]});
});

test("no previous account chat after fresh sign in", async () => {
  useAuth.mockReturnValue({me:null});
  Notifications.useLastNotificationResponse.mockReturnValue(notification({chat_id:92}));
  await render();
  useAuth.mockReturnValue(user);
  await render();
  expect(router.navigate).not.toHaveBeenCalled();
});

test("a notification for another account cannot open a chat", async () => {
  Notifications.useLastNotificationResponse.mockReturnValue(notification({chat_id:92,recipient_id:31}));
  await render();
  expect(router.navigate).not.toHaveBeenCalled();
  expect(Notifications.clearLastNotificationResponseAsync).toHaveBeenCalledTimes(1);
});

test("accepts only supported destinations and positive identifiers", () => {
  expect(pushRoute({car_id:922})).toBe("/car/922");
  expect(pushRoute({screen:"messages"})).toBe("/(tabs)/messages");
  for (const id of ["../admin",0,-1,1.2,true,"12?a",Number.MAX_SAFE_INTEGER+1]) {
    expect(pushRoute({chat_id:id})).toBeNull();
  }
  expect(pushRoute({url:"https://example.org"})).toBeNull();
});
