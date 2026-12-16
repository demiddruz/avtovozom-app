import React, { useState } from "react";
import { ActivityIndicator, FlatList, Modal, StatusBar, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming, withSpring, useReducedMotion, Easing } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { shouldDismissPhoto } from "../utils/gallerySwipe";
import { CloseButton } from "./CloseButton";

type Photo = { uri: string; headers?: Record<string,string> };
function ZoomPhoto({ photo, width, height, lock }: { photo: Photo; width: number; height: number; lock: (value: boolean) => void }) {
  const scale=useSharedValue(1),x=useSharedValue(0),y=useSharedValue(0),sx=useSharedValue(0),sy=useSharedValue(0),ss=useSharedValue(1);
  const [zoomed,setZoomed]=useState(false),[ready,setReady]=useState(false),[failed,setFailed]=useState(false),[natural,setNatural]=useState({width,height});
  const ratio=Math.min(width/natural.width,height/natural.height), iw=natural.width*ratio, ih=natural.height*ratio;
  function setLock(value:boolean){setZoomed(value);lock(value)}
  const pinch=Gesture.Pinch().onStart(()=>{ss.value=scale.value;runOnJS(setLock)(true)}).onUpdate(e=>{scale.value=Math.max(1,Math.min(4,ss.value*e.scale));const dx=Math.max(0,(iw*scale.value-width)/2),dy=Math.max(0,(ih*scale.value-height)/2);x.value=Math.max(-dx,Math.min(dx,x.value));y.value=Math.max(-dy,Math.min(dy,y.value));}).onFinalize(()=>{if(scale.value<=1.03){scale.value=withTiming(1,{duration:120});x.value=0;y.value=0;runOnJS(setLock)(false)}});
  const pan=Gesture.Pan().enabled(zoomed).maxPointers(1).onStart(()=>{sx.value=x.value;sy.value=y.value}).onUpdate(e=>{const dx=Math.max(0,(iw*scale.value-width)/2),dy=Math.max(0,(ih*scale.value-height)/2);x.value=Math.max(-dx,Math.min(dx,sx.value+e.translationX));y.value=Math.max(-dy,Math.min(dy,sy.value+e.translationY));});
  const double=Gesture.Tap().numberOfTaps(2).onEnd(()=>{const reset=scale.value>1.03;scale.value=withTiming(reset?1:2.5,{duration:160});x.value=0;y.value=0;runOnJS(setLock)(!reset)});
  const style=useAnimatedStyle(()=>({transform:[{translateX:x.value},{translateY:y.value},{scale:scale.value}]}));
  return <View style={{width,height,overflow:"hidden",justifyContent:"center"}}><GestureDetector gesture={Gesture.Simultaneous(pinch,pan,double)}><Animated.View style={[{width,height},style]}><Image source={photo} contentFit="contain" style={{width,height}} onLoad={e=>{setNatural({width:e.source.width||width,height:e.source.height||height});setReady(true)}} onError={()=>{setFailed(true);setReady(true)}}/></Animated.View></GestureDetector>{!ready&&<ActivityIndicator color="white" style={StyleSheet.absoluteFill}/>}{failed&&<Text style={s.error}>Не удалось загрузить фото. Закройте и откройте его ещё раз.</Text>}</View>;
}
function Gallery({ photos, initialIndex, onClose }: { photos: Photo[]; initialIndex: number; onClose: () => void }) {
  const {width,height}=useWindowDimensions(),insets=useSafeAreaInsets();
  const [index,setIndex]=useState(initialIndex),[locked,setLocked]=useState(false);
  const distance = useSharedValue(0);
  const dismissing = useSharedValue(false);
  const cancelled = useSharedValue(false);
  const reduced = useReducedMotion();
  const imageHeight = height - insets.top - insets.bottom - 112;
  const pull = Gesture.Pan()
    .enabled(!locked)
    .maxPointers(1)
    .activeOffsetY(11)
    .failOffsetX([-13, 13])
    .failOffsetY(-10)
    .onBegin(() => { cancelled.value = false; })
    .onTouchesDown(e => {
      if (e.numberOfTouches > 1) cancelled.value = true;
    })
    .onUpdate(e => {
      if (dismissing.value || cancelled.value) return;
      distance.value = Math.max(0, e.translationY);
    })
    .onEnd(e => {
      if (dismissing.value || cancelled.value || !shouldDismissPhoto(distance.value, e.velocityY, height)) return;
      dismissing.value = true;
      if (reduced) { runOnJS(onClose)(); return; }
      distance.value = withTiming(height, { duration: 210, easing: Easing.out(Easing.quad) }, done => {
        if (done) runOnJS(onClose)();
      });
    })
    .onFinalize(() => {
      if (!dismissing.value) distance.value = reduced ? 0 : withSpring(0, { stiffness: 330, damping: 34, overshootClamping: true });
    });
  const paging = Gesture.Native().requireExternalGestureToFail(pull);
  const backdrop = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, distance.value / (height * 0.52)) }));
  const chrome = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, distance.value / 78) }));
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateY: distance.value }, { scale: reduced ? 1 : 1 - Math.min(0.12, distance.value / height * 0.47) }],
  }));
  return (
    <GestureDetector gesture={pull}>
      <Animated.View style={s.root}>
        <StatusBar barStyle="light-content"/>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#07131e" }, backdrop]} />
        <Animated.View style={[s.header, {paddingTop:insets.top}, chrome]}>
          <View style={{width:44}}/>
          <Text style={s.count}>{index+1} / {photos.length}</Text>
          <CloseButton onPress={onClose} light/>
        </Animated.View>
        <Animated.View style={[{flex:1},slide]}>
          <GestureDetector gesture={paging}>
            <FlatList horizontal pagingEnabled bounces={false} directionalLockEnabled scrollEnabled={!locked}
              data={photos} initialScrollIndex={initialIndex}
              getItemLayout={(_,i)=>({length:width,offset:width*i,index:i})}
              keyExtractor={(_,i)=>String(i)} showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={e=>{setIndex(Math.round(e.nativeEvent.contentOffset.x/width));}}
              renderItem={({item})=><ZoomPhoto photo={item} width={width} height={imageHeight} lock={setLocked}/>}/>
          </GestureDetector>
        </Animated.View>
        <Animated.View style={chrome}>
          <Text style={[s.hint,{paddingBottom:insets.bottom+12}]}>
            {locked ? "Коснитесь дважды, чтобы вернуть масштаб" : "Смахните вниз, чтобы закрыть"}
          </Text>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}
export function PhotoViewer({ visible, photos, initialIndex=0, onClose }: { visible:boolean;photos:Photo[];initialIndex?:number;onClose:()=>void }) {
  return <Modal visible={visible} animationType="fade" transparent presentationStyle="overFullScreen" statusBarTranslucent onRequestClose={onClose}><GestureHandlerRootView style={{flex:1}}>{visible&&photos.length>0&&<Gallery photos={photos} initialIndex={Math.min(Math.max(0,initialIndex),photos.length-1)} onClose={onClose}/>}</GestureHandlerRootView></Modal>;
}
const s=StyleSheet.create({root:{flex:1},header:{minHeight:56,paddingHorizontal:16,paddingBottom:12,flexDirection:"row",alignItems:"center"},count:{flex:1,textAlign:"center",color:"white",fontSize:15,fontFamily:"Manrope_600SemiBold"},hint:{fontSize:12,lineHeight:18,color:"#aec3d2",textAlign:"center",paddingTop:12,paddingHorizontal:20},error:{position:"absolute",left:30,right:30,color:"white",textAlign:"center"}});
