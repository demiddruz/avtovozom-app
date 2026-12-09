import React, { useId } from "react";
import Svg, { Circle, Defs, G, LinearGradient, Path, Stop } from "react-native-svg";
export function BrandMark({ size = 40, light = false }: { size?: number; light?: boolean }) {
  const id = `carrier${useId().replace(/:/g, "")}`;
  const fill = `url(#${id})`;
  return <Svg width={size} height={size} viewBox="0 0 100 100" accessible={false}>
    <Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={light ? "#e0f7ff" : "#38bdf8"}/><Stop offset=".5" stopColor={light ? "#bae6fd" : "#087caf"}/><Stop offset="1" stopColor={light ? "#7dd3fc" : "#123d62"}/></LinearGradient></Defs>
    {[0, 29].map(y => <G key={y} transform={`translate(0 ${y})`} fill={fill}>
      <Path d="M10 25v-6c0-4 2-6 6-6h2l7-7c2-2 5-3 8-3h14c3 0 5 1 7 3l8 7 6 2c4 1 6 4 6 8v2c0 3-2 5-5 5h-1a6 6 0 0 1-12 0H28a6 6 0 0 1-12 0h-1c-3 0-5-2-5-5Z"/>
      <Path d="m26 14 7-7h7v7Zm19 0V7h2l8 7Z" fill={light ? "#113b59" : "#f3fbff"}/>
    </G>)}
    <Path fill={fill} d="M73 27h12c4 0 6 2 8 6l5 13v32c0 4-3 7-7 7H11V74h57V33c0-4 2-6 5-6Z"/>
    <Path d="M77 35h7c2 0 3 1 4 3l3 10-14-4Z" fill={light ? "#113b59" : "#f3fbff"}/>
    <Circle cx={28} cy={81} r={12} fill={fill}/><Circle cx={84} cy={81} r={12} fill={fill}/>
    <Circle cx={28} cy={81} r={6} fill={light ? "#113b59" : "#f3fbff"}/><Circle cx={84} cy={81} r={6} fill={light ? "#113b59" : "#f3fbff"}/>
  </Svg>;
}
