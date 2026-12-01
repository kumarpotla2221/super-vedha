import { router } from "expo-router";
import {
  History,
  Languages,
  NotebookPen,
  Plug,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react-native";
import { View } from "react-native";
import {
  Header,
  Mark,
  NavRow,
  Pill,
  Row,
  Screen,
  Stack,
  Surface,
  Txt,
} from "../../components/ui";
import { useTheme } from "../../constants/theme";
import { useApp } from "../../store/app";
export default function Profile() {
  const c = useTheme(),
    p = useApp((s) => s.preferences);
  return (
    <Screen>
      <Header
        title="Made for you."
        subtitle="A learning space that feels like your own."
        back={false}
      />
      <Row>
        <View
          style={{
            width: 76,
            height: 76,
            borderRadius: 38,
            backgroundColor: c.lavender,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Txt kind="h1" style={{ color: c.primary }}>
            {p.name.slice(0, 1).toUpperCase()}
          </Txt>
        </View>
        <Stack gap={6}>
          <Txt kind="h2">{p.name}</Txt>
          <Pill>{p.level}</Pill>
        </Stack>
      </Row>
      <Surface>
        <Txt kind="label">YOUR REASONS TO KEEP GOING</Txt>
        {p.goals.map((g) => (
          <Txt key={g}>{g}</Txt>
        ))}
        <Txt kind="small">
          {p.dailyMinutes} minutes a day · {p.language} explanations
        </Txt>
      </Surface>
      <Stack gap={8}>
        {[
          {
            title: "Personal & teacher preferences",
            subtitle: "Your level, voice, pace, and daily goal",
            path: "/settings",
            icon: SlidersHorizontal,
          },
          {
            title: "Connection settings",
            subtitle: "Pair your personal AI backend",
            path: "/settings/connection",
            icon: Plug,
          },
          {
            title: "My mistakes notebook",
            subtitle: "A kinder way to get better",
            path: "/mistakes",
            icon: NotebookPen,
          },
          {
            title: "Conversation history",
            subtitle: "Revisit your conversations",
            path: "/history",
            icon: History,
          },
          {
            title: "Data & privacy",
            subtitle: "Backup, restore, export, and clear data",
            path: "/settings/data",
            icon: ShieldCheck,
          },
          {
            title: "Telugu → English",
            subtitle: "Understand it. Say it naturally.",
            path: "/translator",
            icon: Languages,
          },
        ].map((item) => (
          <NavRow
            key={item.title}
            title={item.title}
            subtitle={item.subtitle}
            icon={<item.icon size={20} color={c.primary} />}
            onPress={() => router.push(item.path as never)}
          />
        ))}
      </Stack>
      <Stack gap={8} style={{ alignItems: "center", paddingTop: 16 }}>
        <Mark />
        <Txt kind="h3">Super Vedha</Txt>
        <Txt kind="small">Speak Better. Grow Confident.</Txt>
        <Txt kind="small">Version 1.0.0 · Your personal learning companion</Txt>
      </Stack>
    </Screen>
  );
}
