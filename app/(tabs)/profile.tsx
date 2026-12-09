import { PhotoPreparation, usePhotoSelection } from "../../src/components/PhotoPreparation";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { router } from "expo-router";
import React, { useState } from "react";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import Constants from "expo-constants";
import type {ImagePickerAsset} from "expo-image-picker";
import {garageApi} from "../../src/api/garage";
import {PhotoCropper} from "../../src/components/PhotoCropper";
import {PrivateImage} from "../../src/components/PrivateImage";
import {initials,selectPhoto} from "../../src/garage/shared";
import { Image, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { Pressable } from "../../src/components/HapticPressable";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../../src/api/client";
import { useAuth } from "../../src/auth/AuthContext";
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
  icon: React.ComponentProps<typeof FontAwesome>["name"];
  title: string;
  subtitle?: string;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.navRow} onPress={onPress}>
      <View style={styles.navIcon}>
        <FontAwesome name={icon} size={16} color={colors.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.navTitle}>{title}</Text>
        {subtitle ? <Text style={styles.navSub}>{subtitle}</Text> : null}
      </View>
      <FontAwesome name="chevron-right" size={12} color={colors.muted} />
    </Pressable>
  );
}

export default function ProfileScreen() {
  const photoSelection = usePhotoSelection();
  const insets = useSafeAreaInsets();
  const auth = useAuth();
  const cache=useQueryClient();
  const garage=useQuery({queryKey:["garage",auth.me?.id],queryFn:garageApi.get,enabled:auth.isAuthenticated&&!auth.locked});
  const [cropAsset,setCropAsset]=useState<ImagePickerAsset|null>(null);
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
    setAvatarDraft("");setCropAsset(null);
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
      setAvatarDraft("");setSection("menu");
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

  const isDealer = auth.me?.role === "dealer";
  const displayName = auth.me?.full_name || auth.me?.display_name || "Профиль";

  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      style={styles.scroll}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.sm, paddingBottom: 32 }]}
    >
      <View style={styles.hero}>
        <Pressable accessibilityRole="button" accessibilityLabel="Изменить имя и фото" style={styles.avatar} onPress={()=>setSection("data")}>
          {avatarDraft?<Image source={{uri:avatarDraft}} style={{width:80,height:80,borderRadius:40}}/>:garage.data?.avatar_url?<PrivateImage url={garage.data.avatar_url} style={{width:80,height:80,borderRadius:40}} accessibilityLabel="Ваш аватар"/>:<Text style={styles.avatarLetter}>{initials(displayName)}</Text>}
        </Pressable>
        <View style={{ alignItems: "center" }}>
          <Text style={styles.heroName}>{displayName}</Text>
          <Text style={styles.heroEmail}>{auth.me?.email}</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={()=>setSection("data")} style={{minHeight:44,justifyContent:"center"}}><Text style={{fontFamily:"Manrope_700Bold",fontSize:13,color:"#0369a1"}}>Изменить имя и фото</Text></Pressable>
      </View>

      {section !== "menu" ? (
        <Pressable style={styles.backRow} onPress={() => {setSection("menu");setAvatarDraft("");setFullName(auth.me?.full_name??"");setPhoneDigits(normalizeRuPhoneDigits(auth.me?.phone??"7"));setError("");}}>
          <FontAwesome name="chevron-left" size={14} color={colors.accent} />
          <Text style={styles.backText}>В меню профиля</Text>
        </Pressable>
      ) : null}

      {section === "menu" ? (
        <View style={styles.navCard}>
          <NavRow icon="car" title="Мой гараж" subtitle="Машины, документы, обслуживание" onPress={()=>router.push("/(tabs)")}/>
          {garage.data?.vehicles.find(v=>v.purchase_verified)&&<NavRow icon="bolt" title="Приоритетное обслуживание" subtitle="Вы покупали автомобиль у нас" onPress={()=>router.push({pathname:"/garage/service",params:{id:garage.data!.vehicles.find(v=>v.purchase_verified)!.id,kind:"support"}})}/>}
          {(auth.me?.role==="admin"||auth.me?.role==="moderator")&&<NavRow icon="users" title="Клиенты и обслуживание" subtitle="История, доставка и приоритетные обращения" onPress={()=>router.push("/garage/staff")}/>}
          <NavRow icon="file-text-o" title="Мои заявки" subtitle="Статусы и офферы" onPress={() => router.push("/my-requests")} />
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
            icon="file-text"
            title="Пользовательское соглашение"
            onPress={() => go("/terms")}
          />
        </View>
      ) : null}

      {section === "data" ? (
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Мои данные</Text>
          <PhotoPreparation visible={photoSelection.preparing}/><Button title="Выбрать фото и кадрировать" variant="secondary" disabled={busy || photoSelection.preparing} onPress={async()=>{try{setCropAsset(await photoSelection.pick())}catch{setError("Не удалось открыть фотографии")}}}/>
          <Text style={styles.navSub}>Переместите фото в рамке и выберите нужную область. Имя и фото сохраняются по кнопке ниже.</Text>
          <Text style={styles.navTitle}>Как к вам обращаться?</Text>
          <Input accessibilityLabel="Имя" editable={!busy} value={fullName} onChangeText={setFullName} placeholder="Имя" />
          <Input
            value={formatRuPhoneMask(phoneDigits)}
            onChangeText={(v) => setPhoneDigits(normalizeRuPhoneDigits(v))}
            placeholder="Телефон"
            editable={!busy}
            keyboardType="phone-pad"
          />
          <Button title="Сохранить" onPress={saveProfile} loading={busy} />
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


      <PhotoCropper asset={cropAsset} kind="avatar" onCancel={()=>setCropAsset(null)} onSave={uri=>{setAvatarDraft(uri);setCropAsset(null)}}/>
      <Button title="Выйти" variant="danger" onPress={() => auth.logout()} />
      <ErrorText>{error}</ErrorText>
      {saved ? <Text style={styles.saved}>{saved}</Text> : null}
    <Text style={{textAlign:"center",color:colors.muted,fontSize:11,paddingVertical:16}}>Avtovozom {Constants.expoConfig?.version} · сборка {Constants.platform?.ios?.buildNumber ?? Constants.expoConfig?.ios?.buildNumber ?? "dev"}</Text></ScrollView>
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
