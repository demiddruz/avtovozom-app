import React from "react";
import renderer, { act } from "react-test-renderer";
import { Text } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useAuth } from "../../auth/AuthContext";
import GarageScreen from "../../garage/GarageScreen";
import { GarageWelcome, GarageRetry } from "../../garage/GarageWelcome";

jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));
jest.mock("@react-navigation/native", () => ({ useIsFocused: () => true }));
jest.mock("@tanstack/react-query", () => ({ useQuery: jest.fn() }));
jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ top: 44 }) }));
jest.mock("../../auth/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("../../api/client", () => ({ api: {} }));
jest.mock("../../api/garage", () => ({ garageApi: {} }));
jest.mock("../../utils/haptics", () => ({ feedback: jest.fn() }));
jest.mock("../../utils/format", () => ({ formatRub: String }));
jest.mock("../../components/PrivateImage", () => ({ PrivateImage: () => null }));
jest.mock("../../components/NavigationIcon", () => ({ NavigationIcon: () => null }));
jest.mock("expo-image-picker", () => ({}));
jest.mock("expo-linear-gradient", () => ({ LinearGradient: require("react-native").View }));

let tree, garage;
function render() {
  act(() => {
    if (!tree) tree = renderer.create(<GarageScreen />);
    else tree.update(<GarageScreen />);
  });
}
function text() {
  return tree.root.findAllByType(Text).map(n => n.props.children).flat().join(" ");
}
beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue({ isAuthenticated: true, me: { id: 7 } });
  garage = { isError: true, error: new Error("Not Found"), refetch: jest.fn() };
  useQuery.mockImplementation(({ queryKey }) => queryKey[0] === "garage" ? garage : {});
});
afterEach(() => { act(() => tree?.unmount()); tree = null; });

it("keeps independent actions available during a 404 and enables adding a car only after recovery", () => {
  render();
  expect(text()).not.toContain("Not Found");
  expect(text()).not.toContain("Добавить в гараж");
  const ui = tree.root.findByType(GarageWelcome).props;
  ui.onOrder();
  ui.onManager();
  ui.onRequests();
  expect(router.push.mock.calls.flat()).toEqual(["/(tabs)/catalog", "/(tabs)/messages", "/my-requests"]);
  tree.root.findByType(GarageRetry).props.onRetry();
  expect(garage.refetch).toHaveBeenCalledTimes(1);
  garage = { isPending: true, errorUpdateCount: 1, isFetching: true };
  render();
  expect(text()).toContain("Обновляем");
  garage = { data: { vehicles: [] } };
  render();
  expect(tree.root.findAllByType(GarageRetry)).toHaveLength(0);
  expect(text()).toContain("Добавить в гараж");
  tree.root.findByType(GarageWelcome).props.onAdd();
  expect(router.push).toHaveBeenLastCalledWith("/garage/add");
});

it("keeps the last loaded car on refresh error without exposing it on the locked screen", () => {
  garage.data = { vehicles: [{id: 9, brand: "Audi", model: "A3", year: 2023, mileage_km: 100}] };
  render();
  expect(text()).toContain("Audi");
  expect(tree.root.findByType(GarageRetry).props.cached).toBe(true);
  useAuth.mockReturnValue({isAuthenticated: true, me: { id: 7 }, locked: true});
  render();
  expect(text()).not.toContain("Audi");
  expect(text()).toContain("Разблокируйте гараж");
});

it("keeps the guest flow available", () => {
  useAuth.mockReturnValue({ isAuthenticated: false });
  garage = { isPending: true, errorUpdateCount: 0 };
  render();
  tree.root.findByType(GarageWelcome).props.onAdd();
  expect(router.push).toHaveBeenCalledWith("/auth/register");
});
