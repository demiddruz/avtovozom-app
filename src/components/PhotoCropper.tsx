import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Modal, StatusBar, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Pressable } from "./HapticPressable";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import { InterfaceIcon } from "./InterfaceIcon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Slider from "@react-native-community/slider";
import * as ImageManipulator from "expo-image-manipulator";
import type { ImagePickerAsset } from "expo-image-picker";
import { colors } from "../theme/colors";

import Animated, { runOnJS, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import Svg, { Path as MaskPath } from "react-native-svg";
import { cropRegion } from "../utils/photoGeometry";
import { feedback } from "../utils/haptics";

type Position={zoom:number;x:number;y:number};
type Props={asset:ImagePickerAsset|null;kind:"avatar"|"car";onCancel:()=>void;onSave:(uri:string)=>void};
export function PhotoCropper({asset,kind,onCancel,onSave}:Props){
  const {width,height}=useWindowDimensions();
  const insets=useSafeAreaInsets();
  const available=height-insets.top-insets.bottom;
  const compact=available<500;
  const frameW=Math.min(width-insets.left-insets.right-48,440,Math.max(100,available-(compact?125:264))*(kind==="avatar"?1:1.6));
  const frameH=kind==="avatar"?frameW:frameW/1.6;
  const initial={zoom:1,x:0,y:0};
  const [position,setPosition]=useState<Position>(initial);
  const zoomValue=useSharedValue(1), x=useSharedValue(0), y=useSharedValue(0), startX=useSharedValue(0), startY=useSharedValue(0), startZoom=useSharedValue(1);
  const [busy,setBusy]=useState(false), [imageReady,setImageReady]=useState(false);
  const mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[]);
  useEffect(()=>{setImageReady(false)},[asset?.uri]);
  useEffect(()=>{zoomValue.value=1;x.value=0;y.value=0;setPosition(initial)},[asset?.uri,frameW,frameH]);
  const base=asset?Math.max(frameW/asset.width,frameH/asset.height):1;
  const imageW=(asset?.width??0)*base, imageH=(asset?.height??0)*base;
  function update(next:Position){
    const z=Math.max(1,Math.min(3,next.zoom));
    zoomValue.value=z;x.value=Math.max(-(imageW*z-frameW)/2,Math.min((imageW*z-frameW)/2,next.x));y.value=Math.max(-(imageH*z-frameH)/2,Math.min((imageH*z-frameH)/2,next.y));setPosition(next);
  }
  const finishScale=(z:number)=>setPosition(p=>({...p,zoom:z}));
  const pan=Gesture.Pan().maxPointers(1).onStart(()=>{startX.value=x.value;startY.value=y.value}).onUpdate(e=>{
    const dx=Math.max(0,(imageW*zoomValue.value-frameW)/2),dy=Math.max(0,(imageH*zoomValue.value-frameH)/2);
    x.value=Math.max(-dx,Math.min(dx,startX.value+e.translationX));y.value=Math.max(-dy,Math.min(dy,startY.value+e.translationY));
  });
  const pinch=Gesture.Pinch().onStart(()=>{startZoom.value=zoomValue.value}).onUpdate(e=>{
    const z=Math.max(1,Math.min(3,startZoom.value*e.scale));zoomValue.value=z;
    const dx=Math.max(0,(imageW*z-frameW)/2),dy=Math.max(0,(imageH*z-frameH)/2);x.value=Math.max(-dx,Math.min(dx,x.value));y.value=Math.max(-dy,Math.min(dy,y.value));
  }).onEnd(()=>{runOnJS(finishScale)(zoomValue.value)});
  const imageStyle=useAnimatedStyle(()=>({transform:[{translateX:x.value},{translateY:y.value},{scale:zoomValue.value}]}));
  async function save(){
    if(!asset||busy||!imageReady)return;
    setBusy(true);
    try{
      const region=cropRegion(asset.width,asset.height,frameW,frameH,{zoom:zoomValue.value,x:x.value,y:y.value});
      const result=await ImageManipulator.manipulateAsync(asset.uri,[{crop:region},{resize:kind==="avatar"?{width:512,height:512}:{width:1200,height:750}}],{compress:.88,format:ImageManipulator.SaveFormat.JPEG});
      if(mounted.current){feedback("success");onSave(result.uri)};
    }catch{Alert.alert("Не удалось сохранить фото","Попробуйте выбрать фотографию ещё раз.")}
    finally{if(mounted.current)setBusy(false)}
  }
  const radius = kind==="avatar" ? frameW/2 : 18;
  return <Modal visible={Boolean(asset)} animationType="slide" presentationStyle="fullScreen" onRequestClose={()=>{if(!busy)onCancel()}}>
    <GestureHandlerRootView style={styles.root}>
      <StatusBar barStyle="light-content"/>
      <View style={[styles.safe,{paddingTop:insets.top, paddingBottom:insets.bottom, paddingLeft:insets.left, paddingRight:insets.right}]}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Отменить" disabled={busy} onPress={onCancel} style={styles.control}>
          <InterfaceIcon name="close" size={22} color="white"/>
        </Pressable>
        <Text accessibilityRole="header" style={styles.title}>{kind==="avatar"?"Фото профиля":"Фото автомобиля"}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Сбросить масштаб и положение" disabled={busy} onPress={()=>update(initial)} style={styles.control}>
          <InterfaceIcon name="reset" size={22} color="white"/>
        </Pressable>
      </View>
      <GestureDetector gesture={Gesture.Simultaneous(pan,pinch)}>
        <View style={styles.stage} accessible accessibilityLabel="Передвигайте и увеличивайте фотографию">
          <View pointerEvents="none" style={{width:frameW,height:frameH}}>
            {asset && <Animated.Image source={{uri:asset.uri}} onLoad={()=>setImageReady(true)}
              onError={()=>Alert.alert("Не удалось открыть фото","Дождитесь загрузки из iCloud и выберите снимок ещё раз.")}
              resizeMode="stretch" style={[{position:"absolute",width:imageW,height:imageH,left:(frameW-imageW)/2,top:(frameH-imageH)/2},imageStyle]}/>}
            <Svg style={{position:"absolute",left:-width,top:-height}} width={frameW+2*width} height={frameH+2*height}>
              <MaskPath fill="#081121" fillOpacity={0.72} fillRule="evenodd"
                d={`M0 0 H${frameW+2*width} V${frameH+2*height} H0 Z M${width+radius} ${height} h${frameW-2*radius} a${radius} ${radius} 0 0 1 ${radius} ${radius} v${frameH-2*radius} a${radius} ${radius} 0 0 1 -${radius} ${radius} h${2*radius-frameW} a${radius} ${radius} 0 0 1 -${radius} -${radius} v${2*radius-frameH} a${radius} ${radius} 0 0 1 ${radius} -${radius} Z`}/>
            </Svg>
            <View style={[StyleSheet.absoluteFill,{borderColor:"#ffffffdb",borderWidth:1.5,borderRadius:radius}]}/>
            {!imageReady && <View style={[StyleSheet.absoluteFill,styles.wait]}>
              <ActivityIndicator color="white"/><Text style={styles.hint}>Загружаем фото…</Text>
            </View>}
          </View>
        </View>
      </GestureDetector>
      <View style={[styles.footer,compact&&styles.compact]}>
        {!compact && <Text style={styles.hint}>Переместите фото пальцем. Чтобы приблизить, разведите два пальца.</Text>}
        <View style={[styles.slider,compact&&{flex:1}]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Уменьшить" onPress={()=>update({x:x.value,y:y.value,zoom:zoomValue.value-.25})} style={styles.step}>
            <InterfaceIcon name="zoom-out" size={21} color="#cbd5e1"/>
          </Pressable>
          <Slider style={{flex:1,height:44}} accessibilityLabel="Масштаб фотографии" minimumValue={1} maximumValue={3}
            value={position.zoom} onValueChange={zoom=>update({x:x.value,y:y.value,zoom})}
            minimumTrackTintColor={colors.accent} maximumTrackTintColor={colors.borderDark} thumbTintColor="white"/>
          <Pressable accessibilityRole="button" accessibilityLabel="Увеличить" onPress={()=>update({x:x.value,y:y.value,zoom:zoomValue.value+.25})} style={styles.step}>
            <InterfaceIcon name="zoom-in" size={23} color="white"/>
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" disabled={busy||!imageReady} onPress={save}
          style={({pressed})=>[styles.button,compact&&{flex:1},(pressed||busy||!imageReady)&&{opacity:.55}]}>
          {busy ? <ActivityIndicator color={colors.ink}/> : <>
            <InterfaceIcon name="check" size={22} color={colors.ink}/><Text style={styles.buttonText}>{compact?"Готово":"Использовать фото"}</Text>
          </>}
        </Pressable>
      </View>
    </View></GestureHandlerRootView>
  </Modal>;
}
const styles=StyleSheet.create({
  root:{flex:1,backgroundColor:colors.ink}, safe:{flex:1},
  header:{minHeight:60,paddingHorizontal:18,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
  control:{width:44,height:44,borderRadius:22,alignItems:"center",justifyContent:"center",backgroundColor:"#ffffff14"},
  title:{fontFamily:"Manrope_700Bold",fontSize:17,color:"white",letterSpacing:-.3},
  hint:{fontFamily:"Manrope_400Regular",fontSize:14,lineHeight:21,color:colors.borderStrong,textAlign:"center",alignSelf:"center",maxWidth:300},
  stage:{flex:1,alignItems:"center",justifyContent:"center",overflow:"hidden",backgroundColor:"#080f1e"},
  wait:{alignItems:"center",justifyContent:"center",gap:12},
  footer:{paddingHorizontal:20,paddingTop:18,paddingBottom:14,gap:14},
  compact:{flexDirection:"row",alignItems:"center",paddingTop:5,paddingBottom:4},
  slider:{flexDirection:"row",alignItems:"center",flexGrow:1},
  step:{height:44,width:42,alignItems:"center",justifyContent:"center"},
  button:{minHeight:54,borderRadius:18,backgroundColor:colors.accentSoft,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:8},
  buttonText:{color:colors.ink,fontFamily:"Manrope_700Bold",fontSize:16},
});
