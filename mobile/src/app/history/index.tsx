import { router, useFocusEffect } from "expo-router";
import { Trash2 } from "lucide-react-native";
import React from "react";
import {
  Button,
  Empty,
  Header,
  IconButton,
  Pill,
  Row,
  Screen,
  Stack,
  Surface,
  Txt,
} from "../../components/ui";
import { useTheme } from "../../constants/theme";
import { getRepository } from "../../database";
import { confirmAction } from "../../services/files";
import { useApp } from "../../store/app";
import { clockText } from "../../utils/metrics";
export default function History() {
  const s = useApp(),
    c = useTheme();
  useFocusEffect(
    React.useCallback(() => {
      void useApp.getState().refresh();
    }, []),
  );
  return (
    <Screen>
      <Header
        title="Conversations worth keeping."
        subtitle="Your words. Your progress. All on this device."
      />
      {!s.conversations.length && (
        <Empty
          title="Your first conversation is waiting."
          body="Practice with Vedha and your transcript will be saved here."
          action="Start speaking"
          onPress={() => router.push("/(tabs)/speak")}
        />
      )}{" "}
      {s.conversations.map((item) => (
        <Surface key={item.id}>
          <Row>
            <Stack style={{ flex: 1 }} gap={4}>
              <Txt kind="h3">{item.topic}</Txt>
              <Txt kind="small">
                {new Date(item.startedAt).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}{" "}
                · {clockText(item.duration)}
              </Txt>
            </Stack>
            <IconButton
              label={"Delete " + item.topic}
              onPress={() =>
                confirmAction(
                  "Delete this conversation?",
                  "The transcript and its AI summary will be removed. Saved words and mistakes stay in your notebook.",
                  async () => {
                    await (await getRepository()).deleteConversation(item.id);
                    await s.refresh();
                  },
                )
              }
            >
              <Trash2 size={18} color={c.error} />
            </IconButton>
          </Row>
          <Row style={{ flexWrap: "wrap" }}>
            <Pill>{item.mode}</Pill>
            <Pill>
              {s.mistakes.filter((m) => m.conversationId === item.id).length}{" "}
              corrections
            </Pill>
            {!item.endedAt && <Pill>Unfinished</Pill>}
          </Row>
          <Button
            title={
              item.endedAt
                ? "Open transcript & feedback"
                : "Resume conversation"
            }
            variant="secondary"
            onPress={() =>
              router.push({
                pathname: item.endedAt
                  ? "/conversation/summary"
                  : "/conversation/session",
                params: { id: item.id },
              })
            }
          />
          <Button
            title="Continue this topic"
            variant="ghost"
            onPress={() =>
              router.push({
                pathname: "/conversation/session",
                params: { mode: item.mode, topic: item.topic },
              })
            }
          />
        </Surface>
      ))}
    </Screen>
  );
}
