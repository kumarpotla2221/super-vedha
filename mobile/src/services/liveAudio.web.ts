export type { AudioCallbacks } from "./liveAudio";
export async function createLiveAudio(
  _callbacks: import("./liveAudio").AudioCallbacks,
  _signal?: AbortSignal,
): Promise<{
  mute: (value: boolean) => Promise<void>;
  clear: () => void;
  push: (data: string) => void;
  close: () => Promise<void>;
}> {
  throw new Error(
    "Live voice requires the Android development build. Use recorded voice or text in the browser.",
  );
}
