import { useIsFocused } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { getRepository } from "../database";
import { fail } from "../store/app";
export function usePracticeTimer(active: boolean) {
  const [seconds, setSeconds] = useState(0);
  const pending = useRef(0);
  const total = useRef(0);
  const fractionalMilliseconds = useRef(0);
  const enabled = useRef(active);
  const focused = useIsFocused();
  useEffect(() => {
    enabled.current = active && focused;
  }, [active, focused]);
  useEffect(() => {
    let foreground = AppState.currentState === "active";
    let last = Date.now();
    const flush = () => {
      const n = pending.current;
      pending.current = 0;
      if (n > 0)
        getRepository()
          .then((r) => r.activity(n))
          .catch(fail);
    };
    const sub = AppState.addEventListener("change", (s) => {
      foreground = s === "active";
      last = Date.now();
      if (!foreground) flush();
    });
    const interval = setInterval(() => {
      const now = Date.now();
      const elapsed = Math.max(0, Math.min(2000, now - last));
      last = now;
      if (enabled.current && foreground) {
        fractionalMilliseconds.current += elapsed;
        const delta = Math.floor(fractionalMilliseconds.current / 1000);
        fractionalMilliseconds.current -= delta * 1000;
        if (!delta) return;
        total.current += delta;
        pending.current += delta;
        setSeconds(total.current);
        if (pending.current >= 10) flush();
      }
    }, 1000);
    return () => {
      clearInterval(interval);
      sub.remove();
      flush();
    };
  }, []);
  return seconds;
}
