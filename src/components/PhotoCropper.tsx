import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Image, Modal, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Pressable } from "./HapticPressable";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import Slider from "@react-native-community/slider";
import * as ImageManipulator from "expo-image-manipulator";
import type { ImagePickerAsset } from "expo-image-picker";
import { colors } from "../theme/colors";

import Animated, { runOnJS, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { cropRegion } from "../utils/photoGeometry";
import { feedback } from "../utils/haptics";

type Position={zoom:number;x:number;y:number};
type Props={asset:ImagePickerAsset|null;kind:"avatar"|"car";onCancel:()=>void;onSave:(uri:string)=>void};
export function PhotoCropper({asset,kind,onCancel,onSave}:Props){
  const {width,height}=useWindowDimensions();
  const frameW=Math.min(width-40,390,kind==="avatar"?height*.38:390);
  const frameH=kind==="avatar"?frameW:frameW/1.6;
  const initial={zoom:1,x:0,y:0};
  const [position,setPosition]=useState<Position>(initial);
  const zoomValue=useSharedValue(1), x=useSharedValue(0), y=useSharedValue(0), startX=useSharedValue(0), startY=useSharedValue(0), startZoom=useSharedValue(1);
  const [busy,setBusy]=useState(false), [imageReady,setImageReady]=useState(false);
  const mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[]);
  useEffect(()=>{zoomValue.value=1;x.value=0;y.value=0;setPosition(initial);setImageReady(false)},[asset?.uri]);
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
  return <Modal visible={Boolean(asset)} animationType="slide" presentationStyle="fullScreen" onRequestClose={()=>{if(!busy)onCancel()}}>
    <GestureHandlerRootView style={styles.root}><SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable accessibilityRole="button" disabled={busy} onPress={onCancel} hitSlop={10}><Text style={styles.cancel}>Отмена</Text></Pressable><Text style={styles.headerTitle}>{kind==="avatar"?"Фото профиля":"Фото автомобиля"}</Text><View style={{width:40}}/></View>
      <ScrollView style={{flex:1}} contentContainerStyle={styles.body} bounces={false}><Text style={styles.title}>Выберите область фото</Text><Text style={styles.hint}>Перемещайте фото пальцем, чтобы выбрать нужную область. Приближайте ползунком или двумя пальцами.</Text>
        <View style={styles.stage}><GestureDetector gesture={Gesture.Simultaneous(pan,pinch)}><View accessible accessibilityLabel={kind==="avatar"?"Круглая область аватара. Можно перемещать и приближать фото":"Область фото автомобиля. Можно перемещать и приближать фото"} style={{width:frameW,height:frameH,overflow:"hidden",borderRadius:kind==="avatar"?frameW/2:16,backgroundColor:colors.border,borderWidth:2,borderColor:colors.accent}}>
          {asset&&<Animated.Image source={{uri:asset.uri}} onLoad={()=>setImageReady(true)} onError={()=>Alert.alert("Фото недоступно","Откройте снимок в приложении «Фото», дождитесь загрузки из iCloud и выберите снова.")} resizeMode="stretch" style={[{position:"absolute",width:imageW,height:imageH,left:(frameW-imageW)/2,top:(frameH-imageH)/2},imageStyle]}/>}
          {!imageReady&&<View style={[StyleSheet.absoluteFill,{alignItems:"center",justifyContent:"center"}]}><ActivityIndicator color={colors.accentCta}/><Text style={styles.caption}>Подготавливаем изображение…</Text></View>}
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>{[1,2].map(n=><React.Fragment key={n}><View style={[styles.gridV,{left:`${n*100/3}%`}]}/><View style={[styles.gridH,{top:`${n*100/3}%`}]}/></React.Fragment>)}</View>
        </View></GestureDetector></View>
        <Text style={styles.caption}>{kind==="avatar"?"В круге показан ваш будущий аватар":"В рамке показано будущее фото машины"}</Text>
        <View style={styles.scaleLabel}><Text style={styles.label}>Масштаб</Text><Text style={styles.cancel}>{Math.round(position.zoom*100)}%</Text></View>
        <Slider accessibilityLabel="Масштаб фотографии" minimumValue={1} maximumValue={3} value={position.zoom} onValueChange={zoom=>update({x:x.value,y:y.value,zoom})} minimumTrackTintColor={colors.accentHover} maximumTrackTintColor={colors.border} thumbTintColor={colors.accentHover}/>
        <Pressable accessibilityRole="button" onPress={()=>update(initial)} style={styles.center}><Text style={styles.cancel}>По центру</Text></Pressable>
      </ScrollView>
      <View style={styles.footer}><Pressable accessibilityRole="button" disabled={busy||!imageReady} onPress={save} style={[styles.button,busy&&{opacity:.65}]}>{busy?<ActivityIndicator color="white"/>:<Text style={styles.buttonText}>Использовать фото ✓</Text>}</Pressable><Text style={styles.caption}>Исходное фото останется без изменений.</Text></View>
    </SafeAreaView></GestureHandlerRootView>
  </Modal>;
}
const styles=StyleSheet.create({root:{flex:1,backgroundColor:"#f5fbff"},safe:{flex:1},header:{height:54,paddingHorizontal:20,backgroundColor:"white",flexDirection:"row",alignItems:"center",justifyContent:"space-between",borderBottomWidth:StyleSheet.hairlineWidth,borderColor:colors.border},headerTitle:{fontFamily:"Manrope_700Bold",fontSize:16,color:colors.ink},cancel:{fontFamily:"Manrope_700Bold",fontSize:13,color:"#0369a1"},body:{flexGrow:1,padding:20},title:{fontFamily:"Manrope_800ExtraBold",fontSize:24,color:colors.ink,letterSpacing:-.7},hint:{fontFamily:"Manrope_400Regular",fontSize:12,lineHeight:19,color:colors.muted,marginTop:8},stage:{flex:1,minHeight:120,alignItems:"center",justifyContent:"center",paddingVertical:14},gridV:{position:"absolute",top:0,bottom:0,width:1,backgroundColor:"#ffffff65"},gridH:{position:"absolute",left:0,right:0,height:1,backgroundColor:"#ffffff65"},caption:{fontFamily:"Manrope_400Regular",fontSize:10,color:colors.muted,textAlign:"center",marginTop:10},scaleLabel:{flexDirection:"row",justifyContent:"space-between",marginTop:18,marginBottom:8},label:{fontFamily:"Manrope_600SemiBold",fontSize:12,color:colors.text},center:{minHeight:44,alignItems:"center",justifyContent:"center",marginTop:8},footer:{padding:20,paddingTop:12,backgroundColor:"white",borderTopWidth:StyleSheet.hairlineWidth,borderColor:colors.border},button:{height:52,borderRadius:12,backgroundColor:"#0369a1",alignItems:"center",justifyContent:"center"},buttonText:{color:"white",fontFamily:"Manrope_700Bold",fontSize:15}});
