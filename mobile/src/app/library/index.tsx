import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { ArrowUpRight } from "lucide-react-native";
import { Pressable, View } from "react-native";
import {
  Header,
  Pill,
  Row,
  Screen,
  Stack,
  Txt,
  photos,
} from "../../components/ui";
import { scenarios } from "../../constants/scenarios";
import { useTheme } from "../../constants/theme";
export default function Library() {
  const { kind = "roleplay" } = useLocalSearchParams<{ kind: string }>();
  const c = useTheme();
  const list = scenarios.filter((s) => s.kind === kind);
  return (
    <Screen>
      <Header
        title={
          kind === "office"
            ? "English for your workday."
            : kind === "interview"
              ? "Walk in with confidence."
              : "Real life. Real conversations."
        }
        subtitle={
          kind === "interview"
            ? "A thoughtful space to prepare, one answer at a time."
            : "Practice the moments that matter, before they happen."
        }
      />
      {list.map((s, i) => (
        <Pressable
          key={s.id}
          accessibilityRole="button"
          onPress={() =>
            router.push({ pathname: "/scenario/[id]", params: { id: s.id } })
          }
        >
          <Stack gap={12}>
            {(kind === "roleplay" || i === 0) && (
              <Image
                source={photos[s.image]}
                contentFit="cover"
                style={{ height: i === 0 ? 210 : 160, borderRadius: 16 }}
                accessibilityLabel={s.title}
              />
            )}
            <Row>
              <Stack gap={7} style={{ flex: 1 }}>
                <Txt kind="h2">{s.title}</Txt>
                <Txt kind="small">{s.objective}</Txt>
                <Pill>
                  {s.difficulty} · {s.minutes} min
                </Pill>
              </Stack>
              <ArrowUpRight size={20} color={c.primary} />
            </Row>
            <View
              style={{ height: 1, backgroundColor: c.border, marginTop: 12 }}
            />
          </Stack>
        </Pressable>
      ))}
    </Screen>
  );
}
