import { modes, type Conversation } from "@vedha/shared";
import { router } from "expo-router";
import { Mic } from "lucide-react-native";
import { useState } from "react";
import { Option } from "../../components/Option";
import {
  Button,
  Choice,
  Field,
  Portrait,
  Row,
  Screen,
  Stack,
  Txt,
} from "../../components/ui";
import { useTheme } from "../../constants/theme";
import {
  canUseLiveVoice,
  liveVoiceUnavailableMessage,
} from "../../services/liveAvailability";
const descriptions = [
  "Follow your curiosity. Vedha will keep the conversation going.",
  "A gentle lesson matched to your level.",
  "Meetings, colleagues, clients, and everything in between.",
  "Realistic questions, one at a time.",
  "Step into an everyday situation.",
  "Make a grammar pattern part of your conversation.",
  "Start with Telugu. Find your natural English.",
];
export default function Speak() {
  const c = useTheme();
  const liveAvailable = canUseLiveVoice();
  const [mode, setMode] = useState<Conversation["mode"]>("Free Talk"),
    [duration, setDuration] = useState("10 min"),
    [topic, setTopic] = useState(""),
    [interaction, setInteraction] = useState(
      liveAvailable ? "Live voice" : "Voice & text",
    );
  return (
    <Screen>
      <Row>
        <Portrait size={64} />
        <Stack gap={3} style={{ flex: 1 }}>
          <Txt kind="label">YOUR CONVERSATION SPACE</Txt>
          <Txt kind="h2">A little courage.{"\n"}A lot of possibility.</Txt>
        </Stack>
      </Row>
      <Txt kind="small">
        Choose how you’d like to practice. Vedha will take it from there.
      </Txt>
      <Stack gap={10}>
        {modes.map((m, i) => (
          <Choice
            key={m}
            label={m}
            description={descriptions[i]}
            selected={mode === m}
            onPress={() => setMode(m)}
          />
        ))}
      </Stack>
      <Field
        label="Anything you’d like to talk about?"
        value={topic}
        onChangeText={(v) => setTopic(v.slice(0, 200))}
        placeholder="Your day, a work project, a favorite film…"
      />
      <Option
        title="Make time for yourself"
        values={["5 min", "10 min", "15 min", "No limit"]}
        selected={duration}
        onChange={setDuration}
      />
      <Option
        title="How would you like to practice?"
        values={
          liveAvailable ? ["Live voice", "Voice & text"] : ["Voice & text"]
        }
        selected={interaction}
        onChange={setInteraction}
      />
      {!liveAvailable && <Txt kind="small">{liveVoiceUnavailableMessage}</Txt>}
      <Button
        title="Let’s start talking"
        icon={<Mic size={18} color={c.onPrimary} />}
        onPress={() =>
          router.push({
            pathname: "/conversation/session",
            params: {
              mode,
              topic: topic.trim() || mode,
              duration:
                duration === "No limit" ? "0" : String(parseInt(duration) * 60),
              live: liveAvailable && interaction === "Live voice" ? "1" : "0",
            },
          })
        }
      />
      <Txt kind="small">
        AI conversations need internet, a paired backend, and available Gemini
        quota. Your audio or text is sent to Google when you start Live voice or
        submit an answer. Recorded voice lets you review before sending.
      </Txt>
    </Screen>
  );
}
