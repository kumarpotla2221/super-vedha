import { isRunningInExpoGo, Platform } from "./livePlatform";

export const liveVoiceUnavailableMessage =
  "Use voice & text in this preview. Live voice is available in the Super Vedha Android app.";

export function canUseLiveVoice() {
  return Platform.OS !== "web" && !isRunningInExpoGo();
}

export function assertLiveVoiceAvailable() {
  if (!canUseLiveVoice()) throw new Error(liveVoiceUnavailableMessage);
}
