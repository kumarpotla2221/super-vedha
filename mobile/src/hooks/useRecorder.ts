import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";
import { File } from "expo-file-system";
import { useCallback, useEffect, useState } from "react";
import { AppState, Platform } from "react-native";
import { transcribe } from "../services/api";
import { fail } from "../store/app";
export function useRecorder() {
  const recorder = useAudioRecorder({
    ...RecordingPresets.HIGH_QUALITY,
    isMeteringEnabled: true,
  });
  const state = useAudioRecorderState(recorder, 100),
    player = useAudioPlayer(null);
  const [uri, setUri] = useState<string | null>(null),
    [busy, setBusy] = useState(false),
    [levels, setLevels] = useState<number[]>([]);
  const stop = useCallback(async () => {
    if (!recorder.getStatus().isRecording) return;
    await recorder.stop();
    setUri(recorder.uri);
    await setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
    });
  }, [recorder]);
  useEffect(() => {
    if (!state.isRecording) return;
    const interval = setInterval(() => {
      const status = recorder.getStatus();
      if (!status.isRecording) return;
      const value =
        status.metering === undefined
          ? 0
          : Math.max(0, Math.min(1, (status.metering + 60) / 60));
      setLevels((v) => [...v.slice(-27), value]);
      if (status.durationMillis >= 60000) void stop().catch(fail);
    }, 100);
    return () => clearInterval(interval);
  }, [recorder, state.isRecording, stop]);
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (s) => {
      if (s !== "active") void stop().catch(fail);
    });
    return () => subscription.remove();
  }, [stop]);
  async function start() {
    const permission = await AudioModule.requestRecordingPermissionsAsync();
    if (!permission.granted)
      throw new Error(
        "Microphone access was denied. Enable it in Android Settings → Apps → Super Vedha → Permissions, or type your answer.",
      );
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    setUri(null);
    setLevels([]);
    await recorder.prepareToRecordAsync();
    recorder.record();
  }
  async function toggle() {
    if (recorder.getStatus().isRecording) await stop();
    else await start();
  }
  async function recognize() {
    if (!uri) throw new Error("Record a short answer first.");
    setBusy(true);
    try {
      let data: string, mimeType: string;
      if (Platform.OS === "web") {
        const blob = await (await fetch(uri)).blob();
        mimeType = blob.type.split(";")[0] || "audio/webm";
        data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(",")[1]);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      } else {
        data = await new File(uri).base64();
        mimeType = "audio/mp4";
      }
      return await transcribe(data, mimeType);
    } finally {
      setBusy(false);
    }
  }
  function play() {
    if (!uri) throw new Error("Record an answer first.");
    player.replace({ uri });
    player.play();
  }
  return {
    recording: state.isRecording,
    duration: state.durationMillis / 1000,
    uri,
    busy,
    levels,
    toggle,
    stop,
    start,
    recognize,
    play,
  };
}
