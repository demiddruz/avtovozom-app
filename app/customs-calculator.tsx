import { router } from "expo-router";
import React, { useState } from "react";
import { Keyboard, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../src/api/client";
import { Button, ErrorText, Input } from "../src/components/ui";
import { Pressable } from "../src/components/HapticPressable";
import { CloseButton } from "../src/components/CloseButton";
import { colors } from "../src/theme/colors";
import { formatRub } from "../src/utils/format";
import { feedback } from "../src/utils/haptics";
const ENGINES=[{value:"gasoline",label:"Бензин"},{value:"diesel",label:"Дизель"},{value:"electric",label:"Электро"},{value:"hybrid",label:"Гибрид"}];
const AGES=[{value:"new",label:"Новый"},{value:"1-3",label:"До 3 лет"},{value:"3-5",label:"3-5 лет"},{value:"5-7",label:"5-7 лет"},{value:"over_7",label:"От 7 лет"}];
const DEFAULT={price:"10 000",currency:"USD",engine_capacity:"2000",engine_type:"gasoline",power:"150",age:"3-5",owner_type:"individual",hybrid_layout:"parallel",electric_power_hp:""};
type Summary={car_price_rub?:number;clearance_fee_rub?:number;duty_rub?:number;utilization_fee_rub?:number;payments_rub?:number;total_rub?:number};
function Choices({options,value,onChange}:{options:{value:string;label:string}[];value:string;onChange:(v:string)=>void}){return <View style={s.choices}>{options.map(o=><Pressable accessibilityRole="button" accessibilityState={{selected:o.value===value}} key={o.value} onPress={()=>onChange(o.value)} style={[s.chip,o.value===value&&s.selected]}><Text style={[s.chipText,o.value===value&&{color:colors.accentCta}]}>{o.label}</Text></Pressable>)}</View>}
export default function CustomsCalculatorScreen(){
 const insets=useSafeAreaInsets(),[form,setForm]=useState(DEFAULT),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const [result,setResult]=useState<Record<string,unknown>|null>(null),[visible,setVisible]=useState(false),[ageOpen,setAgeOpen]=useState(false);
 const electric=form.engine_type==="electric"||(form.engine_type==="hybrid"&&form.hybrid_layout==="sequential"),hybrid=form.engine_type==="hybrid";
 function change(key:keyof typeof DEFAULT,value:string){setForm(p=>({...p,[key]:value}));setResult(null)}
 async function submit(){
  if(busy)return;Keyboard.dismiss();setError("");setBusy(true);setResult(null);
  try{
   const price=Number(form.price.replace(/\s/g,"").replace(",",".")),power=Number(form.power),volume=electric?0:Number(form.engine_capacity);
   if(!(price>0)||!Number.isFinite(price))throw new Error("Укажите стоимость автомобиля.");
   if(!Number.isInteger(power)||power<1||power>3000)throw new Error("Укажите мощность от 1 до 3000 л.с.");
   if(!electric&&(!Number.isInteger(volume)||volume<50||volume>20000))throw new Error("Укажите объём двигателя от 50 до 20 000 см³.");
   if(hybrid&&!electric&&(!form.electric_power_hp||!Number.isInteger(Number(form.electric_power_hp))||Number(form.electric_power_hp)<0||Number(form.electric_power_hp)>3000))throw new Error("Укажите 30-минутную мощность электромотора по документам.");
   const data=await api.customsEstimate({price,currency:form.currency,engine_capacity:volume,engine_type:form.engine_type,power,age:form.age,owner_type:form.owner_type,...(hybrid?{hybrid_layout:form.hybrid_layout,...(!electric?{electric_power_hp:Number(form.electric_power_hp)}:{})}:{})});
   setResult(data);setVisible(true);feedback("success");
  }catch(e){setError(e instanceof Error?e.message:"Не удалось рассчитать");feedback("error")}finally{setBusy(false)}
 }
 const summary=result?.summary as Summary|undefined;
 const payments=summary?.payments_rub??(summary?Number(summary.clearance_fee_rub??0)+Number(summary.duty_rub??0)+Number(summary.utilization_fee_rub??0):undefined);
 const label=(text:string)=><Text style={s.label}>{text}</Text>;
 return <KeyboardAvoidingView style={s.page} behavior={Platform.OS==="ios"?"padding":undefined} keyboardVerticalOffset={90}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content,{paddingBottom:insets.bottom+20}]}>
  <View style={s.top}><View style={{flex:1}}><Text style={s.title}>Сколько стоит ввоз?</Text><Text style={s.hint}>Оценка таможенных платежей</Text></View><Pressable onPress={()=>{setForm(DEFAULT);setResult(null);setError("")}} style={s.reset}><Text style={s.link}>Сбросить</Text></Pressable></View>
  <View style={s.card}>{label("Стоимость автомобиля")}<Input accessibilityLabel="Стоимость автомобиля" value={form.price} keyboardType="decimal-pad" onChangeText={v=>{const raw=v.replace(/\s/g,"").replace(",",".");if(/^\d*(\.\d{0,2})?$/.test(raw))change("price",raw.replace(/\B(?=(\d{3})+(?!\d))/g," "))}} style={s.price}/>
   <Choices options={["USD","EUR","CNY","RUB"].map(v=>({value:v,label:v}))} value={form.currency} onChange={v=>change("currency",v)}/>
   {label("Двигатель")}<Choices options={ENGINES} value={form.engine_type} onChange={v=>change("engine_type",v)}/>
   {hybrid&&<>{label("Схема гибрида")}<Choices options={[{value:"parallel",label:"Параллельный"},{value:"sequential",label:"Последовательный"}]} value={form.hybrid_layout} onChange={v=>change("hybrid_layout",v)}/></>}
   <View style={s.row}>{!electric&&<View style={{flex:1}}>{label("Объём, см³")}<Input accessibilityLabel="Объём двигателя" value={form.engine_capacity} keyboardType="number-pad" onChangeText={v=>change("engine_capacity",v.replace(/\D/g,""))} style={s.field}/></View>}<View style={{flex:1}}>{label(electric?"30-мин. мощность, л.с.":hybrid?"Мощность ДВС, л.с.":"Мощность, л.с.")}<Input accessibilityLabel={electric?"Максимальная 30-минутная мощность":"Мощность двигателя"} value={form.power} keyboardType="number-pad" onChangeText={v=>change("power",v.replace(/\D/g,""))} style={s.field}/></View></View>
   {hybrid&&!electric&&<>{label("30-мин. мощность электромотора, л.с.")}<Input value={form.electric_power_hp} accessibilityLabel="30-минутная мощность электромотора" onChangeText={v=>change("electric_power_hp",v.replace(/\D/g,""))} keyboardType="number-pad" placeholder="По документам" style={s.field}/></>}
   {(electric||hybrid)&&<Text style={s.hint}>Мощность берите из документов. Пиковая мощность из рекламы для этого расчёта не подходит.</Text>}
   {label("Возраст автомобиля")}<Pressable onPress={()=>setAgeOpen(true)} style={s.select}><Text style={s.value}>{AGES.find(o=>o.value===form.age)?.label}</Text><Text style={s.link}>Изменить ⌄</Text></Pressable>
   {label("Кто ввозит")}<Choices options={[{value:"individual",label:"Физлицо"},{value:"company",label:"Юрлицо"}]} value={form.owner_type} onChange={v=>change("owner_type",v)}/>
  </View><ErrorText>{error}</ErrorText><Button title="Рассчитать платежи" onPress={submit} loading={busy}/><Text style={[s.hint,{textAlign:"center"}]}>Итоговую смету с доставкой подтвердит менеджер.</Text>
 </ScrollView>
 <Modal visible={ageOpen} transparent animationType="slide" onRequestClose={()=>setAgeOpen(false)}><View style={s.backdrop}><View style={[s.sheet,{paddingBottom:insets.bottom+20}]}><View style={s.sheetHeader}><Text style={s.sheetTitle}>Возраст автомобиля</Text><CloseButton onPress={()=>setAgeOpen(false)}/></View>{AGES.map(o=><Pressable key={o.value} onPress={()=>{change("age",o.value);setAgeOpen(false)}} style={[s.select,form.age===o.value&&s.selected]}><Text style={s.value}>{o.label}</Text>{form.age===o.value&&<Text style={s.link}>✓</Text>}</Pressable>)}</View></View></Modal>
 <Modal visible={visible} transparent animationType="slide" onRequestClose={()=>setVisible(false)}><View style={s.backdrop}><View style={[s.sheet,{maxHeight:"88%",paddingBottom:insets.bottom+20}]}><View style={s.sheetHeader}><Text style={s.sheetTitle}>Ваш расчёт</Text><CloseButton onPress={()=>setVisible(false)}/></View><ScrollView>
  <Text style={s.hint}>Таможенные платежи без цены автомобиля</Text><Text style={s.total}>{formatRub(payments)}</Text>
  {[["Оформление",summary?.clearance_fee_rub],[result?.primary_mode==="ctp"?"Пошлина, акциз и НДС":"Пошлина",summary?.duty_rub],["Утилизационный сбор",summary?.utilization_fee_rub]].map(([title,amount])=><View key={String(title)} style={s.resultRow}><Text style={[s.hint,{flex:1}]}>{title}</Text><Text style={s.value}>{formatRub(amount as number)}</Text></View>)}
  <View style={s.resultRow}><Text style={[s.hint,{flex:1}]}>Автомобиль и платежи</Text><Text style={s.value}>{formatRub(summary?.total_rub)}</Text></View>{Boolean(result?.disclaimer)&&<Text style={s.disclaimer}>{String(result?.disclaimer)}</Text>}
 </ScrollView><Button title="Обсудить полную смету" onPress={()=>{setVisible(false);router.push("/request-quote")}}/></View></View></Modal>
 </KeyboardAvoidingView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:colors.bg},content:{padding:16,gap:12},top:{flexDirection:"row",alignItems:"center",gap:8},title:{fontFamily:"Manrope_800ExtraBold",fontSize:23,color:colors.ink,letterSpacing:-.6},hint:{fontSize:12,lineHeight:18,color:colors.muted},reset:{minHeight:44,justifyContent:"center"},link:{fontSize:13,color:colors.accentCta,fontFamily:"Manrope_600SemiBold"},card:{backgroundColor:"white",borderRadius:20,padding:16,gap:8},label:{fontSize:12,color:colors.muted,fontFamily:"Manrope_600SemiBold",marginTop:4},price:{fontSize:22,minHeight:56,marginBottom:0,backgroundColor:colors.surfaceElevated},choices:{flexDirection:"row",gap:6},chip:{flex:1,minHeight:44,justifyContent:"center",alignItems:"center",paddingHorizontal:5,borderRadius:12,backgroundColor:colors.surfaceElevated,borderWidth:1,borderColor:colors.border},selected:{backgroundColor:colors.accentSoft,borderColor:colors.accentBorder},chipText:{fontSize:12,color:colors.ink,fontFamily:"Manrope_600SemiBold"},row:{flexDirection:"row",gap:12},field:{minHeight:52,marginBottom:0,fontSize:17},select:{minHeight:52,paddingHorizontal:14,flexDirection:"row",alignItems:"center",justifyContent:"space-between",backgroundColor:colors.surfaceElevated,borderRadius:12,marginBottom:4},value:{fontSize:15,fontFamily:"Manrope_700Bold",color:colors.ink},backdrop:{flex:1,justifyContent:"flex-end",backgroundColor:"#0f172a70"},sheet:{backgroundColor:"white",borderTopLeftRadius:24,borderTopRightRadius:24,padding:20,gap:12},sheetHeader:{flexDirection:"row",alignItems:"center",justifyContent:"space-between"},sheetTitle:{fontFamily:"Manrope_700Bold",fontSize:20,color:colors.ink},total:{fontFamily:"Manrope_800ExtraBold",fontSize:34,color:colors.accentCta,marginTop:8,marginBottom:20},resultRow:{flexDirection:"row",gap:16,paddingVertical:12,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:colors.border},disclaimer:{color:colors.muted,fontSize:12,lineHeight:19,marginVertical:16}});
