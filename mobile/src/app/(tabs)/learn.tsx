import { router, useFocusEffect } from "expo-router";
import {
  BookOpen,
  BriefcaseBusiness,
  Check,
  Languages,
  Lock,
  MessagesSquare,
  NotebookPen,
  Play,
  Sparkles,
  Volume2,
} from "lucide-react-native";
import React from "react";
import { Pressable, View } from "react-native";
import {
  Button,
  Header,
  IconTile,
  NavRow,
  Pill,
  ProgressBar,
  Row,
  Screen,
  SectionTitle,
  Stack,
  Surface,
  Txt,
} from "../../components/ui";
import { chapters, lessons } from "../../constants/content";
import { fonts, radius, useTheme } from "../../constants/theme";
import { useApp } from "../../store/app";
import { learningPath, type PathStep } from "../../utils/path";

const practice = [
  {
    title: "Office English",
    subtitle: "14 work scenarios",
    path: "/library?kind=office",
    icon: BriefcaseBusiness,
  },
  {
    title: "Interviews",
    subtitle: "7 mock categories",
    path: "/library?kind=interview",
    icon: MessagesSquare,
  },
  {
    title: "Real-life talk",
    subtitle: "12 role-plays",
    path: "/library?kind=roleplay",
    icon: Languages,
  },
  {
    title: "Vocabulary",
    subtitle: "Words & flashcards",
    path: "/vocabulary",
    icon: BookOpen,
  },
  {
    title: "My mistakes",
    subtitle: "Revise corrections",
    path: "/mistakes",
    icon: NotebookPen,
  },
  {
    title: "Pronunciation",
    subtitle: "Listen & repeat",
    path: "/pronunciation",
    icon: Volume2,
  },
] as const;

function open(id: string) {
  router.push({ pathname: "/lessons/[id]", params: { id } });
}

export default function Learn() {
  const c = useTheme(),
    completed = useApp((s) => s.completed),
    level = useApp((s) => s.preferences.level),
    personal = useApp((s) => s.personalLessons);
  useFocusEffect(
    React.useCallback(() => {
      void useApp.getState().refresh();
    }, []),
  );
  const path = learningPath(lessons, completed, level);
  const current = path.current;
  return (
    <Screen>
      <Header
        title="Your learning path"
        subtitle="One step at a time. Finish a lesson to unlock the next."
        back={false}
      />
      <Surface style={{ gap: 14 }}>
        <Row style={{ justifyContent: "space-between" }}>
          <Txt kind="label">OVERALL PROGRESS</Txt>
          <Txt kind="small" style={{ fontFamily: fonts.semi, color: c.text }}>
            {path.doneCount} / {lessons.length} lessons
          </Txt>
        </Row>
        <ProgressBar
          value={path.doneCount / lessons.length}
          label="Lessons completed"
        />
        {current ? (
          <Button
            title={"Continue · " + current.lesson.title}
            icon={<Play size={16} color={c.onPrimary} fill={c.onPrimary} />}
            onPress={() => open(current.lesson.id)}
          />
        ) : (
          <Pill tone="success">Every lesson complete. Wonderful work!</Pill>
        )}
      </Surface>

      <Stack gap={28}>
        {chapters.map((chapter, ci) => {
          const steps = path.steps.filter((s) => s.lesson.chapter === ci + 1);
          const done = steps.filter((s) => s.status === "done").length;
          const locked = steps.every((s) => s.status === "locked");
          return (
            <Stack key={chapter} gap={14}>
              <Row>
                <IconTile
                  size={44}
                  tint={done === steps.length ? c.successSoft : c.lavender}
                >
                  {done === steps.length ? (
                    <Check size={20} color={c.success} />
                  ) : (
                    <Txt kind="h3" style={{ color: c.primary }}>
                      {ci + 1}
                    </Txt>
                  )}
                </IconTile>
                <Stack gap={6} style={{ flex: 1 }}>
                  <Row style={{ justifyContent: "space-between" }}>
                    <Txt
                      kind="h2"
                      style={{
                        fontSize: 18,
                        lineHeight: 24,
                        color: locked ? c.muted : c.text,
                      }}
                    >
                      {chapter}
                    </Txt>
                    <Txt kind="small">
                      {done}/{steps.length}
                    </Txt>
                  </Row>
                  <ProgressBar
                    value={done / steps.length}
                    height={5}
                    color={done === steps.length ? c.success : c.primary}
                  />
                </Stack>
              </Row>
              <View>
                {steps.map((step, i) => (
                  <StepRow
                    key={step.lesson.id}
                    step={step}
                    last={i === steps.length - 1}
                    blockedBy={current?.lesson.title}
                  />
                ))}
              </View>
            </Stack>
          );
        })}
      </Stack>

      <Stack gap={10}>
        <SectionTitle title="Made for you" />
        <NavRow
          title="Create a personal lesson"
          subtitle="Vedha builds a lesson from your goals and past mistakes"
          icon={<Sparkles size={20} color={c.primary} />}
          onPress={() => router.push("/lessons/personalized")}
        />
        {personal
          .slice(-5)
          .reverse()
          .map((l) => (
            <NavRow
              key={l.id}
              title={l.title}
              subtitle="Saved personal lesson · Available offline"
              icon={<BookOpen size={20} color={c.primary} />}
              onPress={() => open(l.id)}
            />
          ))}
      </Stack>

      <Stack gap={10}>
        <SectionTitle title="Extra practice" />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {practice.map((item) => (
            <Pressable
              key={item.title}
              accessibilityRole="button"
              accessibilityLabel={item.title}
              onPress={() => router.push(item.path as never)}
              style={({ pressed }) => ({
                flexBasis: "47%",
                flexGrow: 1,
                padding: 14,
                gap: 10,
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: c.border,
                backgroundColor: pressed ? c.raised : c.surface,
              })}
            >
              <IconTile size={36}>
                <item.icon size={18} color={c.primary} />
              </IconTile>
              <Stack gap={1}>
                <Txt kind="h3" style={{ fontSize: 14, lineHeight: 20 }}>
                  {item.title}
                </Txt>
                <Txt kind="small" style={{ fontSize: 12, lineHeight: 17 }}>
                  {item.subtitle}
                </Txt>
              </Stack>
            </Pressable>
          ))}
        </View>
      </Stack>
    </Screen>
  );
}

function StepRow({
  step,
  last,
  blockedBy,
}: {
  step: PathStep;
  last: boolean;
  blockedBy?: string;
}) {
  const c = useTheme();
  const { lesson, status, index } = step;
  const isCurrent = status === "current",
    isLocked = status === "locked",
    isDone = status === "done";
  const node = 34;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        "Step " +
        (index + 1) +
        ", " +
        lesson.title +
        (isDone ? ", completed" : isLocked ? ", locked" : "")
      }
      onPress={() =>
        isLocked
          ? useApp
              .getState()
              .notify(
                "Finish “" +
                  (blockedBy ?? "the current lesson") +
                  "” first to unlock this step.",
              )
          : open(lesson.id)
      }
      style={{ flexDirection: "row", gap: 14 }}
    >
      <View style={{ alignItems: "center", width: node }}>
        <View
          style={{
            width: node,
            height: node,
            borderRadius: node / 2,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: isDone
              ? c.success
              : isCurrent
                ? c.primary
                : isLocked
                  ? c.raised
                  : c.surface,
            borderWidth: isDone || isCurrent ? 0 : 1.5,
            borderColor: isLocked ? c.border : c.primary,
          }}
        >
          {isDone ? (
            <Check size={17} color="#fff" strokeWidth={3} />
          ) : isLocked ? (
            <Lock size={14} color={c.faint} />
          ) : (
            <Txt
              style={{
                fontFamily: fonts.semi,
                fontSize: 13,
                color: isCurrent ? c.onPrimary : c.primary,
              }}
            >
              {index + 1}
            </Txt>
          )}
        </View>
        {!last && (
          <View
            style={{
              flex: 1,
              width: 2,
              minHeight: 14,
              backgroundColor: isDone ? c.success : c.border,
              opacity: isDone ? 0.5 : 1,
            }}
          />
        )}
      </View>
      <View style={{ flex: 1, paddingBottom: last ? 0 : 14 }}>
        {isCurrent ? (
          <View
            style={{
              padding: 14,
              gap: 8,
              borderRadius: radius.md,
              backgroundColor: c.lavender,
              borderWidth: 1.5,
              borderColor: c.primary,
            }}
          >
            <Txt kind="label" style={{ color: c.primary, letterSpacing: 1.2 }}>
              UP NEXT · {lesson.minutes} MIN
            </Txt>
            <Txt kind="h3">{lesson.title}</Txt>
            <Txt kind="small" style={{ color: c.text }}>
              {lesson.objective}
            </Txt>
            <Row style={{ gap: 6 }}>
              <Play size={14} color={c.primary} fill={c.primary} />
              <Txt
                kind="small"
                style={{ color: c.primary, fontFamily: fonts.semi }}
              >
                Start lesson
              </Txt>
            </Row>
          </View>
        ) : (
          <View style={{ paddingTop: 6, gap: 2, opacity: isLocked ? 0.55 : 1 }}>
            <Txt style={{ fontFamily: fonts.medium }}>{lesson.title}</Txt>
            <Txt kind="small" numberOfLines={1}>
              {isDone
                ? "Completed · tap to review"
                : lesson.minutes + " min · " + lesson.objective}
            </Txt>
          </View>
        )}
      </View>
    </Pressable>
  );
}
