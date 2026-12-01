import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import {
  Button,
  Empty,
  Header,
  Listen,
  photos,
  Pill,
  Row,
  Screen,
  Stack,
  Surface,
  Txt,
} from "../../components/ui";
import { scenarios } from "../../constants/scenarios";
export default function ScenarioDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = scenarios.find((v) => v.id === id);
  if (!s)
    return (
      <Screen>
        <Header title="Scenario unavailable" />
        <Empty
          title="Choose another conversation"
          body="This scenario is not in your lesson library."
          action="Explore scenarios"
          onPress={() => router.replace("/library")}
        />
      </Screen>
    );
  return (
    <Screen>
      <Header title={s.title} />
      <Image
        source={photos[s.image]}
        contentFit="cover"
        style={{ height: 220, borderRadius: 20 }}
        accessibilityLabel={s.title}
      />
      <Pill>
        {s.difficulty} · {s.minutes} min
      </Pill>
      <Stack>
        <Txt kind="h2">Your conversation goal</Txt>
        <Txt>{s.objective}</Txt>
        <Txt kind="small">Useful vocabulary: {s.vocabulary.join(" · ")}</Txt>
      </Stack>
      <Surface>
        <Txt kind="label">WORDS TO GET YOU STARTED</Txt>
        {s.phrases.map((p) => (
          <Row key={p}>
            <Txt style={{ flex: 1 }}>{p}</Txt>
            <Listen text={p} />
          </Row>
        ))}
      </Surface>
      <Stack>
        <Txt kind="h2">A sample exchange</Txt>
        <Txt kind="small">A written example to prepare you for practice.</Txt>
        <Txt>Partner: “{s.sample[0]}”</Txt>
        <Txt>You: “{s.sample[1]}”</Txt>
      </Stack>
      <Button
        title={
          s.kind === "interview" ? "Start mock interview" : "Start role-play"
        }
        onPress={() =>
          router.push({
            pathname: "/conversation/session",
            params: {
              mode:
                s.kind === "office"
                  ? "Office Practice"
                  : s.kind === "interview"
                    ? "Interview Practice"
                    : "Real-Life Role-Play",
              topic: s.title,
              instruction: s.task,
              duration: String(s.minutes * 60),
            },
          })
        }
      />
      {s.kind === "interview" && (
        <Txt kind="small">
          Vedha’s assessments are AI-generated qualitative feedback, not
          certified interview scores.
        </Txt>
      )}
    </Screen>
  );
}
