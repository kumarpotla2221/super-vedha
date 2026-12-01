import "dotenv/config";
import { createApp } from "./app.js";
import { GeminiProvider } from "./services/gemini.js";
const key = process.env.GEMINI_API_KEY ?? "";
const provider = key
  ? new GeminiProvider({
      apiKey: key,
      textModel: process.env.GEMINI_TEXT_MODEL ?? "gemini-3.5-flash-lite",
      liveModel: process.env.GEMINI_LIVE_MODEL ?? "gemini-3.8-live",
      apiVersion: process.env.GEMINI_API_VERSION ?? "v1beta",
      speechModel: process.env.GEMINI_SPEECH_MODEL ?? "gemini-3.8-flash-tts",
    })
  : undefined;
const app = createApp({
  provider,
  accessToken: process.env.BACKEND_ACCESS_TOKEN ?? "",
  origins: (process.env.ALLOWED_ORIGINS ?? "http://localhost:8081")
    .split(",")
    .map((v) => v.trim()),
});
const server = app.listen(
  Number(process.env.PORT ?? 8787),
  process.env.HOST ?? "0.0.0.0",
  () => {
    console.log(
      "Super Vedha backend listening on port " + (process.env.PORT ?? 8787),
    );
    if (!key)
      console.log("AI not configured. Add GEMINI_API_KEY to backend/.env.");
    if (!process.env.BACKEND_ACCESS_TOKEN)
      console.log("Pairing disabled until BACKEND_ACCESS_TOKEN is set.");
  },
);
const shutdown = () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
};
process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
