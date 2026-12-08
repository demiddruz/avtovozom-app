import React,{useRef,useState} from "react";
import {ActivityIndicator,KeyboardAvoidingView,Platform,ScrollView,Text,View} from "react-native";
import {router,useLocalSearchParams} from "expo-router";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import {garageApi,ServiceKind} from "../../src/api/garage";
import {useAuth} from "../../src/auth/AuthContext";
import {Button,Input} from "../../src/components/ui";
import {careTitles,formStyles as s} from "../../src/garage/shared";

export default function ServiceRequest(){
  const {id,kind:rawKind}=useLocalSearchParams<{id:string;kind?:string}>();
  const kind=(rawKind&&rawKind in careTitles?rawKind:"support") as ServiceKind;
  const auth=useAuth(),cache=useQueryClient();
  const query=useQuery({queryKey:["garage-vehicle",auth.me?.id,Number(id)],queryFn:()=>garageApi.details(Number(id)),enabled:auth.isAuthenticated&&!auth.locked});
  const [description,setDescription]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const key=useRef(`service_${Date.now()}_${Math.random().toString(36).slice(2)}_${Math.random().toString(36).slice(2)}`);
  const vehicle=query.data?.vehicle;
  async function send(){
    if(busy||!vehicle)return;
    if(description.trim().length<3){setError("Коротко опишите, с чем нужна помощь.");return}
    setError("");setBusy(true);
    try{
      const result=await garageApi.service({vehicle_id:vehicle.id,kind,description:description.trim(),idempotency_key:key.current});
      await cache.invalidateQueries({queryKey:["garage-vehicle",auth.me?.id,vehicle.id]});await cache.invalidateQueries({queryKey:["chats"]});
      router.replace(`/(tabs)/messages/${result.chat_id}`);
    }catch(e){setError(e instanceof Error?e.message:"Не удалось отправить обращение. Попробуйте ещё раз.")}
    finally{setBusy(false)}
  }
  if(!auth.isAuthenticated)return <View style={s.content}><Text style={s.title}>Войдите в аккаунт</Text><Button title="Войти" onPress={()=>router.push("/(tabs)/login")}/></View>;
  if(auth.locked)return <View style={s.content}><Button title="Разблокировать" onPress={()=>{auth.unlock()}}/></View>;
  return <KeyboardAvoidingView style={s.page} behavior={Platform.OS==="ios"?"padding":undefined} keyboardVerticalOffset={100}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
    <Text style={s.title}>{careTitles[kind]}</Text>{query.isPending?<ActivityIndicator/>:query.isError?<><Text style={s.error}>Не удалось загрузить автомобиль.</Text><Button title="Повторить" onPress={()=>{query.refetch()}}/></>:vehicle&&<>
      <View style={[s.panel,{backgroundColor:vehicle.purchase_verified?"#e0f2fe":"white"}]}><Text style={s.cardTitle}>{vehicle.brand} {vehicle.model}</Text><Text style={s.hint}>{vehicle.year} · {vehicle.mileage_km.toLocaleString("ru-RU")} км</Text>{vehicle.purchase_verified&&<Text style={s.link}>Приоритетное обслуживание</Text>}</View>
      <Text style={s.hint}>{kind==="purchase_verification"?"Укажите номер договора или когда вы покупали машину. Менеджер проверит покупку и подключит приоритетное обслуживание.":"Опишите задачу. Менеджер получит данные автомобиля, историю покупки, документы и предыдущие обращения из вашего аккаунта."}</Text>
      <Text style={s.label}>{kind==="parts"?"Какая деталь нужна?":"Чем можем помочь?"}</Text><Input accessibilityLabel="Описание обращения" value={description} onChangeText={setDescription} placeholder={kind==="parts"?"Например, повреждено переднее правое крыло":"Расскажите подробнее"} multiline textAlignVertical="top" maxLength={5000} editable={!busy} style={{minHeight:160}}/>
      <Text style={s.hint}>Фото и документы можно приложить в открывшемся чате.</Text>{Boolean(error)&&<Text style={s.error}>{error}</Text>}<Button title="Отправить и открыть чат" onPress={send} loading={busy}/>
    </>}
  </ScrollView></KeyboardAvoidingView>;
}
