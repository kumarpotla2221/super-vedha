import { describe, it, expect } from "vitest";
import { z } from "zod";
import {
  personalLessonSchema,
  feedbackSchema,
  chatFeedbackSchema,
  preferencesSchema,
} from "../shared/src";
const lesson = {
  title: "A polite request",
  objective: "Ask for help at work.",
  phrase: "Could you help me, please?",
  telugu: "దయచేసి నాకు సహాయం చేయగలరా?",
  question: "Which request is polite?",
  options: ["Help now!", "Could you help me, please?"],
  answer: 1,
  task: "Ask a colleague for help with a task.",
  minutes: 5,
  vocabulary: [],
};
describe("AI contracts", () => {
  it("keeps existing preferences on natural speech and accepts an explicit device voice choice", () => {
    expect(preferencesSchema.parse({ name: "Learner" }).voiceOutput).toBe(
      "Natural",
    );
    expect(preferencesSchema.parse({ voiceOutput: "Device" }).voiceOutput).toBe(
      "Device",
    );
  });
  it("rejects a generated lesson with an out-of-bounds answer", () => {
    expect(
      personalLessonSchema.safeParse({ ...lesson, answer: 3 }).success,
    ).toBe(false);
    expect(personalLessonSchema.safeParse(lesson).success).toBe(true);
  });
  it("has an SDK-compatible JSON schema for generated lessons", () => {
    expect(z.toJSONSchema(personalLessonSchema)).toHaveProperty("properties");
  });
  it("allows empty correction fields when no meaningful mistake exists", () => {
    expect(
      feedbackSchema.safeParse({
        reply: "Hello.",
        originalSentence: "",
        correctedSentence: "",
        naturalAlternative: "",
        englishExplanation: "",
        teluguExplanation: "",
        vocabulary: [],
        mistakeCategory: "",
        followUpQuestion: "How are you?",
        encouragement: "",
      }).success,
    ).toBe(true);
  });
});

describe("short conversation replies", () => {
  const feedback = {
    reply: "That sounds interesting.",
    originalSentence: "",
    correctedSentence: "",
    naturalAlternative: "",
    englishExplanation: "",
    teluguExplanation: "",
    vocabulary: [],
    mistakeCategory: "",
    followUpQuestion: "What happened next?",
    encouragement: "",
  };
  it("accepts brief replies and rejects a long lecture or separate encouragement", () => {
    expect(chatFeedbackSchema.safeParse(feedback).success).toBe(true);
    expect(
      chatFeedbackSchema.safeParse({ ...feedback, reply: "word ".repeat(26) })
        .success,
    ).toBe(false);
    expect(
      chatFeedbackSchema.safeParse({
        ...feedback,
        followUpQuestion: "word ".repeat(15),
      }).success,
    ).toBe(false);
    expect(
      chatFeedbackSchema.safeParse({
        ...feedback,
        encouragement: "Long repeated praise",
      }).success,
    ).toBe(false);
  });
});
