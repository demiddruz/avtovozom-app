import React, { useEffect, useRef } from "react";
import { ActivityIndicator, FlatList, Image, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChatMessage } from "../api/types";
import { colors } from "../theme/colors";
import { Pressable } from "./HapticPressable";
import { InterfaceIcon } from "./InterfaceIcon";
import { NavigationIcon } from "./NavigationIcon";
import { PhotoPreparation } from "./PhotoPreparation";
import { PrivateImage } from "./PrivateImage";

export type ChatAttachment = { uri: string; name: string; mimeType: string; image?: boolean };
type Props = {
  title: string; subtitle: string; messages: ChatMessage[]; currentUserId?: number; loading: boolean;
  text: string; onTextChange: (text: string) => void; busy: boolean; preparing: boolean; error: string;
  attachment: ChatAttachment | null; onRemoveAttachment: () => void;
  onBack: () => void; onCamera: () => void; onAttachments: () => void; onSend: () => void;
  onOpenAttachment: (message: ChatMessage) => void;
};
function messageTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}

export function ChatThreadView(props: Props) {
  const insets = useSafeAreaInsets(), list = useRef<FlatList<ChatMessage>>(null), nearBottom = useRef(true);
  const latest = props.messages[props.messages.length - 1];
  useEffect(() => { if (latest?.sender_user_id === props.currentUserId) nearBottom.current = true; }, [latest?.id, props.currentUserId]);
  const canSend = !props.busy && !props.preparing && (Boolean(props.text.trim()) || Boolean(props.attachment));
  return <View style={s.page}>
    <View style={[s.header, { paddingTop: insets.top + 6 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="К списку чатов" onPress={props.onBack} style={s.back}><InterfaceIcon name="back" size={24}/></Pressable>
      <View style={s.managerAvatar}><InterfaceIcon name="headset" size={23}/></View>
      <View style={s.headerBody}><Text style={s.title} numberOfLines={1}>{props.title}</Text><Text style={s.subtitle} numberOfLines={1}>{props.subtitle}</Text></View>
    </View>
    <KeyboardAvoidingView style={s.keyboard} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={insets.top + 70}>
      <FlatList ref={list} data={props.messages} keyExtractor={message => String(message.id)} contentContainerStyle={s.list} keyboardDismissMode="interactive" keyboardShouldPersistTaps="handled"
        onScroll={event => { const n = event.nativeEvent; nearBottom.current = n.contentSize.height - n.layoutMeasurement.height - n.contentOffset.y < 100; }} scrollEventThrottle={100}
        onContentSizeChange={() => { if (nearBottom.current) list.current?.scrollToEnd({ animated: false }); }}
        renderItem={({ item }) => {
          const mine = item.sender_user_id === props.currentUserId, photo = /\.(jpe?g|png|webp|heic)$/i.test(item.attachment_original_name ?? "");
          return <View style={[s.bubble, mine ? s.mine : s.theirs]}>
            {Boolean(item.text) && <Text style={[s.message, mine && s.white]}>{item.text}</Text>}
            {Boolean(item.attachment_url) && <Pressable onPress={() => props.onOpenAttachment(item)} accessibilityRole="button" accessibilityLabel={`Открыть ${item.attachment_original_name || "вложение"}`}>
              {photo && <PrivateImage url={item.attachment_url} accessibilityLabel="Фото в сообщении" style={s.messagePhoto}/>}
              <View style={s.fileRow}><InterfaceIcon name={photo ? "photo" : "file"} size={17} color={mine ? colors.textOnDark : colors.accentCta}/><Text numberOfLines={2} style={[s.filename, mine && { color: colors.textOnDark }]}>{item.attachment_original_name || "Вложение"}</Text></View>
            </Pressable>}
            <Text style={[s.time, mine && { color: colors.textOnDark }]}>{messageTime(item.created_at)}</Text>
          </View>;
        }}
        ListEmptyComponent={props.loading ? <ActivityIndicator accessibilityLabel="Загружаем сообщения" color={colors.accentCta} style={s.loader}/> : <View style={s.empty}><View style={s.emptyIcon}><NavigationIcon name="chat" size={31} plain/></View><Text style={s.emptyTitle}>Начните разговор</Text><Text style={s.emptySubtitle}>Задайте вопрос. Можно приложить фото{`\n`}автомобиля или документы.</Text></View>}/>
      {Boolean(props.error) && <Text accessibilityLiveRegion="polite" style={s.error}>{props.error}</Text>}
      {props.preparing && <View style={s.preparation}><PhotoPreparation visible/></View>}
      {props.attachment && <View style={s.preview}>{props.attachment.image ? <Image source={{ uri: props.attachment.uri }} style={s.previewImage}/> : <View style={s.documentIcon}><InterfaceIcon name="file"/></View>}<View style={s.previewBody}><Text style={s.previewName} numberOfLines={2}>{props.attachment.name}</Text><Text style={s.previewLabel}>Готово к отправке</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Убрать вложение" disabled={props.busy} onPress={props.onRemoveAttachment} style={s.tool}><InterfaceIcon name="close" size={21} color={colors.muted}/></Pressable></View>}
      {props.busy && <Text accessibilityLiveRegion="polite" style={s.status}>Отправляем{props.attachment ? " вложение" : " сообщение"}…</Text>}
      <View style={s.composer}>
        <Pressable accessibilityRole="button" accessibilityLabel="Прикрепить фото или файл" disabled={props.busy || props.preparing} onPress={props.onAttachments} style={s.tool}><InterfaceIcon name="clip" size={24}/></Pressable>
        <View style={s.inputWrap}><TextInput accessibilityLabel="Сообщение" editable={!props.busy} style={s.input} value={props.text} onChangeText={props.onTextChange} placeholder="Сообщение…" placeholderTextColor={colors.muted} multiline/><Pressable accessibilityRole="button" accessibilityLabel="Открыть камеру" disabled={props.busy || props.preparing} onPress={props.onCamera} style={s.camera}><InterfaceIcon name="camera" size={22} color={colors.muted}/></Pressable></View>
        <Pressable accessibilityRole="button" accessibilityLabel="Отправить сообщение" style={[s.send, !canSend && s.sendDisabled]} disabled={!canSend} onPress={props.onSend}>{props.busy ? <ActivityIndicator color={colors.surface}/> : <InterfaceIcon name="send" size={23} color={canSend ? "white" : colors.muted}/>}</Pressable>
      </View>
    </KeyboardAvoidingView>
  </View>;
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg }, header: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.surface, paddingHorizontal: 12, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, back: { width: 36, height: 46, alignItems: "center", justifyContent: "center" }, managerAvatar: { width: 42, height: 42, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: colors.accentSoft }, headerBody: { flex: 1, gap: 4, paddingRight: 12 }, title: { fontFamily: "Manrope_700Bold", fontSize: 15, lineHeight: 21, color: colors.ink }, subtitle: { fontFamily: "Manrope_400Regular", fontSize: 11, lineHeight: 16, color: colors.muted }, keyboard: { flex: 1 },
  list: { padding: 18, paddingBottom: 24, flexGrow: 1 }, loader: { marginTop: 40 }, empty: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 50, gap: 10 }, emptyIcon: { width: 64, height: 64, borderRadius: 23, backgroundColor: colors.accentSoft, alignItems: "center", justifyContent: "center", marginBottom: 4 }, emptyTitle: { fontFamily: "Manrope_700Bold", fontSize: 17, color: colors.ink }, emptySubtitle: { fontFamily: "Manrope_400Regular", fontSize: 13, lineHeight: 21, textAlign: "center", color: colors.muted },
  bubble: { maxWidth: "86%", paddingHorizontal: 14, paddingTop: 11, paddingBottom: 7, marginBottom: 10, borderRadius: 20 }, mine: { alignSelf: "flex-end", backgroundColor: colors.accentCta, borderBottomRightRadius: 6 }, theirs: { alignSelf: "flex-start", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderBottomLeftRadius: 6 }, message: { color: colors.ink, fontFamily: "Manrope_400Regular", fontSize: 15, lineHeight: 23 }, white: { color: colors.surface }, time: { fontFamily: "Manrope_400Regular", fontSize: 10, lineHeight: 15, color: colors.muted, alignSelf: "flex-end", marginTop: 3 }, filename: { flexShrink: 1, fontSize: 12, lineHeight: 18, color: colors.accentCta }, fileRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 7 }, messagePhoto: { width: 215, height: 162, maxWidth: "100%", borderRadius: 12, marginTop: 5 },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: 6, paddingHorizontal: 10, paddingVertical: 10, backgroundColor: colors.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }, tool: { width: 40, minHeight: 46, alignItems: "center", justifyContent: "center" }, inputWrap: { flex: 1, flexDirection: "row", alignItems: "flex-end", backgroundColor: colors.bg, borderRadius: 24, borderWidth: 1, borderColor: colors.border }, input: { flex: 1, minHeight: 46, maxHeight: 142, paddingLeft: 15, paddingRight: 4, paddingVertical: 12, color: colors.ink, fontFamily: "Manrope_400Regular", fontSize: 14, lineHeight: 21 }, camera: { width: 40, height: 46, alignItems: "center", justifyContent: "center" }, send: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.accentCta, alignItems: "center", justifyContent: "center" }, sendDisabled: { backgroundColor: colors.accentSoft },
  error: { fontSize: 13, lineHeight: 19, color: colors.danger, paddingHorizontal: 16, paddingVertical: 8 }, preparation: { paddingHorizontal: 12, paddingBottom: 8 }, status: { fontSize: 12, color: colors.accentCta, paddingHorizontal: 16, paddingVertical: 8 }, preview: { padding: 12, gap: 12, flexDirection: "row", alignItems: "center", backgroundColor: colors.accentSoft }, previewImage: { width: 50, height: 50, borderRadius: 12 }, documentIcon: { width: 46, height: 50, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface }, previewBody: { flex: 1, gap: 4 }, previewName: { fontFamily: "Manrope_600SemiBold", fontSize: 13, color: colors.ink }, previewLabel: { fontSize: 11, color: colors.muted },
});
