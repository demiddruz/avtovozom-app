import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { useLocalSearchParams, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActionSheetIOS, ActivityIndicator, Alert, AppState, FlatList, Image, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { api } from "../../../src/api/client";
import type { ChatMessage } from "../../../src/api/types";
import { useAuth } from "../../../src/auth/AuthContext";
import { getAccessToken } from "../../../src/auth/storage";
import { Screen } from "../../../src/components/ui";
import { Pressable } from "../../../src/components/HapticPressable";
import { PhotoPreparation } from "../../../src/components/PhotoPreparation";
import { PrivateImage } from "../../../src/components/PrivateImage";
import { PhotoViewer } from "../../../src/components/PhotoViewer";
import { colors } from "../../../src/theme/colors";
import { mediaSrc } from "../../../src/utils/format";
import { feedback } from "../../../src/utils/haptics";

type Attachment={uri:string;name:string;mimeType:string;image?:boolean};
export default function ChatThreadScreen() {
  const {id}=useLocalSearchParams<{id:string}>(),chatId=Number(id),auth=useAuth();
  const [messages,setMessages]=useState<ChatMessage[]>([]),[text,setText]=useState("");
  const [busy,setBusy]=useState(false),[preparing,setPreparing]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(""),[loadError,setLoadError]=useState("");
  const [attachment,setAttachment]=useState<Attachment|null>(null),[viewer,setViewer]=useState<{uri:string;headers:Record<string,string>}|null>(null);
  const list=useRef<FlatList<ChatMessage>>(null),nearBottom=useRef(true),sending=useRef(false),picking=useRef(false),revision=useRef(0);
  useEffect(()=>{setMessages([]);setText("");setAttachment(null);setLoading(true);setError("");setLoadError("");setViewer(null);revision.current++},[chatId,auth.me?.id]);
  useFocusEffect(useCallback(()=>{
    let active=true,timer:ReturnType<typeof setTimeout>;
    async function refresh(){
      if(AppState.currentState==="active"&&!auth.locked){
        const before=revision.current;
        try{const rows=await api.getMessages(chatId);if(active){if(before===revision.current)setMessages(rows);setLoadError("")}}
        catch(e){if(active)setLoadError(e instanceof Error?e.message:"Не удалось загрузить сообщения")}
        finally{if(active)setLoading(false)}
      }
      if(active)timer=setTimeout(refresh,5000);
    }
    void refresh();return()=>{active=false;clearTimeout(timer)};
  },[chatId,auth.locked,auth.me?.id]));
  async function send(){
    if(sending.current||(!text.trim()&&!attachment))return;
    sending.current=true;revision.current++;setBusy(true);setError("");
    try{
      const fd=new FormData();fd.append("text",text.trim());
      if(attachment)fd.append("file",{uri:attachment.uri,name:attachment.name,type:attachment.mimeType} as unknown as Blob);
      const msg=await api.sendMessage(chatId,fd);setMessages(prev=>[...prev.filter(m=>m.id!==msg.id),msg].sort((a,b)=>a.id-b.id));setText("");setAttachment(null);nearBottom.current=true;feedback("success");
    }catch(e){setError(e instanceof Error?e.message:"Сообщение не отправлено. Попробуйте ещё раз.");feedback("error")}
    finally{revision.current++;sending.current=false;setBusy(false)}
  }
  async function choose(kind:"photo"|"camera"|"file"){
    if(picking.current||sending.current)return;picking.current=true;setPreparing(true);setError("");
    try{
      if(kind==="file"){
        const result=await DocumentPicker.getDocumentAsync({copyToCacheDirectory:true,multiple:false});if(result.canceled)return;
        const file=result.assets[0];if((file.size??0)>15*1024*1024)throw new Error("Подойдёт файл до 15 МБ.");
        setAttachment({uri:file.uri,name:file.name,mimeType:file.mimeType??"application/octet-stream"});return;
      }
      if(kind==="camera"){
        const permission=await ImagePicker.requestCameraPermissionsAsync();
        if(!permission.granted){Alert.alert("Нужен доступ к камере","Разрешите камеру в настройках iPhone или выберите фото из галереи.");return}
      }
      const options:ImagePicker.ImagePickerOptions={mediaTypes:["images"],allowsEditing:false,quality:1,preferredAssetRepresentationMode:ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Current};
      const result=kind==="camera"?await ImagePicker.launchCameraAsync(options):await ImagePicker.launchImageLibraryAsync(options);
      if(result.canceled)return;const image=result.assets[0];
      if(image.width*image.height>60_000_000)throw new Error("Выберите фото до 60 мегапикселей.");
      const resize=image.width>2000||image.height>2000?[{resize:image.width>=image.height?{width:2000}:{height:2000}}]:[];
      const ready=await ImageManipulator.manipulateAsync(image.uri,resize,{compress:.85,format:ImageManipulator.SaveFormat.JPEG});
      setAttachment({uri:ready.uri,name:"photo.jpg",mimeType:"image/jpeg",image:true});
    }catch(e){setError(e instanceof Error?e.message:"Не удалось подготовить вложение")}
    finally{picking.current=false;setPreparing(false)}
  }
  function menu(){
    if(Platform.OS==="ios")ActionSheetIOS.showActionSheetWithOptions({options:["Выбрать фото","Снять на камеру","Выбрать файл","Отмена"],cancelButtonIndex:3},i=>{if(i<3)void choose((["photo","camera","file"] as const)[i])});
    else Alert.alert("Прикрепить",undefined,[{text:"Фото",onPress:()=>{void choose("photo")}},{text:"Камера",onPress:()=>{void choose("camera")}},{text:"Файл",onPress:()=>{void choose("file")}}]);
  }
  async function openAttachment(item:ChatMessage){
    try{
      await api.me();const token=await getAccessToken(),uri=mediaSrc(item.attachment_url),headers={Authorization:`Bearer ${token}`};
      if(/\.(jpe?g|png|webp|heic)$/i.test(item.attachment_original_name??"")){setViewer({uri,headers});return}
      const name=(item.attachment_original_name??"file").replace(/[^a-zA-Z0-9._-]/g,"_");
      const result=await FileSystem.downloadAsync(uri,`${FileSystem.cacheDirectory}chat-${item.id}-${name}`,{headers});
      if(result.status!==200)throw new Error("Файл недоступен");
      if(await Sharing.isAvailableAsync())await Sharing.shareAsync(result.uri);else Alert.alert("Просмотр файла недоступен");
    }catch(e){setError(e instanceof Error?e.message:"Не удалось открыть вложение")}
  }
  if(auth.locked)return <Screen><Text style={s.empty}>Разблокируйте приложение, чтобы открыть переписку.</Text></Screen>;
  return <Screen><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==="ios"?"padding":undefined} keyboardVerticalOffset={90}>
    <FlatList ref={list} data={messages} keyExtractor={m=>String(m.id)} contentContainerStyle={s.list} onScroll={e=>{const n=e.nativeEvent;nearBottom.current=n.contentSize.height-n.layoutMeasurement.height-n.contentOffset.y<100}} scrollEventThrottle={100} onContentSizeChange={()=>{if(nearBottom.current)list.current?.scrollToEnd({animated:false})}} renderItem={({item})=>{
      const mine=item.sender_user_id===auth.me?.id,photo=/\.(jpe?g|png|webp|heic)$/i.test(item.attachment_original_name??"");
      return <View style={[s.bubble,mine?s.mine:s.theirs]}>{item.text&&<Text style={[s.message,mine&&{color:"white"}]}>{item.text}</Text>}{item.attachment_url&&<Pressable onPress={()=>openAttachment(item)} accessibilityRole="button" accessibilityLabel="Открыть вложение">{photo&&<PrivateImage url={item.attachment_url} accessibilityLabel="Фото в сообщении" style={{width:220,height:165,borderRadius:10,marginTop:6}}/>}<Text style={[s.filename,mine&&{color:"#d7f0ff"}]}>{item.attachment_original_name??"Вложение"} ↗</Text></Pressable>}</View>;
    }} ListEmptyComponent={loading?<ActivityIndicator color={colors.accentCta} style={{marginTop:40}}/>:<Text style={s.empty}>Напишите первое сообщение</Text>}/>
    {Boolean(error||loadError)&&<Text accessibilityLiveRegion="polite" style={s.error}>{error||loadError}</Text>}
    <PhotoPreparation visible={preparing}/>
    {attachment&&<View style={s.preview}>{attachment.image&&<Image source={{uri:attachment.uri}} style={{width:56,height:56,borderRadius:9}}/>}<Text style={{flex:1,color:colors.ink}} numberOfLines={2}>{attachment.name}</Text><Pressable disabled={busy} onPress={()=>setAttachment(null)} style={s.tool} accessibilityLabel="Убрать вложение"><Text style={{fontSize:22,color:colors.muted}}>×</Text></Pressable></View>}
    {busy&&<Text style={s.status}>Отправляем{attachment?" вложение":" сообщение"}…</Text>}
    <View style={s.composer}><Pressable accessibilityLabel="Открыть камеру" disabled={busy||preparing} onPress={()=>choose("camera")} style={s.tool}><FontAwesome name="camera" size={20} color={colors.accentCta}/></Pressable><Pressable accessibilityLabel="Прикрепить фото или файл" disabled={busy||preparing} onPress={menu} style={s.tool}><FontAwesome name="paperclip" size={22} color={colors.accentCta}/></Pressable>
      <TextInput editable={!busy} style={s.input} value={text} onChangeText={setText} placeholder="Сообщение…" placeholderTextColor={colors.muted} multiline/>
      <Pressable accessibilityLabel="Отправить сообщение" style={[s.send,(!text.trim()&&!attachment||busy||preparing)&&{opacity:.4}]} disabled={busy||preparing||(!text.trim()&&!attachment)} onPress={send}>{busy?<ActivityIndicator color="white"/>:<FontAwesome name="arrow-up" size={20} color="white"/>}</Pressable></View>
  </KeyboardAvoidingView><PhotoViewer visible={Boolean(viewer)} photos={viewer?[viewer]:[]} onClose={()=>setViewer(null)}/></Screen>;
}
const s=StyleSheet.create({list:{padding:18,paddingBottom:24,flexGrow:1},empty:{textAlign:"center",color:colors.muted,marginTop:40},bubble:{maxWidth:"86%",padding:12,marginBottom:8,borderRadius:16},mine:{alignSelf:"flex-end",backgroundColor:colors.accentCta,borderBottomRightRadius:4},theirs:{alignSelf:"flex-start",backgroundColor:"white",borderWidth:1,borderColor:colors.border,borderBottomLeftRadius:4},message:{color:colors.ink,fontSize:15,lineHeight:22},filename:{fontSize:12,color:colors.accentCta,marginTop:6},composer:{flexDirection:"row",alignItems:"flex-end",gap:2,padding:10,borderTopWidth:StyleSheet.hairlineWidth,borderTopColor:colors.border,backgroundColor:"white"},tool:{width:40,minHeight:44,alignItems:"center",justifyContent:"center"},input:{flex:1,minHeight:44,maxHeight:120,borderRadius:20,paddingHorizontal:14,paddingVertical:12,backgroundColor:colors.bg,color:colors.ink,fontSize:15},send:{width:44,height:44,borderRadius:22,backgroundColor:colors.accentCta,alignItems:"center",justifyContent:"center",marginLeft:6},error:{fontSize:13,lineHeight:18,color:colors.danger,paddingHorizontal:16,paddingVertical:8},status:{fontSize:12,color:colors.accentCta,paddingHorizontal:16,paddingVertical:8},preview:{padding:12,gap:12,flexDirection:"row",alignItems:"center",backgroundColor:colors.accentSoft}});
