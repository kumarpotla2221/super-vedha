import {
  defaults,
  feedbackSchema,
  messageSchema,
  modes,
  preferencesSchema,
  summarySchema,
  wordSchema,
  type Conversation,
  type Message,
  type Mistake,
  type Preferences,
  type SavedWord,
  type Word,
} from "@vedha/shared";
import { z } from "zod";
import { migration, tables } from "./schema";
export interface DB {
  execAsync(sql: string): Promise<void>;
  runAsync(
    sql: string,
    ...params: (string | number | null)[]
  ): Promise<unknown>;
  getAllAsync<T>(
    sql: string,
    ...params: (string | number | null)[]
  ): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}
type Row = {
  id: string;
  data: string;
  conversation_id?: string;
  seconds?: number;
};
export const localDay = (date = new Date()) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
export const uid = () =>
  Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 11);
const conversationSchema = z.object({
  id: z.string(),
  topic: z.string().max(200),
  mode: z.enum(modes),
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime().nullable(),
  duration: z.number().nonnegative(),
  speakingSeconds: z.number().nonnegative().nullable(),
  summary: summarySchema.nullable(),
});
const mistakeSchema = feedbackSchema.extend({
  id: z.string(),
  conversationId: z.string(),
  createdAt: z.string().datetime(),
  repeats: z.number().int().positive(),
  seenIn: z.array(z.string()).optional(),
  status: z.enum(["New", "Reviewed", "Mastered"]),
});
const savedSchema = wordSchema.extend({
  id: z.string(),
  favorite: z.boolean(),
  reviews: z.number().int().nonnegative(),
  dueAt: z.string().datetime(),
  createdAt: z.string().datetime().optional(),
  lastReviewedAt: z.string().datetime().optional(),
});
const progressSchema = z.object({
  completedAt: z.string().datetime(),
  seconds: z.number().nonnegative(),
});
const recordSchema = z.object({
  createdAt: z.string().datetime(),
  target: z.string(),
  transcript: z.string(),
  feedback: z.string(),
});
const jsonSchemas: Record<string, z.ZodType> = {
  user_preferences: preferencesSchema,
  learning_goals: z.string(),
  conversations: conversationSchema,
  conversation_messages: messageSchema.extend({
    id: z.string(),
    createdAt: z.string().datetime(),
  }),
  grammar_mistakes: mistakeSchema,
  vocabulary: savedSchema,
  lessons: z.object({ id: z.string(), title: z.string() }).passthrough(),
  lesson_progress: progressSchema,
  interview_sessions: summarySchema,
  pronunciation_sessions: recordSchema,
  daily_challenges: progressSchema,
};
export class Repository {
  private pending: Promise<unknown> = Promise.resolve();
  constructor(private db: DB) {}
  async init() {
    await this.db.execAsync("PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;");
    const v = await this.db.getAllAsync<{ user_version: number }>(
      "PRAGMA user_version",
    );
    if ((v[0]?.user_version ?? 0) > 1)
      throw new Error("A newer app version is required.");
    await this.db.withTransactionAsync(() => this.db.execAsync(migration));
  }
  private write(task: () => Promise<void>) {
    const next = this.pending.then(() => this.db.withTransactionAsync(task));
    this.pending = next.catch(() => {});
    return next;
  }
  async all<T>(table: (typeof tables)[number]) {
    await this.pending;
    return (await this.db.getAllAsync<Row>("SELECT * FROM " + table)).map(
      (r) => JSON.parse(r.data) as T,
    );
  }
  private put(table: (typeof tables)[number], id: string, data: unknown) {
    return this.db.runAsync(
      "INSERT INTO " +
        table +
        " (id,data) VALUES (?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data",
      id,
      JSON.stringify(data),
    );
  }
  async preferences() {
    const p = await this.all<Preferences>("user_preferences");
    return p.length ? preferencesSchema.parse(p[0]) : defaults;
  }
  savePreferences(p: Preferences) {
    return this.write(async () => {
      await this.put("user_preferences", "main", preferencesSchema.parse(p));
      await this.db.runAsync("DELETE FROM learning_goals");
      for (let i = 0; i < p.goals.length; i++)
        await this.put("learning_goals", String(i), p.goals[i]);
    });
  }
  async createConversation(topic: string, mode: Conversation["mode"]) {
    const c: Conversation = {
      id: uid(),
      topic,
      mode,
      startedAt: new Date().toISOString(),
      endedAt: null,
      duration: 0,
      speakingSeconds: null,
      summary: null,
    };
    await this.write(async () => {
      await this.put("conversations", c.id, c);
    });
    return c;
  }
  async saveMessage(conversationId: string, message: Message) {
    const m = { ...message, id: uid(), createdAt: new Date().toISOString() };
    await this.write(async () => {
      await this.db.runAsync(
        "INSERT INTO conversation_messages(id,conversation_id,data) VALUES(?,?,?)",
        m.id,
        conversationId,
        JSON.stringify(m),
      );
    });
    return m;
  }
  async messages(conversationId: string) {
    await this.pending;
    return (
      await this.db.getAllAsync<Row>(
        "SELECT data FROM conversation_messages WHERE conversation_id=? ORDER BY rowid",
        conversationId,
      )
    ).map((r) => JSON.parse(r.data) as Message);
  }
  saveConversation(c: Conversation) {
    return this.write(async () => {
      await this.put("conversations", c.id, c);
      if (c.summary && c.mode === "Interview Practice")
        await this.put("interview_sessions", c.id, c.summary);
    });
  }
  deleteConversation(id: string) {
    return this.write(async () => {
      await this.db.runAsync("DELETE FROM conversations WHERE id=?", id);
      await this.db.runAsync("DELETE FROM interview_sessions WHERE id=?", id);
    });
  }
  clearHistory() {
    return this.write(async () => {
      await this.db.runAsync("DELETE FROM conversations");
      await this.db.runAsync("DELETE FROM interview_sessions");
    });
  }
  activity(seconds: number, date = localDay()) {
    if (!Number.isFinite(seconds) || seconds < 0 || seconds > 120)
      throw new Error("Invalid activity duration");
    return this.write(async () => {
      await this.db.runAsync(
        "INSERT INTO daily_activity(id,seconds) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET seconds=seconds+excluded.seconds",
        date,
        Math.floor(seconds),
      );
    });
  }
  async activities() {
    await this.pending;
    return this.db.getAllAsync<{ id: string; seconds: number }>(
      "SELECT id,seconds FROM daily_activity ORDER BY id",
    );
  }
  async saveMistake(
    feedback: ReturnType<typeof feedbackSchema.parse>,
    conversationId: string,
  ) {
    if (
      !feedback.correctedSentence ||
      !feedback.originalSentence ||
      feedback.correctedSentence === feedback.originalSentence
    )
      return;
    const items = await this.all<Mistake>("grammar_mistakes");
    const prior = items.find(
      (m) =>
        m.originalSentence.toLowerCase() ===
        feedback.originalSentence.toLowerCase(),
    );
    const seenIn = prior?.seenIn ?? (prior ? [prior.conversationId] : []);
    if (seenIn.includes(conversationId)) return prior;
    const m: Mistake = {
      ...feedback,
      id: prior?.id ?? uid(),
      conversationId,
      createdAt: prior?.createdAt ?? new Date().toISOString(),
      repeats: (prior?.repeats ?? 0) + 1,
      seenIn: [...seenIn, conversationId],
      status: prior?.status ?? "New",
    };
    await this.write(async () => {
      await this.put("grammar_mistakes", m.id, m);
    });
    return m;
  }
  reviewMistake(m: Mistake, status: Mistake["status"]) {
    return this.write(async () => {
      await this.put("grammar_mistakes", m.id, { ...m, status });
    });
  }
  async saveWord(word: Word) {
    const id = word.word.trim().toLocaleLowerCase();
    const words = await this.all<SavedWord>("vocabulary");
    if (words.some((w) => w.id === id)) return;
    await this.write(async () => {
      await this.put("vocabulary", id, {
        ...word,
        id,
        favorite: true,
        reviews: 0,
        dueAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      });
    });
  }
  reviewWord(w: SavedWord, remembered: boolean) {
    const reviews = remembered ? w.reviews + 1 : 0;
    const days = remembered ? Math.min(30, 2 ** Math.min(reviews, 5)) : 0;
    return this.write(async () => {
      await this.put("vocabulary", w.id, {
        ...w,
        reviews,
        lastReviewedAt: new Date().toISOString(),
        dueAt: new Date(
          Date.now() + (days ? days * 86400000 : 600000),
        ).toISOString(),
      });
    });
  }
  favoriteWord(w: SavedWord) {
    return this.write(async () => {
      await this.put("vocabulary", w.id, { ...w, favorite: !w.favorite });
    });
  }
  completeLesson(id: string, seconds: number) {
    return this.write(async () => {
      await this.put("lesson_progress", id, {
        completedAt: new Date().toISOString(),
        seconds,
      });
    });
  }
  completeChallenge(id: string, seconds: number) {
    return this.write(async () => {
      await this.put("daily_challenges", id, {
        completedAt: new Date().toISOString(),
        seconds,
      });
    });
  }
  savePronunciation(target: string, transcript: string, feedback: string) {
    return this.write(async () => {
      await this.put("pronunciation_sessions", uid(), {
        target,
        transcript,
        feedback,
        createdAt: new Date().toISOString(),
      });
    });
  }
  saveLesson(lesson: { id: string; title: string }) {
    return this.write(async () => {
      await this.put("lessons", lesson.id, lesson);
    });
  }
  async seedLessons(lessons: { id: string; title: string }[]) {
    await this.write(async () => {
      for (const lesson of lessons)
        await this.put("lessons", lesson.id, lesson);
    });
  }
  async completedIds() {
    await this.pending;
    return (
      await this.db.getAllAsync<{ id: string }>(
        "SELECT id FROM lesson_progress",
      )
    ).map((r) => r.id);
  }
  async challengeIds() {
    await this.pending;
    return (
      await this.db.getAllAsync<{ id: string }>(
        "SELECT id FROM daily_challenges",
      )
    ).map((r) => r.id);
  }
  async export() {
    await this.pending;
    const data: Record<string, Row[]> = {};
    for (const t of tables)
      data[t] = await this.db.getAllAsync<Row>("SELECT * FROM " + t);
    return JSON.stringify(
      {
        app: "Super Vedha",
        version: 1,
        exportedAt: new Date().toISOString(),
        tables: data,
      },
      null,
      2,
    );
  }
  async restore(text: string) {
    if (text.length > 20_000_000) throw new Error("Backup is too large.");
    const b = z
      .object({
        app: z.literal("Super Vedha"),
        version: z.literal(1),
        tables: z.record(
          z.string(),
          z
            .array(
              z
                .object({
                  id: z.string().min(1).max(150),
                  data: z.string().max(200000).optional(),
                  conversation_id: z.string().optional(),
                  seconds: z.number().int().nonnegative().optional(),
                })
                .strict(),
            )
            .max(50000),
        ),
      })
      .parse(JSON.parse(text));
    if (
      Object.keys(b.tables).some(
        (t) => !tables.includes(t as (typeof tables)[number]),
      ) ||
      tables.some((t) => !b.tables[t])
    )
      throw new Error("Invalid backup tables.");
    const cids = new Set(b.tables.conversations.map((r) => r.id));
    for (const t of tables) {
      const ids = new Set<string>();
      for (const r of b.tables[t]) {
        if (ids.has(r.id)) throw new Error("Duplicate backup record.");
        ids.add(r.id);
        if (t === "daily_activity") {
          if (r.seconds === undefined || !/^\d{4}-\d{2}-\d{2}$/.test(r.id))
            throw new Error("Invalid activity record.");
        } else {
          if (!r.data) throw new Error("Missing backup record.");
          jsonSchemas[t].parse(JSON.parse(r.data));
        }
        if (
          t === "conversation_messages" &&
          (!r.conversation_id || !cids.has(r.conversation_id))
        )
          throw new Error("Orphaned message in backup.");
      }
    }
    await this.write(async () => {
      for (const t of [...tables].reverse())
        await this.db.runAsync("DELETE FROM " + t);
      for (const t of tables)
        for (const r of b.tables[t]) {
          if (t === "daily_activity")
            await this.db.runAsync(
              "INSERT INTO daily_activity(id,seconds) VALUES(?,?)",
              r.id,
              r.seconds!,
            );
          else if (t === "conversation_messages")
            await this.db.runAsync(
              "INSERT INTO conversation_messages(id,conversation_id,data) VALUES(?,?,?)",
              r.id,
              r.conversation_id!,
              r.data!,
            );
          else await this.put(t, r.id, JSON.parse(r.data!));
        }
    });
  }
  clearAll() {
    return this.write(async () => {
      for (const t of [...tables].reverse())
        await this.db.runAsync("DELETE FROM " + t);
    });
  }
}
