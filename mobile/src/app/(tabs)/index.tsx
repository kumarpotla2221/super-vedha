import { router, useFocusEffect } from "expo-router";
import {
  Bookmark,
  Check,
  ChevronRight,
  Flame,
  Mic,
  Play,
} from "lucide-react-native";
import React from "react";
import { Pressable, View } from "react-native";
import {
  Button,
  Entrance,
  Listen,
  Mark,
  Pill,
  Portrait,
  ProgressRing,
  Row,
  Screen,
  SectionTitle,
  Stack,
  Surface,
  Txt,
} from "../../components/ui";
import { chapters, lessons, todaysWord } from "../../constants/content";
import { elevation, fonts, radius, useTheme } from "../../constants/theme";
import { getRepository } from "../../database";
import { localDay } from "../../database/core";
import { useApp } from "../../store/app";
import { metrics } from "../../utils/metrics";
import { learningPath } from "../../utils/path";

export default function Home() {
  const c = useTheme();
  const s = useApp();
  useFocusEffect(
    React.useCallback(() => {
      void useApp.getState().refresh();
    }, []),
  );
  const m = metrics(s.activity, s.preferences.dailyMinutes),
    word = todaysWord(),
    hour = new Date().getHours();
  const path = learningPath(lessons, s.completed, s.preferences.level);
  const current = path.current?.lesson;
  const chapterSteps = current
    ? path.steps.filter((p) => p.lesson.chapter === current.chapter)
    : [];
  const chapterDone = chapterSteps.filter((p) => p.status === "done").length;
  const recent = s.conversations.find((v) => !v.endedAt);
  const today = localDay();
  const plan = [
    {
      title: current ? "Next lesson: " + current.title : "Review a lesson",
      time: (current?.minutes ?? 5) + " min",
      done: s.lessonDates.some((date) => localDay(new Date(date)) === today),
      path: current ? "/lessons/" + current.id : "/(tabs)/learn",
    },
    {
      title: "Talk with Vedha",
      time: "5 min",
      done: s.conversations.some(
        (v) => v.endedAt && localDay(new Date(v.startedAt)) === today,
      ),
      path: "/(tabs)/speak",
    },
    {
      title: "Word of the day",
      time: "2 min",
      done: s.words.some(
        (w) =>
          w.word === word.word &&
          [w.createdAt, w.lastReviewedAt].some(
            (date) => date && localDay(new Date(date)) === today,
          ),
      ),
      path: "/vocabulary",
    },
    {
      title: "Pronunciation practice",
      time: "2 min",
      done: s.pronunciationDates.some(
        (date) => localDay(new Date(date)) === today,
      ),
      path: "/pronunciation",
    },
    {
      title: "Daily challenge",
      time: "3 min",
      done: s.challenges.includes(today),
      path: "/challenge",
    },
  ];
  const planDone = plan.filter((p) => p.done).length;
  return (
    <Screen>
      <Entrance>
        <Row style={{ justifyContent: "space-between" }}>
          <Row style={{ gap: 8 }}>
            <Mark size={28} />
            <Txt style={{ fontFamily: fonts.bold, fontSize: 16 }}>
              Super Vedha
            </Txt>
          </Row>
          <Row style={{ gap: 8 }}>
            <Row
              style={{
                gap: 4,
                paddingHorizontal: 10,
                height: 32,
                borderRadius: radius.pill,
                backgroundColor: m.current ? c.goldSoft : c.raised,
              }}
            >
              <Flame size={15} color={m.current ? c.gold : c.muted} />
              <Txt
                kind="small"
                style={{
                  fontFamily: fonts.semi,
                  color: m.current ? c.gold : c.muted,
                }}
              >
                {m.current}
              </Txt>
            </Row>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open profile"
              onPress={() => router.push("/(tabs)/profile")}
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: c.lavender,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Txt style={{ color: c.primary, fontFamily: fonts.semi }}>
                {s.preferences.name.slice(0, 1).toUpperCase()}
              </Txt>
            </Pressable>
          </Row>
        </Row>

        <Stack gap={2}>
          <Txt kind="h1">
            {hour < 12
              ? "Good morning"
              : hour < 17
                ? "Good afternoon"
                : "Good evening"}
            , {s.preferences.name}
          </Txt>
          <Txt kind="small">
            {s.preferences.level} · Let’s take today’s step together.
          </Txt>
        </Stack>

        {/* Continue the path: the main action of the day */}
        <View
          style={{
            borderRadius: radius.lg,
            backgroundColor: c.primary,
            padding: 20,
            gap: 14,
            ...elevation(c),
          }}
        >
          {current ? (
            <>
              <Row style={{ justifyContent: "space-between" }}>
                <Txt
                  kind="label"
                  style={{
                    color: c.onPrimary,
                    opacity: 0.8,
                    letterSpacing: 1.2,
                  }}
                >
                  CHAPTER {current.chapter} ·{" "}
                  {chapters[current.chapter - 1].toUpperCase()}
                </Txt>
                <Txt kind="small" style={{ color: c.onPrimary, opacity: 0.8 }}>
                  {chapterDone}/{chapterSteps.length}
                </Txt>
              </Row>
              <Stack gap={4}>
                <Txt
                  style={{
                    fontFamily: fonts.bold,
                    fontSize: 22,
                    lineHeight: 29,
                    color: c.onPrimary,
                  }}
                >
                  {current.title}
                </Txt>
                <Txt kind="small" style={{ color: c.onPrimary, opacity: 0.85 }}>
                  {current.objective}
                </Txt>
              </Stack>
              <View
                style={{
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: "rgba(255,255,255,0.25)",
                  overflow: "hidden",
                }}
              >
                <View
                  style={{
                    height: "100%",
                    width:
                      Math.round((chapterDone / chapterSteps.length) * 100) +
                      "%",
                    backgroundColor: c.onPrimary,
                    borderRadius: 3,
                  }}
                />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={"Start lesson " + current.title}
                onPress={() =>
                  router.push({
                    pathname: "/lessons/[id]",
                    params: { id: current.id },
                  })
                }
                style={({ pressed }) => ({
                  height: 50,
                  borderRadius: radius.md,
                  backgroundColor: c.onPrimary,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  opacity: pressed ? 0.9 : 1,
                })}
              >
                <Play size={16} color={c.primary} fill={c.primary} />
                <Txt style={{ fontFamily: fonts.semi, color: c.primary }}>
                  {chapterDone || path.doneCount
                    ? "Continue learning"
                    : "Start your first lesson"}
                </Txt>
              </Pressable>
            </>
          ) : (
            <Stack gap={10}>
              <Txt
                style={{
                  fontFamily: fonts.bold,
                  fontSize: 22,
                  color: c.onPrimary,
                }}
              >
                You finished every lesson!
              </Txt>
              <Txt kind="small" style={{ color: c.onPrimary, opacity: 0.85 }}>
                Keep your English fresh with conversations and personal lessons.
              </Txt>
            </Stack>
          )}
        </View>

        <Row style={{ alignItems: "stretch" }}>
          <Surface style={{ flex: 1, padding: 14, gap: 8 }}>
            <Row style={{ gap: 10 }}>
              <ProgressRing value={m.progress} size={44} />
              <Stack gap={0} style={{ flex: 1 }}>
                <Txt kind="h3">
                  {Math.floor(m.today / 60)}/{s.preferences.dailyMinutes}
                </Txt>
                <Txt kind="small" style={{ fontSize: 12, lineHeight: 16 }}>
                  min today
                </Txt>
              </Stack>
            </Row>
          </Surface>
          <Surface style={{ flex: 1, padding: 14, gap: 8 }}>
            <Row style={{ gap: 10 }}>
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: c.successSoft,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Check size={20} color={c.success} />
              </View>
              <Stack gap={0} style={{ flex: 1 }}>
                <Txt kind="h3">
                  {path.doneCount}/{lessons.length}
                </Txt>
                <Txt kind="small" style={{ fontSize: 12, lineHeight: 16 }}>
                  lessons done
                </Txt>
              </Stack>
            </Row>
          </Surface>
        </Row>

        <Surface>
          <Row>
            <Portrait size={52} />
            <Stack gap={2} style={{ flex: 1 }}>
              <Txt kind="h3">
                {recent ? "Continue your conversation" : "Practice speaking"}
              </Txt>
              <Txt kind="small" numberOfLines={1}>
                {recent ? recent.topic : "Vedha asks one question at a time."}
              </Txt>
            </Stack>
          </Row>
          <Button
            title={recent ? "Resume conversation" : "Talk with Vedha"}
            variant="secondary"
            icon={<Mic size={18} color={c.primary} />}
            onPress={() =>
              recent
                ? router.push({
                    pathname: "/conversation/session",
                    params: { id: recent.id },
                  })
                : router.push("/(tabs)/speak")
            }
          />
        </Surface>

        <Stack gap={10}>
          <SectionTitle
            title="Today’s plan"
            action={planDone + " of " + plan.length + " done"}
            onPress={() => router.push("/(tabs)/progress")}
          />
          <Surface style={{ padding: 6, gap: 0 }}>
            {plan.map((item, i) => (
              <Pressable
                key={item.title}
                accessibilityRole="button"
                accessibilityLabel={
                  item.title + (item.done ? ", done" : ", " + item.time)
                }
                onPress={() => router.push(item.path as never)}
                style={({ pressed }) => ({
                  paddingVertical: 12,
                  paddingHorizontal: 12,
                  borderRadius: radius.sm,
                  backgroundColor: pressed ? c.raised : "transparent",
                  borderBottomWidth: i < plan.length - 1 ? 1 : 0,
                  borderBottomColor: c.border,
                })}
              >
                <Row>
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 12,
                      borderWidth: item.done ? 0 : 1.5,
                      borderColor: c.border,
                      backgroundColor: item.done ? c.success : "transparent",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {item.done && (
                      <Check size={14} color="#fff" strokeWidth={3} />
                    )}
                  </View>
                  <Txt
                    numberOfLines={1}
                    style={{
                      flex: 1,
                      fontFamily: fonts.medium,
                      color: item.done ? c.muted : c.text,
                      textDecorationLine: item.done ? "line-through" : "none",
                    }}
                  >
                    {item.title}
                  </Txt>
                  <Txt kind="small" style={{ fontSize: 12 }}>
                    {item.time}
                  </Txt>
                  <ChevronRight size={16} color={c.faint} />
                </Row>
              </Pressable>
            ))}
          </Surface>
        </Stack>

        <Surface>
          <Row style={{ justifyContent: "space-between" }}>
            <Pill tone="gold">WORD OF THE DAY</Pill>
            <Listen text={word.word} />
          </Row>
          <Txt kind="h1">{word.word.toLowerCase()}</Txt>
          <Txt kind="telugu" style={{ color: c.muted }}>
            {word.telugu}
          </Txt>
          <Txt style={{ fontStyle: "italic", color: c.muted }}>
            “{word.example}”
          </Txt>
          <Button
            title={
              s.words.some((w) => w.word === word.word)
                ? "Saved to your words"
                : "Save this word"
            }
            variant="secondary"
            icon={<Bookmark size={17} color={c.primary} />}
            onPress={async () => {
              await (await getRepository()).saveWord(word);
              await s.refresh();
            }}
          />
        </Surface>
      </Entrance>
    </Screen>
  );
}
