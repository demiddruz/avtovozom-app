import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import Slider from "@react-native-community/slider";
import * as ImageManipulator from "expo-image-manipulator";
import type { ImagePickerAsset } from "expo-image-picker";
import { colors } from "../theme/colors";

type Position={zoom:number;x:number;y:number};
type Props={asset:ImagePickerAsset|null;kind:"avatar"|"car";onCancel:()=>void;onSave:(uri:string)=>void};
export function PhotoCropper({asset,kind,onCancel,onSave}:Props){
  const {width,height}=useWindowDimensions();
  const frameW=Math.min(width-40,390,kind==="avatar"?height*.38:390);
  const frameH=kind==="avatar"?frameW:frameW/1.6;
  const initial={zoom:1,x:0,y:0};
  const [position,setPosition]=useState<Position>(initial);
  const current=useRef(initial),start=useRef(initial);
  const [busy,setBusy]=useState(false);
  const mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[]);
  useEffect(()=>{current.current=initial;setPosition(initial)},[asset?.uri]);
  const base=asset?Math.max(frameW/asset.width,frameH/asset.height):1;
  function update(next:Position){
    if(!asset)return;
    const zoom=Math.max(1,Math.min(3,next.zoom));
    const dx=Math.max(0,(asset.width*base*zoom-frameW)/2),dy=Math.max(0,(asset.height*base*zoom-frameH)/2);
    const p={zoom,x:Math.max(-dx,Math.min(dx,next.x)),y:Math.max(-dy,Math.min(dy,next.y))};
    current.current=p;setPosition(p);
  }
  const pan=Gesture.Pan().minPointers(1).maxPointers(1).runOnJS(true).onBegin(()=>{start.current={...current.current}}).onUpdate(e=>update({...current.current,x:start.current.x+e.translationX,y:start.current.y+e.translationY}));
  const pinch=Gesture.Pinch().runOnJS(true).onBegin(()=>{start.current={...current.current}}).onUpdate(e=>update({...current.current,zoom:start.current.zoom*e.scale}));
  async function save(){
    if(!asset||busy)return;
    setBusy(true);
    try{
      const p=current.current,scale=base*p.zoom;
      const originX=Math.max(0,Math.round((asset.width*scale-frameW)/2/scale-p.x/scale));
      const originY=Math.max(0,Math.round((asset.height*scale-frameH)/2/scale-p.y/scale));
      const cropWidth=Math.min(asset.width-originX,Math.round(frameW/scale)),cropHeight=Math.min(asset.height-originY,Math.round(frameH/scale));
      const result=await ImageManipulator.manipulateAsync(asset.uri,[{crop:{originX,originY,width:cropWidth,height:cropHeight}},{resize:kind==="avatar"?{width:512,height:512}:{width:1200,height:750}}],{compress:.88,format:ImageManipulator.SaveFormat.JPEG});
      if(mounted.current)onSave(result.uri);
    }catch{Alert.alert("Не удалось сохранить фото","Попробуйте выбрать фотографию ещё раз.")}
    finally{if(mounted.current)setBusy(false)}
  }
  return <Modal visible={Boolean(asset)} animationType="slide" presentationStyle="fullScreen" onRequestClose={()=>{if(!busy)onCancel()}}>
    <GestureHandlerRootView style={styles.root}><SafeAreaView style={styles.safe}>
      <View style={styles.header}><Pressable accessibilityRole="button" disabled={busy} onPress={onCancel} hitSlop={10}><Text style={styles.cancel}>Отмена</Text></Pressable><Text style={styles.headerTitle}>{kind==="avatar"?"Фото профиля":"Фото автомобиля"}</Text><View style={{width:40}}/></View>
      <ScrollView style={{flex:1}} contentContainerStyle={styles.body} bounces={false}><Text style={styles.title}>Выберите область фото</Text><Text style={styles.hint}>Перемещайте фото пальцем, чтобы выбрать нужную область. Приближайте ползунком или двумя пальцами.</Text>
        <View style={styles.stage}><GestureDetector gesture={Gesture.Simultaneous(pan,pinch)}><View accessible accessibilityLabel={kind==="avatar"?"Круглая область аватара. Можно перемещать и приближать фото":"Область фото автомобиля. Можно перемещать и приближать фото"} style={{width:frameW,height:frameH,overflow:"hidden",borderRadius:kind==="avatar"?frameW/2:16,backgroundColor:colors.border,borderWidth:2,borderColor:colors.accent}}>
          {asset&&<Image source={{uri:asset.uri}} resizeMode="stretch" style={{position:"absolute",width:asset.width*base*position.zoom,height:asset.height*base*position.zoom,left:(frameW-asset.width*base*position.zoom)/2+position.x,top:(frameH-asset.height*base*position.zoom)/2+position.y}}/>}
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>{[1,2].map(n=><React.Fragment key={n}><View style={[styles.gridV,{left:`${n*100/3}%`}]}/><View style={[styles.gridH,{top:`${n*100/3}%`}]}/></React.Fragment>)}</View>
        </View></GestureDetector></View>
        <Text style={styles.caption}>{kind==="avatar"?"В круге показан ваш будущий аватар":"В рамке показано будущее фото машины"}</Text>
        <View style={styles.scaleLabel}><Text style={styles.label}>Масштаб</Text><Text style={styles.cancel}>{Math.round(position.zoom*100)}%</Text></View>
        <Slider accessibilityLabel="Масштаб фотографии" minimumValue={1} maximumValue={3} value={position.zoom} onValueChange={zoom=>update({...current.current,zoom})} minimumTrackTintColor={colors.accentHover} maximumTrackTintColor={colors.border} thumbTintColor={colors.accentHover}/>
        <Pressable accessibilityRole="button" onPress={()=>update(initial)} style={styles.center}><Text style={styles.cancel}>По центру</Text></Pressable>
      </ScrollView>
      <View style={styles.footer}><Pressable accessibilityRole="button" disabled={busy} onPress={save} style={[styles.button,busy&&{opacity:.65}]}>{busy?<ActivityIndicator color="white"/>:<Text style={styles.buttonText}>Использовать фото ✓</Text>}</Pressable><Text style={styles.caption}>Исходное фото останется без изменений.</Text></View>
    </SafeAreaView></GestureHandlerRootView>
  </Modal>;
}
const styles=StyleSheet.create({root:{flex:1,backgroundColor:"#f5fbff"},safe:{flex:1},header:{height:54,paddingHorizontal:20,backgroundColor:"white",flexDirection:"row",alignItems:"center",justifyContent:"space-between",borderBottomWidth:StyleSheet.hairlineWidth,borderColor:colors.border},headerTitle:{fontFamily:"Manrope_700Bold",fontSize:16,color:colors.ink},cancel:{fontFamily:"Manrope_700Bold",fontSize:13,color:"#0369a1"},body:{flexGrow:1,padding:20},title:{fontFamily:"Manrope_800ExtraBold",fontSize:24,color:colors.ink,letterSpacing:-.7},hint:{fontFamily:"Manrope_400Regular",fontSize:12,lineHeight:19,color:colors.muted,marginTop:8},stage:{flex:1,minHeight:120,alignItems:"center",justifyContent:"center",paddingVertical:14},gridV:{position:"absolute",top:0,bottom:0,width:1,backgroundColor:"#ffffff65"},gridH:{position:"absolute",left:0,right:0,height:1,backgroundColor:"#ffffff65"},caption:{fontFamily:"Manrope_400Regular",fontSize:10,color:colors.muted,textAlign:"center",marginTop:10},scaleLabel:{flexDirection:"row",justifyContent:"space-between",marginTop:18,marginBottom:8},label:{fontFamily:"Manrope_600SemiBold",fontSize:12,color:colors.text},center:{minHeight:44,alignItems:"center",justifyContent:"center",marginTop:8},footer:{padding:20,paddingTop:12,backgroundColor:"white",borderTopWidth:StyleSheet.hairlineWidth,borderColor:colors.border},button:{height:52,borderRadius:12,backgroundColor:"#0369a1",alignItems:"center",justifyContent:"center"},buttonText:{color:"white",fontFamily:"Manrope_700Bold",fontSize:15}});
