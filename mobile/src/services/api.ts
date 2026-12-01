import {
  chatFeedbackSchema,
  summarySchema,
  translationSchema,
  type Conversation,
  type Message,
} from "@vedha/shared";
import { z } from "zod";
import { useApp } from "../store/app";
import { connection } from "./connection";
export class APIError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string,
  ) {
    super(message);
  }
}
export async function request(
  path: string,
  body: unknown,
  signal?: AbortSignal,
) {
  const c = await connection();
  if (!c.token)
    throw new APIError(
      "Pair your backend in Profile → Connection settings. You can use offline lessons now.",
      401,
      "UNPAIRED",
    );
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 50000);
  const cancel = () => controller.abort();
  signal?.addEventListener("abort", cancel);
  if (signal?.aborted) controller.abort();
  try {
    const result = await fetch(c.url + "/api/" + path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + c.token,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const data = await result.json().catch(() => ({}));
    if (!result.ok)
      throw new APIError(
        data.error ?? "The backend could not complete this request.",
        result.status,
        data.code ?? "BACKEND",
      );
    return data;
  } catch (e) {
    if (e instanceof APIError) throw e;
    if (signal?.aborted)
      throw Object.assign(new Error("Request cancelled."), {
        name: "AbortError",
      });
    throw new APIError(
      controller.signal.aborted
        ? "The request timed out. Retry when your connection is stable."
        : "Cannot reach your backend. Check Wi-Fi, backend address, and the Windows firewall.",
      0,
      "NETWORK",
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", cancel);
  }
}
export function context(mode: Conversation["mode"], topic: string) {
  const s = useApp.getState();
  return {
    preferences: s.preferences,
    mode,
    topic: topic.slice(0, 200),
    previousMistakes: s.mistakes
      .filter((m) => m.status !== "Mastered")
      .slice(-8)
      .map((m) => m.originalSentence + " → " + m.correctedSentence),
  };
}
export async function chat(
  mode: Conversation["mode"],
  topic: string,
  messages: Message[],
  signal?: AbortSignal,
) {
  return chatFeedbackSchema.parse(
    await request(
      "chat",
      {
        ...context(mode, topic),
        messages: messages
          .slice(-40)
          .map((m) => ({ role: m.role, text: m.text })),
      },
      signal,
    ),
  );
}
export async function summarize(
  mode: Conversation["mode"],
  topic: string,
  messages: Message[],
  signal?: AbortSignal,
) {
  return summarySchema.parse(
    await request(
      "summary",
      {
        ...context(mode, topic),
        messages: messages
          .slice(-40)
          .map((m) => ({ role: m.role, text: m.text })),
      },
      signal,
    ),
  );
}
export async function translate(text: string) {
  return translationSchema.parse(
    await request("translate", {
      ...context("Telugu to English", "Translation and teaching"),
      text,
    }),
  );
}
export async function transcribe(data: string, mimeType: string) {
  return z
    .object({ transcript: z.string() })
    .parse(await request("transcribe", { data, mimeType })).transcript;
}
export async function checkConnection() {
  const c = await connection();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const r = await fetch(c.url + "/health", { signal: controller.signal });
    if (!r.ok) throw new Error("Backend health check failed.");
    return z
      .object({ aiConfigured: z.boolean(), pairingConfigured: z.boolean() })
      .parse(await r.json());
  } catch {
    throw new Error(
      "Cannot reach the backend. Check the address and start the server.",
    );
  } finally {
    clearTimeout(timer);
  }
}
