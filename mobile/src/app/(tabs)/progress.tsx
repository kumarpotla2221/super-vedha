import { router, useFocusEffect } from "expo-router";
import { BookOpen, Bookmark, Flame } from "lucide-react-native";
import React from "react";
import { View } from "react-native";
import {
  Header,
  NavRow,
  Pill,
  ProgressRing,
  Row,
  Screen,
  SectionTitle,
  Stack,
  Surface,
  Txt,
} from "../../components/ui";
import { useTheme } from "../../constants/theme";
import { localDay } from "../../database/core";
import { useApp } from "../../store/app";
import { metrics } from "../../utils/metrics";
export default function Progress() {
  const c = useTheme(),
    s = useApp();
  useFocusEffect(
    React.useCallback(() => {
      void useApp.getState().refresh();
    }, []),
  );
  const m = metrics(s.activity, s.preferences.dailyMinutes),
    max = Math.max(60, ...m.week.map((d) => d.seconds));
  const now = new Date(),
    year = now.getFullYear(),
    month = now.getMonth(),
    count = new Date(year, month + 1, 0).getDate(),
    offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Map(s.activity.map((a) => [a.id, a.seconds]));
  const repeated = Object.entries(
    s.mistakes.reduce<Record<string, number>>((a, b) => {
      const k = b.mistakeCategory || "Other";
      a[k] = (a[k] ?? 0) + b.repeats;
      return a;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);
  return (
    <Screen>
      <Header
        title="Look how far you’re going."
        subtitle="Every minute is a little more confidence."
        back={false}
      />
      <Row style={{ justifyContent: "space-between" }}>
        <Stack gap={3}>
          <Txt kind="label">TIME YOU’VE INVESTED</Txt>
          <Txt kind="display">
            {Math.floor(m.total / 60)}
            <Txt kind="body"> minutes</Txt>
          </Txt>
          <Txt kind="small">{m.total % 60} seconds more, and counting.</Txt>
        </Stack>
        <ProgressRing value={m.progress} size={86} />
      </Row>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
        {[
          { label: "Current streak", value: m.current + " days", icon: Flame },
          { label: "Longest streak", value: m.longest + " days", icon: Flame },
          {
            label: "Lessons completed",
            value: s.completed.length,
            icon: BookOpen,
          },
          {
            label: "Words reviewed",
            value: s.words.filter((w) => !!w.lastReviewedAt).length,
            icon: Bookmark,
          },
        ].map((item) => (
          <View
            key={item.label}
            style={{
              width: "46%",
              paddingVertical: 12,
              borderTopWidth: 1,
              borderColor: c.border,
              gap: 8,
            }}
          >
            <item.icon size={18} color={c.primary} />
            <Txt kind="h2">{item.value}</Txt>
            <Txt kind="small">{item.label}</Txt>
          </View>
        ))}
      </View>
      <Surface>
        <SectionTitle title="Your week in words" />
        <Txt kind="small">Active practice time · Minutes</Txt>
        <Row
          style={{
            height: 150,
            alignItems: "flex-end",
            justifyContent: "space-between",
          }}
        >
          {m.week.map((d, i) => (
            <Stack
              key={d.day}
              gap={8}
              style={{ alignItems: "center", flex: 1 }}
            >
              <Txt kind="small" style={{ fontSize: 10 }}>
                {d.seconds ? Math.floor(d.seconds / 60) : "0"}
              </Txt>
              <View
                style={{
                  height: Math.max(3, (100 * d.seconds) / max),
                  width: 22,
                  borderRadius: 5,
                  backgroundColor: i === 6 ? c.primary : c.lavender,
                }}
              />
              <Txt kind="small" style={{ fontSize: 10 }}>
                {d.label}
              </Txt>
            </Stack>
          ))}
        </Row>
      </Surface>
      <Stack gap={12}>
        <SectionTitle
          title={now.toLocaleDateString("en", {
            month: "long",
            year: "numeric",
          })}
        />
        <Txt kind="small">
          One minute of active practice keeps your streak going.
        </Txt>
        <View
          style={{
            flexDirection: "row",
            gap: 6,
            justifyContent: "space-between",
          }}
        >
          {["M", "T", "W", "T", "F", "S", "S"].map((v, i) => (
            <Txt
              key={i}
              kind="small"
              style={{ width: "12%", textAlign: "center" }}
            >
              {v}
            </Txt>
          ))}
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {Array.from({ length: offset + count }, (_, i) => {
            const day = i - offset + 1;
            const value =
              day > 0
                ? (days.get(localDay(new Date(year, month, day))) ?? 0)
                : 0;
            return (
              <View
                key={i}
                style={{
                  width: "12%",
                  aspectRatio: 1,
                  backgroundColor:
                    day <= 0
                      ? "transparent"
                      : value >= s.preferences.dailyMinutes * 60
                        ? c.primary
                        : value >= 60
                          ? c.lavender
                          : c.raised,
                  borderRadius: 7,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Txt
                  kind="small"
                  style={{
                    color:
                      value >= s.preferences.dailyMinutes * 60
                        ? c.onPrimary
                        : c.muted,
                  }}
                >
                  {day > 0 ? day : ""}
                </Txt>
              </View>
            );
          })}
        </View>
      </Stack>
      <Surface>
        <Txt kind="h3">Today’s goal</Txt>
        <Txt>
          {Math.floor(m.today / 60)} / {s.preferences.dailyMinutes} minutes
        </Txt>
        <Txt kind="small">
          {m.remaining
            ? m.remaining + " minutes to go. Your next conversation is waiting."
            : "You made time for your English today."}
        </Txt>
      </Surface>
      <Stack gap={12}>
        <SectionTitle title="Patterns to practice" />
        {repeated.length ? (
          repeated.map(([name, n]) => (
            <Row key={name} style={{ justifyContent: "space-between" }}>
              <Txt>{name}</Txt>
              <Pill>
                {n} recorded {n === 1 ? "instance" : "instances"}
              </Pill>
            </Row>
          ))
        ) : (
          <Txt kind="small">
            Saved corrections will reveal the grammar patterns you can work on.
          </Txt>
        )}
        <NavRow
          title="Mistakes reviewed"
          subtitle={
            s.mistakes.filter((v) => v.status !== "New").length +
            " reviewed · " +
            s.mistakes.filter((v) => v.status === "Mastered").length +
            " mastered"
          }
          onPress={() => router.push("/mistakes")}
        />
        <NavRow
          title="Conversation history"
          subtitle={
            s.conversations.filter((v) => v.endedAt).length +
            " completed sessions"
          }
          onPress={() => router.push("/history")}
        />
      </Stack>
      <Txt kind="small">
        Practice time counts active sessions and exercises while the app is in
        the foreground. Scores and fluency percentages are never estimated.
      </Txt>
    </Screen>
  );
}
