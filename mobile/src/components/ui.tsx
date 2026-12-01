import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { router } from "expo-router";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Volume2,
  X,
} from "lucide-react-native";
import React, { useEffect, type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Animated, {
  FadeIn,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";
import { elevation, fonts, radius, useTheme } from "../constants/theme";
import { fail, useApp } from "../store/app";
export function Txt({
  children,
  kind = "body",
  style,
  numberOfLines,
}: {
  children: ReactNode;
  kind?: "display" | "h1" | "h2" | "h3" | "body" | "small" | "label" | "telugu";
  style?: TextStyle | TextStyle[];
  numberOfLines?: number;
}) {
  const c = useTheme();
  const type = {
    display: {
      fontFamily: fonts.display,
      fontSize: 34,
      lineHeight: 43,
      letterSpacing: -1.3,
    },
    h1: {
      fontFamily: fonts.bold,
      fontSize: 26,
      lineHeight: 34,
      letterSpacing: -0.6,
    },
    h2: {
      fontFamily: fonts.display,
      fontSize: 20,
      lineHeight: 28,
      letterSpacing: -0.3,
    },
    h3: { fontFamily: fonts.semi, fontSize: 16, lineHeight: 23 },
    body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 24 },
    small: {
      fontFamily: fonts.body,
      fontSize: 13,
      lineHeight: 20,
      color: c.muted,
    },
    label: {
      fontFamily: fonts.semi,
      fontSize: 11,
      lineHeight: 18,
      letterSpacing: 1.8,
      color: c.muted,
    },
    telugu: { fontFamily: fonts.telugu, fontSize: 15, lineHeight: 28 },
  };
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[{ color: c.text }, type[kind], style]}
    >
      {children}
    </Text>
  );
}
export function Screen({
  children,
  scroll = true,
  style,
}: {
  children: ReactNode;
  scroll?: boolean;
  style?: ViewStyle;
}) {
  const c = useTheme();
  return (
    <SafeAreaView
      edges={["top", "left", "right", "bottom"]}
      style={{ flex: 1, backgroundColor: c.background }}
    >
      {scroll ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: 40,
            width: "100%",
            maxWidth: 640,
            alignSelf: "center",
            gap: 20,
            ...style,
          }}
        >
          {children}
        </ScrollView>
      ) : (
        <View
          style={{
            flex: 1,
            width: "100%",
            maxWidth: 640,
            alignSelf: "center",
            padding: 20,
            ...style,
          }}
        >
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}
export function Row({
  children,
  style,
}: {
  children: ReactNode;
  style?: ViewStyle;
}) {
  return (
    <View
      style={{ flexDirection: "row", alignItems: "center", gap: 12, ...style }}
    >
      {children}
    </View>
  );
}
export function Stack({
  children,
  gap = 12,
  style,
}: {
  children: ReactNode;
  gap?: number;
  style?: ViewStyle;
}) {
  return <View style={{ gap, ...style }}>{children}</View>;
}
export function Surface({
  children,
  style,
}: {
  children: ReactNode;
  style?: ViewStyle;
}) {
  const c = useTheme();
  return (
    <View
      style={{
        backgroundColor: c.surface,
        borderRadius: radius.lg,
        padding: 18,
        borderWidth: 1,
        borderColor: c.border,
        gap: 12,
        ...elevation(c),
        ...style,
      }}
    >
      {children}
    </View>
  );
}
/** A thin rounded progress bar, value 0–1. */
export function ProgressBar({
  value,
  color,
  height = 8,
  label,
}: {
  value: number;
  color?: string;
  height?: number;
  label?: string;
}) {
  const c = useTheme();
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: pct }}
      style={{
        height,
        borderRadius: height / 2,
        backgroundColor: c.raised,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          width: pct + "%",
          height: "100%",
          borderRadius: height / 2,
          backgroundColor: color ?? c.primary,
        }}
      />
    </View>
  );
}
/** A rounded tinted square holding an icon. */
export function IconTile({
  children,
  tint,
  size = 40,
}: {
  children: ReactNode;
  tint?: string;
  size?: number;
}) {
  const c = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.32,
        backgroundColor: tint ?? c.lavender,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {children}
    </View>
  );
}
export function Button({
  title,
  onPress,
  variant = "primary",
  icon,
  disabled = false,
  loading = false,
  style,
}: {
  title: string;
  onPress: () => void | Promise<unknown>;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  icon?: ReactNode;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
}) {
  const c = useTheme();
  const color =
    variant === "primary"
      ? c.onPrimary
      : variant === "danger"
        ? c.error
        : c.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={() => {
        if (useApp.getState().preferences.haptics)
          void Haptics.selectionAsync().catch(() => {});
        try {
          Promise.resolve(onPress()).catch(fail);
        } catch (e) {
          fail(e);
        }
      }}
      style={({ pressed }) => ({
        minHeight: variant === "ghost" ? 46 : 54,
        borderRadius: radius.md,
        paddingHorizontal: 20,
        justifyContent: "center",
        alignItems: "center",
        flexDirection: "row",
        gap: 10,
        backgroundColor:
          variant === "primary"
            ? c.primary
            : variant === "secondary"
              ? c.lavender
              : variant === "danger"
                ? c.errorSoft
                : "transparent",
        opacity: disabled || loading ? 0.45 : pressed ? 0.85 : 1,
        transform: [{ scale: pressed && !disabled ? 0.98 : 1 }],
        ...style,
      })}
    >
      {loading ? <ActivityIndicator color={color} /> : icon}
      <Txt style={{ fontFamily: fonts.semi, color }}>{title}</Txt>
    </Pressable>
  );
}
export function IconButton({
  label,
  onPress,
  children,
  caption,
  size = 48,
  variant = "plain",
}: {
  label: string;
  onPress: () => void | Promise<unknown>;
  children: ReactNode;
  /** Short visible text under the button, e.g. "Speak". */
  caption?: string;
  size?: number;
  variant?: "plain" | "primary" | "soft";
}) {
  const c = useTheme();
  const button = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        try {
          Promise.resolve(onPress()).catch(fail);
        } catch (e) {
          fail(e);
        }
      }}
      style={({ pressed }) => ({
        height: size,
        width: size,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: size / 2,
        backgroundColor:
          variant === "primary"
            ? c.primary
            : variant === "soft" || pressed
              ? c.lavender
              : c.surface,
        borderWidth: variant === "plain" ? 1 : 0,
        borderColor: c.border,
        opacity: pressed && variant === "primary" ? 0.85 : 1,
        transform: [{ scale: pressed ? 0.96 : 1 }],
        ...(variant === "primary" ? elevation(c) : {}),
      })}
    >
      {children}
    </Pressable>
  );
  if (!caption) return button;
  return (
    <View style={{ alignItems: "center", gap: 6, minWidth: 64 }}>
      {button}
      <Txt
        kind="small"
        style={{ fontSize: 12, lineHeight: 16, fontFamily: fonts.medium }}
      >
        {caption}
      </Txt>
    </View>
  );
}
export function Header({
  title,
  subtitle,
  back = true,
  right,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  right?: ReactNode;
}) {
  const c = useTheme();
  return (
    <Stack gap={14}>
      {back && (
        <Row style={{ justifyContent: "space-between" }}>
          <IconButton
            label="Go back"
            size={42}
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/(tabs)")
            }
          >
            <ArrowLeft size={20} color={c.text} />
          </IconButton>
          {right}
        </Row>
      )}
      <Stack gap={4}>
        <Txt kind="h1">{title}</Txt>
        {subtitle && <Txt kind="small">{subtitle}</Txt>}
      </Stack>
    </Stack>
  );
}
export function SectionTitle({
  title,
  action,
  onPress,
}: {
  title: string;
  action?: string;
  onPress?: () => void;
}) {
  const c = useTheme();
  return (
    <Row style={{ justifyContent: "space-between" }}>
      <Txt kind="h2" style={{ flex: 1, fontSize: 18, lineHeight: 26 }}>
        {title}
      </Txt>
      {action && (
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          style={{
            minHeight: 44,
            justifyContent: "center",
            flexDirection: "row",
            alignItems: "center",
            gap: 2,
          }}
        >
          <Txt
            kind="small"
            style={{ color: c.primary, fontFamily: fonts.semi }}
          >
            {action}
          </Txt>
          <ChevronRight size={16} color={c.primary} />
        </Pressable>
      )}
    </Row>
  );
}
export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  secure = false,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
  secure?: boolean;
}) {
  const c = useTheme();
  return (
    <Stack gap={8}>
      <Txt kind="small" style={{ fontFamily: fonts.semi, color: c.text }}>
        {label}
      </Txt>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={c.muted}
        multiline={multiline}
        secureTextEntry={secure}
        autoCapitalize={secure ? "none" : "sentences"}
        style={{
          minHeight: multiline ? 120 : 54,
          backgroundColor: c.surface,
          borderWidth: 1,
          borderColor: c.border,
          borderRadius: radius.md,
          padding: 16,
          fontFamily: fonts.body,
          fontSize: 16,
          color: c.text,
          textAlignVertical: multiline ? "top" : "center",
        }}
      />
    </Stack>
  );
}
export function Choice({
  label,
  description,
  selected,
  onPress,
}: {
  label: string;
  description?: string;
  selected: boolean;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={{
        minHeight: 54,
        padding: 15,
        borderRadius: radius.md,
        borderWidth: selected ? 1.5 : 1,
        borderColor: selected ? c.primary : c.border,
        backgroundColor: selected ? c.lavender : c.surface,
        flexDirection: "row",
        gap: 12,
        alignItems: "center",
      }}
    >
      <View style={{ flex: 1, gap: 4 }}>
        <Txt
          style={{
            fontFamily: fonts.medium,
            color: selected ? c.deep : c.text,
          }}
        >
          {label}
        </Txt>
        {description && <Txt kind="small">{description}</Txt>}
      </View>
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          borderWidth: 1,
          borderColor: selected ? c.primary : c.border,
          backgroundColor: selected ? c.primary : "transparent",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {selected && <Check size={14} color={c.onPrimary} />}
      </View>
    </Pressable>
  );
}
export function NavRow({
  title,
  subtitle,
  onPress,
  icon,
}: {
  title: string;
  subtitle?: string;
  onPress: () => void;
  icon?: ReactNode;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => ({
        padding: 14,
        borderRadius: radius.md,
        backgroundColor: pressed ? c.raised : c.surface,
        borderWidth: 1,
        borderColor: c.border,
      })}
    >
      <Row>
        {icon && <IconTile>{icon}</IconTile>}
        <Stack gap={2} style={{ flex: 1 }}>
          <Txt kind="h3" style={{ fontSize: 15 }}>
            {title}
          </Txt>
          {subtitle && (
            <Txt kind="small" numberOfLines={2}>
              {subtitle}
            </Txt>
          )}
        </Stack>
        <ChevronRight size={18} color={c.faint} />
      </Row>
    </Pressable>
  );
}
export function Pill({
  children,
  color,
  tone = "primary",
  style,
}: {
  children: ReactNode;
  color?: string;
  tone?: "primary" | "success" | "gold" | "neutral";
  style?: ViewStyle;
}) {
  const c = useTheme();
  const [bg, fg] =
    tone === "success"
      ? [c.successSoft, c.success]
      : tone === "gold"
        ? [c.goldSoft, c.gold]
        : tone === "neutral"
          ? [c.raised, c.muted]
          : [c.lavender, c.deep];
  return (
    <View
      style={{
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: radius.pill,
        alignSelf: "flex-start",
        backgroundColor: bg,
        ...style,
      }}
    >
      <Txt
        kind="small"
        style={{
          fontSize: 11,
          lineHeight: 16,
          fontFamily: fonts.semi,
          color: color ?? fg,
        }}
      >
        {children}
      </Txt>
    </View>
  );
}
export const portrait = require("../../assets/vedha.jpg");
export const photos = {
  office: require("../../assets/office.jpg"),
  restaurant: require("../../assets/restaurant.jpg"),
  airport: require("../../assets/airport.jpg"),
  city: require("../../assets/city.jpg"),
};
export function Portrait({
  size = 80,
  style,
}: {
  size?: number;
  style?: React.ComponentProps<typeof Image>["style"];
}) {
  return (
    <Image
      source={portrait}
      contentFit="cover"
      contentPosition="center"
      style={[{ width: size, height: size, borderRadius: size / 2 }, style]}
      accessibilityLabel="Vedha, your AI English tutor"
    />
  );
}
export function Mark({ size = 40 }: { size?: number }) {
  const c = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Path
        d="M12 14 L28 49 Q30 53 33 48 L48 14"
        stroke={c.primary}
        strokeWidth={7}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <Path
        d="M46 29v12m9-19v26"
        stroke={c.primary}
        strokeWidth={4}
        strokeLinecap="round"
      />
    </Svg>
  );
}
export function Waveform({ levels = [] }: { levels?: number[] }) {
  const c = useTheme();
  return (
    <View
      accessibilityLabel="Measured audio level"
      style={{
        height: 40,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 3,
      }}
    >
      {Array.from({ length: 28 }, (_, i) => (
        <View
          key={i}
          style={{
            width: 3,
            height: Math.max(3, (levels[i] ?? 0) * 36),
            borderRadius: 2,
            backgroundColor: c.primary,
            opacity: levels[i] ? 0.85 : 0.2,
          }}
        />
      ))}
    </View>
  );
}
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
export function ProgressRing({
  value,
  size = 64,
}: {
  value: number;
  size?: number;
}) {
  const c = useTheme(),
    reduced = useReducedMotion(),
    progress = useSharedValue(0),
    r = (size - 8) / 2,
    circumference = 2 * Math.PI * r;
  useEffect(() => {
    progress.value = withTiming(Math.min(1, Math.max(0, value)), {
      duration: reduced ? 0 : 450,
    });
  }, [value, reduced, progress]);
  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.value),
  }));
  return (
    <Svg
      width={size}
      height={size}
      viewBox={"0 0 " + size + " " + size}
      accessibilityLabel={
        "Daily goal " + Math.round(value * 100) + " percent complete"
      }
    >
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={c.border}
        strokeWidth={5}
      />
      <AnimatedCircle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={c.primary}
        strokeWidth={5}
        strokeDasharray={circumference}
        animatedProps={animatedProps}
        strokeLinecap="round"
        rotation="-90"
        origin={size / 2 + "," + size / 2}
      />
    </Svg>
  );
}
export function Empty({
  title,
  body,
  action,
  onPress,
}: {
  title: string;
  body: string;
  action?: string;
  onPress?: () => void;
}) {
  return (
    <Surface>
      <Txt kind="h2">{title}</Txt>
      <Txt kind="small">{body}</Txt>
      {action && onPress && (
        <Button title={action} variant="secondary" onPress={onPress} />
      )}
    </Surface>
  );
}
export function Notice() {
  const n = useApp((s) => s.notice);
  const dismiss = useApp((s) => s.dismiss);
  const c = useTheme();
  if (!n) return null;
  return (
    <View
      style={{
        position: "absolute",
        bottom: 100,
        left: 20,
        right: 20,
        maxWidth: 600,
        alignSelf: "center",
        backgroundColor: n.error ? c.errorSoft : c.surface,
        padding: 14,
        borderRadius: radius.md,
        borderWidth: 1,
        borderLeftWidth: 4,
        borderColor: n.error ? c.error : c.success,
        zIndex: 100,
        ...elevation(c),
      }}
    >
      <Row>
        <Txt style={{ flex: 1 }}>{n.text}</Txt>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss message"
          onPress={dismiss}
          style={{ padding: 10 }}
        >
          <X size={20} color={c.text} />
        </Pressable>
      </Row>
    </View>
  );
}
export function Entrance({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <Animated.View
      entering={reduced ? undefined : FadeIn.duration(300)}
      style={{ gap: 20 }}
    >
      {children}
    </Animated.View>
  );
}
export function Listen({
  text,
  slow = false,
}: {
  text: string;
  slow?: boolean;
}) {
  const c = useTheme();
  return (
    <IconButton
      label={slow ? "Listen slowly" : "Listen to pronunciation"}
      onPress={async () => {
        const { speak } = await import("../services/speech");
        await speak(text, slow);
      }}
    >
      <Volume2 size={19} color={c.primary} />
    </IconButton>
  );
}
export const styles = StyleSheet.create({
  flex: { flex: 1 },
  divider: { height: 1 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
