import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  platform: { OS: "android" },
  expoGo: vi.fn(),
  nativeModule: vi.fn(),
  importAudio: vi.fn(),
}));
vi.mock("../mobile/src/services/livePlatform", () => ({
  isRunningInExpoGo: state.expoGo,
  Platform: state.platform,
  TurboModuleRegistry: { get: state.nativeModule },
}));
vi.mock("react-native-audio-api", () => {
  state.importAudio();
  throw new Error("The native audio library must not load in this runtime.");
});

import {
  createLiveAudio,
  type AudioCallbacks,
} from "../mobile/src/services/liveAudio";
import { canUseLiveVoice } from "../mobile/src/services/liveAvailability";

const callbacks = (): AudioCallbacks => ({
  input: vi.fn(),
  level: vi.fn(),
  playing: vi.fn(),
  error: vi.fn(),
  interrupted: vi.fn(),
});

beforeEach(() => {
  vi.clearAllMocks();
  state.platform.OS = "android";
  state.expoGo.mockReturnValue(false);
  state.nativeModule.mockReturnValue({});
});

describe("Live voice runtime support", () => {
  it("rejects Expo Go before looking up or importing native audio", async () => {
    state.expoGo.mockReturnValue(true);
    expect(canUseLiveVoice()).toBe(false);
    await expect(createLiveAudio(callbacks())).rejects.toThrow(
      "Use voice & text",
    );
    expect(state.nativeModule).not.toHaveBeenCalled();
    expect(state.importAudio).not.toHaveBeenCalled();
  });

  it("keeps browser sessions on recorded voice and text", async () => {
    state.platform.OS = "web";
    expect(canUseLiveVoice()).toBe(false);
    await expect(createLiveAudio(callbacks())).rejects.toThrow(
      "Use voice & text",
    );
    expect(state.nativeModule).not.toHaveBeenCalled();
    expect(state.importAudio).not.toHaveBeenCalled();
  });

  it("retains Live voice for an Android development build", () => {
    expect(canUseLiveVoice()).toBe(true);
  });

  it("handles a development build missing the native module without importing the library", async () => {
    state.nativeModule.mockReturnValue(null);
    await expect(createLiveAudio(callbacks())).rejects.toThrow(
      "install a new Super Vedha Android build",
    );
    expect(state.nativeModule).toHaveBeenCalledWith("AudioAPIModule");
    expect(state.importAudio).not.toHaveBeenCalled();
  });

  it("honors cancellation before checking native audio", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      createLiveAudio(callbacks(), controller.signal),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(state.nativeModule).not.toHaveBeenCalled();
    expect(state.importAudio).not.toHaveBeenCalled();
  });
});
