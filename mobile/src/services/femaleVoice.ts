type DeviceVoice = {
  identifier: string;
  name: string;
  language: string;
  quality?: string;
};
export function chooseFemaleVoice<T extends DeviceVoice>(
  voices: T[],
): T | undefined {
  const knownFemale =
    /\b(neerja|heera|zira|hazel|susan|linda|aria|jenny|sonia|samantha|karen|moira|tessa|victoria|salli|joanna|kendra|kimberly|ivy|emma|amy)\b|english.*female|female.*english/i;
  return voices
    .filter(
      (voice) =>
        /^en([_-]|$)/i.test(voice.language) &&
        knownFemale.test(voice.name + " " + voice.identifier),
    )
    .sort((a, b) => score(b) - score(a))[0];
}

const knownMale =
  /\b(ravi|prabhat|hemant|david|mark|george|james|guy|ryan|daniel|alex|fred|tom|aaron|arthur|rishi|brian|matthew|joey|justin|russell|male)\b/i;

/**
 * Fallback when the natural voice fails: an identified female voice first,
 * otherwise an English voice of unknown gender (e.g. Android's "en-in-x-…"
 * codes), but never a voice that is identifiably male.
 */
export function chooseFallbackVoice<T extends DeviceVoice>(
  voices: T[],
): T | undefined {
  return (
    chooseFemaleVoice(voices) ??
    chooseDeviceVoice(
      voices.filter(
        (voice) => !knownMale.test(voice.name + " " + voice.identifier),
      ),
    )
  );
}

export function chooseDeviceVoice<T extends DeviceVoice>(
  voices: T[],
): T | undefined {
  // Android's "-network" voices are neural and sound far more natural than
  // the offline "-local" ones; the engine falls back to local when offline.
  const deviceScore = (voice: DeviceVoice) =>
    score(voice) + (/-network$/i.test(voice.identifier) ? 40 : 0);
  return voices
    .filter((voice) => /^en([_-]|$)/i.test(voice.language))
    .sort((a, b) => deviceScore(b) - deviceScore(a))[0];
}
function score(voice: DeviceVoice) {
  return (
    (/^en[-_]IN$/i.test(voice.language) ? 100 : 0) +
    (/natural|neural/i.test(voice.name) ? 60 : 0) +
    (voice.quality === "Enhanced" ? 20 : 0)
  );
}
