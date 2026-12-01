import { personalLessonSchema } from "@vedha/shared";
import { router } from "expo-router";
import { useState } from "react";
import {
  Button,
  Field,
  Header,
  Pill,
  Screen,
  Surface,
  Txt,
} from "../../components/ui";
import { useTheme } from "../../constants/theme";
import { getRepository } from "../../database";
import { uid } from "../../database/core";
import { context, request } from "../../services/api";
import { useApp } from "../../store/app";
export default function PersonalizedLesson() {
  const p = useApp((s) => s.preferences),
    c = useTheme();
  const [topic, setTopic] = useState(p.goals[0] ?? "Everyday English"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function generate() {
    setBusy(true);
    setError("");
    try {
      const result = personalLessonSchema.parse(
        await request("lesson", context("Guided Learning", topic)),
      );
      const lesson = {
        ...result,
        id: "personal-" + uid(),
        chapter:
          p.level === "Advanced" ? 5 : p.level === "Intermediate" ? 3 : 1,
      };
      await (await getRepository()).saveLesson(lesson);
      await useApp.getState().refresh();
      router.replace({ pathname: "/lessons/[id]", params: { id: lesson.id } });
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Vedha could not prepare this lesson. Please retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Header
        title="A lesson that meets you where you are."
        subtitle="Vedha uses your level, goals, and saved mistakes to prepare a focused exercise."
      />
      <Pill>PERSONALIZED BY YOUR AI TEACHER</Pill>
      <Field
        label="What would you like to practice?"
        value={topic}
        onChangeText={(v) => setTopic(v.slice(0, 200))}
        placeholder="Requesting leave, past tense, explaining my project…"
      />
      <Surface>
        <Txt kind="h3">A little context, a better lesson.</Txt>
        <Txt kind="small">
          {p.level} · {p.language} explanations · {p.dailyMinutes} minutes a day
        </Txt>
        <Txt kind="small">
          Your lesson is saved on this device for offline practice. AI
          generation needs your paired backend and available quota.
        </Txt>
      </Surface>
      <Button
        title="Create my lesson"
        loading={busy}
        disabled={!topic.trim()}
        onPress={generate}
      />
      {error && <Txt style={{ color: c.error }}>{error}</Txt>}
      <Button
        title="Explore offline lessons"
        variant="secondary"
        onPress={() => router.push("/(tabs)/learn")}
      />
    </Screen>
  );
}
