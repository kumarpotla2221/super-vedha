import { describe, it, expect, beforeEach } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { Repository, type DB } from "../mobile/src/database/core";
import { defaults, type Feedback, type SavedWord } from "../shared/src";
function memory() {
  const sqlite = new DatabaseSync(":memory:");
  const db: DB = {
    async execAsync(sql) {
      sqlite.exec(sql);
    },
    async runAsync(sql, ...params) {
      return sqlite.prepare(sql).run(...params);
    },
    async getAllAsync<T>(sql, ...params) {
      return sqlite.prepare(sql).all(...params) as T[];
    },
    async withTransactionAsync(task) {
      sqlite.exec("BEGIN");
      try {
        await task();
        sqlite.exec("COMMIT");
      } catch (e) {
        sqlite.exec("ROLLBACK");
        throw e;
      }
    },
  };
  return new Repository(db);
}
const correction: Feedback = {
  reply: "",
  originalSentence: "Yesterday I go to office.",
  correctedSentence: "Yesterday I went to the office.",
  naturalAlternative: "I went to work yesterday.",
  englishExplanation: "Use the past tense for yesterday.",
  teluguExplanation: "నిన్న జరిగిన పనికి past tense వాడాలి.",
  vocabulary: [],
  mistakeCategory: "Tenses",
  followUpQuestion: "",
  encouragement: "",
};
describe("local learning repository", () => {
  let repo: Repository;
  beforeEach(async () => {
    repo = memory();
    await repo.init();
  });
  it("migrates idempotently and persists preferences with learning goals", async () => {
    await repo.init();
    await repo.savePreferences({
      ...defaults,
      name: "Ravi",
      goals: ["Communicate at work"],
    });
    expect((await repo.preferences()).name).toBe("Ravi");
    expect(await repo.all("learning_goals")).toEqual(["Communicate at work"]);
  });
  it("serializes concurrent activity writes and rejects fabricated durations", async () => {
    await Promise.all([
      repo.activity(12, "2026-11-30"),
      repo.activity(8, "2026-11-30"),
    ]);
    expect(await repo.activities()).toEqual([
      { id: "2026-11-30", seconds: 20 },
    ]);
    expect(() => repo.activity(-1)).toThrow();
    expect(() => repo.activity(121)).toThrow();
  });
  it("cascades conversation messages while preserving saved revisions", async () => {
    const c = await repo.createConversation("Work", "Office Practice");
    await repo.saveMessage(c.id, {
      role: "user",
      text: "Yesterday I go to office.",
    });
    await repo.saveMistake(correction, c.id);
    await repo.deleteConversation(c.id);
    expect(await repo.messages(c.id)).toEqual([]);
    expect(await repo.all("grammar_mistakes")).toHaveLength(1);
  });
  it("does not count the same correction again when the summary repeats it", async () => {
    await repo.saveMistake(correction, "session1");
    await repo.saveMistake(correction, "session1");
    await repo.saveMistake(correction, "session2");
    await repo.saveMistake(correction, "session1");
    const items = await repo.all<{ repeats: number }>("grammar_mistakes");
    expect(items[0].repeats).toBe(2);
  });
  it("round-trips a validated backup and protects existing data from invalid restores", async () => {
    await repo.savePreferences({ ...defaults, name: "Vedha learner" });
    const c = await repo.createConversation("Food", "Free Talk");
    await repo.saveMessage(c.id, { role: "user", text: "I like rice." });
    const backup = await repo.export();
    const other = memory();
    await other.init();
    await other.restore(backup);
    expect((await other.preferences()).name).toBe("Vedha learner");
    expect((await other.messages(c.id))[0].text).toBe("I like rice.");
    const bad = JSON.parse(backup);
    bad.tables.conversation_messages[0].conversation_id = "missing";
    await expect(other.restore(JSON.stringify(bad))).rejects.toThrow(
      "Orphaned",
    );
    expect(await other.messages(c.id)).toHaveLength(1);
    bad.tables.injection = [];
    await expect(other.restore(JSON.stringify(bad))).rejects.toThrow(
      "Invalid backup tables",
    );
  });
  it("schedules remembered words later and forgotten words soon", async () => {
    await repo.saveWord({
      word: "Clarify",
      meaning: "Make clear",
      telugu: "వివరించు",
      example: "Please clarify.",
      synonyms: [],
      antonyms: [],
    });
    let word = (await repo.all<SavedWord>("vocabulary"))[0];
    await repo.reviewWord(word, true);
    word = (await repo.all<SavedWord>("vocabulary"))[0];
    expect(word.reviews).toBe(1);
    expect(new Date(word.dueAt).getTime()).toBeGreaterThan(
      Date.now() + 86400000,
    );
    await repo.reviewWord(word, false);
    word = (await repo.all<SavedWord>("vocabulary"))[0];
    expect(word.reviews).toBe(0);
    expect(new Date(word.dueAt).getTime()).toBeLessThan(Date.now() + 700000);
  });
});
