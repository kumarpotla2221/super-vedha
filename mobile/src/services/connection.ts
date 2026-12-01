import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
export type Connection = { url: string; token: string };
const key = "vedha.connection";
let memory: Connection | undefined;
let localPairing: Promise<Connection> | undefined;
let revision = 0;
const fallback = () => ({
  url: process.env.EXPO_PUBLIC_BACKEND_URL ?? "http://localhost:8787",
  token: "",
});
export function canPairThisPC() {
  return (
    Platform.OS === "web" &&
    typeof window !== "undefined" &&
    ["localhost", "127.0.0.1"].includes(window.location.hostname)
  );
}
async function fetchLocalConnection(
  replaceExisting: boolean,
): Promise<Connection> {
  if (!canPairThisPC()) throw new Error("Use manual pairing for this device.");
  const started = revision;
  const response = await fetch("/__local/pair", {
    method: "POST",
    headers: { "X-Vedha-Local-Pair": "1" },
    credentials: "omit",
    signal: AbortSignal.timeout(5000),
  });
  const value = await response.json().catch(() => ({}));
  if (
    !response.ok ||
    typeof value.url !== "string" ||
    typeof value.token !== "string"
  )
    throw new Error(
      value.error ??
        "Use the exported preview server to connect this PC automatically.",
    );
  if (revision !== started && !replaceExisting) return memory ?? fallback();
  await saveConnection({ url: value.url, token: value.token });
  return memory!;
}
export async function pairThisPC(): Promise<Connection> {
  return fetchLocalConnection(true);
}
export async function connection(): Promise<Connection> {
  if (!memory) {
    const raw =
      Platform.OS === "web"
        ? sessionStorage.getItem(key)
        : await SecureStore.getItemAsync(key);
    memory = raw ? JSON.parse(raw) : fallback();
  }
  if (memory!.token || !canPairThisPC()) return memory!;
  if (!localPairing)
    localPairing = fetchLocalConnection(false).finally(() => {
      localPairing = undefined;
    });
  try {
    return await localPairing;
  } catch {
    return memory ?? fallback();
  }
}
export async function saveConnection(value: Connection) {
  const url = new URL(value.url);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password
  )
    throw new Error("Use a valid backend HTTP or HTTPS address.");
  const local =
    /^(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(
      url.hostname,
    );
  if (url.protocol === "http:" && !local)
    throw new Error("Use HTTPS for a remote backend.");
  if (value.token.trim().length < 16)
    throw new Error(
      "Enter a pairing token of at least 16 characters from backend/.env.",
    );
  const next = {
    url: value.url.replace(/\/+$/, ""),
    token: value.token.trim(),
  };
  const raw = JSON.stringify(next);
  if (Platform.OS === "web") sessionStorage.setItem(key, raw);
  else await SecureStore.setItemAsync(key, raw);
  revision++;
  memory = next;
}
export async function clearConnection() {
  revision++;
  memory = undefined;
  if (Platform.OS === "web") sessionStorage.removeItem(key);
  else await SecureStore.deleteItemAsync(key);
}
