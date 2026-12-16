import {feedback} from "../../src/utils/haptics";
import {Tabs} from "expo-router";
import React from "react";
import {StyleSheet,View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {NavigationIcon,NavigationIconName} from "../../src/components/NavigationIcon";
import {useUnreadChats} from "../../src/hooks/useUnreadChats";
import {colors} from "../../src/theme/colors";
export default function TabLayout(){
  const unread=useUnreadChats(),insets=useSafeAreaInsets();
  const icon=(name:NavigationIconName)=>({color,focused}:{color:string;focused:boolean})=><NavigationIcon name={name} color={color} focused={focused}/>;
  return <Tabs screenListeners={{tabPress:()=>feedback()}} initialRouteName="index" screenOptions={{tabBarActiveTintColor:colors.accentHover,tabBarInactiveTintColor:colors.muted,tabBarLabelStyle:s.label,tabBarStyle:[s.bar,{height:62+Math.max(insets.bottom,8),paddingBottom:Math.max(insets.bottom,8)}],tabBarItemStyle:{paddingTop:3},headerStyle:{backgroundColor:"white"},headerTintColor:colors.ink,headerTitleStyle:{fontFamily:"Manrope_700Bold",fontSize:18},headerTitleAlign:"center",headerShadowVisible:false,headerBackground:()=><View style={s.header}/>}}>
    <Tabs.Screen name="catalog/index" options={{title:"Каталог",headerShown:false,tabBarIcon:icon("catalog")}}/>
    <Tabs.Screen name="index" options={{title:"Гараж",headerShown:false,tabBarIcon:icon("garage")}}/>
    <Tabs.Screen name="messages/index" options={{title:"Чаты",tabBarIcon:icon("chat"),tabBarBadge:unread>0?(unread>9?"9+":unread):undefined,tabBarBadgeStyle:s.badge}}/>
    <Tabs.Screen name="favorites" options={{title:"Избранное",tabBarIcon:icon("favorites")}}/>
    <Tabs.Screen name="profile" options={{title:"Профиль",headerShown:false,tabBarIcon:icon("profile")}}/>
    <Tabs.Screen name="blog" options={{href:null,title:"Блог"}}/>
    <Tabs.Screen name="messages/[id]" options={{href:null,title:"Переписка",headerShown:false,tabBarHideOnKeyboard:true}}/>
    <Tabs.Screen name="messages/guest" options={{href:null,title:"Чат"}}/>
    <Tabs.Screen name="login" options={{href:null,title:"Вход",headerShown:false}}/>
  </Tabs>;
}
const s=StyleSheet.create({bar:{backgroundColor:"white",borderTopColor:colors.border,borderTopWidth:StyleSheet.hairlineWidth,paddingTop:4},label:{fontFamily:"Manrope_700Bold",fontSize:11,marginTop:3},badge:{backgroundColor:colors.accent,color:"white",fontSize:10,fontFamily:"Manrope_700Bold"},header:{flex:1,backgroundColor:"white",borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:colors.border}});
