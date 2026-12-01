# Verification — 30 November 2026

## Completed

| Check | Result |
| --- | --- |
| Mobile TypeScript | Passed |
| Backend TypeScript | Passed |
| Expo ESLint | Passed, no warnings |
| Automated tests | 37 passed in 8 test files |
| Backend production compilation | Passed |
| Isolated Android native prebuild and config plugins | Passed |
| Compiled backend health and authenticated pairing | Passed |
| Browser production export | Passed |
| Android JavaScript export | Passed with --no-bytecode |
| Onboarding and main-screen browser walkthrough | Passed without runtime errors |
| Vocabulary save and spaced revision | Passed |
| Lesson check, foreground practice timer and persisted completion | Passed |
| Qualitative pronunciation comparison | Passed |
| Unpaired-provider recovery and preserved transcript | Passed |
| Saved history, dark theme, 360 px and desktop layouts | Passed |
| Real backend pairing and Gemini conversation through the interface | Passed |
| Fresh local browser automatic pairing and real Gemini reply | Passed |
| Local reconnect button and cross-origin pairing rejection | Passed |
| Short chat answers and actual female WAV playback in browser | Passed |
| Female voice preview, selection and no male fallback | Passed |
| Late speech cancellation and overlapping voice requests | Passed |
| Real AI session summary and persisted mistakes through the interface | Passed |
| Real generated lesson saved and opened through the interface | Passed |

Real-provider integration checks used the configured local credentials, not canned replies:

- Validated bilingual text feedback.
- Telugu-to-English translation with teaching explanation.
- Personalized lesson generation.
- Transcript analysis and next-lesson feedback.
- Recorded WAV speech recognition using a public Google speech fixture.
- Single-use constrained Live credentials.
- A real Live connection and streamed PCM response.
- The Android client’s exact WebSocket setup with streamed 16 kHz PCM input, live transcription and streamed PCM output.

A real female speech sample and word-count check are recorded in artifacts/female-voice-verification.json and artifacts/vedha-female-sample.wav. The browser playback and voice-preview check is scripts/browser-female-voice.mjs.

Provider results are recorded locally in artifacts/provider-verification.json. Browser screenshots are under artifacts/screenshots. Test contexts are isolated; their sample activity is not seeded into the application.

## Android build

The initial preview APK was submitted to Expo before the later browser-pairing and female-speech updates. Use the APK instructions in README.md to build the current source. The original build status is:

[Build status and logs](https://expo.dev/accounts/kumarpotla/projects/super-vedha/builds/0d27590e-6c24-46f0-995a-8f5460e48405)

Native configuration includes system-theme support and safe areas. Regression tests cover call cancellation and muted audio state.

Local Hermes bytecode generation was blocked by this Windows machine’s application-control policy. The Android JavaScript export succeeded using the CLI’s supported --no-bytecode diagnostic option. The cloud APK build uses its normal native/Hermes build pipeline.

Expo Doctor passed its local checks; the remote Expo config-schema check could not finish because its HTTPS connection repeatedly failed. There was no reported local dependency mismatch. The cloud native build is tracked separately above.

## Physical device checks still required

No physical Android device or local Java/Android SDK was available for device acceptance testing. Server-side streaming success does not certify native microphone routing, echo cancellation, interruptions, notification delivery, Android keyboard layout, or hardware-back behavior.

Use [ANDROID_TESTING.md](ANDROID_TESTING.md) on the installed APK before treating device audio behavior as verified. No pronunciation or fluency score is invented to fill these gaps.
