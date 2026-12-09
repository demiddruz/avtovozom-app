import React from "react";
import { StyleSheet, TextInput } from "react-native";
import renderer from "react-test-renderer";
import { Input } from "../ui";
jest.mock("../../utils/haptics",()=>({feedback:jest.fn()}));
it("keeps usable price and year fields when the caller supplies row layout",()=>{
  const tree=renderer.create(<Input value="2023" style={{flex:1,marginBottom:0}}/>);
  const input=tree.root.findByType(TextInput);const style=StyleSheet.flatten(input.props.style);
  expect(style.minHeight).toBeGreaterThanOrEqual(52);expect(style.paddingHorizontal).toBe(14);expect(style.borderWidth).toBe(1);expect(style.flex).toBe(1);expect(style.marginBottom).toBe(0);
});
