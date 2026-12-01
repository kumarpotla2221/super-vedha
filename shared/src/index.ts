import { z } from "zod";
export const levels = [
  "Complete Beginner",
  "Basic English",
  "Intermediate",
  "Advanced",
] as const;
export const modes = [
  "Free Talk",
  "Guided Learning",
  "Office Practice",
  "Interview Practice",
  "Real-Life Role-Play",
  "Grammar Focus",
  "Telugu to English",
] as const;
export const categories = [
  "Tenses",
  "Articles",
  "Prepositions",
  "Sentence structure",
  "Vocabulary",
  "Other",
] as const;
export const preferencesSchema = z.object({
  name: z.string().trim().min(1).max(50).default("Learner"),
  level: z.enum(levels).default("Basic English"),
  goals: z
    .array(z.string().max(100))
    .max(8)
    .default(["Speak English confidently"]),
  dailyMinutes: z
    .union([z.literal(10), z.literal(15), z.literal(20), z.literal(30)])
    .default(15),
  language: z.enum(["English", "Telugu", "Both"]).default("Both"),
  speed: z.enum(["Slow", "Normal", "Fast"]).default("Slow"),
  voice: z.enum(["Kore", "Aoede", "Leda", "Zephyr"]).default("Kore"),
  voiceOutput: z.enum(["Natural", "Device"]).default("Natural"),
  corrections: z.enum(["Immediate", "After session"]).default("After session"),
  difficulty: z.enum(["Adaptive", "Gentle", "Challenging"]).default("Adaptive"),
  theme: z.enum(["System", "Light", "Dark"]).default("System"),
  reminder: z.boolean().default(false),
  haptics: z.boolean().default(true),
  sound: z.boolean().default(true),
  onboarded: z.boolean().default(false),
});
export type Preferences = z.infer<typeof preferencesSchema>;
export const defaults = preferencesSchema.parse({});
export const wordSchema = z.object({
  word: z.string().max(80),
  meaning: z.string().max(500),
  telugu: z.string().max(500),
  example: z.string().max(500),
  synonyms: z.array(z.string()).max(8).default([]),
  antonyms: z.array(z.string()).max(8).default([]),
});
export type Word = z.infer<typeof wordSchema>;
export const feedbackSchema = z.object({
  reply: z.string().max(5000),
  originalSentence: z.string().max(2000),
  correctedSentence: z.string().max(2000),
  naturalAlternative: z.string().max(2000),
  englishExplanation: z.string().max(2000),
  teluguExplanation: z.string().max(2000),
  vocabulary: z.array(wordSchema).max(8),
  mistakeCategory: z.union([z.enum(categories), z.literal("")]),
  followUpQuestion: z.string().max(1000),
  encouragement: z.string().max(1000),
});
export type Feedback = z.infer<typeof feedbackSchema>;
const wordCount = (value: string) =>
  value.trim().split(/\s+/).filter(Boolean).length;
export const chatFeedbackSchema = feedbackSchema.extend({
  reply: z
    .string()
    .max(300)
    .refine(
      (value) => wordCount(value) <= 25,
      "Use at most 25 words in reply.",
    ),
  followUpQuestion: z
    .string()
    .max(160)
    .refine(
      (value) => wordCount(value) <= 14,
      "Ask one question in at most 14 words.",
    ),
  encouragement: z.literal(""),
  englishExplanation: z.string().max(450),
  teluguExplanation: z.string().max(600),
  vocabulary: z.array(wordSchema).max(2),
});
export const speechRequestSchema = z.object({
  text: z.string().trim().min(1).max(700),
  voice: preferencesSchema.shape.voice,
  pace: preferencesSchema.shape.speed,
});
export const speechResponseSchema = z.object({
  data: z.string().min(1).max(6_000_000),
  mimeType: z.literal("audio/wav"),
});
export type SpeechRequest = z.infer<typeof speechRequestSchema>;
export type SpeechResponse = z.infer<typeof speechResponseSchema>;

export const messageSchema = z.object({
  role: z.enum(["user", "model"]),
  text: z.string().min(1).max(8000),
});
export type Message = z.infer<typeof messageSchema> & {
  id?: string;
  createdAt?: string;
};
export const contextSchema = z.object({
  preferences: preferencesSchema,
  mode: z.enum(modes),
  topic: z.string().max(200),
  previousMistakes: z.array(z.string().max(500)).max(12).default([]),
});
export const chatRequestSchema = contextSchema.extend({
  messages: z.array(messageSchema).min(1).max(40),
});
export const summarySchema = z.object({
  positives: z.array(z.string()).max(5),
  improvements: z.array(z.string()).max(5),
  nextLesson: z.string(),
  encouragement: z.string(),
  vocabulary: z.array(wordSchema).max(12),
  corrections: z.array(feedbackSchema).max(12),
  interview: z
    .object({
      clarity: z.string(),
      grammar: z.string(),
      relevance: z.string(),
      structure: z.string(),
      improvedAnswer: z.string(),
    })
    .nullable(),
});
export type Summary = z.infer<typeof summarySchema>;
export const translationSchema = z.object({
  natural: z.string(),
  simple: z.string(),
  professional: z.string(),
  teluguExplanation: z.string(),
  related: z.array(z.string()).max(6),
});
export type Translation = z.infer<typeof translationSchema>;
export type Conversation = {
  id: string;
  topic: string;
  mode: (typeof modes)[number];
  startedAt: string;
  endedAt: string | null;
  duration: number;
  speakingSeconds: number | null;
  summary: Summary | null;
};
export type Mistake = Feedback & {
  id: string;
  conversationId: string;
  createdAt: string;
  repeats: number;
  seenIn?: string[];
  status: "New" | "Reviewed" | "Mastered";
};
export type SavedWord = Word & {
  id: string;
  favorite: boolean;
  reviews: number;
  dueAt: string;
  createdAt?: string;
  lastReviewedAt?: string;
};

export const personalLessonSchema = z
  .object({
    title: z.string().min(1).max(100),
    objective: z.string().min(1).max(500),
    phrase: z.string().min(1).max(500),
    telugu: z.string().max(1000),
    question: z.string().min(1).max(500),
    options: z.array(z.string().min(1).max(500)).min(2).max(4),
    answer: z.number().int().min(0).max(3),
    task: z.string().min(1).max(1500),
    minutes: z.union([z.literal(5), z.literal(8)]),
    vocabulary: z.array(wordSchema).max(6),
  })
  .refine(
    (lesson) => lesson.answer < lesson.options.length,
    "The answer must reference an available option.",
  );
