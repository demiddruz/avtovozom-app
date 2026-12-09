import React,{useEffect,useRef,useState} from "react";
import { ActivityIndicator,KeyboardAvoidingView,Platform,RefreshControl,ScrollView,Switch,Text,View } from "react-native";
import { Pressable } from "../../src/components/HapticPressable";
import {router,useLocalSearchParams} from "expo-router";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import {useAuth} from "../../src/auth/AuthContext";
import {garageApi} from "../../src/api/garage";
import {Button,Input} from "../../src/components/ui";
import {careTitles,caseStatuses,formStyles as s,Row} from "../../src/garage/shared";
import {colors} from "../../src/theme/colors";

const dateInput=(value:string|null|undefined)=>value?value.split("-").reverse().join("."):"";
function dateValue(value:string){if(!value.trim())return null;const p=/^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value);if(!p)throw new Error("Введите дату в формате дд.мм.гггг");return `${p[3]}-${p[2]}-${p[1]}`}
function rubles(value:string,nullable=false){const cleaned=value.replace(/[\s₽]/g,"");if(!cleaned&&nullable)return null;if(!/^\d+$/.test(cleaned))throw new Error("Укажите сумму целыми рублями");const number=Number(cleaned);if(number>1_000_000_000)throw new Error("Проверьте сумму");return number}

export default function StaffGarage(){
  const auth=useAuth(),cache=useQueryClient(),allowed=auth.me?.role==="admin"||auth.me?.role==="moderator";
  const params=useLocalSearchParams<{id?:string}>();
  const [active,setActive]=useState<number|null>(params.id?Number(params.id):null);
  const scroll=useRef<ScrollView>(null);
  useEffect(()=>{scroll.current?.scrollTo({y:0,animated:false})},[active]);
  const query=useQuery({queryKey:["staff-garage",auth.me?.id],queryFn:garageApi.staff,enabled:allowed&&!auth.locked,refetchInterval:active===null?15000:false});
  const [verified,setVerified]=useState(false),[purchaseDate,setPurchaseDate]=useState("");
  const [hasOrder,setHasOrder]=useState(false),[stage,setStage]=useState(0),[delivered,setDelivered]=useState(false),[origin,setOrigin]=useState(""),[destination,setDestination]=useState("");
  const [total,setTotal]=useState(""),[paid,setPaid]=useState(""),[next,setNext]=useState(""),[due,setDue]=useState("");
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[saved,setSaved]=useState("");
  const selected=query.data?.vehicles.find(v=>v.id===active);
  useEffect(()=>{
    if(!selected)return;
    setVerified(selected.purchase_verified);setPurchaseDate(dateInput(selected.purchase_date));setHasOrder(Boolean(selected.order));setStage(selected.order?.stage??0);setDelivered(selected.order?.delivered??false);setOrigin(selected.order?.origin??"Китай");setDestination(selected.order?.destination??"Россия");setTotal(selected.order?.total_rub?.toString()??"");setPaid(selected.order?.paid_rub?.toString()??"");setNext(selected.order?.next_payment_rub?.toString()??"");setDue(dateInput(selected.order?.next_due_at));setError("");setSaved("");
  },[selected]);
  async function save(){
    if(!selected||busy)return;setBusy(true);setError("");setSaved("");
    try{
      const payload:Record<string,unknown>={purchase_verified:verified,purchase_date:dateValue(purchaseDate)};
      if(hasOrder)Object.assign(payload,{stage,delivered,origin,destination,total_rub:rubles(total,true),paid_rub:rubles(paid,true),next_payment_rub:rubles(next,true),next_due_at:dateValue(due)});
      await garageApi.staffVehicle(selected.id,payload);
      await cache.invalidateQueries({queryKey:["staff-garage",auth.me?.id]});
      await cache.invalidateQueries({queryKey:["garage-vehicle"]});
      setSaved("Данные сохранены. Клиент увидит обновления в своём аккаунте.");
    }catch(e){setError(e instanceof Error?e.message:"Не удалось сохранить")}
    finally{setBusy(false)}
  }
  async function status(id:number,value:string){
    if(busy)return;setBusy(true);setError("");
    try{await garageApi.staffService(id,value);await query.refetch();await cache.invalidateQueries({queryKey:["chats"]})}
    catch(e){setError(e instanceof Error?e.message:"Не удалось обновить обращение")}
    finally{setBusy(false)}
  }
  if(auth.locked)return <View style={s.content}><Button title="Разблокировать" onPress={()=>{auth.unlock()}}/></View>;
  if(!allowed)return <View style={s.content}><Text style={s.title}>Доступ для сотрудников</Text><Text style={s.hint}>Этот раздел доступен менеджерам Avtovozom.</Text></View>;
  return <KeyboardAvoidingView style={s.page} behavior={Platform.OS==="ios"?"padding":undefined} keyboardVerticalOffset={100}><ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={s.content} refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={()=>{query.refetch()}}/>}>
    <Text style={s.title}>Клиенты и обслуживание</Text>{query.isPending?<ActivityIndicator/>:query.isError?<><Text style={s.error}>Не удалось открыть список клиентов.</Text><Button title="Повторить" onPress={()=>{query.refetch()}}/></>:<>
      {!selected&&<><Text style={s.cardTitle}>Открытые обращения</Text>{query.data!.services.filter(item=>item.status!=="resolved").length===0&&<Text style={s.hint}>Все обращения обработаны.</Text>}
      {query.data!.services.filter(item=>item.status!=="resolved").map(item=>{const car=query.data!.vehicles.find(v=>v.id===item.vehicle_id);return <View key={item.id} style={[s.panel,item.priority&&{backgroundColor:"#eff9ff",borderColor:colors.accentBorder}]}>{item.priority&&<Text style={s.link}>Приоритетное обслуживание</Text>}<Text style={s.cardTitle}>№ {item.id} · {careTitles[item.kind]}</Text><Text style={s.label}>{car?`${car.customer_name} · ${car.brand} ${car.model}`:`Автомобиль № ${item.vehicle_id}`}</Text><Text style={s.hint}>{caseStatuses[item.status]}</Text><Text style={s.hint}>{item.description}</Text><Button title="Открыть чат" onPress={()=>router.push(`/(tabs)/messages/${item.chat_id}`)}/><Button title="Машина и история клиента" variant="secondary" onPress={()=>router.push({pathname:"/garage/vehicle/[id]",params:{id:item.vehicle_id}})}/><View style={{flexDirection:"row",gap:18,flexWrap:"wrap"}}>{item.status!=="in_progress"&&<Pressable disabled={busy} onPress={()=>status(item.id,"in_progress")} style={{minHeight:44,justifyContent:"center"}}><Text style={s.link}>В работу</Text></Pressable>}{item.status!=="waiting"&&<Pressable disabled={busy} onPress={()=>status(item.id,"waiting")} style={{minHeight:44,justifyContent:"center"}}><Text style={s.link}>Ожидаем ответ</Text></Pressable>}<Pressable disabled={busy} onPress={()=>status(item.id,"resolved")} style={{minHeight:44,justifyContent:"center"}}><Text style={s.link}>Завершить</Text></Pressable></View></View>})}
      <Text style={s.cardTitle}>Автомобили клиентов</Text>{!query.data!.vehicles.length&&<Text style={s.hint}>Здесь появятся автомобили из личных кабинетов клиентов.</Text>}
      {query.data!.vehicles.map(v=><Row key={v.id} title={`${v.brand} ${v.model} · ${v.year}`} subtitle={`${v.customer_name}${v.purchase_verified?" · покупка подтверждена":v.purchase_claimed?" · нужна проверка покупки":""}`} onPress={()=>setActive(v.id)}/>)}</>}
      {selected&&<View style={s.panel}><Button title="К списку клиентов" variant="secondary" onPress={()=>setActive(null)}/><Text style={s.cardTitle}>{selected.customer_name}</Text><Text style={s.hint}>{selected.brand} {selected.model} · {selected.vin||"VIN не добавлен"}</Text><Button title="Открыть документы и историю" variant="secondary" onPress={()=>router.push({pathname:"/garage/vehicle/[id]",params:{id:selected.id}})}/>
        <View style={{flexDirection:"row",alignItems:"center",gap:12}}><Text style={[s.label,{flex:1}]}>Покупка у нас подтверждена</Text><Switch value={verified} onValueChange={setVerified} disabled={busy}/></View><Text style={s.hint}>Подтверждайте по договору или истории сделки. Это включает приоритетное обслуживание.</Text>
        <Text style={s.label}>Дата покупки, необязательно</Text><Input value={purchaseDate} onChangeText={setPurchaseDate} placeholder="дд.мм.гггг" keyboardType="numbers-and-punctuation"/>
        <View style={{flexDirection:"row",alignItems:"center",gap:12}}><Text style={[s.label,{flex:1}]}>Заказ на доставку</Text><Switch value={hasOrder} onValueChange={setHasOrder} disabled={busy||Boolean(selected.order)}/></View>
        {hasOrder&&<><Text style={s.label}>Текущий этап</Text><View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>{["Договор","Покупка","Граница","Таможня","Выдача"].map((name,i)=><Pressable key={name} onPress={()=>setStage(i)} style={{padding:12,minHeight:44,borderRadius:10,backgroundColor:stage===i?colors.accentSoft:colors.bg}}><Text style={s.link}>{name}</Text></Pressable>)}</View><View style={{flexDirection:"row",alignItems:"center",gap:12}}><Text style={[s.label,{flex:1}]}>Автомобиль выдан клиенту</Text><Switch value={delivered} onValueChange={setDelivered}/></View><Text style={s.label}>Откуда</Text><Input value={origin} onChangeText={setOrigin}/><Text style={s.label}>Куда</Text><Input value={destination} onChangeText={setDestination}/><Text style={s.label}>Полная стоимость, ₽</Text><Input value={total} onChangeText={setTotal} keyboardType="number-pad" placeholder="Не указана"/><Text style={s.label}>Оплачено, ₽</Text><Input value={paid} onChangeText={setPaid} keyboardType="number-pad"/><Text style={s.label}>Следующий платёж, ₽</Text><Input value={next} onChangeText={setNext} keyboardType="number-pad" placeholder="Не назначен"/><Text style={s.label}>Срок следующего платежа</Text><Input value={due} onChangeText={setDue} placeholder="дд.мм.гггг" keyboardType="numbers-and-punctuation"/></>}
        <Button title="Сохранить данные клиента" loading={busy} onPress={save}/>
      </View>}
    </>}{Boolean(error)&&<Text style={s.error}>{error}</Text>}{Boolean(saved)&&<Text style={s.link}>{saved}</Text>}
  </ScrollView></KeyboardAvoidingView>;
}
