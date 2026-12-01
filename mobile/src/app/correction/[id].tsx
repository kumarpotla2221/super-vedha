import { router, useLocalSearchParams } from "expo-router";
import {
  Button,
  Empty,
  Header,
  Listen,
  Pill,
  Screen,
  Stack,
  Surface,
  Txt,
} from "../../components/ui";
import { useTheme } from "../../constants/theme";
import { getRepository } from "../../database";
import { useApp } from "../../store/app";
export default function Correction() {
  const { id } = useLocalSearchParams<{ id: string }>(),
    s = useApp(),
    c = useTheme();
  const m = s.mistakes.find((item) => item.id === id);
  if (!m)
    return (
      <Screen>
        <Header title="Correction unavailable" />
        <Empty
          title="Your notebook is ready."
          body="Open a saved correction from your mistakes notebook."
          action="Open notebook"
          onPress={() => router.replace("/mistakes")}
        />
      </Screen>
    );
  const original = m.originalSentence.split(/\s+/);
  return (
    <Screen>
      <Header title="A little clearer. A little more natural." />
      <Pill>
        {m.mistakeCategory || "Sentence practice"} · {m.status}
      </Pill>
      <Stack>
        <Txt kind="label">YOU SAID</Txt>
        <Txt style={{ textDecorationLine: "line-through", color: c.muted }}>
          {m.originalSentence}
        </Txt>
      </Stack>
      <Surface>
        <Txt kind="label">TRY SAYING</Txt>
        <Txt kind="h2">
          {m.correctedSentence.split(/\s+/).map((w, i) => (
            <Txt
              key={i}
              kind="h2"
              style={{ color: original.includes(w) ? c.text : c.success }}
            >
              {w}{" "}
            </Txt>
          ))}
        </Txt>
        <Listen text={m.correctedSentence} />
      </Surface>
      {m.naturalAlternative && (
        <Stack>
          <Txt kind="label">A NATURAL ALTERNATIVE</Txt>
          <Txt kind="h2">{m.naturalAlternative}</Txt>
          <Listen text={m.naturalAlternative} />
        </Stack>
      )}
      <Stack>
        <Txt kind="h2">Why this works</Txt>
        <Txt>{m.englishExplanation}</Txt>
        {m.teluguExplanation && <Txt kind="telugu">{m.teluguExplanation}</Txt>}
      </Stack>
      <Button
        title="Practice saying it"
        onPress={() =>
          router.push({
            pathname: "/pronunciation",
            params: { target: m.correctedSentence },
          })
        }
      />
      <Button
        title="I understand this"
        variant="secondary"
        onPress={async () => {
          await (await getRepository()).reviewMistake(m, "Reviewed");
          await s.refresh();
          s.notify("Marked as reviewed. Keep using it in conversation.");
        }}
      />
      <Button
        title="Mark as mastered"
        variant="ghost"
        onPress={async () => {
          await (await getRepository()).reviewMistake(m, "Mastered");
          await s.refresh();
          s.notify("Marked as mastered. That’s progress.");
        }}
      />
    </Screen>
  );
}
