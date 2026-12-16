import React from "react";
import { ActivityIndicator, Image, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Pressable } from "../components/HapticPressable";
import { InterfaceIcon } from "../components/InterfaceIcon";
import { colors } from "../theme/colors";

type Retry = { busy: boolean; onRetry: () => void };
type Props = { onOrder: () => void; onAdd: () => void; onRequests: () => void; onManager: () => void; requestCount?: number; retry?: Retry };

export function GarageRetry({ busy, onRetry, cached = false }: Retry & { cached?: boolean }) {
  const message = cached ? "Показаны последние загруженные данные" : "Не удалось загрузить ваши машины";
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={message + ". Обновить"}
      accessibilityState={{ busy, disabled: busy }} disabled={busy} onPress={onRetry}
      style={({ pressed }) => [s.retry, pressed && s.pressed]}>
      <View style={s.retryIcon}>
        {busy ? <ActivityIndicator color={colors.accentHover}/> : <InterfaceIcon name="reset" size={22} color={colors.accentHover}/>}
      </View>
      <View style={s.body}>
        <Text style={s.retryText}>{message}</Text>
        <Text style={s.retryLink}>{busy ? "Обновляем…" : "Попробовать ещё раз"}</Text>
      </View>
    </Pressable>
  );
}

function Action({ own, onPress }: { own?: boolean; onPress: () => void }) {
  const { width } = useWindowDimensions();
  const compact = width < 370;
  const title = own ? "У меня есть машина" : "Заказать автомобиль";
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={own ? "Добавить свою машину в гараж" : "Заказать автомобиль. Открыть каталог"}
      onPress={onPress} style={({pressed})=>[s.action, pressed && s.pressed]}>
      <LinearGradient colors={own ? ["#edf7ff", "#e0f2fe"] : ["#0369a1", "#075985"]}
        start={{x:0,y:0}} end={{x:1,y:1}} style={[s.tile,compact && {gap:6,paddingRight:10}]}>
        <Image source={own ? require("../../assets/images/garage-keys-photo.png") : require("../../assets/images/garage-order-photo.png")}
          style={[s.art,compact && {width:73,height:68},own && {transform:[{scale:0.94}]}]} resizeMode="contain"/>
        <View style={s.body}>
          <Text style={[s.label,own && {color:colors.ink},compact && {fontSize:14}]}>{title}</Text>
          <Text style={[s.description,own && {color:"#415972"}]}>{own ? "Добавить в гараж" : "Каталог, расчёт и доставка"}</Text>
        </View>
        <View style={[s.arrow,own && {backgroundColor:colors.surface}]}>
          <InterfaceIcon name={own ? "plus" : "arrow-right"} size={19} color={own ? "#0369a1" : "white"}/>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

function Shortcut({title,onPress,count,chat}:{title:string;onPress:()=>void;count?:number;chat?:boolean}) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({pressed})=>[s.shortcut,pressed&&{opacity:.66}]}>
    <View style={s.icon}><InterfaceIcon name={chat?"headset":"file"} size={23} color="#0369a1"/></View>
    <Text style={s.shortcutText}>{title}</Text>
    {count != null && count > 0 && <Text style={s.count}>{count}</Text>}
    <InterfaceIcon name="chevron" size={17} color={colors.muted}/>
  </Pressable>;
}

/** Only the welcome screen uses illustrative photography. A saved vehicle uses its own photo. */
export function GarageWelcome({ onOrder, onAdd, onRequests, onManager, requestCount, retry }: Props) {
  const { width } = useWindowDimensions();
  return <View style={s.wrap}>
    <Text accessibilityRole="header" style={s.title}>Гараж</Text>
    <Text style={s.subtitle}>Покупка и обслуживание автомобиля</Text>
    <View style={[s.stage,{height:Math.min(300,width*.51)}]}>
      <Image source={require("../../assets/images/garage-hero-studio.png")} style={s.hero} resizeMode="contain" accessible={false}/>
    </View>
    <View style={s.actions}>
      <Action onPress={onOrder}/>
      {retry ? <GarageRetry {...retry} /> : <Action onPress={onAdd} own/>}
    </View>
    <View style={s.shortcuts}>
      <Shortcut title="Мои заявки" count={requestCount} onPress={onRequests}/>
      <View style={s.rule}/>
      <Shortcut title="Написать менеджеру" chat onPress={onManager}/>
    </View>
  </View>;
}
const s = StyleSheet.create({
  retry:{borderRadius:22,minHeight:88,paddingVertical:14,paddingHorizontal:16,flexDirection:"row",alignItems:"center",gap:13,backgroundColor:colors.accentSoft},
  retryIcon:{width:40,height:40,borderRadius:20,backgroundColor:colors.surface,alignItems:"center",justifyContent:"center"},
  retryText:{fontFamily:"Manrope_700Bold",fontSize:15,lineHeight:21,color:colors.text},
  retryLink:{fontFamily:"Manrope_700Bold",fontSize:14,lineHeight:20,color:"#0369a1"},
  wrap:{paddingBottom:6}, title:{fontFamily:"Manrope_800ExtraBold",fontSize:37,letterSpacing:-1.6,color:colors.ink},
  subtitle:{fontFamily:"Manrope_400Regular",fontSize:15,lineHeight:22,color:colors.muted,marginTop:3},
  stage:{marginHorizontal:-20,marginTop:3,alignItems:"center",justifyContent:"center"},
  hero:{width:"100%",height:"100%"},
  actions:{gap:11,marginHorizontal:-4},action:{borderRadius:24,overflow:"hidden"},
  tile:{minHeight:98,paddingVertical:6,flexDirection:"row",alignItems:"center",paddingLeft:6,paddingRight:14,gap:10},
  body:{flex:1,gap:4},art:{width:94,height:84},
  label:{fontFamily:"Manrope_800ExtraBold",fontSize:16,lineHeight:22,letterSpacing:-.4,color:"white"},
  description:{fontFamily:"Manrope_400Regular",fontSize:13,lineHeight:18,color:colors.accentSoft},
  arrow:{height:32,width:32,borderRadius:16,alignItems:"center",justifyContent:"center",backgroundColor:"#ffffff28"},
  shortcuts:{marginTop:14,marginHorizontal:-4,borderRadius:23,borderWidth:StyleSheet.hairlineWidth,borderColor:colors.border,paddingHorizontal:13},
  shortcut:{flexDirection:"row",alignItems:"center",gap:12,minHeight:64,paddingVertical:9},
  icon:{width:38,height:38,borderRadius:13,alignItems:"center",justifyContent:"center",backgroundColor:"#f0f9ff"},
  shortcutText:{flex:1,fontFamily:"Manrope_700Bold",fontSize:15,lineHeight:21,letterSpacing:-.2,color:colors.ink},
  rule:{height:StyleSheet.hairlineWidth,backgroundColor:colors.border,marginLeft:50},
  count:{fontFamily:"Manrope_700Bold",fontSize:13,color:"#0369a1",backgroundColor:colors.accentSoft,paddingHorizontal:9,paddingVertical:4,borderRadius:14},
  pressed:{opacity:.87,transform:[{scale:.986}]},
});
