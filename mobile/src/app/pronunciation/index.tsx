import { useLocalSearchParams } from "expo-router";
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
import { getRepository } from "../../database";
import { usePracticeTimer } from "../../hooks/usePracticeTimer";
import { useRecorder } from "../../hooks/useRecorder";
import { useApp } from "../../store/app";
import { compareTranscript } from "../../utils/metrics";
export default function Pronunciation() {
  const params = useLocalSearchParams<{ target?: string }>();
  const [target, setTarget] = useState(
      params.target ?? "Could you clarify the requirements?",
    ),
    [transcript, setTranscript] = useState(""),
    [feedback, setFeedback] = useState("");
  const recorder = useRecorder();
  usePracticeTimer(recorder.recording);
  async function compare() {
    const result = compareTranscript(target, transcript);
    setFeedback(result);
    await (await getRepository()).savePronunciation(target, transcript, result);
    await useApp.getState().refresh();
  }
  return (
    <Screen>
      <Header
        title="Let your words find their rhythm."
        subtitle="Listen closely. Try it yourself. A little clearer each time."
      />
      <Field
        label="Your practice word or sentence"
        value={target}
        onChangeText={(v) => {
          setTarget(v.slice(0, 500));
          setFeedback("");
        }}
      />
      <Surface>
        <Txt kind="label">LISTEN FIRST</Txt>
        <Txt kind="h2">{target}</Txt>
        <Row>
          <Stack gap={4}>
            <Listen text={target} />
            <Txt kind="small">Normal</Txt>
          </Stack>
          <Stack gap={4}>
            <Listen text={target} slow />
            <Txt kind="small">Slow</Txt>
          </Stack>
        </Row>
      </Surface>
      <RecordingControls
        recorder={recorder}
        onTranscript={(v) => {
          setTranscript(v);
          setFeedback("");
        }}
      />
      <Field
        label="Recognized speech · You can correct transcription errors"
        value={transcript}
        onChangeText={(v) => {
          setTranscript(v.slice(0, 2000));
          setFeedback("");
        }}
        placeholder="Your transcript appears here after recognition…"
        multiline
      />
      <Button
        title="Compare with the reference"
        disabled={!transcript.trim() || !target.trim()}
        onPress={compare}
      />
      {feedback && (
        <Surface>
          <Pill>Qualitative transcript comparison</Pill>
          <Txt>{feedback}</Txt>
          <Button
            title="Try again"
            variant="secondary"
            onPress={() => {
              setTranscript("");
              setFeedback("");
            }}
          />
        </Surface>
      )}
      <Txt kind="small">
        This checks recognized words, not individual speech sounds. It does not
        calculate pronunciation accuracy. You can listen and practice offline;
        cloud transcription needs a paired backend and quota.
      </Txt>
    </Screen>
  );
}
