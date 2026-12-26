import { useEffect, useEffectEvent } from "react";

/** Runs `task` now, then again `ms` after each run finishes. Runs never overlap. */
export function usePoll(task: () => Promise<unknown>, ms: number, options: { enabled?: boolean; pauseWhenHidden?: boolean } = {}) {
  const { enabled = true, pauseWhenHidden = true } = options;
  const run = useEffectEvent(task);

  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    let running = false;

    const paused = () => pauseWhenHidden && document.hidden;
    const tick = async () => {
      if (stopped || running) return;
      clearTimeout(timer);
      if (paused()) return;
      running = true;
      try {
        await run();
      } finally {
        running = false;
        if (!stopped) timer = setTimeout(tick, ms);
      }
    };
    const wake = () => {
      if (!document.hidden) void tick();
    };

    void tick();
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
    };
  }, [enabled, ms, pauseWhenHidden]);
}
