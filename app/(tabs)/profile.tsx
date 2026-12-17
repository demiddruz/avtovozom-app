import { PhotoPreparation, usePhotoSelection } from "../../src/components/PhotoPreparation";
import { InterfaceIcon } from "../../src/components/InterfaceIcon";
import { router } from "expo-router";
import React, { useState } from "react";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import Constants from "expo-constants";
import type {ImagePickerAsset} from "expo-image-picker";
import {garageApi} from "../../src/api/garage";
import {PhotoCropper} from "../../src/components/PhotoCropper";
import {PrivateImage} from "../../src/components/PrivateImage";
import {initials,selectPhoto} from "../../src/garage/shared";
import { ActivityIndicator, Alert, Image, Linking, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { Pressable } from "../../src/components/HapticPressable";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../../src/api/client";
import { useAuth } from "../../src/auth/AuthContext";
import { retryPushRegistration, usePushStatus } from "../../src/notifications/registration";
import { Button, ErrorText, Input, Screen } from "../../src/components/ui";
import { colors, radius, spacing } from "../../src/theme/colors";
import { go } from "../../src/utils/nav";
import { formatRuPhoneMask, normalizeRuPhoneDigits, phoneDigitsToApi } from "../../src/utils/phone";

type HubSection = "menu" | "data" | "security";

function NavRow({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: React.ComponentProps<typeof InterfaceIcon>["name"];
  title: string;
  subtitle?: string;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.navRow} onPress={onPress}>
      <View style={styles.navIcon}>
        <InterfaceIcon name={icon} size={21} color={colors.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.navTitle}>{title}</Text>
        {subtitle ? <Text style={styles.navSub}>{subtitle}</Text> : null}
      </View>
      <InterfaceIcon name="chevron" size={16} color={colors.muted} />
    </Pressable>
  );
}

function NotificationRow() {
  const status = usePushStatus();
  const subtitle = {
    checking: "Проверяем подключение…",
    registered: "Подключены · сообщения и расчёты",
    disabled: "Выключены · открыть настройки",
    unsupported: "Доступны на телефоне",
    unconfigured: "Недоступны в этой сборке",
    error: "Не удалось подключить · повторить",
  }[status];
  function onPress() {
    if (status === "error") return retryPushRegistration();
    if (status === "registered" || status === "disabled") {
      void Linking.openSettings().catch(() => Alert.alert("Откройте настройки уведомлений на телефоне"));
      return;
    }
    Alert.alert("Уведомления", subtitle);
  }
  return <NavRow icon="bell" title="Уведомления" subtitle={subtitle} onPress={onPress} />;
}

export default function ProfileScreen() {
  const photoSelection = usePhotoSelection();
  const insets = useSafeAreaInsets();
  const auth = useAuth();
  const cache=useQueryClient();
  const garage=useQuery({queryKey:["garage",auth.me?.id],queryFn:garageApi.get,enabled:auth.isAuthenticated&&!auth.locked});
  const [cropAsset,setCropAsset]=useState<ImagePickerAsset|null>(null);
  const [originalPhoto, setOriginalPhoto] = useState<ImagePickerAsset | null>(null);
  const [avatarDraft,setAvatarDraft]=useState("");
  const [section, setSection] = useState<HubSection>("menu");
  const [fullName, setFullName] = useState(auth.me?.full_name ?? "");
  const [phoneDigits, setPhoneDigits] = useState(normalizeRuPhoneDigits(auth.me?.phone ?? "7"));
  const [oldPass, setOldPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState("");

  React.useEffect(() => {
    setFullName(auth.me?.full_name ?? "");
    setAvatarDraft("");setOriginalPhoto(null);setCropAsset(null);
    setPhoneDigits(normalizeRuPhoneDigits(auth.me?.phone ?? "7"));
  }, [auth.me]);

  if (!auth.isAuthenticated) {
    return (
      <Screen style={styles.center}>
        <Text style={styles.guestTitle}>Добро пожаловать</Text>
        <Text style={styles.guestSub}>Войдите, чтобы заявки, чаты и избранное были под рукой</Text>
        <Button title="Войти" onPress={() => router.push("/(tabs)/login")} />
        <Button title="Регистрация" variant="secondary" onPress={() => router.push("/auth/register")} />
        <Button title="О компании" variant="secondary" onPress={() => go("/about")} />
        <Button title="Контакты" variant="secondary" onPress={() => go("/contacts")} />
        <Button title="FAQ" variant="secondary" onPress={() => router.push("/faq")} />
        <Button title="Калькулятор" variant="secondary" onPress={() => router.push("/customs-calculator")} />
        <Button title="Политика ПДн" variant="secondary" onPress={() => go("/privacy")} />
        <Button title="Соглашение" variant="secondary" onPress={() => go("/terms")} />
      </Screen>
    );
  }

  if (auth.locked) {
    return (
      <Screen style={styles.center}>
        <Text style={styles.guestTitle}>Разблокируйте профиль</Text>
        <Button title="Face ID / Touch ID" onPress={() => auth.unlock()} />
      </Screen>
    );
  }

  const saveProfile = async () => {
    if(!fullName.trim()){setError("Укажите имя");return;}
    setBusy(true);
    setError("");
    try {
      await api.updateProfile({
        full_name: fullName.trim(),
        phone: phoneDigitsToApi(phoneDigits),
      });
      if(avatarDraft)await garageApi.avatar(avatarDraft);
      await cache.invalidateQueries({queryKey:["garage",auth.me?.id]});
      await auth.refreshMe();
      setAvatarDraft("");setOriginalPhoto(null);setSection("menu");
      setSaved("Профиль сохранён");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async () => {
    setBusy(true);
    setError("");
    try {
      await api.changePassword(oldPass, newPass);
      setOldPass("");
      setNewPass("");
      setSaved("Пароль изменён");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  };

  const choosePhoto = async () => {
    try {
      const next = await photoSelection.pick();
      if (next) setCropAsset(next);
    } catch {
      setError("Не удалось открыть фотографии");
    }
  };
  const isDealer = auth.me?.role === "dealer";
  const displayName = auth.me?.full_name || auth.me?.display_name || "Профиль";

  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      style={styles.scroll}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.sm, paddingBottom: 32 }]}
    >
      {section !== "data" && <View style={styles.hero}>
        <Pressable accessibilityRole="button" accessibilityLabel="Изменить имя и фото" style={styles.avatar} onPress={()=>setSection("data")}>
          {avatarDraft?<Image source={{uri:avatarDraft}} style={{width:80,height:80,borderRadius:40}}/>:garage.data?.avatar_url?<PrivateImage url={garage.data.avatar_url} style={{width:80,height:80,borderRadius:40}} accessibilityLabel="Ваш аватар"/>:<Text style={styles.avatarLetter}>{initials(displayName)}</Text>}
        </Pressable>
        <View style={{ alignItems: "center" }}>
          <Text style={styles.heroName}>{displayName}</Text>
          <Text style={styles.heroEmail}>{auth.me?.email}</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={()=>setSection("data")} style={{minHeight:44,justifyContent:"center"}}><Text style={{fontFamily:"Manrope_700Bold",fontSize:13,color:"#0369a1"}}>Изменить имя и фото</Text></Pressable>
      </View>}

      {section !== "menu" ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Назад в профиль" disabled={busy} style={section === "data" ? edit.top : styles.backRow} onPress={() => {setSection("menu");setAvatarDraft("");setOriginalPhoto(null);setFullName(auth.me?.full_name??"");setPhoneDigits(normalizeRuPhoneDigits(auth.me?.phone??"7"));setError("");}}>
          <View style={section === "data" && edit.back}><InterfaceIcon name="back" size={21} color={colors.ink}/></View>
          {section === "data" ? <><Text accessibilityRole="header" style={edit.title}>Мои данные</Text><View style={{width:44}}/></> :
            <Text style={styles.backText}>В меню профиля</Text>}
        </Pressable>
      ) : null}

      {section === "menu" ? (
        <View style={styles.navCard}>
          <NavRow icon="garage" title="Мой гараж" subtitle="Машины, документы, обслуживание" onPress={()=>router.push("/(tabs)")}/>
          {garage.data?.vehicles.find(v=>v.purchase_verified)&&<NavRow icon="bolt" title="Приоритетное обслуживание" subtitle="Вы покупали автомобиль у нас" onPress={()=>router.push({pathname:"/garage/service",params:{id:garage.data!.vehicles.find(v=>v.purchase_verified)!.id,kind:"support"}})}/>}
          {(auth.me?.role==="admin"||auth.me?.role==="moderator")&&<NavRow icon="users" title="Клиенты и обслуживание" subtitle="История, доставка и приоритетные обращения" onPress={()=>router.push("/garage/staff")}/>}
          <NavRow icon="file" title="Мои заявки" subtitle="Статусы и офферы" onPress={() => router.push("/my-requests")} />
          {isDealer ? (
            <NavRow icon="briefcase" title="Заявки дилера" onPress={() => router.push("/dealer-requests")} />
          ) : null}
          <NavRow icon="book" title="Блог" subtitle="Читать и писать" onPress={() => router.push("/(tabs)/blog")} />
          <NavRow
            icon="pencil"
            title="Мои публикации"
            subtitle="Черновики и модерация"
            onPress={() => go("/blog/posts")}
          />
          <NavRow icon="user" title="Мои данные" subtitle="Имя и телефон" onPress={() => setSection("data")} />
          <NotificationRow />
          <NavRow icon="lock" title="Безопасность" subtitle="Пароль и биометрия" onPress={() => setSection("security")} />
          <NavRow icon="calculator" title="Калькулятор" onPress={() => router.push("/customs-calculator")} />
          <NavRow icon="question-circle" title="FAQ" onPress={() => router.push("/faq")} />
          <NavRow icon="truck" title="Доставка из Китая" onPress={() => router.push("/delivery/china")} />
          <NavRow icon="info-circle" title="О компании" subtitle="Как мы работаем" onPress={() => go("/about")} />
          <NavRow icon="phone" title="Контакты" subtitle="Телефон, Telegram, MAX" onPress={() => go("/contacts")} />
          <NavRow
            icon="shield"
            title="Политика ПДн"
            subtitle="Обработка персональных данных"
            onPress={() => go("/privacy")}
          />
          <NavRow
            icon="file"
            title="Пользовательское соглашение"
            onPress={() => go("/terms")}
          />
        </View>
      ) : null}

      {section === "data" ? (
        <View style={edit.body}>
          <View style={edit.portrait}>
            <Pressable accessibilityRole="button" accessibilityLabel="Выбрать фото профиля"
              disabled={busy || photoSelection.preparing} onPress={choosePhoto} style={({pressed})=>[edit.avatar,pressed&&edit.pressed]}>
              {avatarDraft ? <Image source={{uri:avatarDraft}} style={edit.image}/> :
                garage.data?.avatar_url ? <PrivateImage url={garage.data.avatar_url} style={edit.image} accessibilityLabel="Фото профиля"/> :
                <Text style={edit.initials}>{initials(fullName || displayName)}</Text>}
              <View style={edit.camera}><InterfaceIcon name="camera" color="white" size={21}/></View>
            </Pressable>
            <View style={edit.choices}>
              <Pressable accessibilityRole="button" disabled={busy || photoSelection.preparing} onPress={choosePhoto}
                style={({pressed})=>[edit.choose, pressed&&edit.pressed]}>
                <InterfaceIcon name="photo" size={20} color="#0369a1"/>
                <Text style={edit.chooseText}>{avatarDraft || garage.data?.avatar_url ? "Сменить фото" : "Выбрать фото"}</Text>
              </Pressable>
              {!!originalPhoto && <Pressable accessibilityRole="button" disabled={busy || photoSelection.preparing}
                style={edit.choose} onPress={()=>setCropAsset(originalPhoto)}>
                <InterfaceIcon name="crop" size={19} color="#0369a1"/><Text style={edit.chooseText}>Кадрировать</Text>
              </Pressable>}
            </View>
            <PhotoPreparation visible={photoSelection.preparing}/>
          </View>
          <View style={edit.fields}>
            <View style={edit.field}>
              <Text style={edit.label}>Имя</Text>
              <Input accessibilityLabel="Имя" style={edit.input} editable={!busy} value={fullName} onChangeText={setFullName}
                placeholder="Как к вам обращаться?" autoComplete="name" returnKeyType="done"/>
            </View>
            <View style={edit.rule}/>
            <View style={edit.field}>
              <Text style={edit.label}>Телефон</Text>
              <Input accessibilityLabel="Телефон" style={edit.input} value={formatRuPhoneMask(phoneDigits)}
                onChangeText={v=>setPhoneDigits(normalizeRuPhoneDigits(v))} placeholder="+7" editable={!busy} keyboardType="phone-pad"/>
            </View>
          </View>
          <Pressable accessibilityRole="button" disabled={busy || photoSelection.preparing} onPress={saveProfile}
            style={({pressed})=>[edit.save, (pressed || busy || photoSelection.preparing) && edit.pressed]}>
            {busy ? <ActivityIndicator color="white"/> : <Text style={edit.saveText}>Сохранить изменения</Text>}
          </Pressable>
        </View>
      ) : null}

      {section === "security" ? (
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Безопасность</Text>
          <Input value={oldPass} onChangeText={setOldPass} placeholder="Текущий пароль" secureTextEntry />
          <Input value={newPass} onChangeText={setNewPass} placeholder="Новый пароль" secureTextEntry />
          <Button title="Изменить пароль" onPress={changePassword} variant="secondary" loading={busy} />
          {auth.biometricAvailable ? (
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Биометрия для профиля и чатов</Text>
              <Switch
                value={auth.biometricEnabled}
                onValueChange={(v) => auth.enableBiometric(v)}
                trackColor={{ true: colors.accent }}
              />
            </View>
          ) : null}
        </View>
      ) : null}


      <PhotoCropper asset={cropAsset} kind="avatar" onCancel={()=>setCropAsset(null)} onSave={uri=>{setOriginalPhoto(cropAsset);setAvatarDraft(uri);setCropAsset(null)}}/>
      {section === "menu" && <Button title="Выйти" variant="danger" onPress={() => auth.logout()} />}
      <ErrorText>{error}</ErrorText>
      {saved ? <Text style={styles.saved}>{saved}</Text> : null}
      {section === "menu" && <Text style={{textAlign:"center",color:colors.muted,fontSize:11,paddingVertical:16}}>Avtovozom {Constants.expoConfig?.version} · сборка {Constants.platform?.ios?.buildNumber ?? Constants.expoConfig?.ios?.buildNumber ?? "dev"}</Text>}
    </ScrollView>
  );
}

const baseStyles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", padding: 24, gap: 12 },
  guestTitle: { fontSize: 24, fontWeight: "800", color: colors.text, textAlign: "center" },
  guestSub: { fontSize: 14, color: colors.muted, textAlign: "center", marginBottom: 8, lineHeight: 20 },
  scroll: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: spacing.lg, gap: spacing.md },
  hero: {
    flexDirection: "column",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#eff8ff",
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#38bdf8",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarLetter: { color: colors.ink, fontSize: 22, fontWeight: "800" },
  heroName: { color: colors.textOnDark, fontSize: 18, fontWeight: "800" },
  heroEmail: { color: colors.mutedOnDark, fontSize: 13, marginTop: 2 },
  backRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  backText: { color: colors.accent, fontWeight: "700", fontSize: 14 },
  navCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  navIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  navTitle: { fontSize: 15, fontWeight: "700", color: colors.text },
  navSub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  panel: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: 4,
  },
  panelTitle: { fontSize: 17, fontWeight: "800", color: colors.text, marginBottom: spacing.sm },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.md,
  },
  switchLabel: { flex: 1, fontSize: 15, color: colors.text, marginRight: 12 },
  saved: { color: colors.success, textAlign: "center", fontWeight: "600" },
});

const styles={...baseStyles,
  hero:{...baseStyles.hero,marginHorizontal:-16,borderRadius:0,paddingTop:24,paddingBottom:14,borderBottomWidth:1,borderBottomColor:"#d7eaf8"},
  avatar:{...baseStyles.avatar,width:88,height:88,borderRadius:44,backgroundColor:"#ccecff",borderWidth:4,borderColor:"white",overflow:"hidden" as const},
  avatarLetter:{...baseStyles.avatarLetter,fontFamily:"Manrope_700Bold",fontSize:25,color:"#075985"},
  heroName:{...baseStyles.heroName,fontFamily:"Manrope_800ExtraBold",fontSize:25,color:colors.ink,textAlign:"center" as const},
  heroEmail:{...baseStyles.heroEmail,color:colors.muted,textAlign:"center" as const},
};

const edit = StyleSheet.create({
  top: { flexDirection:"row", alignItems:"center", minHeight:48 },
  back: { width:44, height:44, borderRadius:22, backgroundColor:colors.surface, alignItems:"center", justifyContent:"center" },
  title: { flex:1, textAlign:"center", fontFamily:"Manrope_800ExtraBold", fontSize:20, letterSpacing:-.5, color:colors.ink },
  body: { gap:22 }, portrait: { alignItems:"center", gap:20, paddingTop:16, paddingBottom:6 },
  avatar: { height:124, width:124, borderRadius:62, backgroundColor:colors.accentSoft, alignItems:"center", justifyContent:"center", borderColor:"white", borderWidth:4, shadowColor:"#0369a1", shadowOpacity:.1, shadowOffset:{width:0,height:8}, shadowRadius:17 },
  image: { width:116,height:116,borderRadius:58 },
  initials: { color:"#075985", fontFamily:"Manrope_800ExtraBold", fontSize:38, letterSpacing:-1 },
  camera: { width:40,height:40,borderRadius:20,position:"absolute",bottom:-2,right:-2,backgroundColor:"#0369a1",borderWidth:3,borderColor:"white",alignItems:"center",justifyContent:"center" },
  choices: { flexDirection:"row", gap:8, justifyContent:"center", flexWrap:"wrap" },
  choose: { minHeight:44,flexDirection:"row",alignItems:"center",gap:7,paddingHorizontal:15,borderRadius:24,backgroundColor:colors.accentSoft },
  chooseText: { color:"#0369a1",fontSize:14,fontFamily:"Manrope_700Bold" },
  fields: { backgroundColor:colors.surface,borderRadius:24,paddingHorizontal:20,borderColor:colors.border,borderWidth:StyleSheet.hairlineWidth },
  field: { paddingTop:14,paddingBottom:5 },
  rule: { height:StyleSheet.hairlineWidth,backgroundColor:colors.border },
  label: { fontSize:13,fontFamily:"Manrope_600SemiBold",color:colors.muted },
  input: { height:44,minHeight:44,backgroundColor:"transparent",paddingHorizontal:0,paddingVertical:0,borderWidth:0,fontSize:17,fontFamily:"Manrope_600SemiBold",color:colors.ink },
  save: { minHeight:56,paddingHorizontal:20,alignItems:"center",justifyContent:"center",borderRadius:19,backgroundColor:"#0369a1" },
  saveText: { color:"white",fontSize:16,fontFamily:"Manrope_700Bold" },
  pressed:{opacity:.72},
});
