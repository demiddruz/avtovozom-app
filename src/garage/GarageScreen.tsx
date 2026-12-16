import React,{useEffect,useState} from "react";
import { ActivityIndicator,Image,RefreshControl,ScrollView,StyleSheet,Text,View } from "react-native";
import { Pressable } from "../components/HapticPressable";
import {useQuery} from "@tanstack/react-query";
import {useIsFocused} from "@react-navigation/native";
import {router} from "expo-router";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import { InterfaceIcon } from "../components/InterfaceIcon";
import {useAuth} from "../auth/AuthContext";
import {api} from "../api/client";
import {garageApi,ServiceKind} from "../api/garage";
import {AppLogo} from "../components/AppLogo";
import {PrivateImage} from "../components/PrivateImage";
import {NavigationIcon} from "../components/NavigationIcon";
import {Button} from "../components/ui";
import {colors} from "../theme/colors";
import {formatRub} from "../utils/format";
import {GarageRetry,GarageWelcome} from "./GarageWelcome";
import {careTitles,initials,localDate,Row} from "./shared";

export default function GarageScreen(){
  const auth=useAuth(),insets=useSafeAreaInsets();
  const focused=useIsFocused();
  const [selected,setSelected]=useState<number|null>(null);
  useEffect(()=>setSelected(null),[auth.me?.id]);
  const query=useQuery({queryKey:["garage",auth.me?.id],queryFn:garageApi.get,enabled:auth.isAuthenticated&&!auth.locked&&focused,refetchInterval:focused?30000:false});
  const vehicle=query.data?.vehicles.find(v=>v.id===selected)??query.data?.vehicles[0];
  const details=useQuery({queryKey:["garage-vehicle",auth.me?.id,vehicle?.id],queryFn:()=>garageApi.details(vehicle!.id),enabled:Boolean(vehicle)&&auth.isAuthenticated&&!auth.locked&&focused,refetchInterval:focused?30000:false});
  const requests=useQuery({queryKey:["garage-requests",auth.me?.id],queryFn:api.getMyRequests,enabled:auth.isAuthenticated&&!auth.locked&&focused,refetchInterval:focused?30000:false});
  const service=(kind:ServiceKind)=>{if(vehicle)router.push({pathname:"/garage/service",params:{id:vehicle.id,kind}})};
  const add=()=>auth.isAuthenticated?router.push("/garage/add"):router.push("/auth/register");
  const checking=details.data?.services.find(item=>item.kind==="purchase_verification"&&item.status!=="resolved");
  const maintenance=details.data?.events.find(item=>item.kind==="maintenance");
  const openVehicle=(section="history")=>vehicle&&router.push({pathname:"/garage/vehicle/[id]",params:{id:vehicle.id,section}});
  const name=auth.me?.full_name||auth.me?.display_name||"Профиль";
  const retry = auth.isAuthenticated && (query.isError || query.isPaused || (query.isPending && query.errorUpdateCount > 0)) ? {
    busy: query.isFetching,
    onRetry: () => { void query.refetch({cancelRefetch:false}); },
  } : undefined;
  if(auth.loading)return <View style={s.loading}><ActivityIndicator color={colors.accent}/></View>;
  return <View style={[s.page,!vehicle&&{backgroundColor:colors.surface}]}>
    <View style={[s.header,{paddingTop:insets.top+10,backgroundColor:colors.surface}]}><AppLogo/><Pressable accessibilityRole="button" accessibilityLabel="Профиль" onPress={()=>router.push("/(tabs)/profile")} style={s.avatar}>{query.data?.avatar_url?<PrivateImage url={query.data.avatar_url} style={s.avatarImage} accessibilityLabel="Фото профиля"/>:<Text style={s.avatarText}>{initials(name)}</Text>}</Pressable></View>
    <ScrollView contentContainerStyle={[s.content,!vehicle&&{paddingTop:10,paddingBottom:20}]} refreshControl={auth.isAuthenticated?<RefreshControl refreshing={query.isRefetching} onRefresh={()=>{query.refetch();if(vehicle)details.refetch()}}/>:undefined}>
      {auth.locked?<View style={s.empty}><Text style={s.title}>Разблокируйте гараж</Text><Text style={s.sub}>Здесь ваши автомобили, документы и обращения.</Text><Button title="Face ID / Touch ID" onPress={()=>{auth.unlock()}}/></View>:
      query.isPending&&auth.isAuthenticated&&!retry?<ActivityIndicator color={colors.accent} style={{marginTop:60}}/>:
      !vehicle?<GarageWelcome
        onOrder={()=>router.push("/(tabs)/catalog")} onAdd={add}
        onRequests={()=>router.push(auth.isAuthenticated?"/my-requests":"/auth/login")}
        onManager={()=>router.push(auth.isAuthenticated?"/(tabs)/messages":"/(tabs)/messages/guest")}
        retry={retry} requestCount={requests.data?.length}/>:<>
        {retry && <GarageRetry {...retry} cached/>}
        <View style={s.heading}><View><Text style={s.title}>{vehicle.order&&!vehicle.order.delivered?"Моя машина":"Мой гараж"}</Text><Text style={s.small}>{vehicle.order&&!vehicle.order.delivered?`Заказ ${vehicle.order.code}`:"Машина уже с вами"}</Text></View>{!retry && <Pressable accessibilityRole="button" accessibilityLabel="Добавить автомобиль" onPress={add} style={s.plus}><InterfaceIcon name="plus" size={22} color="#0369a1"/></Pressable>}</View>
        {query.data!.vehicles.length>1&&<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8}}>{query.data!.vehicles.map(v=><Pressable key={v.id} onPress={()=>setSelected(v.id)} style={[s.carChip,v.id===vehicle.id&&{backgroundColor:colors.accentSoft,borderColor:colors.accentBorder}]}><Text style={s.choiceTitle}>{v.brand} {v.model}</Text></Pressable>)}</ScrollView>}
        <Pressable accessibilityRole="button" accessibilityLabel="Фото и данные автомобиля" onPress={()=>openVehicle("photos")}><PrivateImage url={vehicle.photo_url} style={s.carPhoto} accessibilityLabel={`${vehicle.brand} ${vehicle.model}`}/></Pressable>
        <View style={s.heading}><View style={{flex:1}}><Text style={s.carName}>{vehicle.brand} {vehicle.model}</Text><Text style={s.small}>{vehicle.year} · история автомобиля</Text></View>{vehicle.purchase_verified&&<Text style={s.verified}>Куплен у нас</Text>}</View>
        {vehicle.order&&!vehicle.order.delivered&&<Pressable accessibilityRole="button" onPress={()=>openVehicle("delivery")} style={s.delivery}><View style={s.heading}><Text style={s.deliveryTitle}>{vehicle.order.stages[vehicle.order.stage]}</Text><InterfaceIcon name="chevron" size={18} color="#0369a1"/></View><View style={s.progress}>{vehicle.order.stages.map((_,i)=><View key={i} style={[s.progressSegment,{backgroundColor:i<vehicle.order!.stage?"#187450":i===vehicle.order!.stage?colors.accent:colors.border}]}/>)}</View><Text style={s.small}>{vehicle.order.origin} → {vehicle.order.destination}</Text></Pressable>}
        {vehicle.order?.next_payment_rub!=null&&<Row title={`${formatRub(vehicle.order.next_payment_rub)} · следующий платёж`} subtitle={vehicle.order.next_due_at?`До ${localDate(vehicle.order.next_due_at)}`:"Срок уточнит менеджер"} onPress={()=>openVehicle("delivery")}/>}
        <View style={s.stats}><Pressable accessibilityRole="button" accessibilityLabel="Обновить пробег" style={{flex:1}} onPress={()=>openVehicle("mileage")}><Text style={s.small}>Пробег</Text><Text style={s.metric}>{vehicle.mileage_km.toLocaleString("ru-RU")} км</Text></Pressable><View style={s.statLine}/><Pressable style={{flex:1}} onPress={()=>openVehicle("history")}><Text style={s.small}>Последнее ТО</Text><Text style={s.metric}>{maintenance?localDate(maintenance.happened_at):"Добавить запись"}</Text></Pressable></View>
        <Text style={s.section}>Что нужно машине?</Text><View style={s.services}>{([["parts","cube"],["maintenance","wrench"],["upgrade","magic"],["trip","road"]] as const).map(([kind,icon],i)=><Pressable accessibilityRole="button" key={kind} onPress={()=>service(kind)} style={[s.service,i===1&&{backgroundColor:"#edf9f2",borderColor:"#d0e9dd"},i===2&&{backgroundColor:"#eef8ff",borderColor:"#cee8f6"}]}><InterfaceIcon name={icon} size={26} color={i===1?"#187450":"#0369a1"}/><Text style={s.serviceText}>{careTitles[kind]}</Text></Pressable>)}</View>
        <Pressable accessibilityRole="button" onPress={()=>vehicle.purchase_verified?service("support"):checking?router.push(`/(tabs)/messages/${checking.chat_id}`):service("purchase_verification")} style={[s.priority,vehicle.purchase_verified&&{backgroundColor:colors.accentSoft,borderColor:colors.accentBorder}]}><NavigationIcon name="chat" size={29} plain/><View style={{flex:1}}><Text style={s.choiceTitle}>{vehicle.purchase_verified?"Приоритетное обслуживание":checking?"Проверяем покупку":"Покупали автомобиль у нас?"}</Text><Text style={s.choiceSub}>{vehicle.purchase_verified?"Чат по вашей машине. Менеджер сразу увидит её историю.":checking?"Откройте переписку с менеджером":"Подтвердите покупку и подключите приоритетное обслуживание"}</Text></View><InterfaceIcon name="chevron" size={18} color={colors.muted}/></Pressable>
        <Text style={s.section}>История автомобиля</Text><Row title="Документы и обслуживание" subtitle="Договор, осмотры, чеки и ваши записи" icon={<InterfaceIcon name="file" size={19} color="#0369a1"/>} onPress={()=>openVehicle("history")}/><Row title="Мои обращения" subtitle="Ответы и предложения по машине" icon={<NavigationIcon name="chat" size={20} plain/>} onPress={()=>openVehicle("services")}/>
      </>}
      {Boolean(vehicle)&&auth.isAuthenticated&&!auth.locked&&<Row title={requests.data?`Заявки на автомобиль · ${requests.data.length}`:"Заявки на автомобиль"} subtitle="Расчёты, предложения и переписка с менеджером" icon={<InterfaceIcon name="file" size={19} color="#0369a1"/>} onPress={()=>router.push("/my-requests")}/>}
    </ScrollView>
  </View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:colors.bg},loading:{flex:1,justifyContent:"center",backgroundColor:"white"},header:{paddingHorizontal:20,paddingBottom:16,backgroundColor:"white",flexDirection:"row",alignItems:"center",justifyContent:"space-between"},avatar:{width:36,height:36,borderRadius:18,backgroundColor:colors.accentSoft,alignItems:"center",justifyContent:"center"},avatarImage:{width:36,height:36,borderRadius:18},avatarText:{fontFamily:"Manrope_700Bold",fontSize:12,color:colors.ink},content:{padding:20,paddingBottom:28,gap:16},empty:{paddingTop:38,gap:18},title:{fontFamily:"Manrope_800ExtraBold",fontSize:30,letterSpacing:-1,color:colors.ink},sub:{fontFamily:"Manrope_400Regular",fontSize:13,lineHeight:21,color:colors.muted},small:{fontFamily:"Manrope_400Regular",fontSize:13,lineHeight:19,color:colors.muted},welcomePhoto:{width:"100%",height:165,borderRadius:18,resizeMode:"cover",marginBottom:6},welcomeTitle:{fontFamily:"Manrope_800ExtraBold",fontSize:29,lineHeight:34,letterSpacing:-.8,color:colors.ink},choice:{flexDirection:"row",alignItems:"center",gap:12,padding:14,minHeight:101,borderWidth:1,borderColor:colors.border,backgroundColor:"white",borderRadius:20},choiceArt:{width:56,height:62,backgroundColor:colors.accentSoft,borderRadius:20,alignItems:"center",justifyContent:"center"},choiceTitle:{fontFamily:"Manrope_700Bold",fontSize:13,color:colors.text},choiceSub:{fontFamily:"Manrope_400Regular",fontSize:13,lineHeight:19,color:colors.muted,marginTop:5},chevron:{fontSize:23,color:"#50758e"},benefit:{flexDirection:"row",alignItems:"center",gap:10,paddingTop:2},heading:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:10},plus:{width:44,height:44,backgroundColor:colors.accentSoft,borderRadius:22,alignItems:"center",justifyContent:"center"},plusText:{fontSize:29,color:colors.text,fontWeight:"300"},carPhoto:{width:"100%",aspectRatio:1.6,borderRadius:24},carName:{fontFamily:"Manrope_700Bold",fontSize:20,color:colors.ink},verified:{fontFamily:"Manrope_700Bold",fontSize:10,color:"#187450",backgroundColor:"#e7f5ec",padding:8,borderRadius:6,overflow:"hidden"},stats:{flexDirection:"row",alignItems:"center",gap:14,padding:15,backgroundColor:"white",borderRadius:20,borderColor:colors.border,borderWidth:StyleSheet.hairlineWidth},metric:{fontFamily:"Manrope_800ExtraBold",fontSize:15,color:colors.text,marginTop:3},statLine:{width:1,height:32,backgroundColor:colors.border},section:{fontFamily:"Manrope_700Bold",fontSize:19,color:colors.text,marginTop:6},services:{flexDirection:"row",flexWrap:"wrap",gap:10},service:{width:"48%",flexGrow:1,minHeight:98,padding:15,gap:13,backgroundColor:"white",borderRadius:20,borderWidth:1,borderColor:"#d9e7f0"},serviceText:{fontFamily:"Manrope_700Bold",fontSize:14,lineHeight:20,color:colors.text},priority:{flexDirection:"row",alignItems:"center",gap:12,borderWidth:1,borderColor:colors.border,borderRadius:20,backgroundColor:"white",padding:16},delivery:{backgroundColor:"#eff9ff",borderRadius:20,borderWidth:1,borderColor:colors.accentBorder,padding:16,gap:12},deliveryTitle:{fontFamily:"Manrope_700Bold",fontSize:17,color:colors.ink,flex:1},link:{fontSize:24,color:"#0369a1"},progress:{flexDirection:"row",gap:5},progressSegment:{height:5,borderRadius:3,flex:1},carChip:{borderWidth:1,borderColor:colors.border,borderRadius:22,paddingHorizontal:16,paddingVertical:10,backgroundColor:"white"}});
