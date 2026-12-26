import { useCallback, useEffect, useRef, type PointerEvent, type RefObject } from "react";

const PHONE = "(max-width: 767.98px)";
const REDUCED = "(prefers-reduced-motion: reduce)";
/** Same curve and times as Sheet.module.css, so the page behind fades in step with the sheet. */
const CURVE = "cubic-bezier(0.32, 0.72, 0, 1)";
const ENTER = 340;
const EXIT = 240;
/** A flick faster than this closes the sheet however short it is. Pixels per millisecond. */
const FLICK = 0.3;

interface Drag {
  pointerId: number;
  startY: number;
  /** Where the sheet already was, so it can be caught while still moving. */
  from: number;
  height: number;
  y: number;
  samples: { time: number; y: number }[];
  shade: Animation;
}

/**
 * Lets people pull a bottom sheet down to close it. While the finger is down the
 * sheet follows it exactly; on release it settles from where it is.
 */
export function useSwipeDown(dialogRef: RefObject<HTMLDialogElement | null>, onDismiss: () => void) {
  const drag = useRef<Drag | null>(null);
  const shade = useRef<Animation | null>(null);

  const reset = useCallback(() => {
    shade.current?.cancel();
    shade.current = null;
    drag.current = null;
    const style = dialogRef.current?.style;
    if (!style) return;
    style.transform = "";
    style.transition = "";
    style.transitionDuration = "";
  }, [dialogRef]);

  useEffect(() => () => shade.current?.cancel(), []);

  const fadeShade = (dialog: HTMLElement, from: number, to: number, duration: number) => {
    const next = dialog.animate([{ opacity: from }, { opacity: to }], {
      duration,
      easing: CURVE,
      // Stays put when closing, until the sheet is opened again.
      fill: to === 0 ? "forwards" : "none",
      pseudoElement: "::backdrop",
    });
    shade.current?.cancel();
    shade.current = next;
  };

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    const dialog = dialogRef.current;
    if (!dialog?.open || drag.current || !event.isPrimary || event.button !== 0) return;
    if (!window.matchMedia(PHONE).matches || (event.target as Element).closest("button, a")) return;

    const from = new DOMMatrixReadOnly(getComputedStyle(dialog).transform).m42;
    const track = dialog.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1000, fill: "both", pseudoElement: "::backdrop" });
    track.pause();
    shade.current?.cancel();
    shade.current = track;
    drag.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      from,
      height: dialog.offsetHeight,
      y: from,
      samples: [{ time: event.timeStamp, y: event.clientY }],
      shade: track,
    };
    track.currentTime = (Math.max(0, from) / dialog.offsetHeight) * 999;
    dialog.style.transition = "none";
    dialog.style.transform = `translateY(${from}px)`;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const dialog = dialogRef.current;
    const now = drag.current;
    if (!dialog || !now || event.pointerId !== now.pointerId) return;
    const pulled = now.from + event.clientY - now.startY;
    // Upwards there is nothing more to see, so it resists.
    now.y = pulled >= 0 ? pulled : -24 * (1 - Math.exp(pulled / 120));
    now.samples.push({ time: event.timeStamp, y: event.clientY });
    while (now.samples.length > 2 && event.timeStamp - now.samples[0]!.time > 100) now.samples.shift();
    dialog.style.transform = `translateY(${now.y}px)`;
    now.shade.currentTime = Math.min(1, Math.max(0, now.y) / now.height) * 999;
  };

  const release = (event: PointerEvent<HTMLElement>, cancelled: boolean) => {
    const dialog = dialogRef.current;
    const now = drag.current;
    if (!dialog || !now || event.pointerId !== now.pointerId) return;
    drag.current = null;

    const first = now.samples[0]!;
    const time = event.timeStamp - first.time;
    const speed = time > 0 ? (event.clientY - first.y) / time : 0;
    const progress = Math.min(1, Math.max(0, now.y) / now.height);
    const reduced = window.matchMedia(REDUCED).matches;
    const dismiss = !cancelled && now.y > 0 && (speed > FLICK || (progress > 0.4 && speed > -0.1));

    dialog.style.transition = "";
    if (dismiss) {
      // A hard flick leaves faster than a slow pull.
      const duration = Math.round(Math.min(EXIT, Math.max(140, (now.height - now.y) / Math.max(speed, 0.1))));
      dialog.style.transitionDuration = `${duration}ms`;
      if (!reduced) dialog.style.transform = "";
      fadeShade(dialog, 1 - progress, 0, duration);
      onDismiss();
    } else {
      dialog.style.transform = "";
      fadeShade(dialog, 1 - progress, 1, ENTER);
    }
  };

  return {
    reset,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: (event: PointerEvent<HTMLElement>) => release(event, false),
      onPointerCancel: (event: PointerEvent<HTMLElement>) => release(event, true),
    },
  };
}
