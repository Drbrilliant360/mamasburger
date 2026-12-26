import { useEffect, useRef, useState } from "react";

/** Three short beeps. Made in the browser, so there is no sound file to load. */
function beep(context: AudioContext) {
  for (const start of [0, 0.25, 0.5]) {
    const at = context.currentTime + start;
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.frequency.value = 880;
    volume.gain.setValueAtTime(0.0001, at);
    volume.gain.exponentialRampToValueAtTime(0.5, at + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
    tone.connect(volume).connect(context.destination);
    tone.start(at);
    tone.stop(at + 0.22);
  }
}

/**
 * Browsers allow sound only after a tap, so it starts off on every visit
 * and the button always shows the true state.
 */
export function useAlerts() {
  const [on, setOn] = useState(false);
  const context = useRef<AudioContext | null>(null);

  // Keep a kitchen tablet awake while it is listening for orders.
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let ended = false;
    const hold = async () => {
      if (document.hidden) return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (ended) void next.release();
        else lock = next;
      } catch {
        /* Low battery or not allowed. Sound still works. */
      }
    };
    void hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      ended = true;
      document.removeEventListener("visibilitychange", hold);
      void lock?.release();
    };
  }, [on]);

  const play = async () => {
    if (!context.current) return;
    if (context.current.state !== "running") await context.current.resume();
    beep(context.current);
  };

  return {
    on,
    toggle: () => {
      if (!on) {
        context.current ??= new AudioContext();
        void play();
      }
      setOn(!on);
    },
    ring: () => {
      if (on) void play();
    },
  };
}
