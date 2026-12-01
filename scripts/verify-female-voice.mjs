import fs from "node:fs/promises";
import { parse } from "dotenv";
import { GeminiProvider } from "../backend/dist/src/services/gemini.js";
import { defaults } from "../backend/dist/shared/index.js";
const env = parse(await fs.readFile("backend/.env"));
const provider = new GeminiProvider({
  apiKey: env.GEMINI_API_KEY,
  textModel: env.GEMINI_TEXT_MODEL ?? "gemini-3.5-flash-lite",
  liveModel: env.GEMINI_LIVE_MODEL ?? "gemini-3.8-live",
  apiVersion: env.GEMINI_API_VERSION ?? "v1beta",
  speechModel: env.GEMINI_SPEECH_MODEL ?? "gemini-3.8-flash-tts",
});
try {
  const feedback = await provider.chat({
    preferences: defaults,
    mode: "Free Talk",
    topic: "My morning",
    previousMistakes: [],
    messages: [
      {
        role: "user",
        text: "I want to talk about my morning. Yesterday I go to office.",
      },
    ],
  });
  const text = [feedback.reply, feedback.followUpQuestion]
    .filter(Boolean)
    .join(" ");
  const audio = await provider.speech({ text, voice: "Kore", pace: "Slow" });
  const bytes = Buffer.from(audio.data, "base64");
  await fs.mkdir("artifacts", { recursive: true });
  await fs.writeFile("artifacts/vedha-female-sample.wav", bytes);
  const report = {
    checkedAt: new Date().toISOString(),
    reply: feedback.reply,
    question: feedback.followUpQuestion,
    words: text.split(/\s+/).filter(Boolean).length,
    encouragementEmpty: feedback.encouragement === "",
    femaleVoice: "Kore",
    mimeType: audio.mimeType,
    audioBytes: bytes.length,
    wavHeader: bytes.subarray(0, 4).toString() === "RIFF",
  };
  await fs.writeFile(
    "artifacts/female-voice-verification.json",
    JSON.stringify(report, null, 2),
  );
  console.log(JSON.stringify(report));
} catch (error) {
  console.error(
    "Voice verification failed. Provider status: " +
      (error.status ?? "unavailable"),
  );
  process.exitCode = 1;
}
