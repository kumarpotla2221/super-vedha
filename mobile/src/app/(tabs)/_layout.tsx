import { Redirect, Tabs } from "expo-router";
import {
  BookOpen,
  ChartNoAxesColumn,
  Home,
  Mic,
  UserRound,
} from "lucide-react-native";
import { View } from "react-native";
import type { ReactNode } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fonts, useTheme } from "../../constants/theme";
import { useApp } from "../../store/app";
function TabIcon({
  focused,
  children,
}: {
  focused: boolean;
  children: ReactNode;
}) {
  const c = useTheme();
  return (
    <View
      style={{
        width: 52,
        height: 28,
        borderRadius: 14,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: focused ? c.lavender : "transparent",
      }}
    >
      {children}
    </View>
  );
}
export default function TabLayout() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const done = useApp((s) => s.preferences.onboarded);
  if (!done) return <Redirect href="/onboarding" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: {
          backgroundColor: c.surface,
          borderTopColor: c.border,
          height: 62 + Math.max(insets.bottom, 10),
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 10),
        },
        tabBarLabelStyle: {
          fontFamily: fonts.medium,
          fontSize: 11,
          marginTop: 2,
        },
        tabBarIconStyle: { marginTop: 2 },
        sceneStyle: { backgroundColor: c.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused}>
              <Home color={color} size={20} />
            </TabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="learn"
        options={{
          title: "Learn",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused}>
              <BookOpen color={color} size={20} />
            </TabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="speak"
        options={{
          title: "Speak",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused}>
              <Mic color={color} size={20} />
            </TabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: "Progress",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused}>
              <ChartNoAxesColumn color={color} size={20} />
            </TabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused}>
              <UserRound color={color} size={20} />
            </TabIcon>
          ),
        }}
      />
    </Tabs>
  );
}
