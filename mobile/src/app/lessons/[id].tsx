import { router, useLocalSearchParams } from "expo-router";
import {
  ArrowRight,
  Check,
  Lock,
  MessagesSquare,
  Mic,
  PartyPopper,
  Snail,
  Volume2,
  X,
} from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";
import {
  Button,
  Choice,
  Empty,
  Header,
  IconButton,
  IconTile,
  Pill,
  ProgressBar,
  Row,
  Screen,
  Stack,
  Surface,
  Txt,
} from "../../components/ui";
import { chapters, lessons } from "../../constants/content";
import { fonts, radius, useTheme } from "../../constants/theme";
import { getRepository } from "../../database";
import { usePracticeTimer } from "../../hooks/usePracticeTimer";
import { speak } from "../../services/speech";
import { useApp } from "../../store/app";
import { learningPath, nextLesson } from "../../utils/path";

const stages = ["Learn", "Check", "Speak", "Done"] as const;
const MIN_PRACTICE_SECONDS = 10;

export default function LessonDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // Remount per lesson so "Start next lesson" always begins at the first stage.
  return <LessonFlow key={id} id={id} />;
}

function LessonFlow({ id }: { id: string }) {
  const personal = useApp((s) => s.personalLessons),
    completedIds = useApp((s) => s.completed),
    level = useApp((s) => s.preferences.level),
    builtIn = lessons.find((l) => l.id === id),
    lesson = builtIn ?? personal.find((l) => l.id === id),
    c = useTheme();
  const [stage, setStage] = useState(0),
    [answer, setAnswer] = useState<number | null>(null),
    [checked, setChecked] = useState(false),
    [saving, setSaving] = useState(false);
  const seconds = usePracticeTimer(stage === 2);
  const [wasCompleted] = useState(() => completedIds.includes(id));

  if (!lesson)
    return (
      <Screen>
        <Header title="Lesson unavailable" />
        <Empty
          title="Let’s find your next lesson."
          body="Choose from your learning path."
          action="Open Learn"
          onPress={() => router.replace("/(tabs)/learn")}
        />
      </Screen>
    );

  const path = learningPath(lessons, completedIds, level);
  const step = path.steps.find((s) => s.lesson.id === id);
  if (builtIn && step?.status === "locked" && stage === 0)
    return (
      <Screen>
        <Header title={lesson.title} subtitle={chapters[lesson.chapter - 1]} />
        <Surface style={{ alignItems: "center", paddingVertical: 32 }}>
          <IconTile size={56} tint={c.raised}>
            <Lock size={24} color={c.muted} />
          </IconTile>
          <Txt kind="h2" style={{ textAlign: "center" }}>
            This step is still locked
          </Txt>
          <Txt kind="small" style={{ textAlign: "center" }}>
            Lessons open one at a time so each one builds on the last.
          </Txt>
          {path.current && (
            <Button
              title={"Go to “" + path.current.lesson.title + "”"}
              style={{ alignSelf: "stretch" }}
              onPress={() =>
                router.replace({
                  pathname: "/lessons/[id]",
                  params: { id: path.current!.lesson.id },
                })
              }
            />
          )}
        </Surface>
      </Screen>
    );

  const correct = checked && answer === lesson.answer;
  const next = builtIn ? nextLesson(lessons, id) : undefined;
  const practiceLeft = Math.max(0, MIN_PRACTICE_SECONDS - seconds);

  async function finish() {
    setSaving(true);
    try {
      await (await getRepository()).completeLesson(id, seconds);
      await useApp.getState().refresh();
      setStage(3);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen>
      <Row>
        <IconButton
          label="Close lesson"
          size={40}
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/(tabs)/learn")
          }
        >
          <X size={18} color={c.text} />
        </IconButton>
        <Stack gap={6} style={{ flex: 1 }}>
          <ProgressBar
            value={(stage + 1) / stages.length}
            label={"Lesson stage " + (stage + 1) + " of " + stages.length}
          />
          <Row style={{ justifyContent: "space-between" }}>
            {stages.map((name, i) => (
              <Txt
                key={name}
                kind="small"
                style={{
                  fontSize: 11,
                  lineHeight: 14,
                  fontFamily: i === stage ? fonts.semi : fonts.body,
                  color: i <= stage ? c.primary : c.faint,
                }}
              >
                {name}
              </Txt>
            ))}
          </Row>
        </Stack>
      </Row>

      {stage < 3 && (
        <Stack gap={4}>
          <Txt kind="label">
            {builtIn
              ? "CHAPTER " +
                lesson.chapter +
                " · " +
                chapters[lesson.chapter - 1].toUpperCase()
              : "YOUR PERSONAL LESSON"}
          </Txt>
          <Txt kind="h1">{lesson.title}</Txt>
        </Stack>
      )}

      {stage === 0 && (
        <Stack gap={16}>
          <Surface style={{ backgroundColor: c.lavender, borderWidth: 0 }}>
            <Txt kind="label" style={{ color: c.primary }}>
              TODAY YOU WILL
            </Txt>
            <Txt kind="h3">{lesson.objective}</Txt>
          </Surface>
          <Surface>
            <Txt kind="label">LEARN THIS PHRASE</Txt>
            <Txt kind="h2" style={{ fontSize: 22, lineHeight: 31 }}>
              {lesson.phrase}
            </Txt>
            <Txt kind="telugu" style={{ color: c.muted }}>
              {lesson.telugu}
            </Txt>
            <Row>
              <Button
                title="Listen"
                variant="secondary"
                style={{ flex: 1 }}
                icon={<Volume2 size={18} color={c.primary} />}
                onPress={() => speak(lesson.phrase)}
              />
              <Button
                title="Slowly"
                variant="secondary"
                style={{ flex: 1 }}
                icon={<Snail size={18} color={c.primary} />}
                onPress={() => speak(lesson.phrase, true)}
              />
            </Row>
          </Surface>
          <Button
            title="Continue"
            icon={<ArrowRight size={18} color={c.onPrimary} />}
            onPress={() => setStage(1)}
          />
        </Stack>
      )}

      {stage === 1 && (
        <Stack gap={12}>
          <Txt kind="h2">{lesson.question}</Txt>
          {lesson.options.map((option, i) => (
            <Choice
              key={option}
              label={option}
              selected={answer === i}
              onPress={() => {
                setAnswer(i);
                setChecked(false);
              }}
            />
          ))}
          {checked && (
            <View
              style={{
                padding: 14,
                gap: 4,
                borderRadius: radius.md,
                backgroundColor: correct ? c.successSoft : c.errorSoft,
              }}
            >
              <Txt
                style={{
                  fontFamily: fonts.semi,
                  color: correct ? c.success : c.error,
                }}
              >
                {correct ? "Correct! Well done." : "Not quite. Try again."}
              </Txt>
              <Txt kind="small" style={{ color: c.text }}>
                {correct
                  ? "Notice the pattern: " + lesson.phrase
                  : "Listen to the phrase again and compare the word order."}
              </Txt>
            </View>
          )}
          {correct ? (
            <Button
              title="Continue"
              icon={<ArrowRight size={18} color={c.onPrimary} />}
              onPress={() => setStage(2)}
            />
          ) : (
            <Button
              title="Check answer"
              disabled={answer === null}
              onPress={() => setChecked(true)}
            />
          )}
          <Button title="Back" variant="ghost" onPress={() => setStage(0)} />
        </Stack>
      )}

      {stage === 2 && (
        <Stack gap={14}>
          <Surface>
            <Txt kind="label">SPEAKING TASK</Txt>
            <Txt kind="h3">{lesson.task}</Txt>
            <Txt kind="small">
              Say your answer out loud. Use the phrase you learned:
            </Txt>
            <Row
              style={{
                padding: 12,
                borderRadius: radius.sm,
                backgroundColor: c.raised,
              }}
            >
              <Txt style={{ flex: 1, fontFamily: fonts.medium }}>
                {lesson.phrase}
              </Txt>
              <IconButton
                label="Listen to the phrase"
                size={40}
                variant="soft"
                onPress={() => speak(lesson.phrase)}
              >
                <Volume2 size={18} color={c.primary} />
              </IconButton>
            </Row>
          </Surface>
          <Row>
            <Button
              title="Record myself"
              variant="secondary"
              style={{ flex: 1, paddingHorizontal: 12 }}
              icon={<Mic size={18} color={c.primary} />}
              onPress={() =>
                router.push({
                  pathname: "/pronunciation",
                  params: { target: lesson.phrase },
                })
              }
            />
            <Button
              title="Talk to Vedha"
              variant="secondary"
              style={{ flex: 1, paddingHorizontal: 12 }}
              icon={<MessagesSquare size={18} color={c.primary} />}
              onPress={() =>
                router.push({
                  pathname: "/conversation/session",
                  params: {
                    mode: "Guided Learning",
                    topic: lesson.title,
                    instruction: lesson.task,
                  },
                })
              }
            />
          </Row>
          <Stack gap={6}>
            <ProgressBar
              value={Math.min(1, seconds / MIN_PRACTICE_SECONDS)}
              height={5}
              color={practiceLeft ? c.gold : c.success}
              label="Practice time"
            />
            <Txt kind="small" style={{ textAlign: "center" }}>
              {practiceLeft
                ? "Keep practicing… " + practiceLeft + "s"
                : "Great practice! You can finish the lesson."}
            </Txt>
          </Stack>
          <Button
            title={wasCompleted ? "Finish review" : "Finish lesson"}
            icon={<Check size={18} color={c.onPrimary} />}
            disabled={practiceLeft > 0}
            loading={saving}
            onPress={finish}
          />
          <Button title="Back" variant="ghost" onPress={() => setStage(1)} />
        </Stack>
      )}

      {stage === 3 && (
        <Stack gap={16} style={{ alignItems: "center", paddingTop: 24 }}>
          <IconTile size={72} tint={c.successSoft}>
            <PartyPopper size={34} color={c.success} />
          </IconTile>
          <Txt kind="h1" style={{ textAlign: "center" }}>
            Lesson complete!
          </Txt>
          <Txt style={{ textAlign: "center", color: c.muted }}>
            You learned “{lesson.phrase}”
          </Txt>
          <Pill tone="success" style={{ alignSelf: "center" }}>
            {path.doneCount} of {lessons.length} lessons done
          </Pill>
          {next ? (
            <Surface style={{ alignSelf: "stretch" }}>
              <Txt kind="label">NEXT STEP UNLOCKED</Txt>
              <Txt kind="h3">{next.title}</Txt>
              <Txt kind="small">{next.objective}</Txt>
              <Button
                title="Start next lesson"
                icon={<ArrowRight size={18} color={c.onPrimary} />}
                onPress={() =>
                  router.replace({
                    pathname: "/lessons/[id]",
                    params: { id: next.id },
                  })
                }
              />
            </Surface>
          ) : null}
          <Button
            title="Back to my path"
            variant={next ? "ghost" : "primary"}
            style={{ alignSelf: "stretch" }}
            onPress={() => router.replace("/(tabs)/learn")}
          />
        </Stack>
      )}
    </Screen>
  );
}
