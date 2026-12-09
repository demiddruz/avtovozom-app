import React, { useState } from "react";
import { ActivityIndicator, FlatList, Modal, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CloseButton } from "./CloseButton";

type Photo = { uri: string; headers?: Record<string,string> };
function ZoomPhoto({ photo, width, height, lock }: { photo: Photo; width: number; height: number; lock: (value: boolean) => void }) {
  const scale=useSharedValue(1),x=useSharedValue(0),y=useSharedValue(0),sx=useSharedValue(0),sy=useSharedValue(0),ss=useSharedValue(1);
  const [zoomed,setZoomed]=useState(false),[ready,setReady]=useState(false),[failed,setFailed]=useState(false),[natural,setNatural]=useState({width,height});
  const ratio=Math.min(width/natural.width,height/natural.height), iw=natural.width*ratio, ih=natural.height*ratio;
  function setLock(value:boolean){setZoomed(value);lock(value)}
  const pinch=Gesture.Pinch().onStart(()=>{ss.value=scale.value;runOnJS(setLock)(true)}).onUpdate(e=>{scale.value=Math.max(1,Math.min(4,ss.value*e.scale));const dx=Math.max(0,(iw*scale.value-width)/2),dy=Math.max(0,(ih*scale.value-height)/2);x.value=Math.max(-dx,Math.min(dx,x.value));y.value=Math.max(-dy,Math.min(dy,y.value));}).onEnd(()=>{if(scale.value<1.03){scale.value=withTiming(1,{duration:120});x.value=0;y.value=0;runOnJS(setLock)(false)}});
  const pan=Gesture.Pan().enabled(zoomed).maxPointers(1).onStart(()=>{sx.value=x.value;sy.value=y.value}).onUpdate(e=>{const dx=Math.max(0,(iw*scale.value-width)/2),dy=Math.max(0,(ih*scale.value-height)/2);x.value=Math.max(-dx,Math.min(dx,sx.value+e.translationX));y.value=Math.max(-dy,Math.min(dy,sy.value+e.translationY));});
  const double=Gesture.Tap().numberOfTaps(2).onEnd(()=>{const reset=scale.value>1.03;scale.value=withTiming(reset?1:2.5,{duration:160});x.value=0;y.value=0;runOnJS(setLock)(!reset)});
  const style=useAnimatedStyle(()=>({transform:[{translateX:x.value},{translateY:y.value},{scale:scale.value}]}));
  return <View style={{width,height,overflow:"hidden",justifyContent:"center"}}><GestureDetector gesture={Gesture.Simultaneous(pinch,pan,double)}><Animated.View style={[{width,height},style]}><Image source={photo} contentFit="contain" style={{width,height}} onLoad={e=>{setNatural({width:e.source.width||width,height:e.source.height||height});setReady(true)}} onError={()=>{setFailed(true);setReady(true)}}/></Animated.View></GestureDetector>{!ready&&<ActivityIndicator color="white" style={StyleSheet.absoluteFill}/>} {failed&&<Text style={s.error}>Не удалось загрузить фото. Закройте и откройте его ещё раз.</Text>}</View>;
}
function Gallery({ photos, initialIndex, onClose }: { photos: Photo[]; initialIndex: number; onClose: () => void }) {
  const {width,height}=useWindowDimensions(),insets=useSafeAreaInsets();
  const [index,setIndex]=useState(initialIndex),[locked,setLocked]=useState(false);
  const imageHeight=height-insets.top-insets.bottom-112;
  return <View style={s.root}><View style={[s.header,{paddingTop:insets.top}]}><View style={{width:44}}/><Text style={s.count}>{index+1} / {photos.length}</Text><CloseButton onPress={onClose} light/></View>
    <FlatList horizontal pagingEnabled scrollEnabled={!locked} data={photos} initialScrollIndex={initialIndex} getItemLayout={(_,i)=>({length:width,offset:width*i,index:i})} keyExtractor={(_,i)=>String(i)} showsHorizontalScrollIndicator={false} onMomentumScrollEnd={e=>{setIndex(Math.round(e.nativeEvent.contentOffset.x/width));setLocked(false)}} renderItem={({item,index:i})=><ZoomPhoto key={`${i}-${i===index}`} photo={item} width={width} height={imageHeight} lock={setLocked}/>}/>
    <Text style={[s.hint,{paddingBottom:insets.bottom+12}]}>Два пальца или двойное касание, чтобы приблизить</Text>
  </View>;
}
export function PhotoViewer({ visible, photos, initialIndex=0, onClose }: { visible:boolean;photos:Photo[];initialIndex?:number;onClose:()=>void }) {
  return <Modal visible={visible} animationType="fade" presentationStyle="fullScreen" onRequestClose={onClose}><GestureHandlerRootView style={{flex:1}}>{visible&&photos.length>0&&<Gallery photos={photos} initialIndex={Math.min(Math.max(0,initialIndex),photos.length-1)} onClose={onClose}/>}</GestureHandlerRootView></Modal>;
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:"#07131e"},header:{minHeight:64,paddingHorizontal:16,paddingBottom:12,flexDirection:"row",alignItems:"center"},count:{flex:1,textAlign:"center",color:"white",fontSize:15,fontFamily:"Manrope_600SemiBold"},hint:{fontSize:12,lineHeight:18,color:"#aec3d2",textAlign:"center",paddingTop:12,paddingHorizontal:20},error:{position:"absolute",left:30,right:30,color:"white",textAlign:"center"}});
