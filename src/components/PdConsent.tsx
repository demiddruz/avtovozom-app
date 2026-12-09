import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Pressable } from "./HapticPressable";

import { colors, spacing } from "../theme/colors";
import * as WebBrowser from "expo-web-browser";

export function PdConsent({
  checked,
  onChange,
  termsChecked=false,
  onTermsChange,
  guest=false,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  termsChecked?:boolean;
  onTermsChange?:(next:boolean)=>void;
  guest?:boolean;
}) {
  return (
    <View><Pressable style={styles.row} onPress={() => onChange(!checked)} accessibilityRole="checkbox" accessibilityState={{ checked }} accessibilityLabel="Согласие на обработку персональных данных">
      <View style={[styles.box, checked && styles.boxOn]}>
        {checked ? <Text style={styles.tick}>✓</Text> : null}
      </View>
      <Text style={styles.text}>
        {guest?"Даю согласие на обработку текста сообщения и контактов, которые сам укажу, для ответа в чате. ":"Даю согласие на обработку имени, телефона, email и текста обращения для ответа на заявку. "}
        <Text style={styles.link} onPress={event => {event.stopPropagation();WebBrowser.openBrowserAsync("https://avtovozom.com/consent");}}>
          Текст согласия
        </Text>
      </Text>
    </Pressable>{onTermsChange&&<Pressable style={styles.row} onPress={()=>onTermsChange(!termsChecked)} accessibilityRole="checkbox" accessibilityState={{checked:termsChecked}} accessibilityLabel="Принимаю пользовательское соглашение"><View style={[styles.box,termsChecked&&styles.boxOn]}>{termsChecked&&<Text style={styles.tick}>✓</Text>}</View><Text style={styles.text}>Принимаю <Text style={styles.link} onPress={event=>{event.stopPropagation();WebBrowser.openBrowserAsync("https://avtovozom.com/terms");}}>пользовательское соглашение</Text>.</Text></Pressable>}</View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight:44,flexDirection: "row", alignItems: "flex-start", gap: 10, marginVertical: spacing.sm },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  boxOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  tick: { color: "#fff", fontSize: 13, fontWeight: "800", lineHeight: 16 },
  text: { flex: 1, fontSize: 13, lineHeight: 18, color: colors.text },
  link: { color: colors.accent, fontWeight: "700", textDecorationLine: "underline" },
});
