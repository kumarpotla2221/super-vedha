import type { Translation } from "@vedha/shared";
import { router } from "expo-router";
import { useState } from "react";
import { RecordingControls } from "../../components/RecordingControls";
import {
  Button,
  Field,
  Header,
  Listen,
  Pill,
  Row,
  Screen,
  Stack,
  Surface,
  Txt,
} from "../../components/ui";
import { useTheme } from "../../constants/theme";
import { getRepository } from "../../database";
import { usePracticeTimer } from "../../hooks/usePracticeTimer";
import { useRecorder } from "../../hooks/useRecorder";
import { translate } from "../../services/api";
import { useApp } from "../../store/app";
export default function Translator() {
  const c = useTheme(),
    recorder = useRecorder();
  const [text, setText] = useState(""),
    [result, setResult] = useState<Translation | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  usePracticeTimer(recorder.recording || busy);
  async function learn() {
    if (!text.trim()) return;
    setBusy(true);
    setError("");
    try {
      const translated = await translate(text);
      setResult(translated);
      const db = await getRepository(),
        session = await db.createConversation(
          "Telugu to English",
          "Telugu to English",
        );
      await db.saveMessage(session.id, { role: "user", text });
      await db.saveMessage(session.id, {
        role: "model",
        text:
          translated.natural +
          "\n\nSimple: " +
          translated.simple +
          (translated.professional
            ? "\n\nProfessional: " + translated.professional
            : "") +
          "\n\n" +
          translated.teluguExplanation,
      });
      await db.saveConversation({
        ...session,
        endedAt: new Date().toISOString(),
      });
      await useApp.getState().refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Translation is unavailable.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Header
        title="Your thoughts, in English."
        subtitle="Start in Telugu. Find a natural way to say it."
      />
      <Pill>తెలుగు → English</Pill>
      <Field
        label="What would you like to say?"
        value={text}
        onChangeText={(v) => setText(v.slice(0, 4000))}
        placeholder="తెలుగులో రాయండి లేదా మాట్లాడండి…"
        multiline
      />
      <RecordingControls recorder={recorder} onTranscript={setText} />
      <Button
        title="Help me say it naturally"
        loading={busy}
        disabled={!text.trim()}
        onPress={learn}
      />
      {error && (
        <Surface>
          <Txt style={{ color: c.error }}>{error}</Txt>
          <Button
            title="Retry translation"
            variant="secondary"
            onPress={learn}
          />
        </Surface>
      )}
      {result && (
        <Stack gap={24}>
          {[
            { title: "NATURAL ENGLISH", text: result.natural },
            { title: "KEEP IT SIMPLE", text: result.simple },
            { title: "AT WORK", text: result.professional },
          ]
            .filter((v) => v.text)
            .map((v) => (
              <Surface key={v.title}>
                <Txt kind="label">{v.title}</Txt>
                <Row>
                  <Txt kind="h2" style={{ flex: 1 }}>
                    {v.text}
                  </Txt>
                  <Listen text={v.text} />
                </Row>
              </Surface>
            ))}
          <Stack>
            <Txt kind="h2">అర్థం చేసుకుందాం</Txt>
            <Txt kind="telugu">{result.teluguExplanation}</Txt>
          </Stack>
          {result.related.length > 0 && (
            <Stack>
              <Txt kind="h3">Related ways to express it</Txt>
              {result.related.map((v) => (
                <Row key={v}>
                  <Txt style={{ flex: 1 }}>{v}</Txt>
                  <Listen text={v} />
                </Row>
              ))}
            </Stack>
          )}
          <Button
            title="Practice saying it"
            onPress={() =>
              router.push({
                pathname: "/pronunciation",
                params: { target: result.natural },
              })
            }
          />
        </Stack>
      )}
    </Screen>
  );
}
