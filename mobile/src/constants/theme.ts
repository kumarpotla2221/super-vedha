import { useColorScheme, type ViewStyle } from "react-native";
import { useApp } from "../store/app";
export const light = {
  background: "#F7F6F2",
  surface: "#FFFFFF",
  raised: "#F0EFEA",
  primary: "#4338CA",
  deep: "#312E81",
  lavender: "#EEEBFD",
  text: "#182033",
  muted: "#6B7280",
  faint: "#9CA3AF",
  border: "#E7E5E0",
  gold: "#C98A1B",
  goldSoft: "#FBF1DC",
  success: "#15803D",
  successSoft: "#E3F4E8",
  error: "#DC4545",
  errorSoft: "#FDECEC",
  hero: "#E8E6F1",
  onPrimary: "#FFFFFF",
  shadow: "#1B1F3B",
};
export type Theme = typeof light;
export const dark: Theme = {
  ...light,
  background: "#10121C",
  surface: "#1A1D2A",
  raised: "#232737",
  primary: "#A5B4FC",
  deep: "#C7D2FE",
  lavender: "#272A47",
  text: "#F8FAFC",
  muted: "#A0A8B8",
  faint: "#6B7280",
  border: "#2C3142",
  gold: "#F2C46D",
  goldSoft: "#3A3122",
  success: "#4ADE80",
  successSoft: "#1C3326",
  error: "#F87171",
  errorSoft: "#3B1F24",
  hero: "#24263B",
  onPrimary: "#10121C",
  shadow: "#000000",
};
export function useTheme() {
  const mode = useApp((s) => s.preferences.theme);
  const system = useColorScheme();
  return mode === "Dark" || (mode === "System" && system === "dark")
    ? dark
    : light;
}
/** A soft card shadow; flat in dark mode, where borders carry the edge. */
export function elevation(c: Theme): ViewStyle {
  return c === dark
    ? {}
    : {
        shadowColor: c.shadow,
        shadowOpacity: 0.06,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 2,
      };
}
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 };
export const fonts = {
  display: "PlusJakartaSans_600SemiBold",
  bold: "PlusJakartaSans_700Bold",
  body: "Inter_400Regular",
  medium: "Inter_500Medium",
  semi: "Inter_600SemiBold",
  telugu: "NotoSansTelugu_400Regular",
};
