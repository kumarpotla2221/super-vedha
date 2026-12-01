# Super Vedha

**Speak Better. Grow Confident.**

A personal Android English-speaking tutor for a Telugu-speaking learner. Expo SDK 58 / React Native / TypeScript frontend, local SQLite learning data, and a private Node/Express backend for Gemini. No registration, subscriptions, ads, or cloud database.

## Run on Windows

Use Node.js 24 LTS. Commands below use npm.cmd and npx.cmd so PowerShell does not need a script-execution-policy change.

Open PowerShell in this project folder:

    npm.cmd ci
    npm.cmd run setup

Open backend/.env in your editor. Set GEMINI_API_KEY using a key from [Google AI Studio](https://aistudio.google.com/api-keys). Keep the generated BACKEND_ACCESS_TOKEN private. The setup command creates missing environment files and never overwrites existing ones.

Start the backend in one terminal:

    npm.cmd run backend

Start Expo in another:

    npm.cmd run start

Install a development build using one of the methods below. Phone and Windows PC must share Wi-Fi. In **Profile → Connection settings**, enter the PC’s Wi-Fi IPv4 address, port 8787, and the BACKEND_ACCESS_TOKEN from backend/.env. The setup script suggests an address; use ipconfig to check it. Allow Node on your private network if Windows Firewall prompts.

There is no Gemini key inside the mobile app. Android stores pairing details in SecureStore. Browser preview stores pairing details for the browser session.

## Browser preview

    cd mobile
    npx.cmd expo start --web

Or serve an exported build from the project root:

    cd mobile
    npx.cmd expo export --platform web
    cd ..
    npm.cmd run preview:web

Open http://localhost:8081. The exported local preview automatically pairs this browser with the running backend on this PC. If you need to reconnect, use **Profile → Connection settings → Connect this PC automatically**. Manual phone and remote-backend pairing remains available. The local helper only accepts same-origin loopback requests and never returns the Gemini key.

The included preview server sends the cross-origin isolation headers required by SQLite’s browser implementation. A generic static file server may not provide them.

The browser supports the interface, SQLite persistence, lessons, vocabulary, text, and supported browser recording. Native Live PCM is available in the Android development build. Browser Live selection offers a clear recorded-voice/text fallback.

## Android development build

**Local Windows build — no cloud build account required**

1. Install Android Studio and JDK 17.
2. In Android Studio, install Android SDK, Platform Tools, and the build tools required by the generated SDK 58 project.
3. Configure JAVA_HOME to your JDK directory and ANDROID_HOME to your Android SDK directory, normally %LOCALAPPDATA%\Android\Sdk. Add platform-tools to PATH.
4. Enable Developer options and USB debugging on the phone, connect USB, and accept the debugging prompt.
5. Verify adb devices shows your phone.

From mobile:

    npx.cmd expo run:android --device

For subsequent JS-only development:

    npx.cmd expo start --dev-client

Native audio is not bundled in Expo Go. Use your own development build for Live voice. Rebuild after changing native modules or app config. [Official local environment setup](https://docs.expo.dev/get-started/set-up-your-environment/) and [Android tooling guide](https://docs.expo.dev/workflow/android-studio-emulator/).

**Cloud development build — avoids a local Android toolchain**

For a source folder without a Git repository, first run these two lines from the project root, in the same terminal used for EAS:

    $env:EAS_NO_VCS = '1'
    $env:EAS_PROJECT_ROOT = (Get-Location).Path

Then enter mobile and sign into your own Expo account:

    cd mobile

    npx.cmd eas-cli@latest login
    npx.cmd eas-cli@latest build:configure
    npx.cmd eas-cli@latest build --platform android --profile development

Install the resulting APK on the phone, then run npx.cmd expo start --dev-client. EAS availability and free build allowances depend on the account. The local build route does not require EAS.

## Standalone Android APK

From mobile, using the same EAS terminal and project-root environment above:

    npx.cmd eas-cli@latest build --platform android --profile preview

The preview profile requests an installable APK with its JS bundle included. It still needs your personal backend for cloud AI. Pair it using Connection settings after installation. For a production Play Store AAB:

    npx.cmd eas-cli@latest build --platform android --profile production

The production profile disables cleartext Android traffic. Use an HTTPS backend. Development and preview permit local Wi-Fi HTTP through a small Expo config plugin.

A signed local release is also possible with Android Studio after npx.cmd expo prebuild --platform android. Configure your own signing key in the generated Android project before distributing. Do not commit signing keys. [Official APK build instructions](https://docs.expo.dev/build-reference/apk/).

## What is implemented

- Four-step onboarding; locally saved name, English level, learning goals, daily target, language, pace, supported Live voice and correction preference.
- Ivory/indigo design, original V-and-sound-wave icon, an original Vedha portrait, bundled scenario photography, Plus Jakarta Sans / Inter / Noto Sans Telugu, light/dark/system themes.
- Five tabs and stack routes for conversations, lessons, scenarios, interviews, translation, pronunciation, vocabulary, history, revision, and settings.
- Thirty offline lessons in five chapters, with reference audio, speaking prompts, checks and recorded completion.
- Fourteen office scenarios, seven interview categories and twelve everyday role-plays; role/context instructions are sent to Vedha.
- Personalized AI lesson generation using the learner’s goals and previous mistakes; generated lessons are saved for offline use.
- Validated Gemini text responses, bilingual corrections, translation, transcript feedback and qualitative interview review.
- Short replies: at most 25 words plus one question of at most 14 words; no separate repeated praise.
- Clear female Gemini speech for text replies and voice previews, falling back to an identified female device voice, else an English device voice of unknown gender (never an identifiably male one). After a quota error, cloud speech is skipped for 10 minutes so replies are spoken immediately. An explicit Device voice option uses an English device voice without cloud speech quota.
- Recorded voice, local playback, deliberate transcription submission, editable transcript and text fallback. Clips stop at 60 seconds.
- Android Live PCM capture, queued 24 kHz playback, voice activity handled by Gemini, transcription, interruptions, mute, bounded send buffers and explicit reconnect.
- Vocabulary discovery, favorites, conversation word saving, flashcards, quizzes and spaced review.
- Pronunciation reference playback, recording, transcript comparison and saved qualitative practice records.
- Daily speaking challenges, saved conversation transcripts, exportable text, mistake search/filter/revision, and resumable sessions.
- Actual local activity totals, weekly bars, goal rings, streaks and a monthly calendar. No fluency or pronunciation percentages.
- Daily local reminders, haptics, female voice and pace preferences, backup/restore with validation, history deletion and full data reset.

## AI configuration

Defaults checked against Google’s official documentation on **30 November 2026**:

| Purpose                                                       | Configurable default                             |
| ------------------------------------------------------------- | ------------------------------------------------ |
| Text, translation, transcription, lesson generation, feedback | gemini-3.5-flash-lite                            |
| Natural female speech                                         | gemini-3.8-flash-tts                             |
| Live voice                                                    | gemini-3.8-live                                  |
| API version                                                   | v1beta                                           |
| Input / output audio                                          | Mono signed PCM16 little-endian, 16 kHz / 24 kHz |

Google lists free-tier access for these models and India as a supported region. Your project’s eligibility and quota must still be checked in AI Studio. No fixed quota is assumed, no paid fallback is enabled, and 429 responses lead to a useful retry/offline state. [Models](https://aistudio.google.com/docs/models), [pricing](https://aistudio.google.com/docs/pricing), [regions](https://aistudio.google.com/docs/available-regions).

To check your own credentials after setting backend/.env:

    npm.cmd run check:ai -w backend

This makes a small real text request and requests a short-lived Live credential; it does not certify microphone streaming. Model names and supported voices may change; edit backend/.env and the shared preference schema together when changing voice choices.

## Checks and builds

    npm.cmd run check
    npm.cmd run build -w backend
    npm.cmd run start -w backend

The backend production build compiles its sources and shared contracts into backend/dist. Third-party dependencies remain normal npm dependencies. Run npm ci at the repository root before starting it.

    cd mobile
    npx.cmd expo export --platform android --no-bytecode
    npx.cmd expo export --platform web
    npx.cmd expo-doctor

An Android JavaScript export is a bundling check, not an APK or a native-device test. The --no-bytecode option is for this diagnostic export only; normal APK builds keep Hermes bytecode enabled.

The test suite covers repository migrations, transaction behavior, backups, message deletion, correction deduplication, spaced review, real metrics, PCM encoding/resampling, backend access control, validation and quota errors. Rollup uses its official WASM package for compatibility with this Windows machine’s application-control policy.

After starting the exported web preview:

    npm.cmd run test:browser
    node scripts/browser-interactions.mjs
    node scripts/browser-ai.mjs
    node scripts/browser-local-pairing.mjs
    node scripts/browser-female-voice.mjs
    node scripts/verify-female-voice.mjs

These scripts use locally installed Microsoft Edge through Playwright and store screenshots under artifacts/screenshots. browser-ai.mjs and browser-local-pairing.mjs use the configured local Gemini credentials for real integration requests. [Verification details](docs/VERIFICATION.md) distinguish completed checks from remaining device/provider checks.

## Project map

    mobile/src/app/          Expo Router screens
    mobile/src/components/   Reusable UI and recording controls
    mobile/src/constants/    Themes, curriculum, vocabulary, scenarios
    mobile/src/database/     Versioned SQLite schema and typed repository
    mobile/src/hooks/        Foreground practice timing and recording
    mobile/src/services/     AI requests, PCM, Live audio, speech, export, reminders
    mobile/src/store/        Zustand learning state
    mobile/assets/          Bundled portrait, icon, photography
    backend/src/            Express API, Gemini service, tutor prompt
    shared/src/             Zod contracts and shared TypeScript types
    tests/                  Automated repository, audio, metrics and API checks

## Data and privacy

Learning records stay in SQLite on the device. There is no backend learning database. Text is sent to Google when submitted for AI help; recorded clips are sent only when transcription is requested; teacher text is sent for natural female speech playback; Live voice sends audio while connected. Free-tier provider terms may allow content to improve Google products. Exported JSON backups are readable and exclude pairing secrets.

Foreground practice time is logged in short batches; a forced process kill can lose the last few unflushed seconds. User speaking time is shown as unmeasured because recording duration includes silence. Pronunciation guidance compares transcripts; no phoneme assessment service or certified score is implied.

The backend requires a private pairing token, validates inputs/AI outputs, limits request rate and recording size, hides provider errors, and does not log submitted conversations. Use HTTPS for remote hosting and keep the pairing token outside the APK. The settings screen documents these behaviors.

See [Android acceptance tests](docs/ANDROID_TESTING.md), [audio and AI design](docs/AI_AND_AUDIO.md), and [asset credits and original generation prompt](docs/ASSETS.md).
