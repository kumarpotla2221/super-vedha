import { describe, it, expect } from "vitest";
import {
  chooseDeviceVoice,
  chooseFallbackVoice,
  chooseFemaleVoice,
} from "../mobile/src/services/femaleVoice";
describe("natural voice fallback selection", () => {
  const ravi = {
    identifier: "ravi",
    name: "Microsoft Ravi",
    language: "en-IN",
  };
  const heera = {
    identifier: "heera",
    name: "Microsoft Heera",
    language: "en-IN",
  };
  const android = {
    identifier: "en-in-x-ahp-local",
    name: "en-in-x-ahp-local",
    language: "en-IN",
  };
  it("prefers an identified female voice", () => {
    expect(chooseFallbackVoice([android, ravi, heera])).toBe(heera);
  });
  it("uses an Android voice of unknown gender instead of staying silent", () => {
    expect(chooseFallbackVoice([ravi, android])).toBe(android);
  });
  it("never uses an identifiably male voice", () => {
    expect(chooseFallbackVoice([ravi])).toBeUndefined();
    expect(
      chooseFallbackVoice([
        { identifier: "en-us-male", name: "English Male", language: "en-US" },
      ]),
    ).toBeUndefined();
  });
});
describe("female device speech selection", () => {
  it("does not pick the first English voice when it is male", () => {
    const male = {
      identifier: "ravi",
      name: "Microsoft Ravi",
      language: "en-IN",
    };
    const female = {
      identifier: "heera",
      name: "Microsoft Heera",
      language: "en-IN",
    };
    expect(chooseFemaleVoice([male, female])).toBe(female);
    expect(chooseFemaleVoice([male])).toBeUndefined();
  });
  it("prefers a natural Indian female voice and never guesses an unknown voice gender", () => {
    const voices = [
      { identifier: "zira", name: "Microsoft Zira", language: "en-US" },
      { identifier: "unknown", name: "Default English", language: "en-IN" },
      {
        identifier: "neerja",
        name: "Microsoft Neerja Online (Natural)",
        language: "en-IN",
      },
    ];
    expect(chooseFemaleVoice(voices)?.identifier).toBe("neerja");
    expect(chooseFemaleVoice([voices[1]])).toBeUndefined();
  });
});

describe("explicit device voice selection", () => {
  it("prefers the natural-sounding network Indian English voice when the learner chooses device speech", () => {
    const network = {
      identifier: "en-in-x-ene-network",
      name: "en-in-x-ene-network",
      language: "en-IN",
    };
    const local = {
      identifier: "en-in-x-ene-local",
      name: "en-in-x-ene-local",
      language: "en-IN",
    };
    const us = {
      identifier: "en-us-x-iom-local",
      name: "en-us-x-iom-local",
      language: "en-US",
    };
    expect(chooseDeviceVoice([network, us, local])).toBe(network);
    expect(chooseFemaleVoice([network, us, local])).toBeUndefined();
  });
  it("does not use an unrelated language when English is unavailable", () => {
    expect(
      chooseDeviceVoice([
        { identifier: "telugu", name: "Telugu", language: "te-IN" },
      ]),
    ).toBeUndefined();
  });
});
