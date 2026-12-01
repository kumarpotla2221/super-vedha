import { beforeEach, describe, it, expect, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  request: vi.fn(),
  create: vi.fn(),
  tts: vi.fn(),
  voices: vi.fn(),
  notify: vi.fn(),
  stop: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../mobile/src/services/api", () => ({ request: mocks.request }));
vi.mock("../mobile/src/store/app", () => ({
  useApp: {
    getState: () => ({
      preferences: { voice: "Kore", speed: "Normal" },
      notify: mocks.notify,
    }),
  },
}));
vi.mock("../mobile/src/services/speechPlatform", () => ({
  Platform: { OS: "web" },
  createAudioPlayer: mocks.create,
  setAudioModeAsync: vi.fn().mockResolvedValue(undefined),
  File: class {},
  Paths: {},
  Speech: {
    stop: mocks.stop,
    speak: mocks.tts,
    getAvailableVoicesAsync: mocks.voices,
  },
}));
import { speak, stopSpeaking } from "../mobile/src/services/speech";
beforeEach(async () => {
  await stopSpeaking();
  vi.clearAllMocks();
});
describe("spoken reply lifecycle", () => {
  it("uses device speech directly when selected, without requesting cloud audio", async () => {
    mocks.voices.mockResolvedValue([
      {
        identifier: "en-in-x-ene-local",
        name: "en-in-x-ene-local",
        language: "en-IN",
      },
    ]);
    const done = vi.fn();
    await speak("Hello there.", true, done, { voiceOutput: "Device" });
    expect(mocks.request).not.toHaveBeenCalled();
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.tts).toHaveBeenCalledWith(
      "Hello there.",
      expect.objectContaining({ voice: "en-in-x-ene-local", rate: 0.9 }),
    );
    mocks.tts.mock.calls[0][1].onDone();
    expect(done).toHaveBeenCalledTimes(1);
  });
  it("does not start late device speech after the learner presses stop", async () => {
    let resolve!: (
      voices: { identifier: string; name: string; language: string }[],
    ) => void;
    mocks.voices.mockImplementationOnce(
      () =>
        new Promise((r) => {
          resolve = r;
        }),
    );
    const pending = speak("Hello.", false, undefined, {
      voiceOutput: "Device",
    });
    await vi.waitFor(() => expect(mocks.voices).toHaveBeenCalled());
    await stopSpeaking();
    resolve([
      { identifier: "device", name: "Default English", language: "en-IN" },
    ]);
    await pending;
    expect(mocks.tts).not.toHaveBeenCalled();
    expect(mocks.request).not.toHaveBeenCalled();
  });
  it("explains a missing English device voice without making a cloud request", async () => {
    mocks.voices.mockResolvedValue([]);
    const done = vi.fn();
    await speak("Hello.", false, done, { voiceOutput: "Device" });
    expect(mocks.notify).toHaveBeenCalledWith(
      expect.stringContaining("No English device voice"),
      true,
    );
    expect(mocks.request).not.toHaveBeenCalled();
    expect(mocks.tts).not.toHaveBeenCalled();
    expect(done).toHaveBeenCalledTimes(1);
  });
  it("never starts late cloud audio after the learner presses stop", async () => {
    let resolve!: (value: unknown) => void;
    mocks.request.mockImplementation(
      () =>
        new Promise((r) => {
          resolve = r;
        }),
    );
    const pending = speak("Hello there.");
    await vi.waitFor(() => expect(mocks.request).toHaveBeenCalled());
    await stopSpeaking();
    resolve({ data: "UklGRg==", mimeType: "audio/wav" });
    await pending;
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.tts).not.toHaveBeenCalled();
  });
  it("keeps only the newest voice request when two start together", async () => {
    const player = {
      play: vi.fn(),
      remove: vi.fn(),
      addListener: vi.fn().mockReturnValue({ remove: vi.fn() }),
    };
    mocks.create.mockReturnValue(player);
    mocks.request.mockResolvedValue({
      data: "UklGRg==",
      mimeType: "audio/wav",
    });
    await Promise.all([speak("First reply."), speak("Second reply.")]);
    expect(mocks.request).toHaveBeenCalledTimes(1);
    expect(mocks.request.mock.calls[0][1].text).toBe("Second reply.");
    expect(player.play).toHaveBeenCalledTimes(1);
    await stopSpeaking();
    expect(player.remove).toHaveBeenCalledTimes(1);
  });
  it("does not silently fall back to a male browser voice", async () => {
    mocks.request.mockRejectedValue(new Error("offline"));
    mocks.voices.mockResolvedValue([
      { identifier: "ravi", name: "Microsoft Ravi", language: "en-IN" },
    ]);
    const done = vi.fn();
    await speak("Hello.", false, done);
    expect(mocks.tts).not.toHaveBeenCalled();
    expect(done).toHaveBeenCalledTimes(1);
    expect(mocks.notify).toHaveBeenCalled();
  });
  it("explains exhausted natural speech quota when no female fallback is available", async () => {
    mocks.request.mockRejectedValue(
      Object.assign(new Error("quota"), { status: 429 }),
    );
    mocks.voices.mockResolvedValue([]);
    await speak("Hello.");
    expect(mocks.notify).toHaveBeenCalledWith(
      expect.stringContaining("Natural speech quota is exhausted"),
      true,
    );
    expect(mocks.tts).not.toHaveBeenCalled();
  });
  it("speaks with the default English voice when the Android voice list is slow to load", async () => {
    vi.useFakeTimers();
    try {
      mocks.request.mockRejectedValue(new Error("offline"));
      mocks.voices.mockImplementation(() => new Promise(() => {}));
      const pending = speak("Hello.");
      await vi.advanceTimersByTimeAsync(5000);
      await pending;
      expect(mocks.tts).toHaveBeenCalledWith(
        "Hello.",
        expect.objectContaining({ language: "en-IN", voice: undefined }),
      );
    } finally {
      vi.useRealTimers();
    }
  });
  it("speaks with an Android device voice on quota errors and skips cloud speech afterwards", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      vi.setSystemTime(Date.now() + 24 * 60 * 60 * 1000);
      mocks.request.mockRejectedValue(
        Object.assign(new Error("quota"), { status: 429 }),
      );
      mocks.voices.mockResolvedValue([
        {
          identifier: "en-in-x-ahp-local",
          name: "en-in-x-ahp-local",
          language: "en-IN",
        },
      ]);
      await speak("Hello.");
      expect(mocks.request).toHaveBeenCalledTimes(1);
      expect(mocks.tts).toHaveBeenCalledWith(
        "Hello.",
        expect.objectContaining({ voice: "en-in-x-ahp-local" }),
      );
      await speak("Second reply.");
      expect(mocks.request).toHaveBeenCalledTimes(1);
      expect(mocks.tts).toHaveBeenCalledTimes(2);
      vi.setSystemTime(Date.now() + 11 * 60 * 1000);
      await speak("Later reply.");
      expect(mocks.request).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});
