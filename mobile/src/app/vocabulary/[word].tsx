import { router, useLocalSearchParams } from "expo-router";
import {
  Button,
  Empty,
  Header,
  Listen,
  Row,
  Screen,
  Stack,
  Surface,
  Txt,
} from "../../components/ui";
import { wordBank } from "../../constants/content";
import { getRepository } from "../../database";
import { useApp } from "../../store/app";
export default function WordDetail() {
  const { word } = useLocalSearchParams<{ word: string }>(),
    s = useApp();
  const saved = s.words.find(
      (w) => w.word.toLowerCase() === word?.toLowerCase(),
    ),
    item =
      saved ??
      wordBank.find((w) => w.word.toLowerCase() === word?.toLowerCase());
  if (!item)
    return (
      <Screen>
        <Header title="Word unavailable" />
        <Empty
          title="Let’s discover a word."
          body="Open your vocabulary collection."
          action="Open vocabulary"
          onPress={() => router.replace("/vocabulary")}
        />
      </Screen>
    );
  return (
    <Screen>
      <Header title={item.word} subtitle="One more way to say what you mean." />
      <Row>
        <Txt kind="display" style={{ flex: 1 }}>
          {item.word.toLowerCase()}
        </Txt>
        <Listen text={item.word} />
      </Row>
      <Txt kind="telugu">{item.telugu}</Txt>
      <Txt kind="h2">{item.meaning}</Txt>
      <Surface>
        <Txt kind="label">MAKE IT PART OF A SENTENCE</Txt>
        <Txt>{item.example}</Txt>
        <Listen text={item.example} />
      </Surface>
      {item.synonyms.length > 0 && (
        <Stack>
          <Txt kind="h3">Similar words</Txt>
          <Txt>{item.synonyms.join(" · ")}</Txt>
        </Stack>
      )}
      {item.antonyms.length > 0 && (
        <Stack>
          <Txt kind="h3">Opposite words</Txt>
          <Txt>{item.antonyms.join(" · ")}</Txt>
        </Stack>
      )}
      <Button
        title={
          saved
            ? saved.favorite
              ? "Remove from favorites"
              : "Add to favorites"
            : "Save to my vocabulary"
        }
        onPress={async () => {
          const db = await getRepository();
          if (saved) await db.favoriteWord(saved);
          else await db.saveWord(item);
          await s.refresh();
        }}
      />
      {saved && (
        <Txt kind="small">
          {saved.reviews} successful reviews in a row · Next revision{" "}
          {new Date(saved.dueAt).toLocaleDateString("en-IN")}
        </Txt>
      )}
      <Button
        title="Practice saying this word"
        variant="secondary"
        onPress={() =>
          router.push({
            pathname: "/pronunciation",
            params: { target: item.word },
          })
        }
      />
      <Button
        title="Use it in a conversation"
        variant="ghost"
        onPress={() =>
          router.push({
            pathname: "/conversation/session",
            params: {
              mode: "Guided Learning",
              topic: "Using the word " + item.word,
            },
          })
        }
      />
    </Screen>
  );
}
