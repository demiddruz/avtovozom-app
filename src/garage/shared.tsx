import React from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { Pressable } from "../components/HapticPressable";
import * as ImagePicker from "expo-image-picker";
import { colors } from "../theme/colors";
export const careTitles={parts:"Подобрать деталь",maintenance:"Записаться на ТО",upgrade:"Русификация и доработки",trip:"Подготовить к поездке",support:"Чат по обслуживанию",purchase_verification:"Подтвердить покупку"};
export const caseStatuses:Record<string,string>={new:"Принято",in_progress:"В работе",waiting:"Ожидаем ответ",resolved:"Завершено"};
export async function selectPhoto(){
  const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:["images"],allowsEditing:false,quality:1,preferredAssetRepresentationMode:ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Current});
  if(result.canceled)return null;
  const asset=result.assets[0];
  if(asset.width*asset.height>60_000_000){Alert.alert("Выберите фото поменьше","Подойдёт фотография до 60 мегапикселей. Размер файла уменьшим перед загрузкой.");return null}
  return asset;
}
export function initials(name:string){return name.trim().split(/\s+/).slice(0,2).map(p=>p[0]).join("").toUpperCase()||"Я"}
export function localDate(value?:string|null){if(!value)return "";const date=value.length===10?value+"T12:00:00":/[zZ]$|[+-]\d{2}:\d{2}$/.test(value)?value:value+"Z";return new Date(date).toLocaleDateString("ru-RU",{day:"numeric",month:"long",year:"numeric"})}
export function Row({title,subtitle,onPress,icon}: {title:string;subtitle?:string;onPress:()=>void;icon?:React.ReactNode}){
  return <Pressable accessibilityRole="button" onPress={onPress} style={s.row}>{icon&&<View style={s.icon}>{icon}</View>}<View style={{flex:1}}><Text style={s.title}>{title}</Text>{subtitle&&<Text style={s.sub}>{subtitle}</Text>}</View><Text style={s.chevron}>›</Text></Pressable>;
}
export const formStyles=StyleSheet.create({page:{flex:1,backgroundColor:colors.bg},content:{padding:20,paddingBottom:36,gap:12},title:{fontFamily:"Manrope_800ExtraBold",fontSize:26,lineHeight:32,letterSpacing:-.7,color:colors.ink},hint:{fontFamily:"Manrope_400Regular",fontSize:13,lineHeight:20,color:colors.muted},label:{fontFamily:"Manrope_600SemiBold",fontSize:13,color:colors.text,marginTop:4},panel:{backgroundColor:"white",borderRadius:16,borderWidth:1,borderColor:colors.border,padding:16,gap:10},link:{fontFamily:"Manrope_700Bold",fontSize:13,color:"#0369a1"},error:{fontSize:13,lineHeight:20,color:colors.danger},cardTitle:{fontFamily:"Manrope_700Bold",fontSize:17,color:colors.ink}});
const s=StyleSheet.create({row:{minHeight:64,flexDirection:"row",alignItems:"center",gap:12,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:colors.border,paddingVertical:13},icon:{width:37,height:40,borderRadius:12,backgroundColor:colors.accentSoft,alignItems:"center",justifyContent:"center"},title:{fontFamily:"Manrope_700Bold",fontSize:13,color:colors.text},sub:{fontFamily:"Manrope_400Regular",fontSize:11,lineHeight:17,color:colors.muted,marginTop:3},chevron:{color:colors.muted,fontSize:24,padding:3}});
