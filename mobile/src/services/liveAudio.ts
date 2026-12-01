import { assertLiveVoiceAvailable } from "./liveAvailability";
import { TurboModuleRegistry } from "./livePlatform";
import { pcm16, pcmLevel, rms } from "./pcm";
export type AudioCallbacks = {
  input: (data: string) => void;
  level: (level: number) => void;
  playing: (active: boolean) => void;
  error: (error: Error) => void;
  interrupted: () => void;
};
export async function createLiveAudio(
  callbacks: AudioCallbacks,
  signal?: AbortSignal,
) {
  const assertActive = () => {
    if (signal?.aborted)
      throw Object.assign(new Error("Live connection cancelled."), {
        name: "AbortError",
      });
  };
  assertActive();
  assertLiveVoiceAvailable();
  if (!TurboModuleRegistry.get("AudioAPIModule"))
    throw new Error(
      "Live voice is unavailable in this app build. Use voice & text, or install a new Super Vedha Android build.",
    );
  let module: typeof import("react-native-audio-api");
  try {
    module = await import("react-native-audio-api");
  } catch {
    throw new Error(
      "Native Live audio is unavailable. Install the Android development build, or use recorded voice and text.",
    );
  }
  assertActive();
  const { AudioContext, AudioRecorder, AudioManager } = module;
  const permission = await AudioManager.requestRecordingPermissions();
  assertActive();
  if (permission !== "Granted")
    throw new Error(
      "Microphone access was denied. Enable it in Android app permissions, or use text.",
    );
  AudioManager.setSystemOptions({
    ios: {
      category: "playAndRecord",
      mode: "voiceChat",
      options: ["defaultToSpeaker"],
    },
    android: { mode: "inCommunication", communicationDevice: "speaker" },
  });
  await AudioManager.setAudioSessionActivity(true);
  let context: InstanceType<typeof AudioContext> | undefined,
    recorder: InstanceType<typeof AudioRecorder> | undefined;
  try {
    assertActive();
    context = new AudioContext({
      sampleRate: 24000,
      androidOutputProfile: "voiceCommunication",
    });
    const ctx = context,
      queue = ctx.createBufferQueueSource();
    queue.connect(ctx.destination);
    recorder = new AudioRecorder({
      androidInputPreset: "voiceCommunication",
      iosVoiceProcessing: true,
    });
    const input = recorder;
    let muted = false,
      closed = false,
      started = false,
      epoch = 0,
      queued = 0,
      decoding = Promise.resolve();
    queue.onbufferended = () => {
      queued = Math.max(0, queued - 1);
      if (!queued) callbacks.playing(false);
    };
    input.onError((e) => callbacks.error(new Error(e.message)));
    const result = input.onAudioReady(
      { sampleRate: 16000, bufferLength: 1600, channelCount: 1 },
      ({ buffer, numFrames }) => {
        if (muted || closed) return;
        const samples = buffer.getChannelData(0).subarray(0, numFrames);
        callbacks.level(Math.min(1, rms(samples) * 5));
        callbacks.input(pcm16(samples, buffer.sampleRate));
      },
    );
    if (result.status === "error") throw new Error(result.message);
    AudioManager.observeAudioInterruptions(true);
    const interruption = AudioManager.addSystemEventListener(
      "interruption",
      (event) => {
        if (event.type === "began") callbacks.interrupted();
      },
    );
    const recording = await input.start();
    if (recording.status === "error") {
      interruption.remove();
      throw new Error(recording.message);
    }
    if (signal?.aborted) {
      interruption.remove();
      assertActive();
    }
    return {
      async mute(value: boolean) {
        if (closed) return;
        muted = value;
        if (value) {
          await input.pause();
          callbacks.level(0);
        } else await input.resume();
      },
      clear() {
        epoch++;
        queue.clearBuffers();
        queued = 0;
        callbacks.playing(false);
      },
      push(data: string) {
        const generation = epoch;
        decoding = decoding
          .then(async () => {
            if (closed || generation !== epoch) return;
            const buffer = await ctx.decodePCMInBase64(data, 24000, 1);
            if (closed || generation !== epoch) return;
            queued++;
            queue.enqueueBuffer(buffer);
            if (!started) {
              queue.start();
              started = true;
            }
            callbacks.playing(true);
            callbacks.level(Math.min(1, pcmLevel(data) * 5));
          })
          .catch((e) =>
            callbacks.error(
              e instanceof Error ? e : new Error("Audio playback failed."),
            ),
          );
      },
      async close() {
        if (closed) return;
        closed = true;
        epoch++;
        input.clearOnAudioReady();
        input.clearOnError();
        interruption.remove();
        try {
          await input.stop();
        } finally {
          try {
            if (started) queue.stop();
            queue.disconnect();
            await ctx.close();
          } finally {
            await AudioManager.setAudioSessionActivity(false);
            callbacks.level(0);
          }
        }
      },
    };
  } catch (error) {
    recorder?.clearOnAudioReady();
    recorder?.clearOnError();
    try {
      await recorder?.stop();
    } finally {
      try {
        await context?.close();
      } finally {
        await AudioManager.setAudioSessionActivity(false);
      }
    }
    throw error;
  }
}
