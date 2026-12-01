import { fromByteArray, toByteArray } from "base64-js";
export function pcm16(
  samples: Float32Array,
  sourceRate: number,
  targetRate = 16000,
) {
  const count = Math.floor((samples.length * targetRate) / sourceRate),
    bytes = new Uint8Array(count * 2),
    view = new DataView(bytes.buffer);
  for (let i = 0; i < count; i++) {
    const at = (i * sourceRate) / targetRate,
      low = Math.floor(at),
      fraction = at - low;
    const sample =
      (samples[low] ?? 0) * (1 - fraction) +
      (samples[low + 1] ?? samples[low] ?? 0) * fraction;
    const clipped = Math.max(-1, Math.min(1, sample));
    view.setInt16(
      i * 2,
      Math.round(clipped * (clipped < 0 ? 32768 : 32767)),
      true,
    );
  }
  return fromByteArray(bytes);
}
export function rms(samples: Float32Array) {
  if (!samples.length) return 0;
  return Math.sqrt(samples.reduce((n, s) => n + s * s, 0) / samples.length);
}
export function pcmLevel(base64: string) {
  const bytes = toByteArray(base64);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let energy = 0;
  const count = Math.floor(bytes.length / 2);
  for (let i = 0; i < count; i++)
    energy += (view.getInt16(i * 2, true) / 32768) ** 2;
  return count ? Math.sqrt(energy / count) : 0;
}
