import { localDay } from "../database/core";
export function metrics(
  activity: { id: string; seconds: number }[],
  target: number,
  now = new Date(),
) {
  const days = new Map(activity.map((a) => [a.id, a.seconds]));
  const today = days.get(localDay(now)) ?? 0;
  let current = 0,
    longest = 0,
    run = 0,
    previous = "";
  for (const item of activity
    .filter((a) => a.seconds >= 60)
    .sort((a, b) => a.id.localeCompare(b.id))) {
    const d = new Date(item.id + "T12:00:00");
    d.setDate(d.getDate() - 1);
    run = previous === localDay(d) ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = item.id;
  }
  const cursor = new Date(now);
  if ((days.get(localDay(cursor)) ?? 0) < 60)
    cursor.setDate(cursor.getDate() - 1);
  while ((days.get(localDay(cursor)) ?? 0) >= 60) {
    current++;
    cursor.setDate(cursor.getDate() - 1);
  }
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - 6 + i);
    return {
      day: localDay(d),
      label: d.toLocaleDateString("en", { weekday: "short" }),
      seconds: days.get(localDay(d)) ?? 0,
    };
  });
  return {
    today,
    total: activity.reduce((s, a) => s + a.seconds, 0),
    current,
    longest,
    week,
    progress: Math.min(1, today / (target * 60)),
    remaining: Math.max(0, target - Math.floor(today / 60)),
  };
}
export function compareTranscript(target: string, actual: string) {
  const normalize = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  const wanted = normalize(target),
    heard = normalize(actual);
  if (!heard.length)
    return "No clear speech was recognized. Try again in a quiet room, or type what you said.";
  if (wanted.join(" ") === heard.join(" "))
    return "The recognized words match the target. This checks the transcript, not phoneme-level pronunciation. Listen to your recording and compare rhythm and stress.";
  const missing = wanted.filter((w) => !heard.includes(w));
  return (
    "The transcript differs from the target." +
    (missing.length
      ? " Practice these words slowly: " +
        [...new Set(missing)].join(", ") +
        "."
      : " Compare word order with the reference.") +
    " Speech recognition can make mistakes; this is qualitative guidance."
  );
}
export const clockText = (s: number) =>
  Math.floor(s / 60)
    .toString()
    .padStart(2, "0") +
  ":" +
  Math.floor(s % 60)
    .toString()
    .padStart(2, "0");
