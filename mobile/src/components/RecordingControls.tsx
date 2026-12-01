import { Mic, Square } from "lucide-react-native";
import { useTheme } from "../constants/theme";
import type { useRecorder } from "../hooks/useRecorder";
import { Button, Row, Stack, Txt, Waveform } from "./ui";
export function RecordingControls({
  recorder,
  onTranscript,
}: {
  recorder: ReturnType<typeof useRecorder>;
  onTranscript: (text: string) => void;
}) {
  const c = useTheme();
  return (
    <Stack>
      <Waveform levels={recorder.recording ? recorder.levels : []} />
      <Button
        title={
          recorder.recording
            ? "Stop recording · " + Math.floor(recorder.duration) + "s"
            : "Record my voice"
        }
        icon={
          recorder.recording ? (
            <Square size={18} color={c.onPrimary} />
          ) : (
            <Mic size={18} color={c.onPrimary} />
          )
        }
        onPress={recorder.toggle}
      />
      {recorder.uri && !recorder.recording && (
        <Row style={{ flexWrap: "wrap" }}>
          <Button
            title="Play my recording"
            variant="secondary"
            onPress={recorder.play}
          />
          <Button
            title="Get transcript"
            variant="secondary"
            loading={recorder.busy}
            onPress={async () => {
              const text = await recorder.recognize();
              onTranscript(text || "");
            }}
          />
        </Row>
      )}
      <Txt kind="small">
        Clips stay on this device until you tap Get transcript. Audio is then
        sent to Google through your backend. Maximum recording: 60 seconds.
      </Txt>
    </Stack>
  );
}
