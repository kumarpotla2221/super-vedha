import { View } from "react-native";
import { Choice, Stack, Txt } from "./ui";
export function Option({
  title,
  values,
  selected,
  onChange,
}: {
  title: string;
  values: readonly string[];
  selected: string;
  onChange: (value: string) => void;
}) {
  return (
    <Stack gap={8}>
      <Txt kind="h3">{title}</Txt>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {values.map((v) => (
          <View
            key={v}
            style={{ minWidth: values.length < 4 ? 90 : 68, flexGrow: 1 }}
          >
            <Choice
              label={v}
              selected={selected === v}
              onPress={() => onChange(v)}
            />
          </View>
        ))}
      </View>
    </Stack>
  );
}
