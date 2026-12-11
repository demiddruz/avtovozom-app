import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import { router, useLocalSearchParams, useFocusEffect } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { useIsFocused } from "@react-navigation/native";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Alert, AppState, Keyboard, Text } from "react-native";
import { api } from "../../../src/api/client";
import type { ChatMessage } from "../../../src/api/types";
import { useAuth } from "../../../src/auth/AuthContext";
import { getAccessToken } from "../../../src/auth/storage";
import { Screen } from "../../../src/components/ui";
import { Pressable } from "../../../src/components/HapticPressable";
import { PhotoViewer } from "../../../src/components/PhotoViewer";
import { AttachmentSheet } from "../../../src/components/AttachmentSheet";
import { ChatThreadView, ChatAttachment } from "../../../src/components/ChatThreadView";
import { mediaSrc } from "../../../src/utils/format";
import { feedback } from "../../../src/utils/haptics";

export default function ChatThreadScreen() {
  const {id}=useLocalSearchParams<{id:string}>(),chatId=Number(id),auth=useAuth();
  const focused=useIsFocused();
  const meta=useQuery({queryKey:["chats",auth.me?.id],queryFn:api.getChats,enabled:auth.isAuthenticated&&!auth.locked&&focused});
  const chat=meta.data?.find(item=>item.id===chatId);
  const [messages,setMessages]=useState<ChatMessage[]>([]),[text,setText]=useState("");
  const [busy,setBusy]=useState(false),[preparing,setPreparing]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(""),[loadError,setLoadError]=useState("");
  const [attachment,setAttachment]=useState<ChatAttachment|null>(null),[viewer,setViewer]=useState<{uri:string;headers:Record<string,string>}|null>(null),[menuOpen,setMenuOpen]=useState(false);
  const sending=useRef(false),picking=useRef(false),revision=useRef(0),context=useRef(0);
  useEffect(()=>{setMessages([]);setText("");setAttachment(null);setLoading(true);setError("");setLoadError("");setViewer(null);setMenuOpen(false);setBusy(false);setPreparing(false);sending.current=false;picking.current=false;revision.current++;context.current++;return()=>{context.current++}},[chatId,auth.me?.id]);
  useFocusEffect(useCallback(()=>{
    let active=true,timer:ReturnType<typeof setTimeout>;
    async function refresh(){
      if(AppState.currentState==="active"&&auth.isAuthenticated&&!auth.locked&&Number.isFinite(chatId)){
        const before=revision.current;
        try{const rows=await api.getMessages(chatId);if(active){if(before===revision.current)setMessages(rows);setLoadError("")}}
        catch(e){if(active)setLoadError(e instanceof Error?e.message:"Не удалось загрузить сообщения")}
        finally{if(active)setLoading(false)}
      }
      if(active)timer=setTimeout(refresh,5000);
    }
    void refresh();return()=>{active=false;clearTimeout(timer)};
  },[chatId,auth.locked,auth.isAuthenticated,auth.me?.id]));
  async function send(){
    if(sending.current||(!text.trim()&&!attachment))return;
    const stamp=context.current;
    sending.current=true;revision.current++;setBusy(true);setError("");
    try{
      const fd=new FormData();fd.append("text",text.trim());
      if(attachment)fd.append("file",{uri:attachment.uri,name:attachment.name,type:attachment.mimeType} as unknown as Blob);
      const msg=await api.sendMessage(chatId,fd);if(stamp!==context.current)return;setMessages(prev=>[...prev.filter(m=>m.id!==msg.id),msg].sort((a,b)=>a.id-b.id));setText("");setAttachment(null);feedback("success");
    }catch(e){if(stamp===context.current){setError(e instanceof Error?e.message:"Сообщение не отправлено. Попробуйте ещё раз.");feedback("error")}}
    finally{if(stamp===context.current){revision.current++;sending.current=false;setBusy(false)}}
  }
  async function choose(kind:"photo"|"camera"|"file"){
    if(picking.current||sending.current)return;const stamp=context.current;picking.current=true;setPreparing(true);setError("");
    try{
      if(kind==="file"){
        const result=await DocumentPicker.getDocumentAsync({copyToCacheDirectory:true,multiple:false});if(result.canceled)return;
        const file=result.assets[0];if((file.size??0)>15*1024*1024)throw new Error("Подойдёт файл до 15 МБ.");
        if(stamp===context.current)setAttachment({uri:file.uri,name:file.name,mimeType:file.mimeType??"application/octet-stream"});return;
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
      if(stamp===context.current)setAttachment({uri:ready.uri,name:"photo.jpg",mimeType:"image/jpeg",image:true});
    }catch(e){if(stamp===context.current)setError(e instanceof Error?e.message:"Не удалось подготовить вложение")}
    finally{if(stamp===context.current){picking.current=false;setPreparing(false)}}
  }
  function menu(){
    Keyboard.dismiss();setMenuOpen(true);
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
  if(auth.locked)return <Screen><Text style={{padding:24}}>Разблокируйте приложение, чтобы открыть переписку.</Text></Screen>;
  if(!auth.loading&&!auth.isAuthenticated)return <Screen><Pressable onPress={()=>router.push("/auth/login")} style={{padding:24}}><Text>Войдите, чтобы открыть переписку</Text></Pressable></Screen>;
  return <>
    <ChatThreadView title={chat?.title||chat?.peer_display||"Переписка"} subtitle={chat?.priority_service?"Приоритетное обслуживание":"Сообщения и документы"} messages={messages} currentUserId={auth.me?.id} loading={loading} text={text} onTextChange={setText} busy={busy} preparing={preparing} error={error||loadError} attachment={attachment} onRemoveAttachment={()=>setAttachment(null)} onBack={()=>router.replace("/(tabs)/messages")} onCamera={()=>choose("camera")} onAttachments={menu} onSend={send} onOpenAttachment={openAttachment}/>
    <AttachmentSheet visible={menuOpen} onClose={()=>setMenuOpen(false)} onSelect={kind=>{void choose(kind)}}/>
    <PhotoViewer visible={Boolean(viewer)} photos={viewer?[viewer]:[]} onClose={()=>setViewer(null)}/>
  </>;
}
