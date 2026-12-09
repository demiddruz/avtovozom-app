import { PhotoPreparation, usePhotoSelection } from "../../src/components/PhotoPreparation";
import React,{useState} from "react";
import { Alert,Image,KeyboardAvoidingView,Platform,ScrollView,Switch,Text,View } from "react-native";
import { Pressable } from "../../src/components/HapticPressable";
import {router} from "expo-router";
import {useQueryClient} from "@tanstack/react-query";
import type {ImagePickerAsset} from "expo-image-picker";
import {useAuth} from "../../src/auth/AuthContext";
import {garageApi} from "../../src/api/garage";
import {Button,Input} from "../../src/components/ui";
import {GarageCatalogFields} from "../../src/components/GarageCatalogFields";
import {PhotoCropper} from "../../src/components/PhotoCropper";
import {NavigationIcon} from "../../src/components/NavigationIcon";
import {selectPhoto,formStyles as s} from "../../src/garage/shared";

export default function AddVehicle(){
  const photoSelection = usePhotoSelection();
  const auth=useAuth(),cache=useQueryClient();
  const [brand,setBrand]=useState(""),[model,setModel]=useState(""),[year,setYear]=useState(""),[mileage,setMileage]=useState(""),[vin,setVin]=useState(""),[claimed,setClaimed]=useState(false);
  const [asset,setAsset]=useState<ImagePickerAsset|null>(null),[photo,setPhoto]=useState("");
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  if(!auth.isAuthenticated)return <View style={s.content}><Text style={s.title}>Ваш гараж в аккаунте</Text><Text style={s.hint}>Войдите, чтобы сохранить машину и её историю.</Text><Button title="Войти" onPress={()=>router.push("/(tabs)/login")}/></View>;
  if(auth.locked)return <View style={s.content}><Button title="Разблокировать" onPress={()=>{auth.unlock()}}/></View>;
  async function save(){
    if(busy)return;
    const y=Number(year),km=Number(mileage||0);
    if(!brand.trim()||!model.trim()||!Number.isInteger(y)||y<1900||y>new Date().getFullYear()+1||!Number.isInteger(km)||km<0){setError("Укажите марку, модель, год и корректный пробег.");return}
    if(vin&&!/^[A-Za-z0-9-]{1,32}$/.test(vin)){setError("В VIN используйте латинские буквы и цифры.");return}
    setBusy(true);setError("");
    try{
      const vehicle=await garageApi.create({brand:brand.trim(),model:model.trim(),year:y,mileage_km:km,vin:vin.trim().toUpperCase(),purchase_claimed:claimed});
      let photoError=false;
      if(photo){try{await garageApi.photo(vehicle.id,photo)}catch{photoError=true}}
      await cache.invalidateQueries({queryKey:["garage",auth.me?.id]});
      router.replace({pathname:"/garage/vehicle/[id]",params:{id:vehicle.id}});
      if(photoError)Alert.alert("Машина сохранена","Фото не загрузилось. Его можно добавить на экране автомобиля.");
    }catch(e){setError(e instanceof Error?e.message:"Не удалось сохранить машину")}
    finally{setBusy(false)}
  }
  return <KeyboardAvoidingView style={s.page} behavior={Platform.OS==="ios"?"padding":undefined} keyboardVerticalOffset={100}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
    <PhotoPreparation visible={photoSelection.preparing}/><Text style={s.title}>Давайте познакомимся{"\n"}с вашей машиной</Text><Text style={s.hint}>Начнём с модели. VIN и фото можно добавить позже.</Text>
    <GarageCatalogFields brand={brand} model={model} onChange={(b,m)=>{setBrand(b);setModel(m)}} disabled={busy}/>
    <Text style={s.label}>Год выпуска</Text><Input accessibilityLabel="Год выпуска" value={year} onChangeText={setYear} keyboardType="number-pad" placeholder="2023" maxLength={4} editable={!busy}/>
    <Text style={s.label}>Пробег, км</Text><Input accessibilityLabel="Пробег, км" value={mileage} onChangeText={setMileage} keyboardType="number-pad" placeholder="0" maxLength={8} editable={!busy}/>
    <Text style={s.label}>VIN, необязательно</Text><Input accessibilityLabel="VIN" value={vin} onChangeText={setVin} placeholder="Номер кузова" autoCapitalize="characters" maxLength={32} editable={!busy}/>
    <Pressable accessibilityRole="button" disabled={busy || photoSelection.preparing} onPress={async()=>{try{setAsset(await photoSelection.pick())}catch{setError("Не удалось открыть фотографии")}}} style={[s.panel,{alignItems:"center",borderStyle:"dashed",minHeight:150,justifyContent:"center",backgroundColor:"#f0f9ff"}]}>{photo?<Image source={{uri:photo}} style={{width:"100%",height:160,borderRadius:12}}/>:<NavigationIcon name="garage" size={34} plain/>}<Text style={s.link}>{photo?"Изменить фото":"Выбрать фото машины"}</Text><Text style={[s.hint,{textAlign:"center"}]}>После выбора можно приблизить{"\n"}и переместить нужную область</Text></Pressable>
    <View style={{flexDirection:"row",alignItems:"center",gap:12}}><Text style={[s.label,{flex:1}]}>Покупал автомобиль у Avtovozom</Text><Switch accessibilityLabel="Покупал автомобиль у Avtovozom" value={claimed} onValueChange={setClaimed} disabled={busy}/></View>
    {claimed&&<Text style={s.hint}>Менеджер подтвердит покупку для приоритетного обслуживания.</Text>}{Boolean(error)&&<Text style={s.error}>{error}</Text>}
    <Button title="Добавить в гараж" onPress={save} loading={busy}/>
  </ScrollView><PhotoCropper asset={asset} kind="car" onCancel={()=>setAsset(null)} onSave={uri=>{setPhoto(uri);setAsset(null)}}/></KeyboardAvoidingView>;
}
