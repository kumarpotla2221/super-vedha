import {
  modes,
  type Conversation,
  type Feedback,
  type Message,
  type Mistake,
} from "@vedha/shared";
import { router, useLocalSearchParams } from "expo-router";
import {
  ArrowLeft,
  Keyboard,
  Mic,
  MicOff,
  MoreHorizontal,
  Pause,
  Volume2,
  RotateCcw,
  Send,
  Square,
  X,
} from "lucide-react-native";
import React, { useEffect, useRef, useState } from "react";
import {
  AppState,
  BackHandler,
  KeyboardAvoidingView,
  Modal,
  Keyboard as NativeKeyboard,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import {
  Button,
  IconButton,
  Listen,
  Portrait,
  Row,
  Screen,
  Stack,
  Surface,
  Txt,
  Waveform,
} from "../../components/ui";
import { fonts, radius, useTheme } from "../../constants/theme";
import { getRepository } from "../../database";
import { usePracticeTimer } from "../../hooks/usePracticeTimer";
import { useRecorder } from "../../hooks/useRecorder";
import { APIError, chat } from "../../services/api";
import { connectLive } from "../../services/live";
import {
  canUseLiveVoice,
  liveVoiceUnavailableMessage,
} from "../../services/liveAvailability";
import { speak, stopSpeaking, warmUpSpeech } from "../../services/speech";
import { fail, useApp } from "../../store/app";
import { clockText } from "../../utils/metrics";
export default function Session() {
  const params = useLocalSearchParams<{
      id?: string;
      mode?: string;
      topic?: string;
      instruction?: string;
      duration?: string;
      live?: string;
    }>(),
    c = useTheme(),
    prefs = useApp((s) => s.preferences);
  const [session, setSession] = useState<Conversation | null>(null),
    [messages, setMessages] = useState<Message[]>([]),
    [draft, setDraft] = useState(""),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState("ready"),
    [error, setError] = useState(""),
    [subtitle, setSubtitle] = useState(""),
    [keyboard, setKeyboard] = useState(true),
    [options, setOptions] = useState(false),
    [muted, setMuted] = useState(false),
    [liveActive, setLiveActive] = useState(false),
    [audioLevels, setAudioLevels] = useState<number[]>([]),
    [correction, setCorrection] = useState<Feedback | null>(null),
    [ending, setEnding] = useState(false);
  const [keyboardRaised, setKeyboardRaised] = useState(false);
  const { height: windowHeight, fontScale } = useWindowDimensions();
  const liveAvailable = canUseLiveVoice();
  const compact = keyboardRaised || windowHeight < 740 || fontScale > 1.3;
  useEffect(() => {
    if (Platform.OS === "web") return;
    const show = NativeKeyboard.addListener("keyboardDidShow", () =>
      setKeyboardRaised(true),
    );
    const hide = NativeKeyboard.addListener("keyboardDidHide", () =>
      setKeyboardRaised(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const endingRef = useRef(false);
  const recorder = useRecorder(),
    alive = useRef(true),
    sessionRef = useRef<Conversation | null>(null),
    messageRef = useRef<Message[]>([]),
    call = useRef<Awaited<ReturnType<typeof connectLive>> | null>(null),
    abort = useRef<AbortController | null>(null),
    finishRef = useRef<() => Promise<void>>(async () => {}),
    list = useRef<React.ElementRef<typeof ScrollView>>(null);
  const seconds = usePracticeTimer(
    !!session &&
      !ending &&
      (busy ||
        recorder.recording ||
        (liveActive && status !== "paused") ||
        status === "speaking" ||
        draft.length > 0),
  );
  const secondsRef = useRef(0);
  useEffect(() => {
    secondsRef.current = seconds;
  }, [seconds]);
  useEffect(() => {
    alive.current = true;
    warmUpSpeech();
    let cancelled = false;
    void (async () => {
      const db = await getRepository();
      const existing = params.id
        ? (await db.all<Conversation>("conversations")).find(
            (v) => v.id === params.id,
          )
        : undefined;
      const mode = modes.includes(params.mode as Conversation["mode"])
        ? (params.mode as Conversation["mode"])
        : "Free Talk";
      const item =
        existing ??
        (await db.createConversation(
          (params.topic || mode).slice(0, 200),
          mode,
        ));
      const prior = existing ? await db.messages(item.id) : [];
      if (cancelled) return;
      sessionRef.current = item;
      messageRef.current = prior;
      setSession(item);
      setMessages(prior);
    })().catch(fail);
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      void finishRef.current().catch(fail);
      return true;
    });
    const app = AppState.addEventListener("change", (state) => {
      if (state !== "active") {
        abort.current?.abort();
        setError(
          "Conversation paused while the app was in the background. Retry your answer or reconnect when you are ready.",
        );
        void call.current?.close().catch(fail);
        call.current = null;
        setLiveActive(false);
        setStatus("paused");
        void stopSpeaking();
      }
    });
    return () => {
      cancelled = true;
      alive.current = false;
      abort.current?.abort();
      void call.current?.close().catch(fail);
      void stopSpeaking();
      back.remove();
      app.remove();
      if (sessionRef.current)
        void getRepository()
          .then((db) =>
            db.saveConversation({
              ...sessionRef.current!,
              duration: sessionRef.current!.duration + secondsRef.current,
            }),
          )
          .catch(fail);
    };
  }, [params.id, params.mode, params.topic]);
  useEffect(() => {
    if (
      Number(params.duration) > 0 &&
      seconds >= Number(params.duration) &&
      !ending
    )
      void finishRef.current().catch(fail);
  }, [seconds, params.duration, ending]);
  async function append(message: Message) {
    const current = sessionRef.current;
    if (!current) return;
    const saved = await (
      await getRepository()
    ).saveMessage(current.id, message);
    messageRef.current = [...messageRef.current, saved];
    if (alive.current) setMessages(messageRef.current);
    setTimeout(() => list.current?.scrollToEnd({ animated: true }), 100);
  }
  function report(e: unknown) {
    if (
      !alive.current ||
      endingRef.current ||
      (e instanceof Error && e.name === "AbortError")
    )
      return;
    const text =
      e instanceof Error ? e.message : "The conversation could not continue.";
    setError(text);
    setStatus(
      e instanceof APIError && e.status === 429
        ? "quota"
        : /microphone.*(denied|permission)/i.test(text)
          ? "denied"
          : e instanceof APIError && e.status === 0
            ? "offline"
            : "paused",
    );
  }
  async function send(text: string, retry = false) {
    if (!text.trim() || busy || !session) return;
    setBusy(true);
    setError("");
    setStatus("processing");
    setDraft("");
    abort.current = new AbortController();
    try {
      if (!retry)
        await append({ role: "user", text: text.trim().slice(0, 8000) });
      const feedback = await chat(
        session.mode,
        params.instruction || session.topic,
        messageRef.current,
        abort.current.signal,
      );
      if (!alive.current) return;
      const response = [feedback.reply, feedback.followUpQuestion]
        .filter(Boolean)
        .join("\n\n");
      if (response) await append({ role: "model", text: response });
      setSubtitle(response);
      const db = await getRepository();
      await db.saveMistake(feedback, session.id);
      if (feedback.correctedSentence && prefs.corrections === "Immediate")
        setCorrection(feedback);
      setStatus("ready");
      if (prefs.sound && response) {
        setStatus("speaking");
        // Don't block the controls while the voice downloads; the learner can
        // keep typing, tap Stop, or speak again at any time.
        void speak(
          response,
          false,
          () => {
            if (alive.current) setStatus("ready");
          },
          {
            onStart: () => {
              if (alive.current) setStatus("speaking");
            },
          },
        ).catch(() => {
          if (alive.current) setStatus("ready");
        });
      }
    } catch (e) {
      report(e);
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  async function startLive() {
    if (!session || busy || endingRef.current) return;
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setMuted(false);
    if (call.current) {
      await call.current.close();
      call.current = null;
      setLiveActive(false);
    }
    if (!liveAvailable) {
      setError(liveVoiceUnavailableMessage);
      return;
    }
    setBusy(true);
    setError("");
    setStatus(error ? "reconnecting" : "connecting");
    try {
      await stopSpeaking();
      if (recorder.recording) await recorder.stop();
      call.current = await connectLive(
        session.mode,
        params.instruction || session.topic,
        messageRef.current,
        {
          status: (value) => {
            if (alive.current) {
              setStatus(value);
              setLiveActive(
                value === "listening" ||
                  value === "speaking" ||
                  value === "paused",
              );
            }
          },
          level: (value) => {
            if (alive.current) setAudioLevels((v) => [...v.slice(-27), value]);
          },
          message: (message) => {
            void append(message).catch(fail);
          },
          subtitle: (text) => {
            if (alive.current) setSubtitle(text);
          },
          error: (e) => {
            report(e);
            setLiveActive(false);
            call.current = null;
          },
        },
        controller.signal,
      );
      if (!alive.current || endingRef.current) {
        await call.current.close();
        call.current = null;
      }
    } catch (e) {
      report(e);
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  async function finish() {
    if (endingRef.current || !sessionRef.current) return;
    endingRef.current = true;
    setEnding(true);
    abort.current?.abort();
    await Promise.allSettled([
      call.current?.close(),
      recorder.stop(),
      stopSpeaking(),
    ]);
    call.current = null;
    const item = {
      ...sessionRef.current,
      duration: sessionRef.current.duration + secondsRef.current,
      endedAt: new Date().toISOString(),
    };
    await (await getRepository()).saveConversation(item);
    sessionRef.current = {
      ...item,
      duration: item.duration - secondsRef.current,
    };
    await useApp.getState().refresh();
    router.replace({
      pathname: "/conversation/summary",
      params: { id: item.id },
    });
  }
  useEffect(() => {
    finishRef.current = finish;
  });
  const displayStatus = recorder.recording
    ? "Listening · recording on device"
    : status === "ready"
      ? "Ready when you are"
      : status === "listening"
        ? "Listening to you"
        : status === "speaking"
          ? "Vedha is speaking"
          : status === "processing"
            ? "Vedha is thinking"
            : status === "connecting"
              ? "Connecting Live voice"
              : status === "reconnecting"
                ? "Reconnecting Live voice"
                : status === "quota"
                  ? "AI quota reached"
                  : status === "denied"
                    ? "Microphone permission needed"
                    : status === "offline"
                      ? "Connection unavailable"
                      : "Conversation paused";
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: c.background }}
    >
      <Screen
        scroll={false}
        style={{
          paddingTop: 8,
          paddingHorizontal: 16,
          paddingBottom: compact ? 8 : 16,
          gap: compact ? 6 : 10,
        }}
      >
        <Row
          style={{
            gap: 10,
            paddingBottom: 10,
            borderBottomWidth: 1,
            borderBottomColor: c.border,
          }}
        >
          <IconButton label="Finish and go back" size={40} onPress={finish}>
            <ArrowLeft size={19} color={c.text} />
          </IconButton>
          <Portrait size={40} />
          <Stack gap={0} style={{ flex: 1 }}>
            <Txt kind="h3" numberOfLines={1}>
              Vedha
            </Txt>
            <Row style={{ gap: 6 }}>
              <View
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: 4,
                  backgroundColor:
                    status === "quota" ||
                    status === "offline" ||
                    status === "denied"
                      ? c.error
                      : status === "paused"
                        ? c.faint
                        : c.success,
                }}
              />
              <Txt
                kind="small"
                numberOfLines={1}
                style={{ fontSize: 12, lineHeight: 16, flexShrink: 1 }}
              >
                {displayStatus}
              </Txt>
              <Txt
                kind="small"
                numberOfLines={1}
                style={{ fontSize: 12, lineHeight: 16, flexShrink: 0 }}
              >
                · {clockText((session?.duration ?? 0) + seconds)}
              </Txt>
            </Row>
          </Stack>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="End conversation"
            disabled={ending}
            onPress={() => void finish().catch(fail)}
            style={({ pressed }) => ({
              paddingHorizontal: 12,
              height: 34,
              borderRadius: radius.pill,
              justifyContent: "center",
              backgroundColor: pressed ? c.errorSoft : c.raised,
            })}
          >
            <Txt
              kind="small"
              style={{ fontFamily: fonts.semi, color: c.error }}
            >
              End
            </Txt>
          </Pressable>
          <IconButton
            label="Conversation options"
            size={40}
            onPress={() => setOptions(true)}
          >
            <MoreHorizontal size={19} color={c.text} />
          </IconButton>
        </Row>
        {!compact && (liveActive || recorder.recording) && (
          <Waveform levels={liveActive ? audioLevels : recorder.levels} />
        )}
        <ScrollView
          ref={list}
          style={{ flex: 1 }}
          contentContainerStyle={{ gap: 18, paddingVertical: 12 }}
          keyboardShouldPersistTaps="handled"
        >
          {error && (
            <Surface
              style={{
                padding: 14,
                borderColor: c.error,
                backgroundColor: c.errorSoft,
              }}
            >
              <Txt kind="small" style={{ color: c.error }}>
                {error}
              </Txt>
              <Row style={{ flexWrap: "wrap" }}>
                {messages.at(-1)?.role === "user" && (
                  <Button
                    title="Retry answer"
                    variant="ghost"
                    loading={busy}
                    onPress={() => send(messageRef.current.at(-1)!.text, true)}
                  />
                )}
                <Button
                  title="Connection settings"
                  variant="ghost"
                  onPress={() => {
                    void call.current?.close();
                    router.push("/settings/connection");
                  }}
                />
              </Row>
            </Surface>
          )}
          {!messages.length ? (
            <Stack
              gap={14}
              style={{ paddingVertical: 24, alignItems: "center" }}
            >
              <Portrait size={compact ? 64 : 96} />
              <Stack gap={4} style={{ alignItems: "center" }}>
                <Txt kind="h2" style={{ textAlign: "center" }}>
                  Say hello to Vedha
                </Txt>
                <Txt kind="small" style={{ textAlign: "center" }}>
                  {session?.topic && session.topic !== session.mode
                    ? "Topic: " + session.topic + ". "
                    : ""}
                  Type, record your voice, or tap a starter below.
                </Txt>
              </Stack>
              {!liveActive && (
                <View
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    justifyContent: "center",
                    gap: 8,
                  }}
                >
                  {[
                    "Hi Vedha! How are you?",
                    "Can we talk about my day?",
                    "Please correct my English.",
                  ].map((starter) => (
                    <Pressable
                      key={starter}
                      accessibilityRole="button"
                      accessibilityLabel={"Send: " + starter}
                      disabled={busy}
                      onPress={() => void send(starter)}
                      style={({ pressed }) => ({
                        paddingHorizontal: 14,
                        paddingVertical: 9,
                        borderRadius: radius.pill,
                        borderWidth: 1,
                        borderColor: c.border,
                        backgroundColor: pressed ? c.lavender : c.surface,
                      })}
                    >
                      <Txt
                        kind="small"
                        style={{ color: c.primary, fontFamily: fonts.medium }}
                      >
                        {starter}
                      </Txt>
                    </Pressable>
                  ))}
                </View>
              )}
            </Stack>
          ) : (
            messages.map((message, i) =>
              message.role === "user" ? (
                <View
                  key={message.id ?? i}
                  style={{
                    alignSelf: "flex-end",
                    maxWidth: "84%",
                    backgroundColor: c.primary,
                    paddingVertical: 10,
                    paddingHorizontal: 14,
                    borderRadius: 18,
                    borderBottomRightRadius: 4,
                  }}
                >
                  <Txt style={{ color: c.onPrimary }}>{message.text}</Txt>
                </View>
              ) : (
                <Row
                  key={message.id ?? i}
                  style={{ alignItems: "flex-end", gap: 8, maxWidth: "92%" }}
                >
                  <Portrait size={28} />
                  <View
                    style={{
                      flexShrink: 1,
                      backgroundColor: c.surface,
                      borderWidth: 1,
                      borderColor: c.border,
                      paddingVertical: 10,
                      paddingHorizontal: 14,
                      borderRadius: 18,
                      borderBottomLeftRadius: 4,
                      gap: 6,
                    }}
                  >
                    <Txt>{message.text}</Txt>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Play this reply"
                      onPress={() => void speak(message.text)}
                      hitSlop={8}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 4,
                        alignSelf: "flex-start",
                      }}
                    >
                      <Volume2 size={14} color={c.primary} />
                      <Txt
                        kind="small"
                        style={{
                          fontSize: 12,
                          lineHeight: 16,
                          color: c.primary,
                          fontFamily: fonts.medium,
                        }}
                      >
                        Play
                      </Txt>
                    </Pressable>
                  </View>
                </Row>
              ),
            )
          )}
          {status === "processing" && (
            <Row style={{ gap: 8 }}>
              <Portrait size={28} />
              <View
                style={{
                  backgroundColor: c.surface,
                  borderWidth: 1,
                  borderColor: c.border,
                  paddingVertical: 10,
                  paddingHorizontal: 14,
                  borderRadius: 18,
                  borderBottomLeftRadius: 4,
                }}
              >
                <Txt kind="small">Vedha is thinking…</Txt>
              </View>
            </Row>
          )}
          {liveActive && subtitle && (
            <Txt kind="small" style={{ textAlign: "center" }}>
              {subtitle}
            </Txt>
          )}
          {recorder.uri && !recorder.recording && (
            <Row style={{ flexWrap: "wrap" }}>
              <Button title="Listen" variant="ghost" onPress={recorder.play} />
              <Button
                title="Transcribe answer"
                variant="secondary"
                loading={recorder.busy}
                onPress={async () => {
                  const text = await recorder.recognize();
                  if (text) {
                    setDraft(text);
                    setKeyboard(true);
                  } else
                    setError(
                      "No clear speech was recognized. Try a shorter answer in a quiet place.",
                    );
                }}
              />
            </Row>
          )}
        </ScrollView>
        {!liveAvailable && params.live === "1" && (
          <Txt kind="small">{liveVoiceUnavailableMessage}</Txt>
        )}
        {liveAvailable &&
          !liveActive &&
          params.live === "1" &&
          status !== "connecting" && (
            <Button
              title={error ? "Reconnect Live voice" : "Connect Live voice"}
              variant="secondary"
              loading={busy}
              onPress={startLive}
            />
          )}
        {keyboard && (
          <Row
            style={{
              gap: 6,
              paddingLeft: 14,
              paddingRight: 5,
              paddingVertical: 5,
              borderWidth: 1,
              borderColor: c.border,
              borderRadius: 26,
              backgroundColor: c.surface,
              alignItems: "flex-end",
            }}
          >
            <TextInput
              accessibilityLabel="Your message to Vedha"
              placeholder="Type your message…"
              placeholderTextColor={c.faint}
              value={draft}
              onChangeText={setDraft}
              multiline
              maxLength={8000}
              style={{
                flex: 1,
                maxHeight: compact ? 80 : 120,
                minHeight: 42,
                paddingVertical: 10,
                color: c.text,
                fontSize: 16,
                fontFamily: fonts.body,
              }}
            />
            <IconButton
              label="Send message"
              size={42}
              variant={draft.trim() && !busy ? "primary" : "soft"}
              onPress={async () => {
                if (liveActive && call.current && draft.trim()) {
                  await append({ role: "user", text: draft.trim() });
                  call.current.text(draft.trim());
                  setDraft("");
                } else await send(draft);
              }}
            >
              <Send
                size={18}
                color={draft.trim() && !busy ? c.onPrimary : c.primary}
              />
            </IconButton>
          </Row>
        )}
        <Row style={{ justifyContent: "space-evenly", alignItems: "flex-end" }}>
          <IconButton
            caption={liveActive ? (muted ? "Unmute" : "Mute") : "Stop voice"}
            label={
              liveActive
                ? muted
                  ? "Unmute microphone"
                  : "Mute microphone"
                : "Stop speech playback"
            }
            size={44}
            onPress={async () => {
              if (call.current) {
                await call.current.mute(!muted);
                setMuted(!muted);
              } else await stopSpeaking();
            }}
          >
            {muted ? (
              <MicOff size={19} color={c.error} />
            ) : (
              <Pause size={19} color={c.muted} />
            )}
          </IconButton>
          <IconButton
            caption={
              liveActive
                ? muted
                  ? "Muted"
                  : "Listening"
                : recorder.recording
                  ? "Stop"
                  : "Speak"
            }
            size={60}
            variant={recorder.recording || muted ? "soft" : "primary"}
            label={
              liveActive
                ? muted
                  ? "Unmute microphone"
                  : "Mute microphone"
                : recorder.recording
                  ? "Stop recording"
                  : "Record answer"
            }
            onPress={async () => {
              if (call.current) {
                await call.current.mute(!muted);
                setMuted(!muted);
                return;
              }
              await stopSpeaking();
              try {
                NativeKeyboard.dismiss();
                await recorder.toggle();
              } catch (e) {
                report(e);
              }
            }}
          >
            {recorder.recording ? (
              <Square size={22} color={c.error} />
            ) : muted ? (
              <MicOff size={24} color={c.error} />
            ) : (
              <Mic size={26} color={c.onPrimary} />
            )}
          </IconButton>
          <IconButton
            caption={keyboard ? "Hide keys" : "Type"}
            label="Show or hide keyboard"
            size={44}
            onPress={() => setKeyboard(!keyboard)}
          >
            <Keyboard size={19} color={c.muted} />
          </IconButton>
          <IconButton
            caption="Repeat"
            size={44}
            label="Repeat last response"
            onPress={async () => {
              const reply = [...messages]
                .reverse()
                .find((m) => m.role === "model");
              if (reply) await speak(reply.text);
              else
                useApp
                  .getState()
                  .notify(
                    "Vedha’s first response will appear after you send a message.",
                  );
            }}
          >
            <RotateCcw size={19} color={c.muted} />
          </IconButton>
        </Row>
      </Screen>
      <Modal
        transparent
        visible={options || !!correction}
        animationType="slide"
        onRequestClose={() => {
          setOptions(false);
          setCorrection(null);
        }}
      >
        <View
          style={{
            flex: 1,
            justifyContent: "flex-end",
            backgroundColor: "#0006",
          }}
        >
          <Surface
            style={{
              borderBottomLeftRadius: 0,
              borderBottomRightRadius: 0,
              paddingBottom: 36,
              maxHeight: "85%",
            }}
          >
            <Row style={{ justifyContent: "space-between" }}>
              <Txt kind="h2">
                {correction ? "A gentler way to say it" : "Your conversation"}
              </Txt>
              <IconButton
                label="Close sheet"
                onPress={() => {
                  setOptions(false);
                  setCorrection(null);
                }}
              >
                <X size={18} color={c.text} />
              </IconButton>
            </Row>
            {correction ? (
              <ScrollView>
                <Stack>
                  <Txt kind="small">
                    You said: {correction.originalSentence}
                  </Txt>
                  <Txt kind="h3" style={{ color: c.success }}>
                    {correction.correctedSentence}
                  </Txt>
                  <Txt>{correction.englishExplanation}</Txt>
                  {correction.teluguExplanation && (
                    <Txt kind="telugu">{correction.teluguExplanation}</Txt>
                  )}
                  <Listen text={correction.correctedSentence} />
                  <Button
                    title="I understand"
                    onPress={async () => {
                      const db = await getRepository();
                      const saved = (
                        await db.all<Mistake>("grammar_mistakes")
                      ).find(
                        (item) =>
                          item.originalSentence === correction.originalSentence,
                      );
                      if (saved) await db.reviewMistake(saved, "Reviewed");
                      await useApp.getState().refresh();
                      setCorrection(null);
                    }}
                  />
                </Stack>
              </ScrollView>
            ) : (
              <Stack>
                {liveAvailable && (
                  <Button
                    title="Connect Live voice"
                    variant="secondary"
                    onPress={async () => {
                      setOptions(false);
                      await startLive();
                    }}
                  />
                )}
                <Button
                  title="Use voice & text"
                  variant="secondary"
                  onPress={async () => {
                    await call.current?.close();
                    call.current = null;
                    setLiveActive(false);
                    setStatus("ready");
                    setOptions(false);
                  }}
                />
                <Button
                  title="Teacher preferences"
                  variant="ghost"
                  onPress={async () => {
                    await call.current?.close();
                    call.current = null;
                    setLiveActive(false);
                    await recorder.stop();
                    await stopSpeaking();
                    setStatus("paused");
                    setOptions(false);
                    router.push("/settings");
                  }}
                />
                <Txt kind="small">
                  Your transcript is saved on this device. Live audio streams to
                  Google while connected. Recorded audio is sent only when you
                  tap Transcribe answer.
                </Txt>
              </Stack>
            )}
          </Surface>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}
