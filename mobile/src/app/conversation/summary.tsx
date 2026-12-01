import type { Conversation, Message, Summary } from "@vedha/shared";
import { router, useLocalSearchParams } from "expo-router";
import { Check } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  Button,
  Header,
  Listen,
  NavRow,
  Pill,
  Row,
  Screen,
  Stack,
  Surface,
  Txt,
} from "../../components/ui";
import { useTheme } from "../../constants/theme";
import { getRepository } from "../../database";
import { summarize } from "../../services/api";
import { exportFile } from "../../services/files";
import { useApp } from "../../store/app";
import { clockText } from "../../utils/metrics";
export default function SessionSummary() {
  const { id } = useLocalSearchParams<{ id: string }>(),
    c = useTheme();
  const [session, setSession] = useState<Conversation | null>(null),
    [messages, setMessages] = useState<Message[]>([]),
    [feedback, setFeedback] = useState<Summary | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const mistakes = useApp((s) => s.mistakes).filter(
    (m) => m.conversationId === id,
  );
  useEffect(() => {
    let alive = true;
    void (async () => {
      const db = await getRepository(),
        item = (await db.all<Conversation>("conversations")).find(
          (v) => v.id === id,
        );
      if (item && alive) {
        setSession(item);
        setFeedback(item.summary);
        setMessages(await db.messages(id));
      }
    })();
    return () => {
      alive = false;
    };
  }, [id]);
  async function analyze() {
    if (!session) return;
    setBusy(true);
    setError("");
    try {
      const result = await summarize(session.mode, session.topic, messages);
      const db = await getRepository();
      await db.saveConversation({ ...session, summary: result });
      for (const correction of result.corrections)
        await db.saveMistake(correction, id);
      setFeedback(result);
      setSession({ ...session, summary: result });
      await useApp.getState().refresh();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Feedback is unavailable. Your transcript is saved.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Header
        title="You showed up for yourself."
        subtitle={session?.topic ?? "Your conversation"}
      />
      <Surface style={{ backgroundColor: c.lavender, borderColor: c.lavender }}>
        <Txt kind="h2">One conversation closer.</Txt>
        <Txt>
          You made space to express your thoughts in English. That practice
          matters.
        </Txt>
        <Row style={{ justifyContent: "space-between" }}>
          <Stack>
            <Txt kind="label">ACTIVE SESSION TIME</Txt>
            <Txt kind="h2">{clockText(session?.duration ?? 0)}</Txt>
          </Stack>
          <Stack>
            <Txt kind="label">YOUR CONTRIBUTION</Txt>
            <Txt kind="h2">
              {messages.filter((m) => m.role === "user").length} turns
            </Txt>
          </Stack>
        </Row>
        <Txt kind="small">
          User speaking time is not measured in this session.
        </Txt>
      </Surface>
      {!feedback ? (
        <Surface>
          <Txt kind="h2">A little reflection goes a long way.</Txt>
          <Txt kind="small">
            Ask Vedha to review the saved transcript for helpful corrections,
            useful words, and your next step.
          </Txt>
          {error && <Txt style={{ color: c.error }}>{error}</Txt>}
          <Button
            title={error ? "Retry AI feedback" : "Get my session feedback"}
            loading={busy}
            disabled={!messages.some((m) => m.role === "user")}
            onPress={analyze}
          />
        </Surface>
      ) : (
        <Stack gap={24}>
          <Txt>{feedback.encouragement}</Txt>
          <Stack>
            <Txt kind="h2">Things to feel good about</Txt>
            {feedback.positives.map((v, i) => (
              <Row key={i}>
                <Check size={16} color={c.success} />
                <Txt style={{ flex: 1 }}>{v}</Txt>
              </Row>
            ))}
          </Stack>
          <Stack>
            <Txt kind="h2">Your next small step</Txt>
            {feedback.improvements.map((v, i) => (
              <Txt key={i}>• {v}</Txt>
            ))}
            <Surface>
              <Txt kind="h3">{feedback.nextLesson}</Txt>
              <Button
                title="Explore your lessons"
                variant="secondary"
                onPress={() => router.push("/(tabs)/learn")}
              />
            </Surface>
          </Stack>
          {feedback.vocabulary.length > 0 && (
            <Stack>
              <Txt kind="h2">Words from your conversation</Txt>
              {feedback.vocabulary.map((w) => (
                <Surface key={w.word}>
                  <Row>
                    <Txt kind="h3" style={{ flex: 1 }}>
                      {w.word}
                    </Txt>
                    <Listen text={w.word} />
                  </Row>
                  <Txt kind="telugu">{w.telugu}</Txt>
                  <Txt kind="small">{w.example}</Txt>
                  <Button
                    title={
                      useApp.getState().words.some((v) => v.word === w.word)
                        ? "Saved"
                        : "Save word"
                    }
                    variant="ghost"
                    onPress={async () => {
                      await (await getRepository()).saveWord(w);
                      await useApp.getState().refresh();
                    }}
                  />
                </Surface>
              ))}
            </Stack>
          )}
          {feedback.interview && (
            <Surface>
              <Txt kind="h2">Interview reflection</Txt>
              <Pill>AI-generated qualitative feedback</Pill>
              {Object.entries(feedback.interview).map(([k, v]) => (
                <Stack key={k}>
                  <Txt kind="label">
                    {k === "improvedAnswer"
                      ? "A STRONGER SAMPLE ANSWER"
                      : k.toUpperCase()}
                  </Txt>
                  <Txt>{v}</Txt>
                </Stack>
              ))}
            </Surface>
          )}
        </Stack>
      )}
      {mistakes.length > 0 && (
        <Stack>
          <Txt kind="h2">A few phrases to revisit</Txt>
          {mistakes.map((m) => (
            <NavRow
              key={m.id}
              title={m.correctedSentence}
              subtitle={m.mistakeCategory}
              onPress={() =>
                router.push({
                  pathname: "/correction/[id]",
                  params: { id: m.id },
                })
              }
            />
          ))}
        </Stack>
      )}
      <Stack>
        <Txt kind="h2">Your conversation, saved.</Txt>
        {messages.length ? (
          messages.map((m, i) => (
            <Stack key={m.id ?? i} gap={4}>
              <Txt kind="label">{m.role === "user" ? "YOU" : "VEDHA"}</Txt>
              <Txt>{m.text}</Txt>
            </Stack>
          ))
        ) : (
          <Txt kind="small">No messages were recorded in this session.</Txt>
        )}
        <Button
          title="Export transcript"
          variant="ghost"
          onPress={() =>
            exportFile(
              "super-vedha-conversation.txt",
              (session?.topic ?? "Conversation") +
                "\n\n" +
                messages
                  .map(
                    (m) =>
                      (m.role === "user" ? "You" : "Vedha") + ": " + m.text,
                  )
                  .join("\n\n"),
              "text/plain",
            )
          }
        />
      </Stack>
      <Button
        title="Review mistakes"
        variant="secondary"
        onPress={() => router.push("/mistakes")}
      />
      <Button
        title="Practice again"
        variant="secondary"
        onPress={() =>
          router.replace({
            pathname: "/conversation/session",
            params: {
              mode: session?.mode ?? "Free Talk",
              topic: session?.topic ?? "Free Talk",
            },
          })
        }
      />
      <Button title="Back to Home" onPress={() => router.replace("/(tabs)")} />
    </Screen>
  );
}
