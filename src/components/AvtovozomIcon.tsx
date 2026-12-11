import React from "react";
import { colors } from "../theme/colors";
import Svg, { Circle, Path, Rect, SvgProps } from "react-native-svg";

export type AvtovozomIconName = "garage" | "order-car" | "owned-car" | "chat" | "catalog" | "favorites" | "profile";
export type AvtovozomIconProps = Omit<SvgProps, "name" | "width" | "height" | "viewBox" | "color" | "children"> & {
  name: AvtovozomIconName;
  size?: number;
  color?: string;
  variant?: "outline" | "duotone";
};

export function AvtovozomIcon({ name, size, color = colors.accent, variant = "outline", ...svgProps }: AvtovozomIconProps) {
  const isCard = name === "order-car" || name === "owned-car";
  const extent = size ?? (isCard ? 40 : 25);
  return <Svg width={extent} height={extent} viewBox={isCard ? "0 0 32 32" : "0 0 24 24"}
    color={color} fill="none" stroke={color} strokeWidth={isCard ? 2.1 : 2.2}
    strokeLinecap="round" strokeLinejoin="round" accessible={false} {...svgProps}>
    {name === "garage" && <>
      {variant === "duotone" && <Path d="M5.5 10 7.15 5.85A2.3 2.3 0 0 1 9.3 4.4h5.4a2.3 2.3 0 0 1 2.15 1.45L18.5 10Z" fill={color} fillOpacity={0.12} stroke="none"/>}
      <Path d="M5.5 10 7.15 5.85A2.3 2.3 0 0 1 9.3 4.4h5.4a2.3 2.3 0 0 1 2.15 1.45L18.5 10"/>
      <Path d="M6 10h12a2.5 2.5 0 0 1 2.5 2.5V17a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 17v-4.5A2.5 2.5 0 0 1 6 10Z"/>
      <Path d="M6.5 14H8M16 14h1.5M5.5 18.5v2M18.5 18.5v2M3.5 10.5l-1-1.3m18 1.3 1-1.3"/>
    </>}
    {name === "order-car" && <>
      {variant === "duotone" && <Path d="M6.4 16.9 9 12.8a2.4 2.4 0 0 1 2-1.1h6.1a2.8 2.8 0 0 1 2.3 1.2l3 4Z" fill={color} fillOpacity={0.12} stroke="none"/>}
      <Path d="M6.4 16.9 9 12.8a2.4 2.4 0 0 1 2-1.1h6.1a2.8 2.8 0 0 1 2.3 1.2l3 4M13.3 11.7v5.2"/>
      <Path d="M5.9 24.5H4.6a2.1 2.1 0 0 1-2.1-2.1v-2.8a2.7 2.7 0 0 1 2.7-2.7h20.3a4 4 0 0 1 4 4v1.5a2.1 2.1 0 0 1-2.1 2.1h-1.3M11.2 24.5h9.6"/>
      <Circle cx={8.5} cy={24.5} r={2.7}/>
      <Circle cx={23.5} cy={24.5} r={2.7}/>
      <Path d="M22.3 6.5h7.2m-3.3-3.3 3.3 3.3-3.3 3.3"/>
    </>}
    {name === "owned-car" && <>
      {variant === "duotone" && <Path d="M6.4 16.9 9 12.8a2.4 2.4 0 0 1 2-1.1h6.1a2.8 2.8 0 0 1 2.3 1.2l3 4Z" fill={color} fillOpacity={0.12} stroke="none"/>}
      <Path d="M6.4 16.9 9 12.8a2.4 2.4 0 0 1 2-1.1h6.1a2.8 2.8 0 0 1 2.3 1.2l3 4M13.3 11.7v5.2"/>
      <Path d="M5.9 24.5H4.6a2.1 2.1 0 0 1-2.1-2.1v-2.8a2.7 2.7 0 0 1 2.7-2.7h20.3a4 4 0 0 1 4 4v1.5a2.1 2.1 0 0 1-2.1 2.1h-1.3M11.2 24.5h9.6"/>
      <Circle cx={8.5} cy={24.5} r={2.7}/>
      <Circle cx={23.5} cy={24.5} r={2.7}/>
      {variant === "duotone" && <Circle cx={26} cy={7.2} r={4.2} fill={color} fillOpacity={0.12} stroke="none"/>}
      <Circle cx={26} cy={7.2} r={4.2}/>
      <Path d="m23.9 7.2 1.45 1.45 2.85-3" strokeWidth={1.8}/>
    </>}
    {name === "chat" && <>
      {variant === "duotone" && <Path d="M7 4h10a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4H9l-6 4V8a4 4 0 0 1 4-4Z" fill={color} fillOpacity={0.1} stroke="none"/>}
      <Path d="M7 4h10a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4H9l-6 4V8a4 4 0 0 1 4-4Z"/>
      <Path d="M7.5 9H16.5M7.5 12.5H13.5"/>
    </>}
    {name === "catalog" && <>
      {variant === "duotone" && <Rect x={3} y={3} width={7} height={8} rx={1.7} fill={color} fillOpacity={0.12} stroke="none"/>}
      {variant === "duotone" && <Rect x={14} y={12} width={7} height={9} rx={1.7} fill={color} fillOpacity={0.12} stroke="none"/>}
      <Rect x={3} y={3} width={7} height={8} rx={1.7}/>
      <Rect x={14} y={3} width={7} height={5} rx={1.7}/>
      <Rect x={3} y={15} width={7} height={6} rx={1.7}/>
      <Rect x={14} y={12} width={7} height={9} rx={1.7}/>
    </>}
    {name === "favorites" && <>
      {variant === "duotone" && <Path d="M20.8 5.2a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8a5.5 5.5 0 0 0 0-7.8Z" fill={color} fillOpacity={0.1} stroke="none"/>}
      <Path d="M20.8 5.2a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8a5.5 5.5 0 0 0 0-7.8Z"/>
    </>}
    {name === "profile" && <>
      {variant === "duotone" && <Circle cx={12} cy={9} r={3} fill={color} fillOpacity={0.12} stroke="none"/>}
      <Circle cx={12} cy={12} r={9.3}/>
      <Circle cx={12} cy={9} r={3}/>
      <Path d="M5.5 18.5a7 7 0 0 1 13 0"/>
    </>}
  </Svg>;
}
