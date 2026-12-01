import { describe, it, expect } from "vitest";
import { toByteArray } from "base64-js";
import { metrics, compareTranscript } from "../mobile/src/utils/metrics";
import { pcm16, pcmLevel } from "../mobile/src/services/pcm";
import { lessons } from "../mobile/src/constants/content";
import {
  office,
  interviews,
  roleplays,
} from "../mobile/src/constants/scenarios";
describe("truthful activity metrics", () => {
  it("starts with real zeros", () => {
    const m = metrics([], 15, new Date(2026, 10, 30));
    expect(m.total).toBe(0);
    expect(m.current).toBe(0);
    expect(m.progress).toBe(0);
  });
  it("uses a one-minute streak threshold and keeps yesterday active", () => {
    const m = metrics(
      [
        { id: "2026-11-27", seconds: 60 },
        { id: "2026-11-28", seconds: 60 },
        { id: "2026-11-29", seconds: 60 },
        { id: "2026-11-30", seconds: 30 },
      ],
      15,
      new Date(2026, 10, 30),
    );
    expect(m.current).toBe(3);
    expect(m.longest).toBe(3);
    expect(m.today).toBe(30);
  });
  it("does not treat similar words as a phoneme score", () => {
    expect(compareTranscript("Hello world", "hello world")).toContain(
      "not phoneme",
    );
    expect(compareTranscript("I work from home", "I walk home")).toContain(
      "work",
    );
  });
});
describe("PCM transport", () => {
  it("clips and encodes little-endian signed 16-bit samples", () => {
    const bytes = toByteArray(
      pcm16(new Float32Array([-2, -1, 0, 1, 2]), 16000),
    );
    const v = new DataView(bytes.buffer);
    expect([0, 1, 2, 3, 4].map((i) => v.getInt16(i * 2, true))).toEqual([
      -32768, -32768, 0, 32767, 32767,
    ]);
  });
  it("resamples to the actual Gemini input rate", () => {
    const data = pcm16(new Float32Array(4800).fill(0.5), 48000);
    expect(toByteArray(data).length).toBe(3200);
    expect(pcmLevel(data)).toBeCloseTo(0.5, 3);
  });
});
describe("offline curriculum coverage", () => {
  it("contains all chapters and requested scenario categories with valid checks", () => {
    expect(lessons).toHaveLength(30);
    expect(new Set(lessons.map((l) => l.chapter)).size).toBe(5);
    expect(new Set(lessons.map((l) => l.id)).size).toBe(30);
    for (const l of lessons) expect(l.options[l.answer]).toBe(l.phrase);
    expect(office).toHaveLength(14);
    expect(interviews).toHaveLength(7);
    expect(roleplays).toHaveLength(12);
  });
});
