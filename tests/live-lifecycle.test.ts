import { beforeEach, describe, it, expect, vi } from "vitest";
const state = vi.hoisted(() => ({
  request: vi.fn(),
  create: vi.fn(),
  assertLiveVoiceAvailable: vi.fn(),
  callbacks: null as any,
  audio: {
    mute: vi.fn().mockResolvedValue(undefined),
    clear: vi.fn(),
    push: vi.fn(),
    close: vi.fn().mockResolvedValue(undefined),
  },
}));
vi.mock("../mobile/src/services/api", () => ({
  request: state.request,
  context: () => ({}),
  APIError: class extends Error {
    constructor(
      message: string,
      public status: number,
      public code: string,
    ) {
      super(message);
    }
  },
}));
vi.mock("../mobile/src/services/liveAudio", () => ({
  createLiveAudio: state.create,
}));
vi.mock("../mobile/src/services/liveAvailability", () => ({
  assertLiveVoiceAvailable: state.assertLiveVoiceAvailable,
}));
import { connectLive } from "../mobile/src/services/live";
const credential = {
  token: "short-lived-test-token",
  model: "test-live-model",
  apiVersion: "v1beta",
  expiresAt: new Date(Date.now() + 60000).toISOString(),
  setup: {
    responseModalities: ["AUDIO"],
    systemInstruction: "Practice English.",
  },
};
class Socket {
  static OPEN = 1;
  static instances: Socket[] = [];
  readyState = 0;
  bufferedAmount = 0;
  sent: string[] = [];
  onopen?: () => void;
  onmessage?: (event: { data: string }) => void;
  onerror?: () => void;
  onclose?: (event: { code: number }) => void;
  constructor(_url: string) {
    Socket.instances.push(this);
  }
  send(value: string) {
    this.sent.push(value);
  }
  close() {
    this.readyState = 3;
  }
  open() {
    this.readyState = 1;
    this.onopen?.();
  }
  receive(value: unknown) {
    this.onmessage?.({ data: JSON.stringify(value) });
  }
}
const cb = () => ({
  status: vi.fn(),
  level: vi.fn(),
  message: vi.fn(),
  subtitle: vi.fn(),
  error: vi.fn(),
});
async function ready(signal?: AbortSignal) {
  const callbacks = cb(),
    pending = connectLive("Free Talk", "Test", [], callbacks, signal);
  await vi.waitFor(() => expect(Socket.instances).toHaveLength(1));
  const socket = Socket.instances[0];
  socket.open();
  socket.receive({ setupComplete: {} });
  const controller = await pending;
  return { callbacks, socket, controller };
}
beforeEach(() => {
  vi.clearAllMocks();
  state.assertLiveVoiceAvailable.mockReset();
  Socket.instances = [];
  vi.stubGlobal("WebSocket", Socket);
  state.request.mockResolvedValue(credential);
  state.create.mockImplementation(async (callbacks) => {
    state.callbacks = callbacks;
    return state.audio;
  });
});
describe("Live audio lifetime", () => {
  it("does not request credentials or open audio when Live voice is unavailable", async () => {
    state.assertLiveVoiceAvailable.mockImplementationOnce(() => {
      throw new Error("Use voice & text in this preview.");
    });
    await expect(connectLive("Free Talk", "Test", [], cb())).rejects.toThrow(
      "Use voice & text",
    );
    expect(state.request).not.toHaveBeenCalled();
    expect(state.create).not.toHaveBeenCalled();
    expect(Socket.instances).toHaveLength(0);
  });
  it("does not start audio if a cancelled credential request resolves late", async () => {
    let resolve!: (value: unknown) => void;
    state.request.mockReturnValue(
      new Promise((r) => {
        resolve = r;
      }),
    );
    const abort = new AbortController();
    const pending = connectLive("Free Talk", "Test", [], cb(), abort.signal);
    abort.abort();
    resolve(credential);
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
    expect(state.create).not.toHaveBeenCalled();
  });
  it("ends audio when cancelled while the WebSocket is still connecting", async () => {
    const abort = new AbortController(),
      pending = connectLive("Free Talk", "Test", [], cb(), abort.signal);
    await vi.waitFor(() => expect(Socket.instances).toHaveLength(1));
    abort.abort();
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
    expect(state.audio.close).toHaveBeenCalledTimes(1);
    Socket.instances[0].receive({ setupComplete: {} });
    expect(state.audio.mute).toHaveBeenCalledTimes(1);
  });
  it("keeps the paused state after playback ends while the microphone is muted", async () => {
    const { callbacks, controller } = await ready();
    await controller.mute(true);
    state.callbacks.playing(true);
    expect(callbacks.status).toHaveBeenLastCalledWith("speaking");
    state.callbacks.playing(false);
    expect(callbacks.status).toHaveBeenLastCalledWith("paused");
    await controller.close();
  });
  it("does not transmit queued microphone data after mute or after closing", async () => {
    const { controller, socket } = await ready();
    await controller.mute(true);
    let before = socket.sent.length;
    state.callbacks.input("AAAA");
    expect(socket.sent).toHaveLength(before);
    await controller.mute(false);
    state.callbacks.input("AAAA");
    expect(socket.sent.length).toBeGreaterThan(before);
    await controller.close();
    before = socket.sent.length;
    state.callbacks.input("AAAA");
    socket.receive({ serverContent: { inputTranscription: { text: "late" } } });
    expect(socket.sent).toHaveLength(before);
    expect(state.audio.close).toHaveBeenCalledTimes(1);
  });
});
