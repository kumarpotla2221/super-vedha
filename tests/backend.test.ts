import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import { createApp } from "../backend/src/app";
import { defaults, type Feedback } from "../shared/src";
import type { AIProvider } from "../backend/src/services/gemini";
const token = "test-device-pairing-token-0123456789";
const reply: Feedback = {
  reply: "Nice to meet you.",
  originalSentence: "",
  correctedSentence: "",
  naturalAlternative: "",
  englishExplanation: "",
  teluguExplanation: "",
  vocabulary: [],
  mistakeCategory: "",
  followUpQuestion: "What do you enjoy doing?",
  encouragement: "",
};
function provider(): AIProvider {
  return {
    speech: vi
      .fn()
      .mockResolvedValue({ data: "UklGRg==", mimeType: "audio/wav" }),
    lesson: vi.fn(),
    chat: vi.fn().mockResolvedValue(reply),
    summary: vi.fn(),
    translate: vi.fn(),
    transcribe: vi.fn().mockResolvedValue("Hello"),
    live: vi.fn(),
  };
}
const body = {
  preferences: defaults,
  mode: "Free Talk",
  topic: "Introductions",
  messages: [{ role: "user", text: "Hello, my name is Ravi." }],
};
describe("personal backend boundary", () => {
  it("exposes only minimal public health without requiring AI credentials", async () => {
    const app = createApp({ accessToken: token });
    const r = await request(app).get("/health");
    expect(r.body).toEqual({
      status: "ok",
      aiConfigured: false,
      pairingConfigured: true,
    });
  });
  it("rejects absent and incorrect pairing tokens before calling the provider", async () => {
    const ai = provider(),
      app = createApp({ provider: ai, accessToken: token });
    expect((await request(app).post("/api/chat").send(body)).status).toBe(401);
    expect(
      (
        await request(app)
          .post("/api/chat")
          .set("Authorization", "Bearer wrong")
          .send(body)
      ).status,
    ).toBe(401);
    expect(ai.chat).not.toHaveBeenCalled();
  });
  it("verifies pairing without consuming an AI request", async () => {
    const ai = provider(),
      app = createApp({ provider: ai, accessToken: token });
    const r = await request(app)
      .post("/api/pair")
      .set("Authorization", "Bearer " + token)
      .send({});
    expect(r.status).toBe(200);
    expect(r.body.ready).toBe(true);
    expect(ai.chat).not.toHaveBeenCalled();
  });
  it("validates messages and returns structured corrections only for valid requests", async () => {
    const ai = provider(),
      app = createApp({ provider: ai, accessToken: token });
    const bad = await request(app)
      .post("/api/chat")
      .set("Authorization", "Bearer " + token)
      .send({ ...body, messages: [] });
    expect(bad.status).toBe(400);
    const good = await request(app)
      .post("/api/chat")
      .set("Authorization", "Bearer " + token)
      .send(body);
    expect(good.status).toBe(200);
    expect(good.body).toEqual(reply);
    expect(ai.chat).toHaveBeenCalledTimes(1);
  });
  it("maps quota exhaustion without exposing upstream messages or secrets", async () => {
    const ai = provider();
    vi.mocked(ai.chat).mockRejectedValue({
      status: 429,
      message: "secret-private-key",
    });
    const app = createApp({ provider: ai, accessToken: token });
    const r = await request(app)
      .post("/api/chat")
      .set("Authorization", "Bearer " + token)
      .send(body);
    expect(r.status).toBe(429);
    expect(r.body.code).toBe("QUOTA_EXCEEDED");
    expect(JSON.stringify(r.body)).not.toContain("secret-private-key");
  });
  it("allows offline development but makes missing backend configuration explicit", async () => {
    const app = createApp({ accessToken: token });
    const r = await request(app)
      .post("/api/chat")
      .set("Authorization", "Bearer " + token)
      .send(body);
    expect(r.status).toBe(503);
    expect(r.body.code).toBe("NOT_CONFIGURED");
  });
  it("does not grant CORS to an unlisted browser origin", async () => {
    const app = createApp({
      accessToken: token,
      origins: ["http://localhost:8081"],
    });
    const r = await request(app)
      .get("/health")
      .set("Origin", "https://untrusted.example");
    expect(r.headers["access-control-allow-origin"]).toBeUndefined();
  });
});

describe("private female speech", () => {
  it("validates voice and text limits before generating protected speech", async () => {
    const ai = provider(),
      app = createApp({ provider: ai, accessToken: token });
    expect(
      (
        await request(app)
          .post("/api/speech")
          .send({ text: "Hello", voice: "Kore", pace: "Normal" })
      ).status,
    ).toBe(401);
    for (const body of [
      { text: "Hello", voice: "Puck", pace: "Normal" },
      { text: "x".repeat(701), voice: "Kore", pace: "Normal" },
    ]) {
      expect(
        (
          await request(app)
            .post("/api/speech")
            .set("Authorization", "Bearer " + token)
            .send(body)
        ).status,
      ).toBe(400);
    }
    expect(ai.speech).not.toHaveBeenCalled();
    const r = await request(app)
      .post("/api/speech")
      .set("Authorization", "Bearer " + token)
      .send({ text: "Hello there.", voice: "Kore", pace: "Slow" });
    expect(r.status).toBe(200);
    expect(r.body.mimeType).toBe("audio/wav");
    expect(ai.speech).toHaveBeenCalledTimes(1);
  });
});
