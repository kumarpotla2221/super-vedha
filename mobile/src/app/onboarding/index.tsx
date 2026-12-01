import { levels, type Preferences } from "@vedha/shared";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Option } from "../../components/Option";
import {
  Button,
  Choice,
  Field,
  Mark,
  portrait,
  Row,
  Screen,
  Stack,
  Txt,
} from "../../components/ui";
import { learningGoals, levelDescriptions } from "../../constants/content";
import { useTheme } from "../../constants/theme";
import { useApp } from "../../store/app";
export default function Onboarding() {
  const c = useTheme();
  const saved = useApp((s) => s.preferences),
    save = useApp((s) => s.setPreferences);
  const [p, setP] = useState(saved),
    [step, setStep] = useState(0),
    [busy, setBusy] = useState(false);
  const update = (patch: Partial<Preferences>) => setP({ ...p, ...patch });
  async function next() {
    if (step < 3) {
      setStep(step + 1);
      return;
    }
    setBusy(true);
    try {
      await save({ ...p, name: p.name.trim() || "Learner", onboarded: true });
      router.replace("/(tabs)");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen>
      <Row style={{ justifyContent: "space-between" }}>
        <Mark />
        <Txt kind="label">SUPER VEDHA</Txt>
        <Txt kind="small">{step + 1} / 4</Txt>
      </Row>
      {step === 0 ? (
        <Stack gap={24}>
          <Image
            source={portrait}
            contentFit="cover"
            contentPosition="center"
            style={{ height: 350, borderRadius: 24 }}
          />
          <Txt kind="display">Meet your personal English teacher.</Txt>
          <Txt>
            Practice real conversations, improve your English and build
            confidence every day.
          </Txt>
          <Txt kind="small">Vedha is your AI tutor. No account needed.</Txt>
        </Stack>
      ) : step === 1 ? (
        <Stack gap={20}>
          <Txt kind="display">Start where you are.</Txt>
          <Txt kind="small">
            Your lessons will grow with you. You can change this anytime.
          </Txt>
          <Field
            label="What should Vedha call you?"
            value={p.name === "Learner" ? "" : p.name}
            onChangeText={(name) => update({ name: name.slice(0, 50) })}
            placeholder="Your first name"
          />
          {levels.map((level, i) => (
            <Choice
              key={level}
              label={level}
              description={levelDescriptions[i]}
              selected={p.level === level}
              onPress={() => update({ level })}
            />
          ))}
        </Stack>
      ) : step === 2 ? (
        <Stack gap={12}>
          <Txt kind="display">What would you like to achieve?</Txt>
          <Txt kind="small">Choose the things that matter to you.</Txt>
          {learningGoals.map((goal) => (
            <Choice
              key={goal}
              label={goal}
              selected={p.goals.includes(goal)}
              onPress={() =>
                update({
                  goals: p.goals.includes(goal)
                    ? p.goals.filter((g) => g !== goal)
                    : [...p.goals, goal],
                })
              }
            />
          ))}
        </Stack>
      ) : (
        <Stack gap={20}>
          <Txt kind="display">Make Vedha your own.</Txt>
          <Option
            title="Daily practice"
            values={["10", "15", "20", "30"]}
            selected={String(p.dailyMinutes)}
            onChange={(v) =>
              update({ dailyMinutes: Number(v) as Preferences["dailyMinutes"] })
            }
          />
          <Option
            title="Explanation language"
            values={["English", "Telugu", "Both"]}
            selected={p.language}
            onChange={(v) => update({ language: v as Preferences["language"] })}
          />
          <Option
            title="Speaking pace"
            values={["Slow", "Normal", "Fast"]}
            selected={p.speed}
            onChange={(v) => update({ speed: v as Preferences["speed"] })}
          />
          <Option
            title="Live AI voice"
            values={["Kore", "Aoede", "Leda", "Zephyr"]}
            selected={p.voice}
            onChange={(v) => update({ voice: v as Preferences["voice"] })}
          />
          <Option
            title="Corrections"
            values={["Immediate", "After session"]}
            selected={p.corrections}
            onChange={(v) =>
              update({ corrections: v as Preferences["corrections"] })
            }
          />
          <Txt kind="small">
            Cloud AI needs an internet connection and a paired backend. Lessons
            and revision are stored on this device. Device speech playback uses
            an installed English voice.
          </Txt>
        </Stack>
      )}
      <Stack gap={4}>
        <Button
          title={
            step === 0
              ? "Get Started"
              : step === 3
                ? "Begin my journey"
                : "Continue"
          }
          onPress={next}
          loading={busy}
          disabled={step === 2 && !p.goals.length}
        />
        {step > 0 && (
          <Button
            title="Back"
            variant="ghost"
            onPress={() => setStep(step - 1)}
          />
        )}
      </Stack>
      <Row style={{ justifyContent: "center", gap: 6 }}>
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={{
              height: 4,
              width: i === step ? 24 : 8,
              borderRadius: 2,
              backgroundColor: i === step ? c.primary : c.border,
            }}
          />
        ))}
      </Row>
    </Screen>
  );
}
