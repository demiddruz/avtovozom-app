import React from "react";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { StyleSheet, View } from "react-native";
import { colors } from "../theme/colors";

export type NavigationIconName = "catalog" | "garage" | "chat" | "favorites" | "profile" | "key";

export function NavigationIcon({ name, color = colors.accentHover, size = 25, focused = false, plain = false }: {
  name: NavigationIconName; color?: string; size?: number; focused?: boolean; plain?: boolean;
}) {
  const common = { stroke: color, strokeWidth: 2.15, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return <View style={!plain ? [styles.wrap, focused && styles.active] : undefined}>
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" {...common}>
      {name === "catalog" && <><Rect x="3" y="3" width="7" height="8" rx="1.7" fill={focused ? color : "none"} fillOpacity={0.12}/><Rect x="14" y="3" width="7" height="5" rx="1.7"/><Rect x="3" y="15" width="7" height="6" rx="1.7"/><Rect x="14" y="12" width="7" height="9" rx="1.7" fill={focused ? color : "none"} fillOpacity={0.12}/></>}
      {name === "garage" && <><Path d="M3 21V8l9-5 9 5v13M7 21V11h10v10M3 8h18" strokeWidth={2.35}/><Path d="m9 16 .8-2h4.4l.8 2M8.5 16h7v4h-7M10 20v1m4-1v1" strokeWidth={2.25}/></>}
      {name === "chat" && <><Path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H7l-4 2 1-6a8.5 8.5 0 1 1 17-4.5Z" strokeWidth={2.35} fill={focused ? color : "none"} fillOpacity={0.1}/>{[8,12,16].map(cx=><Circle key={cx} cx={cx} cy="11.5" r="1.1" fill={color} stroke="none"/>)}</>}
      {name === "favorites" && <Path d="M20.8 5.2a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8a5.5 5.5 0 0 0 0-7.8Z" fill={focused ? color : "none"} fillOpacity={0.1}/>}
      {name === "profile" && <><Circle cx="12" cy="12" r="9.3"/><Circle cx="12" cy="9" r="3"/><Path d="M5.5 18.5a7 7 0 0 1 13 0"/></>}
      {name === "key" && <><Circle cx="8" cy="6" r="4"/><Path d="m10 9 3-1 7 8a4 4 0 0 1-6 5l-6-9Z" fill={color} fillOpacity={0.08}/><Path d="m12 12 3 4m-1-5 3 4"/><Circle cx="18" cy="19" r="4" fill={colors.accentHover} stroke="white"/><Path d="m16.5 19 1 1 2-2" stroke="white" strokeWidth={1.5}/></>}
    </Svg>
  </View>;
}
const styles=StyleSheet.create({wrap:{width:48,height:34,borderRadius:12,alignItems:"center",justifyContent:"center"},active:{backgroundColor:colors.accentSoft}});
