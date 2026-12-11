import React from "react";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { colors } from "../theme/colors";

export type InterfaceIconName = "photo" | "camera" | "file" | "clip" | "close" | "back" | "chevron" | "send" | "headset" | "pin";

/** One optical size and stroke for the chat tools and garage shortcuts. */
export function InterfaceIcon({ name, size = 24, color = colors.accentCta }: { name: InterfaceIconName; size?: number; color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" accessible={false}>
    {name === "photo" && <><Rect x={3} y={3} width={18} height={18} rx={4}/><Circle cx={8.1} cy={8.1} r={1.3}/><Path d="m4 17 4.5-4.5 3.3 3.3 3.7-5 4.5 6.7"/></>}
    {name === "camera" && <><Path d="M8.2 5.5 9.5 3h5l1.3 2.5H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2Z"/><Circle cx={12} cy={12.5} r={3.5}/></>}
    {name === "file" && <><Path d="M13.5 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9.5Z"/><Path d="M13 3v7h7M8 14h8m-8 3.5h5"/></>}
    {name === "clip" && <Path d="m9 12 5.8-5.8a3 3 0 0 1 4.2 4.2L10.3 19a5 5 0 0 1-7-7l9-9a2.5 2.5 0 0 1 3.5 3.5l-8.4 8.4a1 1 0 0 1-1.4-1.4l7.6-7.6"/>}
    {name === "close" && <Path d="m6.5 6.5 11 11m0-11-11 11"/>}
    {name === "back" && <Path d="m14.5 5-7 7 7 7"/>}
    {name === "chevron" && <Path d="m9 6 6 6-6 6"/>}
    {name === "send" && <Path d="M12 19V5m-6 6 6-6 6 6"/>}
    {name === "headset" && <><Path d="M4 12V10a8 8 0 0 1 16 0v6a4 4 0 0 1-4 4h-2"/><Rect x={3} y={10} width={4} height={7} rx={2}/><Rect x={17} y={10} width={4} height={7} rx={2}/><Path d="M11 20h3"/></>}
    {name === "pin" && <><Path d="M19 9c0 5-7 12-7 12S5 14 5 9a7 7 0 0 1 14 0Z" fill={color}/><Circle cx={12} cy={9} r={2.3} fill={colors.surface} stroke={colors.surface}/></>}
  </Svg>;
}
