# Physical Android acceptance tests

These checks need a real Android phone. Provider integration has been tested with the configured Gemini project, but physical checks were not executed because no Android device or local Java/Android SDK was available.

## Before the first session

- Install a development APK, open all five tabs, and complete the four onboarding steps.
- Restart the app and verify name, goals, voice, language, theme and daily target persist.
- Check 360 dp and a larger phone, enlarged Android font size, dark mode, gesture navigation and keyboard resize.
- Pair to the PC over Wi-Fi. Verify an incorrect token is rejected and the correct token is accepted without an AI request.
- Turn Wi-Fi off. Verify offline lessons, saved vocabulary, mistakes, history and progress still open.

## Recording and text fallback

- Deny microphone access; verify the guidance and text field remain usable.
- Grant access, record English, stop, and listen locally before any upload.
- Request transcription, check recognized text, edit an error, then send it.
- Repeat with Telugu in the translator.
- Record through the 60-second limit and verify recording stops.
- Background the app while recording and verify capture stops.
- Interrupt with a phone call or another audio app; verify resources are released and retry works.
- Test a silent clip and a noisy clip. The app must not invent spoken text or a pronunciation score.

## Live voice

- Use Android 12 or newer for the native communication route supported by the audio library.
- Connect Live voice; verify microphone permission and short-lived token handling.
- Speak in English and Telugu; confirm actual input/output transcriptions and heard replies.
- Verify natural turn-taking and interrupt Vedha while she speaks. Old queued reply audio must stop.
- Test speakerphone and headphones separately for echo and routing.
- Mute/unmute, change to voice/text, repeat a response, and end.
- Background the app and verify capture/playback stop.
- Drop Wi-Fi, reconnect, and confirm the saved transcript remains available.
- Let the provider send a session-ending signal; use explicit reconnect and confirm a new token is obtained.
- Test a quota-limited project; check the quota message and offline routes.
- Verify no waveform moves when no measured audio is available.

## Learning and data

- Complete a lesson’s check and at least ten seconds of deliberate practice. Reopen the app and confirm completion.
- Save a word, revise it successfully, and check its later due date. Mark it forgotten and check the shorter interval.
- Request a personalized lesson, restart offline, and open the saved lesson.
- Save a correction, mark it reviewed/mastered, search it, and filter by category.
- End an office session and an interview. Generate feedback. Interview feedback must be labeled qualitative.
- Export a transcript and a full JSON backup. Restore it into a fresh app and check data.
- Attempt an invalid backup; existing data must remain intact.
- Delete one conversation; its saved vocabulary and mistake notebook must remain.
- Enable the 7 p.m. reminder, grant Android notification permission and verify delivery. Disable it and verify cancellation.
- Clear all data, confirm the action, and verify onboarding returns and pairing is cleared.

Record phone model, Android version, build profile, Gemini models, route (speaker/headphones), findings and screenshots before considering the app ready for daily production use.
