"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ContactButtons } from "@/features/site/ContactButtons";
import type { Category } from "@/lib/types";
import styles from "./CategoryBar.module.css";

/** A section counts as current once its top passes this far down the screen. */
const LINE = 0.35;

export function CategoryBar({ categories }: { categories: Category[] }) {
  const [current, setCurrent] = useState(categories[0]?.id);
  const scroller = useRef<HTMLElement>(null);
  const marked = useRef<HTMLDivElement>(null);
  /** The tapped category stays marked while the page is still moving to it. */
  const target = useRef<string | null>(null);

  useEffect(() => {
    let frame = 0;
    let settle: ReturnType<typeof setTimeout> | undefined;

    const update = () => {
      frame = 0;
      if (target.current) return;
      let found = categories[0]?.id;
      for (const { id } of categories) {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= window.innerHeight * LINE) found = id;
      }
      setCurrent(found);
    };
    const onScroll = () => {
      clearTimeout(settle);
      settle = setTimeout(() => (target.current = null), 150);
      frame ||= requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      clearTimeout(settle);
    };
  }, [categories]);

  // Keep the marked category in view by moving the bar only, never the page.
  useEffect(() => {
    const bar = scroller.current;
    const link = bar?.querySelector<HTMLElement>("[aria-current]");
    if (!bar || !link) return;
    const box = bar.getBoundingClientRect();
    const place = link.getBoundingClientRect();
    bar.scrollBy({ left: place.left - box.left - (box.width - place.width) / 2 });
  }, [current]);

  // The marked look is a second copy of the bar, clipped to the current category.
  // Moving the clip slides the marker and recolours the words under it together.
  useLayoutEffect(() => {
    const place = () => {
      const link = scroller.current?.querySelector<HTMLElement>("[aria-current]");
      const copy = marked.current;
      if (!link || !copy) return;
      const left = link.offsetLeft;
      const right = copy.offsetWidth - left - link.offsetWidth;
      // The first placing is instant; only moves after that slide.
      requestAnimationFrame(() => copy.setAttribute("data-placed", ""));
      copy.style.clipPath = `inset(${link.offsetTop}px ${right}px ${link.offsetTop}px ${left}px)`;
    };
    place();
    const observer = new ResizeObserver(place);
    if (marked.current) observer.observe(marked.current);
    return () => observer.disconnect();
  }, [current]);

  return (
    <div className={styles.bar}>
      <nav ref={scroller} className={styles.scroller} aria-label="Menu categories">
        <div className={styles.track}>
          <ul className={styles.list}>
            {categories.map((category) => (
              <li key={category.id}>
                <a
                  href={`#${category.id}`}
                  className={styles.link}
                  aria-current={current === category.id ? "true" : undefined}
                  onClick={(event) => {
                    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                    const section = document.getElementById(category.id);
                    if (!section) return;
                    // Same place in the history, so Back never walks through every category tapped.
                    event.preventDefault();
                    window.history.replaceState(window.history.state, "", `#${category.id}`);
                    target.current = category.id;
                    setCurrent(category.id);
                    section.focus({ preventScroll: true });
                    section.scrollIntoView();
                  }}
                >
                  {category.name}
                </a>
              </li>
            ))}
          </ul>
          <div ref={marked} className={`${styles.list} ${styles.marked}`} aria-hidden="true">
            {categories.map((category) => (
              <span key={category.id} className={styles.link}>
                {category.name}
              </span>
            ))}
          </div>
        </div>
      </nav>
      <ContactButtons />
    </div>
  );
}
