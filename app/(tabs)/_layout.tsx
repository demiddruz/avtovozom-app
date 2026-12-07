import FontAwesome from "@expo/vector-icons/FontAwesome";
import { Tabs } from "expo-router";
import React from "react";
import { Platform, StyleSheet, View } from "react-native";

import { useUnreadChats } from "../../src/hooks/useUnreadChats";
import { colors } from "../../src/theme/colors";

function TabIcon({
  name,
  color,
  focused,
}: {
  name: React.ComponentProps<typeof FontAwesome>["name"];
  color: string;
  focused: boolean;
}) {
  return (
    <FontAwesome size={focused ? 22 : 20} name={name} color={color} style={styles.icon} />
  );
}

export default function TabLayout() {
  const unread = useUnreadChats();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: styles.label,
        tabBarStyle: styles.tabBar,
        tabBarItemStyle: styles.tabItem,
        headerStyle: {
          backgroundColor: colors.header,
        },
        headerTintColor: colors.headerText,
        headerTitleStyle: {
          fontFamily: "Manrope_700Bold",
          fontSize: 17,
          color: colors.headerText,
        },
        headerShadowVisible: false,
        headerBackground: () => (
          <View style={{ flex: 1, backgroundColor: colors.header, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }} />
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Главная",
          headerShown: false,
          tabBarIcon: ({ color, focused }) => <TabIcon name="home" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="catalog/index"
        options={{
          title: "Каталог",
          headerShown: false,
          tabBarIcon: ({ color, focused }) => <TabIcon name="th-large" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="messages/index"
        options={{
          title: "Чаты",
          tabBarBadge: unread > 0 ? (unread > 9 ? "9+" : unread) : undefined,
          tabBarBadgeStyle: styles.badge,
          tabBarIcon: ({ color, focused }) => <TabIcon name="comment" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="favorites"
        options={{
          title: "Избранное",
          tabBarIcon: ({ color, focused }) => <TabIcon name="heart" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="blog"
        options={{
          title: "Блог",
          tabBarIcon: ({ color, focused }) => <TabIcon name="book" color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          href: null,
          title: "Профиль",
        }}
      />
      <Tabs.Screen name="messages/[id]" options={{ href: null }} />
      <Tabs.Screen name="messages/guest" options={{ href: null, title: "Чат" }} />
      <Tabs.Screen
        name="login"
        options={{
          href: null,
          title: "Вход",
          headerShown: false,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    height: Platform.OS === "ios" ? 84 : 64,
    paddingTop: 6,
    paddingBottom: Platform.OS === "ios" ? 22 : 8,
  },
  tabItem: { paddingVertical: 2 },
  label: {
    fontFamily: "Manrope_600SemiBold",
    fontSize: 10,
    marginTop: 2,
  },
  icon: { marginBottom: -1 },
  badge: {
    backgroundColor: colors.accent,
    color: "#fff",
    fontSize: 10,
    fontFamily: "Manrope_700Bold",
  },
});
