import type { Preferences } from "@vedha/shared";
import { speechResponseSchema } from "@vedha/shared";
import { toByteArray } from "base64-js";
import {
  createAudioPlayer,
  setAudioModeAsync,
  File,
  Paths,
  Speech,
  Platform,
} from "./speechPlatform";
import { request } from "./api";
import { chooseDeviceVoice, chooseFallbackVoice } from "./femaleVoice";
import { useApp } from "../store/app";
let generation = 0;
let controller: AbortController | undefined;
let cleanup: (() => void) | undefined;
let finish: (() => void) | undefined;
let fallbackNoticeShown = false;
// After a quota error, skip cloud speech for a while so replies are spoken
// immediately with the device voice instead of after a long failing request.
let cloudSpeechPausedUntil = 0;
const QUOTA_PAUSE_MS = 10 * 60 * 1000;
type Options = {
  voice?: Preferences["voice"];
  speed?: Preferences["speed"];
  voiceOutput?: Preferences["voiceOutput"];
  onStart?: () => void;
};
const VOICE_LIST_WAIT_MS = 5000;
/**
 * Android only lists voices after its speech engine starts, which can take a
 * few seconds on a cold start. Resolves undefined if the list did not arrive
 * in time, as opposed to an empty list when no voices exist.
 */
async function loadVoices(): Promise<Speech.Voice[] | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      Speech.getAvailableVoicesAsync(),
      new Promise<undefined>((resolve) => {
        timer = setTimeout(() => resolve(undefined), VOICE_LIST_WAIT_MS);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
/** Starts the device speech engine early so a fallback voice is ready. */
export function warmUpSpeech() {
  if (Platform.OS !== "web")
    void Promise.resolve(Speech.getAvailableVoicesAsync()).catch(() => {});
}
// When the voice list is unavailable, let the engine use its default English voice.
const DEFAULT_ENGLISH = { language: "en-IN", identifier: undefined };
export async function stopSpeaking() {
  generation++;
  controller?.abort();
  controller = undefined;
  const dispose = cleanup,
    done = finish;
  cleanup = undefined;
  finish = undefined;
  dispose?.();
  done?.();
  // Android's engine can take a long time to answer before it has started;
  // never let stopping block the next action.
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    Promise.resolve(Speech.stop()).catch(() => {}),
    new Promise<void>((resolve) => {
      timer = setTimeout(resolve, 1000);
    }),
  ]);
  clearTimeout(timer);
}
export async function speak(
  text: string,
  slow = false,
  onDone?: () => void,
  options: Options = {},
) {
  const stopped = stopSpeaking();
  const id = generation;
  await stopped;
  if (id !== generation) return;
  const p = { ...useApp.getState().preferences, ...options };
  const pace = slow ? "Slow" : p.speed;
  let completed = false;
  const done = () => {
    if (!completed) {
      completed = true;
      onDone?.();
    }
  };
  finish = done;
  const complete = () => {
    if (id !== generation) return;
    cleanup?.();
    cleanup = undefined;
    finish = undefined;
    done();
  };
  if (p.voiceOutput === "Device") {
    try {
      const voices = await loadVoices();
      if (id !== generation) return;
      const voice = voices ? chooseDeviceVoice(voices) : DEFAULT_ENGLISH;
      if (!voice)
        throw new Error(
          "No English device voice is available. Install an English voice in your device's text-to-speech settings.",
        );
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });
      if (id !== generation) return;
      Speech.speak(text, {
        language: voice.language,
        voice: voice.identifier,
        rate: pace === "Slow" ? 0.9 : pace === "Fast" ? 1.08 : 1,
        onStart: options.onStart,
        onDone: complete,
        onStopped: complete,
        onError: () => {
          if (id !== generation) return;
          useApp
            .getState()
            .notify(
              "Device speech playback is unavailable. Check your text-to-speech settings.",
              true,
            );
          complete();
        },
      });
    } catch (error) {
      if (id !== generation) return;
      useApp
        .getState()
        .notify(
          error instanceof Error
            ? error.message
            : "Device speech playback is unavailable.",
          true,
        );
      complete();
    }
    return;
  }
  const attempt = new AbortController();
  controller = attempt;
  const timeout = setTimeout(() => attempt.abort(), 30000);
  try {
    if (Date.now() < cloudSpeechPausedUntil)
      throw Object.assign(new Error("quota"), { status: 429 });
    const audio = speechResponseSchema.parse(
      await request(
        "speech",
        { text, voice: p.voice, pace },
        controller.signal,
      ),
    );
    clearTimeout(timeout);
    if (id !== generation) return;
    let uri = "data:audio/wav;base64," + audio.data;
    let file: File | undefined;
    if (Platform.OS !== "web") {
      file = new File(Paths.cache, "vedha-voice-" + id + ".wav");
      file.create({ overwrite: true });
      file.write(toByteArray(audio.data));
      uri = file.uri;
    }
    cleanup = () => {
      if (file?.exists) file.delete();
    };
    await setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
    });
    if (id !== generation) return;
    const player = createAudioPlayer({ uri }, { updateInterval: 100 });
    const subscription = player.addListener(
      "playbackStatusUpdate",
      (status) => {
        if (id !== generation) return;
        if (status.error) {
          useApp
            .getState()
            .notify(
              "Could not play Vedha's natural voice. Try Device voice in Teacher preferences.",
              true,
            );
          complete();
        } else if (status.didJustFinish) complete();
      },
    );
    cleanup = () => {
      subscription.remove();
      player.remove();
      if (file?.exists) file.delete();
    };
    player.play();
    options.onStart?.();
  } catch (error) {
    clearTimeout(timeout);
    if (id !== generation) return;
    cleanup?.();
    cleanup = undefined;
    const quota =
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      error.status === 429;
    if (quota && Date.now() >= cloudSpeechPausedUntil)
      cloudSpeechPausedUntil = Date.now() + QUOTA_PAUSE_MS;
    try {
      const voices = await loadVoices();
      if (id !== generation) return;
      const voice = voices ? chooseFallbackVoice(voices) : DEFAULT_ENGLISH;
      if (!voice) {
        useApp
          .getState()
          .notify(
            quota
              ? "Natural speech quota is exhausted. Choose Device voice in Teacher preferences, or retry later."
              : "Vedha's natural voice is unavailable. Choose Device voice in Teacher preferences, or retry later.",
            true,
          );
        complete();
        return;
      }
      if (!fallbackNoticeShown) {
        useApp
          .getState()
          .notify(
            "Using this device's voice while Vedha's natural voice is unavailable.",
          );
        fallbackNoticeShown = true;
      }
      Speech.speak(text, {
        language: voice.language,
        voice: voice.identifier,
        rate: pace === "Slow" ? 0.9 : pace === "Fast" ? 1.08 : 1,
        onStart: options.onStart,
        onDone: complete,
        onStopped: complete,
        onError: () => {
          useApp
            .getState()
            .notify(
              "Female speech playback is unavailable. Please retry.",
              true,
            );
          complete();
        },
      });
    } catch {
      complete();
    }
  }
}
