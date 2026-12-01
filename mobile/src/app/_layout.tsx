import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { NotoSansTelugu_400Regular } from "@expo-google-fonts/noto-sans-telugu/400Regular";
import { PlusJakartaSans_600SemiBold } from "@expo-google-fonts/plus-jakarta-sans/600SemiBold";
import { PlusJakartaSans_700Bold } from "@expo-google-fonts/plus-jakarta-sans/700Bold";
import { useFonts } from "expo-font";
import { Stack, type ErrorBoundaryProps } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect } from "react";
import { ActivityIndicator, Appearance, Platform, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Button, Mark, Notice, Screen, Txt } from "../components/ui";
import { useTheme } from "../constants/theme";
import { useApp } from "../store/app";
void SplashScreen.preventAutoHideAsync().catch(() => {});
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <Screen>
      <Txt kind="h1">Let’s try that again.</Txt>
      <Txt>{error.message}</Txt>
      <Button title="Retry" onPress={retry} />
    </Screen>
  );
}
export default function RootLayout() {
  const c = useTheme();
  const themeMode = useApp((state) => state.preferences.theme);
  useEffect(() => {
    if (Platform.OS !== "web")
      Appearance.setColorScheme(
        themeMode === "System"
          ? "auto"
          : themeMode === "Dark"
            ? "dark"
            : "light",
      );
    void SystemUI.setBackgroundColorAsync(c.background).catch(() => {});
  }, [themeMode, c.background]);
  const ready = useApp((s) => s.ready),
    error = useApp((s) => s.error),
    init = useApp((s) => s.init);
  const [fonts, fontError] = useFonts({
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    NotoSansTelugu_400Regular,
  });
  useEffect(() => {
    void init();
  }, [init]);
  useEffect(() => {
    if ((fonts || fontError) && (ready || error)) void SplashScreen.hideAsync();
  }, [fonts, fontError, ready, error]);
  if (error)
    return (
      <Screen>
        <Mark size={64} />
        <Txt kind="h1">Your learning data needs attention.</Txt>
        <Txt>{error}</Txt>
        <Button title="Try opening again" onPress={init} />
      </Screen>
    );
  if (!ready || (!fonts && !fontError))
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: c.background,
          alignItems: "center",
          justifyContent: "center",
          gap: 20,
        }}
      >
        <Mark size={76} />
        <Txt kind="h1">Super Vedha</Txt>
        <Txt kind="small">Speak Better. Grow Confident.</Txt>
        <ActivityIndicator color={c.primary} />
      </View>
    );
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.background }}>
      <StatusBar style={c.background === "#10121C" ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: c.background },
          animation: "slide_from_right",
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="conversation/session"
          options={{ gestureEnabled: false }}
        />
        <Stack.Screen
          name="correction/[id]"
          options={{ presentation: "modal" }}
        />
      </Stack>
      <Notice />
    </GestureHandlerRootView>
  );
}
