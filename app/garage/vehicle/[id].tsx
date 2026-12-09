import { PhotoPreparation, usePhotoSelection } from "../../../src/components/PhotoPreparation";
import React,{useState} from "react";
import { ActivityIndicator,Alert,KeyboardAvoidingView,Platform,RefreshControl,ScrollView,Text,View } from "react-native";
import { Pressable } from "../../../src/components/HapticPressable";
import {router,useLocalSearchParams} from "expo-router";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import type {ImagePickerAsset} from "expo-image-picker";
import {useAuth} from "../../../src/auth/AuthContext";
import {getAccessToken} from "../../../src/auth/storage";
import {api} from "../../../src/api/client";
import {garageApi,GarageFile} from "../../../src/api/garage";
import {PrivateImage} from "../../../src/components/PrivateImage";
import {PhotoCropper} from "../../../src/components/PhotoCropper";
import {Button,Input} from "../../../src/components/ui";
import {caseStatuses,careTitles,formStyles as s,localDate,Row,selectPhoto} from "../../../src/garage/shared";
import {formatRub,getApiBase} from "../../../src/utils/format";
import {colors} from "../../../src/theme/colors";

export default function VehicleScreen(){
  const photoSelection = usePhotoSelection();
  const {id,section:initialSection}=useLocalSearchParams<{id:string;section?:string}>();
  const vehicleId=Number(id),auth=useAuth(),cache=useQueryClient();
  const query=useQuery({queryKey:["garage-vehicle",auth.me?.id,vehicleId],queryFn:()=>garageApi.details(vehicleId),enabled:auth.isAuthenticated&&!auth.locked&&Number.isInteger(vehicleId)});
  const [section,setSection]=useState(initialSection??"history"),[asset,setAsset]=useState<ImagePickerAsset|null>(null);
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[mileage,setMileage]=useState("");
  const [eventKind,setEventKind]=useState<"maintenance"|"note"|"trip"|null>(null),[title,setTitle]=useState(""),[body,setBody]=useState(""),[eventMileage,setEventMileage]=useState("");
  const [eventDate,setEventDate]=useState(new Date().toLocaleDateString("ru-RU"));
  const vehicle=query.data?.vehicle;
  async function refresh(){await cache.invalidateQueries({queryKey:["garage",auth.me?.id]});await query.refetch()}
  async function action(task:()=>Promise<unknown>){
    if(busy)return;
    setBusy(true);setError("");
    try{await task();await refresh()}catch(e){setError(e instanceof Error?e.message:"Не удалось сохранить. Попробуйте ещё раз.")}
    finally{setBusy(false)}
  }
  async function uploadPhoto(uri:string){setAsset(null);await action(()=>garageApi.photo(vehicleId,uri))}
  async function uploadDocument(){
    try{
      const result=await DocumentPicker.getDocumentAsync({type:["application/pdf","image/jpeg","image/png","image/webp"],copyToCacheDirectory:true,multiple:false});
      if(result.canceled)return;
      const file=result.assets[0];
      if((file.size??0)>8*1024*1024){setError("Выберите файл до 8 МБ.");return}
      const form=new FormData();form.append("file",{uri:file.uri,name:file.name,type:file.mimeType??"application/octet-stream"} as unknown as Blob);
      await action(()=>garageApi.document(vehicleId,form));
    }catch{setError("Не удалось выбрать документ.")}
  }
  async function openDocument(file:GarageFile){
    if(busy)return;setBusy(true);setError("");
    try{
      await api.me();
      const token=await getAccessToken(),extension=({"application/pdf":"pdf","image/png":"png","image/webp":"webp"} as Record<string,string>)[file.content_type]??"jpg";
      const target=`${FileSystem.cacheDirectory}garage-${file.id}.${extension}`;
      const result=await FileSystem.downloadAsync(getApiBase()+file.url,target,{headers:{Authorization:`Bearer ${token}`}});
      if(result.status!==200)throw new Error("Документ недоступен. Обновите страницу и попробуйте ещё раз.");
      if(await Sharing.isAvailableAsync())await Sharing.shareAsync(result.uri,{mimeType:file.content_type,dialogTitle:file.name});
      else Alert.alert("Документ загружен","На этом устройстве просмотр файлов недоступен.");
    }catch(e){setError(e instanceof Error?e.message:"Не удалось открыть документ")}
    finally{setBusy(false)}
  }
  async function saveEvent(){
    if(!eventKind)return;
    const match=/^(\d{2})\.(\d{2})\.(\d{4})$/.exec(eventDate);
    const km=eventMileage?Number(eventMileage):undefined;
    if(!title.trim()||!match||km!==undefined&&(!Number.isInteger(km)||km<0)){setError("Укажите название, дату в формате дд.мм.гггг и корректный пробег.");return}
    const happened_at=`${match[3]}-${match[2]}-${match[1]}`;
    await action(async()=>{await garageApi.event(vehicleId,{kind:eventKind,title:title.trim(),body:body.trim(),mileage_km:km,happened_at});setEventKind(null);setTitle("");setBody("");setEventMileage("")});
  }
  if(!auth.isAuthenticated)return <View style={s.content}><Text style={s.title}>Войдите в аккаунт</Text><Button title="Войти" onPress={()=>router.push("/(tabs)/login")}/></View>;
  if(auth.locked)return <View style={s.content}><Button title="Разблокировать" onPress={()=>{auth.unlock()}}/></View>;
  if(query.isPending)return <ActivityIndicator color={colors.accent} style={{marginTop:70}}/>;
  if(!vehicle)return <View style={s.content}><Text style={s.error}>{query.error instanceof Error?query.error.message:"Автомобиль не найден"}</Text><Button title="Повторить" onPress={()=>{query.refetch()}}/></View>;
  const order=vehicle.order,isOwner=vehicle.owner_user_id===auth.me?.id,customer=query.data!.customer;
  return <KeyboardAvoidingView style={s.page} behavior={Platform.OS==="ios"?"padding":undefined} keyboardVerticalOffset={100}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content} refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={()=>{query.refetch()}}/>}>
    <PhotoPreparation visible={photoSelection.preparing}/><Text style={s.title}>{vehicle.brand} {vehicle.model}</Text><Text style={s.hint}>{vehicle.year} · {vehicle.mileage_km.toLocaleString("ru-RU")} км{vehicle.vin?` · VIN ${vehicle.vin}`:""}</Text>
    {!isOwner&&<View style={s.panel}><View style={{flexDirection:"row",alignItems:"center",gap:12}}><PrivateImage url={customer.avatar_url} style={{width:48,height:48,borderRadius:24}} accessibilityLabel="Фото клиента"/><View style={{flex:1}}><Text style={s.cardTitle}>{customer.full_name}</Text><Text style={s.hint}>{customer.phone||customer.email}</Text></View></View><Text style={s.hint}>Аккаунт с {localDate(customer.registered_at)}</Text></View>}
    {vehicle.purchase_verified&&<Text style={[s.link,{color:"#187450"}]}>Покупка у Avtovozom подтверждена{vehicle.purchase_date?` · ${localDate(vehicle.purchase_date)}`:""}</Text>}
    <PrivateImage url={vehicle.photo_url} style={{width:"100%",aspectRatio:1.6,borderRadius:16}} accessibilityLabel="Фото автомобиля"/>
    <Pressable accessibilityRole="button" disabled={busy || photoSelection.preparing} onPress={async()=>{try{setAsset(await photoSelection.pick())}catch{setError("Не удалось открыть фотографии")}}} style={{minHeight:44,justifyContent:"center",alignItems:"center"}}><Text style={s.link}>Изменить фото и выбрать область</Text></Pressable>
    <View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>{[["history","История"],["delivery","Доставка"],["services","Обращения"],["documents","Документы"],["mileage","Пробег"]].map(([key,label])=><Pressable key={key} accessibilityRole="tab" accessibilityState={{selected:section===key}} onPress={()=>setSection(key)} style={{paddingHorizontal:13,paddingVertical:12,borderRadius:12,backgroundColor:section===key?colors.accentSoft:"white",borderWidth:1,borderColor:section===key?colors.accentBorder:colors.border}}><Text style={[s.link,{color:section===key?"#0369a1":colors.muted}]}>{label}</Text></Pressable>)}</View>
    {section==="mileage"&&<View style={s.panel}><Text style={s.cardTitle}>Обновить пробег</Text><Text style={s.hint}>Сейчас {vehicle.mileage_km.toLocaleString("ru-RU")} км</Text><Input accessibilityLabel="Новый пробег" value={mileage} onChangeText={setMileage} keyboardType="number-pad" placeholder="Пробег, км"/><Button title="Сохранить пробег" loading={busy} onPress={()=>{const km=Number(mileage);if(!mileage||!Number.isInteger(km)||km<0){setError("Введите корректный пробег.");return}action(()=>garageApi.mileage(vehicleId,km))}}/></View>}
    {(section==="delivery")&&<>{order?<>
      <View style={[s.panel,{backgroundColor:"#eff9ff",borderColor:colors.accentBorder}]}><Text style={s.hint}>Заказ {order.code}</Text><Text style={s.title}>{order.delivered?"Автомобиль у вас":order.stages[order.stage]}</Text><Text style={s.hint}>{order.origin} → {order.destination}</Text><Text style={s.hint}>Обновлено менеджером {localDate(order.updated_at)}</Text></View>
      {order.stages.map((label,index)=>{const done=order.delivered||index<order.stage,active=!order.delivered&&index===order.stage;return <View key={label} style={{flexDirection:"row",gap:12,paddingVertical:10,alignItems:"center"}}><View style={{width:32,height:32,borderRadius:16,backgroundColor:done?"#187450":active?colors.accent:colors.border,alignItems:"center",justifyContent:"center"}}><Text style={{color:done||active?"white":colors.muted,fontFamily:"Manrope_700Bold"}}>{done?"✓":index+1}</Text></View><Text style={[s.label,{flex:1,color:done?"#187450":colors.text}]}>{label}</Text></View>})}
      <View style={s.panel}><Text style={s.cardTitle}>Платежи по заказу</Text>{order.total_rub!=null&&<View><Text style={s.hint}>Полная стоимость</Text><Text style={s.cardTitle}>{formatRub(order.total_rub)}</Text></View>}{order.paid_rub!=null?<Text style={s.hint}>Оплачено по данным менеджера: {formatRub(order.paid_rub)}</Text>:<Text style={s.hint}>Сведения о платежах добавит менеджер.</Text>}{order.next_payment_rub!=null&&<><Text style={s.cardTitle}>Следующий платёж: {formatRub(order.next_payment_rub)}</Text><Text style={s.hint}>{order.next_due_at?`До ${localDate(order.next_due_at)}`:"Срок уточнит менеджер"}</Text></>}{isOwner&&<Button title="Уточнить платёж в чате" variant="secondary" onPress={()=>router.push({pathname:"/garage/service",params:{id:vehicleId,kind:"support"}})}/>}</View>
    </>:<View style={s.panel}><Text style={s.cardTitle}>Заказ на доставку пока не привязан</Text><Text style={s.hint}>Если вы заказали этот автомобиль у нас, напишите менеджеру. Он привяжет заказ к аккаунту.</Text><Button title={isOwner?"Связаться с менеджером":"Настроить заказ"} onPress={()=>isOwner?router.push({pathname:"/garage/service",params:{id:vehicleId,kind:"purchase_verification"}}):router.push({pathname:"/garage/staff",params:{id:vehicleId}})}/></View>}</>}
    {section==="documents"&&<View style={s.panel}><Text style={s.cardTitle}>Документы автомобиля</Text><Text style={s.hint}>Сохраняйте договор, осмотры и чеки. Доступ есть у вас и сотрудников Avtovozom. JPG, PNG, WebP или PDF до 8 МБ.</Text>{query.data!.files.length?query.data!.files.map(file=><Row key={file.id} title={file.name} subtitle={file.content_type==="application/pdf"?"PDF":"Фотография"} onPress={()=>{openDocument(file)}}/>):<Text style={s.hint}>Документов пока нет.</Text>}<Button title="Добавить фото или PDF" onPress={uploadDocument} loading={busy}/></View>}
    {section==="services"&&<><Text style={s.cardTitle}>Обращения по машине</Text>{query.data!.services.length?query.data!.services.map(item=><Row key={item.id} title={`№ ${item.id} · ${careTitles[item.kind]}`} subtitle={`${caseStatuses[item.status]??item.status}${item.priority?" · приоритет":""}\n${item.description}`} onPress={()=>router.push(`/(tabs)/messages/${item.chat_id}`)}/>):<Text style={s.hint}>Здесь появятся обращения и ответы по вашей машине.</Text>}{isOwner&&<Button title={vehicle.purchase_verified?"Приоритетное обслуживание":"Написать по обслуживанию"} onPress={()=>router.push({pathname:"/garage/service",params:{id:vehicleId,kind:"support"}})}/>}</>}
    {(section==="history"||section==="photos")&&<><Text style={s.cardTitle}>История автомобиля</Text><View style={{flexDirection:"row",flexWrap:"wrap",gap:10}}>{[["maintenance","Записать ТО"],["note","Добавить заметку"],["trip","План поездки"]].map(([kind,label])=><Pressable key={kind} accessibilityRole="button" onPress={()=>{setEventKind(kind as "maintenance"|"note"|"trip");setTitle(kind==="maintenance"?"Техническое обслуживание":kind==="trip"?"Подготовка к поездке":"");setError("")}} style={[s.panel,{padding:13}]}><Text style={s.link}>{label}</Text></Pressable>)}</View>
      {eventKind&&<View style={s.panel}><Text style={s.cardTitle}>Новая запись</Text><Text style={s.label}>Название</Text><Input accessibilityLabel="Название записи" value={title} onChangeText={setTitle} placeholder="Что сделали или планируете" maxLength={160}/><Text style={s.label}>Дата, дд.мм.гггг</Text><Input accessibilityLabel="Дата записи" value={eventDate} onChangeText={setEventDate} placeholder="08.12.2026" keyboardType="numbers-and-punctuation"/><Text style={s.label}>Пробег, необязательно</Text><Input accessibilityLabel="Пробег при обслуживании" value={eventMileage} onChangeText={setEventMileage} placeholder="Пробег, км" keyboardType="number-pad"/><Text style={s.label}>Подробности</Text><Input accessibilityLabel="Подробности записи" value={body} onChangeText={setBody} placeholder="Работы, детали, идеи по машине" multiline maxLength={5000} style={{minHeight:100}}/><Button title="Сохранить запись" loading={busy} onPress={saveEvent}/><Button title="Отмена" variant="secondary" disabled={busy} onPress={()=>setEventKind(null)}/></View>}
      {query.data!.events.map(event=><View key={event.id} style={s.panel}><Text style={s.hint}>{localDate(event.happened_at)}{event.mileage_km!=null?` · ${event.mileage_km.toLocaleString("ru-RU")} км`:""}</Text><Text style={s.cardTitle}>{event.title}</Text>{Boolean(event.body)&&<Text style={[s.hint,{color:colors.text}]}>{event.body}</Text>}</View>)}
    </>}
    {Boolean(error)&&<Text accessibilityRole="alert" style={s.error}>{error}</Text>}{busy&&<ActivityIndicator color={colors.accent}/>}
  </ScrollView><PhotoCropper asset={asset} kind="car" onCancel={()=>setAsset(null)} onSave={uploadPhoto}/></KeyboardAvoidingView>;
}
