import { Image, ImageStyle, StyleProp, View, ViewStyle } from "react-native";
import React, { useEffect, useState } from "react";
import { getAccessToken,subscribeAccessToken } from "../auth/storage";
import { useAuth } from "../auth/AuthContext";
import { getApiBase } from "../utils/format";
import { NavigationIcon } from "./NavigationIcon";
import { colors } from "../theme/colors";

export function PrivateImage({url,style,accessibilityLabel}: {url?:string|null;style:StyleProp<ImageStyle>;accessibilityLabel:string}){
  const [token,setToken]=useState("");
  const [failed,setFailed]=useState(false);
  const {me}=useAuth();
  useEffect(()=>{let live=true,revision=0;setToken("");setFailed(false);const stop=subscribeAccessToken(value=>{revision++;if(live){setToken(value);setFailed(false)}});const initial=revision;getAccessToken().then(value=>{if(live&&revision===initial)setToken(value)});return()=>{live=false;stop()}},[url,me?.id]);
  if(!url||!token||failed)return <View accessible accessibilityLabel={accessibilityLabel} style={[{backgroundColor:colors.accentSoft,alignItems:"center",justifyContent:"center"},style as StyleProp<ViewStyle>]}><NavigationIcon name="garage" size={32} plain/></View>;
  const uri=url.startsWith("/")?getApiBase()+url:url;
  if(!uri.startsWith(getApiBase()+"/"))return <View style={style as StyleProp<ViewStyle>}/>;
  return <Image accessibilityLabel={accessibilityLabel} style={style} source={{uri,headers:{Authorization:`Bearer ${token}`}}} onError={()=>setFailed(true)}/>;
}
