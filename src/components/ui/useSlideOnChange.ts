import { useLayoutEffect, useRef } from "react";

const MOVE: KeyframeAnimationOptions = { duration: 240, easing: "cubic-bezier(0.23, 1, 0.32, 1)" };

/**
 * When something joins or leaves a list, the rest slide to their new places
 * instead of jumping. `keys` names the children of the list, in order.
 */
export function useSlideOnChange<T extends HTMLElement>(keys: (string | number)[]) {
  const list = useRef<T>(null);
  const before = useRef<Map<string | number, { x: number; y: number }>>(new Map());

  useLayoutEffect(() => {
    const children = [...(list.current?.children ?? [])] as HTMLElement[];
    const old = before.current;
    const now = new Map(children.map((child, i) => [keys[i]!, { x: child.offsetLeft, y: child.offsetTop }]));
    before.current = now;

    const changed = old.size !== now.size || keys.some((key) => !old.has(key));
    if (old.size === 0 || !changed) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    children.forEach((child, i) => {
      const from = old.get(keys[i]!);
      const to = now.get(keys[i]!)!;
      if (!from) {
        child.animate([{ opacity: 0 }, { opacity: 1 }], MOVE);
      } else if (!still && (from.x !== to.x || from.y !== to.y)) {
        // "add" stacks on a slide that is still running, so quick changes never jump.
        child.animate([{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)` }, { transform: "translate(0, 0)" }], {
          ...MOVE,
          composite: "add",
        });
      }
    });
  });

  return list;
}
