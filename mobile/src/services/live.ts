import type { Conversation, Message } from "@vedha/shared";
import { z } from "zod";
import { APIError, context, request } from "./api";
import { createLiveAudio } from "./liveAudio";
import { assertLiveVoiceAvailable } from "./liveAvailability";

type Callbacks = {
  status: (value: string) => void;
  level: (value: number) => void;
  message: (message: Message) => void;
  subtitle: (text: string) => void;
  error: (error: Error) => void;
};
function cancelled() {
  return Object.assign(new Error("Live connection cancelled."), {
    name: "AbortError",
  });
}
export async function connectLive(
  mode: Conversation["mode"],
  topic: string,
  history: Message[],
  cb: Callbacks,
  signal?: AbortSignal,
) {
  if (signal?.aborted) throw cancelled();
  assertLiveVoiceAvailable();
  const credential = z
    .object({
      token: z.string(),
      model: z.string(),
      setup: z.record(z.string(), z.unknown()),
      apiVersion: z.string(),
      expiresAt: z.string(),
    })
    .parse(await request("live-token", context(mode, topic), signal));
  if (signal?.aborted) throw cancelled();
  let socket: WebSocket | undefined,
    audio: Awaited<ReturnType<typeof createLiveAudio>> | undefined;
  let closed = false,
    ready = false,
    muted = false,
    playing = false,
    input = "",
    output = "";
  let setupTimer: ReturnType<typeof setTimeout> | undefined,
    closePromise: Promise<void> | undefined;
  let resolveReady!: () => void, rejectReady!: (error: Error) => void;
  const setupReady = new Promise<void>((resolve, reject) => {
    resolveReady = resolve;
    rejectReady = reject;
  });
  void setupReady.catch(() => {});
  const flush = () => {
    if (input.trim()) cb.message({ role: "user", text: input.trim() });
    if (output.trim()) cb.message({ role: "model", text: output.trim() });
    input = "";
    output = "";
  };
  const status = () => {
    if (!closed)
      cb.status(playing ? "speaking" : muted ? "paused" : "listening");
  };
  const send = (message: unknown) => {
    if (!closed && socket?.readyState === WebSocket.OPEN)
      socket.send(JSON.stringify(message));
  };
  const onAbort = () => {
    void close().catch(() => {});
  };
  function close(): Promise<void> {
    if (closePromise) return closePromise;
    closed = true;
    clearTimeout(setupTimer);
    signal?.removeEventListener("abort", onAbort);
    if (!ready) rejectReady(cancelled());
    flush();
    socket?.close();
    return (closePromise = Promise.resolve(audio?.close()));
  }
  const fail = (error: Error) => {
    if (closed) return;
    cb.error(error);
    rejectReady(error);
    void close().catch(() => {});
  };
  try {
    audio = await createLiveAudio(
      {
        input: (data) => {
          if (!ready || closed || muted) return;
          if ((socket?.bufferedAmount ?? 0) > 256000) {
            fail(
              new APIError(
                "The audio connection is too slow. Reconnect or use recorded voice.",
                0,
                "NETWORK",
              ),
            );
            return;
          }
          send({
            realtimeInput: {
              audio: { data, mimeType: "audio/pcm;rate=16000" },
            },
          });
        },
        level: (value) => {
          if (!closed) cb.level(value);
        },
        playing: (active) => {
          playing = active;
          status();
        },
        error: fail,
        interrupted: () =>
          fail(
            new Error("Audio was interrupted. Reconnect when you are ready."),
          ),
      },
      signal,
    );
    if (closed || signal?.aborted) {
      await audio.close();
      throw cancelled();
    }
    await audio.mute(true);
    if (signal?.aborted) throw cancelled();
    signal?.addEventListener("abort", onAbort, { once: true });
    socket = new WebSocket(
      "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage." +
        credential.apiVersion +
        ".GenerativeService.BidiGenerateContentConstrained?access_token=" +
        encodeURIComponent(credential.token),
    );
    const { responseModalities, speechConfig, systemInstruction, ...rest } =
      credential.setup;
    socket.onopen = () =>
      send({
        setup: {
          ...rest,
          model: "models/" + credential.model,
          generationConfig: { responseModalities, speechConfig },
          systemInstruction: { parts: [{ text: systemInstruction }] },
        },
      });
    setupTimer = setTimeout(
      () =>
        fail(
          new Error("Live voice could not connect. Retry or use voice & text."),
        ),
      15000,
    );
    socket.onmessage = (event) => {
      if (closed) return;
      void (async () => {
        const raw =
          typeof event.data === "string" ? event.data : await event.data.text();
        if (closed) return;
        const message = JSON.parse(raw);
        if (message.error) {
          fail(
            message.error.code === 429
              ? new APIError(
                  "AI quota is temporarily exhausted. Use offline lessons or retry later.",
                  429,
                  "QUOTA_EXCEEDED",
                )
              : new APIError(
                  "Live voice is unavailable for this model or account. Use recorded voice or text.",
                  503,
                  "AI_UNAVAILABLE",
                ),
          );
          return;
        }
        if (message.setupComplete && !ready) {
          clearTimeout(setupTimer);
          await audio!.mute(muted);
          if (closed) return;
          ready = true;
          status();
          resolveReady();
          const previous = history.slice(-20);
          while (previous[0]?.role === "model") previous.shift();
          if (previous.length)
            send({
              clientContent: {
                turns: previous.map((m) => ({
                  role: m.role,
                  parts: [{ text: m.text }],
                })),
                turnComplete: false,
              },
            });
          send({
            clientContent: {
              turns: [
                {
                  role: "user",
                  parts: [
                    {
                      text: "Please greet me briefly and begin our practice with one question.",
                    },
                  ],
                },
              ],
              turnComplete: true,
            },
          });
        }
        const content = message.serverContent;
        if (content) {
          if (content.interrupted) {
            audio!.clear();
            playing = false;
            flush();
            status();
          }
          if (content.inputTranscription?.text) {
            input += content.inputTranscription.text;
            cb.subtitle(input);
          }
          if (content.outputTranscription?.text) {
            output += content.outputTranscription.text;
            cb.subtitle(output);
          }
          for (const part of content.modelTurn?.parts ?? [])
            if (part.inlineData?.data) audio!.push(part.inlineData.data);
          if (content.turnComplete) flush();
        }
        if (message.goAway)
          fail(
            new Error(
              "This Live connection is ending. Reconnect to continue the saved conversation.",
            ),
          );
      })().catch((error) =>
        fail(
          error instanceof Error
            ? error
            : new Error("The Live response could not be read."),
        ),
      );
    };
    socket.onerror = () =>
      fail(
        new APIError(
          "Live connection failed. Check your network, model access, and quota, then reconnect.",
          503,
          "AI_UNAVAILABLE",
        ),
      );
    socket.onclose = (event) =>
      fail(
        new APIError(
          event.code === 1008
            ? "Live access was denied. Check model access and available quota, or use voice & text."
            : "Live connection lost. Your transcript is saved; reconnect to continue.",
          503,
          "AI_UNAVAILABLE",
        ),
      );
    await setupReady;
    if (closed || signal?.aborted) throw cancelled();
    return {
      close,
      async mute(value: boolean) {
        if (closed) return;
        muted = value;
        await audio!.mute(value);
        if (value) send({ realtimeInput: { audioStreamEnd: true } });
        status();
      },
      text(text: string) {
        if (ready && !closed)
          send({
            clientContent: {
              turns: [{ role: "user", parts: [{ text }] }],
              turnComplete: true,
            },
          });
      },
    };
  } catch (error) {
    if (!closed) await close();
    else await closePromise;
    throw error;
  }
}
