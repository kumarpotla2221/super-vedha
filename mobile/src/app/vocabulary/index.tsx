import type { SavedWord } from "@vedha/shared";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable } from "react-native";
import { Option } from "../../components/Option";
import {
  Button,
  Empty,
  Entrance,
  Field,
  Header,
  Listen,
  NavRow,
  Pill,
  Screen,
  Stack,
  Surface,
  Txt,
} from "../../components/ui";
import { todaysWord, wordBank } from "../../constants/content";
import { useTheme } from "../../constants/theme";
import { getRepository } from "../../database";
import { usePracticeTimer } from "../../hooks/usePracticeTimer";
import { useApp } from "../../store/app";
export default function Vocabulary() {
  const c = useTheme(),
    s = useApp();
  const [mode, setMode] = useState("Discover"),
    [query, setQuery] = useState(""),
    [queue, setQueue] = useState<SavedWord[]>([]),
    [index, setIndex] = useState(0),
    [flipped, setFlipped] = useState(false),
    [quiz, setQuiz] = useState(0),
    [choice, setChoice] = useState<number | null>(null),
    [answered, setAnswered] = useState(false),
    [correct, setCorrect] = useState(0);
  usePracticeTimer(
    (mode === "Revision" && index < queue.length) ||
      (mode === "Quiz" && quiz < 5),
  );
  const current = queue[index],
    quizWord = wordBank[quiz % wordBank.length],
    options = [
      quizWord.telugu,
      wordBank[(quiz + 3) % wordBank.length].telugu,
      wordBank[(quiz + 6) % wordBank.length].telugu,
    ];
  if (quiz % 2) options.reverse();
  const answer = quiz % 2 ? 2 : 0;
  function select(v: string) {
    setMode(v);
    setFlipped(false);
    if (v === "Revision") {
      setQueue(s.words.filter((w) => new Date(w.dueAt) <= new Date()));
      setIndex(0);
    }
    if (v === "Quiz") {
      setQuiz(0);
      setCorrect(0);
      setChoice(null);
      setAnswered(false);
    }
  }
  return (
    <Screen>
      <Header
        title="Find your next favorite word."
        subtitle="Learn it. Say it. Make it part of your everyday."
      />
      <Option
        title="Your word space"
        values={["Discover", "Saved", "Revision", "Quiz"]}
        selected={mode}
        onChange={select}
      />
      {mode === "Discover" && (
        <Stack gap={24}>
          <Surface>
            <Txt kind="label">TODAY’S WORD</Txt>
            <Txt kind="display">{todaysWord().word}</Txt>
            <Txt kind="telugu">{todaysWord().telugu}</Txt>
            <Txt>{todaysWord().example}</Txt>
            <Button
              title="Explore this word"
              variant="secondary"
              onPress={() =>
                router.push({
                  pathname: "/vocabulary/[word]",
                  params: { word: todaysWord().word },
                })
              }
            />
          </Surface>
          <Stack gap={8}>
            {wordBank.map((w) => (
              <NavRow
                key={w.word}
                title={w.word}
                subtitle={w.telugu}
                onPress={() =>
                  router.push({
                    pathname: "/vocabulary/[word]",
                    params: { word: w.word },
                  })
                }
              />
            ))}
          </Stack>
        </Stack>
      )}
      {mode === "Saved" && (
        <Stack>
          <Field
            label="Find a saved word"
            value={query}
            onChangeText={setQuery}
          />
          {s.words.length ? (
            s.words
              .filter((w) =>
                (w.word + " " + w.telugu)
                  .toLowerCase()
                  .includes(query.toLowerCase()),
              )
              .map((w) => (
                <NavRow
                  key={w.id}
                  title={w.word + (w.favorite ? " ★" : "")}
                  subtitle={
                    w.telugu + " · " + w.reviews + " successful reviews"
                  }
                  onPress={() =>
                    router.push({
                      pathname: "/vocabulary/[word]",
                      params: { word: w.word },
                    })
                  }
                />
              ))
          ) : (
            <Empty
              title="A place for words you love."
              body="Save a word from Discover or a conversation. It will be ready for offline revision."
              action="Discover words"
              onPress={() => select("Discover")}
            />
          )}
        </Stack>
      )}
      {mode === "Revision" &&
        (current ? (
          <Stack>
            <Pill>
              {index + 1} / {queue.length} due words
            </Pill>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Flip flashcard"
              onPress={() => setFlipped(!flipped)}
            >
              <Surface
                style={{
                  minHeight: 280,
                  justifyContent: "center",
                  alignItems: "center",
                  backgroundColor: c.lavender,
                }}
              >
                <Entrance key={flipped ? "meaning" : "word"}>
                  <Txt
                    kind={flipped ? "h2" : "display"}
                    style={{ textAlign: "center" }}
                  >
                    {flipped ? current.meaning : current.word}
                  </Txt>
                  {flipped && (
                    <Txt kind="telugu" style={{ textAlign: "center" }}>
                      {current.telugu}
                    </Txt>
                  )}
                  <Txt kind="small" style={{ textAlign: "center" }}>
                    {flipped ? current.example : "Tap to reveal the meaning"}
                  </Txt>
                </Entrance>
              </Surface>
            </Pressable>
            <Listen text={current.word} />
            <Button
              title="I remembered it"
              disabled={!flipped}
              onPress={async () => {
                await (await getRepository()).reviewWord(current, true);
                setIndex(index + 1);
                setFlipped(false);
                await s.refresh();
              }}
            />
            <Button
              title="Let’s revisit it soon"
              disabled={!flipped}
              variant="secondary"
              onPress={async () => {
                await (await getRepository()).reviewWord(current, false);
                setIndex(index + 1);
                setFlipped(false);
                await s.refresh();
              }}
            />
          </Stack>
        ) : (
          <Empty
            title={
              queue.length
                ? "A lovely little revision, complete."
                : "You’re all caught up."
            }
            body={
              queue.length
                ? "You reviewed " +
                  queue.length +
                  " words. Remembered words return after gradually longer intervals."
                : "Saved words appear here when they are due for revision."
            }
            action="Discover another word"
            onPress={() => select("Discover")}
          />
        ))}
      {mode === "Quiz" &&
        (quiz >= 5 ? (
          <Surface>
            <Txt kind="h2">Five words, a little stronger.</Txt>
            <Txt>{correct} of 5 meanings matched correctly.</Txt>
            <Button title="Try another round" onPress={() => select("Quiz")} />
          </Surface>
        ) : (
          <Stack>
            <Pill>Question {quiz + 1} of 5</Pill>
            <Txt kind="display">{quizWord.word}</Txt>
            <Listen text={quizWord.word} />
            <Txt>Choose its Telugu meaning.</Txt>
            {options.map((v, i) => (
              <Button
                key={v}
                title={v}
                variant={choice === i ? "primary" : "secondary"}
                disabled={answered}
                onPress={() => setChoice(i)}
              />
            ))}
            {answered && (
              <Surface>
                <Txt style={{ color: choice === answer ? c.success : c.error }}>
                  {choice === answer
                    ? "You’ve got it."
                    : "Keep this meaning in mind: " + quizWord.telugu}
                </Txt>
                <Txt>{quizWord.example}</Txt>
              </Surface>
            )}
            <Button
              title={answered ? "Next word" : "Check meaning"}
              disabled={choice === null}
              onPress={async () => {
                if (answered) {
                  setQuiz(quiz + 1);
                  setChoice(null);
                  setAnswered(false);
                } else {
                  setAnswered(true);
                  if (choice === answer) {
                    setCorrect(correct + 1);
                    const db = await getRepository();
                    await db.saveWord(quizWord);
                    const saved = (await db.all<SavedWord>("vocabulary")).find(
                      (w) => w.id === quizWord.word.toLowerCase(),
                    );
                    if (saved) await db.reviewWord(saved, true);
                    await s.refresh();
                  }
                }
              }}
            />
          </Stack>
        ))}
    </Screen>
  );
}
