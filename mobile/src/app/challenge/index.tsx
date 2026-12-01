import { personalLessonSchema, type Feedback } from "@vedha/shared";
import { router } from "expo-router";
import { useState } from "react";
import { RecordingControls } from "../../components/RecordingControls";
import {
  Button,
  Field,
  Header,
  Listen,
  Pill,
  Screen,
  Stack,
  Surface,
  Txt,
} from "../../components/ui";
import { todaysChallenge, type Lesson } from "../../constants/content";
import { useTheme } from "../../constants/theme";
import { getRepository } from "../../database";
import { localDay } from "../../database/core";
import { usePracticeTimer } from "../../hooks/usePracticeTimer";
import { useRecorder } from "../../hooks/useRecorder";
import { chat, context, request } from "../../services/api";
import { useApp } from "../../store/app";
import { clockText } from "../../utils/metrics";
export default function Challenge() {
  const saved = useApp((s) =>
    s.personalLessons.find((l) => l.id === "personal-challenge-" + localDay()),
  );
  const [personal, setPersonal] = useState<Lesson | undefined>(saved);
  const task = personal
    ? {
        title: personal.title,
        task: personal.task,
        words: personal.vocabulary?.map((w) => w.word) ?? [],
      }
    : todaysChallenge();
  const recorder = useRecorder(),
    c = useTheme();
  const [text, setText] = useState(""),
    [feedback, setFeedback] = useState<Feedback | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const seconds = usePracticeTimer(recorder.recording || busy);
  async function personalize() {
    setBusy(true);
    setError("");
    try {
      const preferences = useApp.getState().preferences;
      const result = personalLessonSchema.parse(
        await request(
          "lesson",
          context(
            "Guided Learning",
            "A one-minute daily speaking challenge for my goals: " +
              preferences.goals.join(", "),
          ),
        ),
      );
      const lesson = {
        ...result,
        id: "personal-challenge-" + localDay(),
        chapter: 1,
      };
      await (await getRepository()).saveLesson(lesson);
      setPersonal(lesson);
      setFeedback(null);
      await useApp.getState().refresh();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "A personalized challenge is unavailable. Try the offline challenge.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function reflect() {
    setBusy(true);
    setError("");
    try {
      const f = await chat(
        "Guided Learning",
        "Daily challenge: " +
          task.title +
          ". Give brief feedback and a stronger sample response as naturalAlternative.",
        [{ role: "user", text: task.task + "\nMy response: " + text }],
      );
      setFeedback(f);
      const db = await getRepository(),
        session = await db.createConversation(
          "Daily challenge: " + task.title,
          "Guided Learning",
        );
      await db.saveMessage(session.id, { role: "user", text });
      await db.saveMessage(session.id, {
        role: "model",
        text: f.reply + "\n" + f.naturalAlternative,
      });
      await db.saveMistake(f, session.id);
      await db.saveConversation({
        ...session,
        duration: seconds,
        endedAt: new Date().toISOString(),
      });
      await useApp.getState().refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Feedback is unavailable.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Header
        title="Today, find a little more courage."
        subtitle="Your daily speaking challenge."
      />
      <Pill>
        {new Date().toLocaleDateString("en-IN", {
          day: "numeric",
          month: "long",
        })}
        {personal ? " · Made for you" : ""}
      </Pill>
      <Txt kind="display">{task.title}</Txt>
      <Txt>{task.task}</Txt>
      <Button
        title="Make a challenge for my goals"
        variant="secondary"
        loading={busy}
        onPress={personalize}
      />
      <Surface>
        <Txt kind="label">A FEW WORDS TO HELP YOU</Txt>
        <Txt>{task.words.join(" · ")}</Txt>
        <Txt kind="h1">{clockText(seconds)}</Txt>
        <Txt kind="small">Time spent recording and reflecting</Txt>
      </Surface>
      <RecordingControls recorder={recorder} onTranscript={setText} />
      <Field
        label="Your response · Typed or transcribed"
        value={text}
        onChangeText={(v) => setText(v.slice(0, 4000))}
        multiline
      />
      <Button
        title="Reflect with Vedha"
        loading={busy}
        disabled={!text.trim()}
        onPress={reflect}
      />
      {error && <Txt style={{ color: c.error }}>{error}</Txt>}
      {feedback && (
        <Surface>
          <Txt kind="h2">Your reflection</Txt>
          <Txt>{feedback.reply}</Txt>
          {feedback.encouragement && <Txt>{feedback.encouragement}</Txt>}
          {feedback.naturalAlternative && (
            <Stack>
              <Txt kind="label">AN IMPROVED EXAMPLE</Txt>
              <Txt>{feedback.naturalAlternative}</Txt>
              <Listen text={feedback.naturalAlternative} />
            </Stack>
          )}
        </Surface>
      )}
      <Button
        title="Complete today’s challenge"
        disabled={!text.trim()}
        variant="secondary"
        onPress={async () => {
          await (await getRepository()).completeChallenge(localDay(), seconds);
          await useApp.getState().refresh();
          useApp
            .getState()
            .notify("You made time for your voice today. Challenge complete.");
          router.back();
        }}
      />
    </Screen>
  );
}
