import {
  defaults,
  type Conversation,
  type Mistake,
  type Preferences,
  type SavedWord,
} from "@vedha/shared";
import { create } from "zustand";
import type { Lesson } from "../constants/content";
import { lessons } from "../constants/content";
import { getRepository } from "../database";
type State = {
  ready: boolean;
  error: string;
  preferences: Preferences;
  conversations: Conversation[];
  mistakes: Mistake[];
  words: SavedWord[];
  completed: string[];
  challenges: string[];
  activity: { id: string; seconds: number }[];
  personalLessons: Lesson[];
  lessonDates: string[];
  pronunciationDates: string[];
  notice: { text: string; error: boolean } | null;
  init: () => Promise<void>;
  refresh: () => Promise<void>;
  setPreferences: (p: Partial<Preferences>) => Promise<void>;
  notify: (text: string, error?: boolean) => void;
  dismiss: () => void;
};
export const useApp = create<State>((set, get) => ({
  ready: false,
  error: "",
  preferences: defaults,
  conversations: [],
  mistakes: [],
  words: [],
  completed: [],
  challenges: [],
  activity: [],
  personalLessons: [],
  lessonDates: [],
  pronunciationDates: [],
  notice: null,
  async init() {
    try {
      const db = await getRepository();
      await db.seedLessons(lessons);
      await get().refresh();
      set({ ready: true, error: "" });
    } catch (e) {
      set({
        error:
          e instanceof Error
            ? e.message
            : "Could not open local learning data.",
      });
    }
  },
  async refresh() {
    const db = await getRepository();
    const [
      preferences,
      conversations,
      mistakes,
      words,
      completed,
      challenges,
      activity,
    ] = await Promise.all([
      db.preferences(),
      db.all<Conversation>("conversations"),
      db.all<Mistake>("grammar_mistakes"),
      db.all<SavedWord>("vocabulary"),
      db.completedIds(),
      db.challengeIds(),
      db.activities(),
    ]);
    const personalLessons = (await db.all<Lesson>("lessons")).filter((l) =>
      l.id.startsWith("personal-"),
    );
    const lessonDates = (
      await db.all<{ completedAt: string }>("lesson_progress")
    ).map((v) => v.completedAt);
    const pronunciationDates = (
      await db.all<{ createdAt: string }>("pronunciation_sessions")
    ).map((v) => v.createdAt);
    set({
      personalLessons,
      lessonDates,
      pronunciationDates,
      preferences,
      conversations: conversations.sort((a, b) =>
        b.startedAt.localeCompare(a.startedAt),
      ),
      mistakes,
      words,
      completed,
      challenges,
      activity,
    });
  },
  async setPreferences(p) {
    const next = { ...get().preferences, ...p };
    await (await getRepository()).savePreferences(next);
    set({ preferences: next });
  },
  notify(text, error = false) {
    set({ notice: { text, error } });
  },
  dismiss() {
    set({ notice: null });
  },
}));
export function fail(error: unknown) {
  useApp
    .getState()
    .notify(
      error instanceof Error
        ? error.message
        : "Something went wrong. Please retry.",
      true,
    );
}
