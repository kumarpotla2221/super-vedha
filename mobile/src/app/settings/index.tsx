import { levels, type Preferences } from "@vedha/shared";
import { router } from "expo-router";
import { useState } from "react";
import { Option } from "../../components/Option";
import {
  Button,
  Choice,
  Field,
  Header,
  NavRow,
  Screen,
  Stack,
  Txt,
} from "../../components/ui";
import { learningGoals } from "../../constants/content";
import { speak, stopSpeaking } from "../../services/speech";
import { setReminder } from "../../services/reminders";
import { useApp } from "../../store/app";
export default function Settings() {
  const s = useApp();
  const [p, setP] = useState(s.preferences),
    [busy, setBusy] = useState(false),
    [previewing, setPreviewing] = useState(false);
  const voiceNames = {
    Kore: "Clear",
    Aoede: "Warm",
    Leda: "Gentle",
    Zephyr: "Bright",
  } as const;
  const update = (patch: Partial<Preferences>) => setP({ ...p, ...patch });
  async function save() {
    setBusy(true);
    try {
      if (p.reminder !== s.preferences.reminder) await setReminder(p.reminder);
      await stopSpeaking();
      await s.setPreferences({ ...p, name: p.name.trim() || "Learner" });
      s.notify("Your preferences are saved.");
      router.back();
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Header title="Your pace. Your preferences." />
      <Stack gap={20}>
        <Txt kind="label">A LITTLE ABOUT YOU</Txt>
        <Field
          label="Display name"
          value={p.name}
          onChangeText={(v) => update({ name: v.slice(0, 50) })}
        />
        <Option
          title="English level"
          values={levels}
          selected={p.level}
          onChange={(v) => update({ level: v as Preferences["level"] })}
        />
        <Option
          title="Daily practice · Minutes"
          values={["10", "15", "20", "30"]}
          selected={String(p.dailyMinutes)}
          onChange={(v) =>
            update({ dailyMinutes: Number(v) as Preferences["dailyMinutes"] })
          }
        />
        <Txt kind="h3">Your learning goals</Txt>
        {learningGoals.map((g) => (
          <Choice
            key={g}
            label={g}
            selected={p.goals.includes(g)}
            onPress={() =>
              update({
                goals: p.goals.includes(g)
                  ? p.goals.filter((v) => v !== g)
                  : [...p.goals, g],
              })
            }
          />
        ))}
      </Stack>
      <Stack gap={20}>
        <Txt kind="label">YOUR AI TEACHER</Txt>
        <Option
          title="Explanation language"
          values={["English", "Telugu", "Both"]}
          selected={p.language}
          onChange={(v) => update({ language: v as Preferences["language"] })}
        />
        <Option
          title="Voice output"
          values={["Vedha natural voice", "Device voice"]}
          selected={
            p.voiceOutput === "Device" ? "Device voice" : "Vedha natural voice"
          }
          onChange={(value) =>
            update({
              voiceOutput: value === "Device voice" ? "Device" : "Natural",
            })
          }
        />
        {p.voiceOutput !== "Device" && (
          <Option
            title="Female voice"
            values={Object.values(voiceNames)}
            selected={voiceNames[p.voice]}
            onChange={(v) =>
              update({
                voice: (Object.keys(voiceNames) as Preferences["voice"][]).find(
                  (key) => voiceNames[key] === v,
                )!,
              })
            }
          />
        )}
        <Button
          title={
            p.voiceOutput === "Device"
              ? "Preview device voice"
              : "Preview Vedha's voice"
          }
          variant="secondary"
          loading={previewing}
          onPress={async () => {
            setPreviewing(true);
            try {
              await speak(
                "Hi, I am Vedha. We will practice together, one short sentence at a time.",
                false,
                undefined,
                { voice: p.voice, speed: p.speed, voiceOutput: p.voiceOutput },
              );
            } finally {
              setPreviewing(false);
            }
          }}
        />
        <Option
          title="Speaking pace"
          values={["Slow", "Normal", "Fast"]}
          selected={p.speed}
          onChange={(v) => update({ speed: v as Preferences["speed"] })}
        />
        <Txt kind="small">
          {p.voiceOutput === "Device"
            ? "Device voice reads replies using an English voice on your phone or browser. It does not use cloud speech quota, and the voice may be male or female."
            : "Vedha uses a clear female voice with natural phrasing. Natural voice needs your backend; its fallback uses an available female device voice. Live pace follows the teacher instruction."}
        </Txt>
        <Option
          title="Corrections"
          values={["Immediate", "After session"]}
          selected={p.corrections}
          onChange={(v) =>
            update({ corrections: v as Preferences["corrections"] })
          }
        />
        <Option
          title="Conversation difficulty"
          values={["Adaptive", "Gentle", "Challenging"]}
          selected={p.difficulty}
          onChange={(v) =>
            update({ difficulty: v as Preferences["difficulty"] })
          }
        />
      </Stack>
      <Stack gap={16}>
        <Txt kind="label">FEEL AT HOME</Txt>
        <Option
          title="Appearance"
          values={["System", "Light", "Dark"]}
          selected={p.theme}
          onChange={(v) => update({ theme: v as Preferences["theme"] })}
        />
        <Choice
          label="Daily practice reminder"
          description="A gentle reminder at 7:00 p.m. in your device’s local time."
          selected={p.reminder}
          onPress={() => update({ reminder: !p.reminder })}
        />
        <Choice
          label="Haptic feedback"
          description="A small tap when you make a selection."
          selected={p.haptics}
          onPress={() => update({ haptics: !p.haptics })}
        />
        <Choice
          label="Spoken text replies"
          description="Read Vedha’s short replies aloud using your selected voice output."
          selected={p.sound}
          onPress={() => update({ sound: !p.sound })}
        />
      </Stack>
      <Button
        title="Save my preferences"
        loading={busy}
        disabled={!p.goals.length}
        onPress={save}
      />
      <NavRow
        title="Connection settings"
        onPress={() => router.push("/settings/connection")}
      />
      <NavRow
        title="Data & privacy"
        onPress={() => router.push("/settings/data")}
      />
    </Screen>
  );
}
