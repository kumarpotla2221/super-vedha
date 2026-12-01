import { categories } from "@vedha/shared";
import { router } from "expo-router";
import { useState } from "react";
import { Option } from "../../components/Option";
import {
  Button,
  Empty,
  Field,
  Header,
  Pill,
  Row,
  Screen,
  Surface,
  Txt,
} from "../../components/ui";
import { useApp } from "../../store/app";
export default function Mistakes() {
  const [query, setQuery] = useState(""),
    [category, setCategory] = useState("All"),
    [status, setStatus] = useState("All");
  const mistakes = useApp((s) => s.mistakes);
  const filtered = mistakes.filter(
    (m) =>
      (category === "All" || m.mistakeCategory === category) &&
      (status === "All" || m.status === status) &&
      (
        m.originalSentence +
        " " +
        m.correctedSentence +
        " " +
        m.teluguExplanation
      )
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <Screen>
      <Header
        title="Mistakes are part of the journey."
        subtitle="A personal notebook for the things you’re learning."
      />
      <Field
        label="Find a sentence or explanation"
        value={query}
        onChangeText={setQuery}
        placeholder="Search your notebook"
      />
      <Option
        title="Grammar pattern"
        values={["All", ...categories]}
        selected={category}
        onChange={setCategory}
      />
      <Option
        title="Revision status"
        values={["All", "New", "Reviewed", "Mastered"]}
        selected={status}
        onChange={setStatus}
      />
      {!filtered.length && (
        <Empty
          title={
            mistakes.length
              ? "No matching corrections."
              : "A fresh page, ready for you."
          }
          body={
            mistakes.length
              ? "Try a different search or filter."
              : "Meaningful corrections from your conversations will appear here. Practice freely; every attempt helps."
          }
          action="Practice with Vedha"
          onPress={() => router.push("/(tabs)/speak")}
        />
      )}{" "}
      {filtered.map((m) => (
        <Surface key={m.id}>
          <Row style={{ justifyContent: "space-between" }}>
            <Pill>{m.mistakeCategory || "Other"}</Pill>
            <Txt kind="small">{m.status}</Txt>
          </Row>
          <Txt kind="small" style={{ textDecorationLine: "line-through" }}>
            {m.originalSentence}
          </Txt>
          <Txt kind="h3">{m.correctedSentence}</Txt>
          {m.teluguExplanation && (
            <Txt kind="telugu">{m.teluguExplanation}</Txt>
          )}
          <Txt kind="small">
            {new Date(m.createdAt).toLocaleDateString("en-IN")} · Recorded
            across {m.repeats} {m.repeats === 1 ? "session" : "sessions"}
          </Txt>
          <Button
            title="Understand & practice"
            variant="secondary"
            onPress={() =>
              router.push({
                pathname: "/correction/[id]",
                params: { id: m.id },
              })
            }
          />
        </Surface>
      ))}
    </Screen>
  );
}
