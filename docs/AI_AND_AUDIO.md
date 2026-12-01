# AI and audio implementation

The exported browser preview can pair automatically with the local backend on this PC. Its loopback-only POST helper checks the exact browser origin, Host and Fetch Metadata, requires a custom header, verifies the existing bearer token against the backend, and returns only browser pairing details with no-store headers. Android and remote backends still use manual pairing.

The permanent Gemini key exists only in backend/.env. Express endpoints require a device-pairing bearer token. The server issues a single-use, thirty-minute Live credential with a one-minute session-start window and model/config constraints. It never sends the permanent provider key to Android.

Text, translation, transcription, generated lessons and session summaries use the Google GenAI SDK and Zod-validated JSON. Live audio uses a separate natural-audio protocol; JSON feedback is requested later from the saved transcript.

The app supplies the learner’s preferences and recent mistakes as context. Text context is bounded to forty turns; Live history is bounded to twenty turns. These bounds control request size and do not imply unlimited memory. Unfinished sessions remain resumable locally.

## Native Live path

1. Request a short-lived credential from the paired backend.
2. Request microphone permission and configure native voice-communication capture/output.
3. Capture approximately 100 ms mono float buffers; use the callback’s actual sample rate.
4. Resample to 16 kHz, clamp samples and encode signed little-endian PCM16 in base64.
5. Send through Google’s constrained WebSocket endpoint with a bounded bufferedAmount.
6. Decode 24 kHz mono PCM reply chunks in order and enqueue into one reusable playback queue.
7. Clear queued audio and invalidate pending decodes when the provider reports interruption.
8. Finalize input/output transcription into the local conversation.
9. Stop the recorder, clear callbacks, disconnect nodes, close the context and deactivate the audio session on exit.

The audio library’s communication route requires device testing; acoustic echo cancellation depends on the phone and route. Gemini handles automatic voice activity and turn-taking. The waveform shows measured input/output amplitude and does not simulate lips or listening activity.

The selected speaking pace is a tutor instruction for Live voice. It is not presented as a precise server-side rate parameter. Text replies use the same selected female voice through Gemini TTS, with natural pace instructions. A device fallback prefers an identified female English voice. Android voices are usually named by code (for example en-in-x-ahp-local) with no gender, so when no female voice is identifiable the fallback uses the best English voice that is not identifiably male, rather than staying silent. After a 429 quota error, cloud speech is skipped for ten minutes so replies are spoken without a long failing request.

## Short replies and female speech

Conversation replies are validated at a maximum of 25 words plus one question of at most 14 words. Separate encouragement is empty; detailed correction fields remain available in the correction sheet. Existing saved feedback and summaries retain their original schema for compatibility.

The authenticated /api/speech endpoint uses gemini-3.8-flash-tts through the Interactions API, with the selected female voice and natural Indian English phrasing. Speech text is sent verbatim with delivery instructions in speech_metadata, not read-aloud stage directions. Interaction storage is disabled. Complete 24 kHz mono WAV audio is played through Expo Audio; pending generation is cancelled and players/files are released on stop. The backend keeps at most twelve recent generated clips in memory to reduce repeat requests.

Natural speech is synthetic, not a human recording. Online generation requires quota and connectivity; fallback uses an identified female device voice, or reports unavailability. Female voice selection and Stop/overlapping-request behavior have regression coverage. [Official TTS guide](https://aistudio.google.com/docs/speech-generation), [free-tier availability](https://aistudio.google.com/docs/pricing#gemini-3.8-flash-tts).

## Recorded voice path

Expo Audio records a short clip with metering. The learner can listen locally. Transcription occurs only on explicit request, using a multipart inline-audio Gemini request through the backend. Android recordings use AAC in an MP4/M4A container; browser recordings retain their supported MIME type.

Recognition can be wrong. Pronunciation practice compares an editable transcript to a target and gives qualitative word suggestions. It does not assess phonemes, accent quality or certified proficiency. Recorded clips include silence, so they are not reported as actual user speaking time.

## Recovery

Network and quota errors preserve the local transcript. The learner can retry, reconnect with a fresh Live credential, use text/recorded voice, or open offline lessons. The app never substitutes a scripted AI conversation for an unavailable provider.

Short recordings are cached for current-screen playback rather than retained as permanent learning-history audio files. Saved history contains text, corrections and feedback.

Primary references checked 30 November 2026:

- [Live overview and PCM specification](https://aistudio.google.com/docs/live-api)
- [Ephemeral credentials](https://aistudio.google.com/docs/live-api/ephemeral-tokens)
- [Expo Audio SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/audio/)
- [React Native Audio API full-duplex guide](https://docs.swmansion.com/react-native-audio-api/docs/guides/building-a-full-duplex-voice-ai-assistant/)
