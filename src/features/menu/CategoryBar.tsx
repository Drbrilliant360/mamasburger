"use client";

import { useEffect, useRef, useState } from "react";
import type { Category } from "@/lib/types";
import styles from "./CategoryBar.module.css";

/** A section counts as current once its top passes this far down the screen. */
const LINE = 0.35;

export function CategoryBar({ categories }: { categories: Category[] }) {
  const [current, setCurrent] = useState(categories[0]?.id);
  const list = useRef<HTMLUListElement>(null);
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
    const bar = list.current;
    const link = bar?.querySelector<HTMLElement>("[aria-current]");
    if (!bar || !link) return;
    const box = bar.getBoundingClientRect();
    const place = link.getBoundingClientRect();
    bar.scrollBy({ left: place.left - box.left - (box.width - place.width) / 2 });
  }, [current]);

  return (
    <nav className={styles.bar} aria-label="Menu categories">
      <ul ref={list} className={styles.list}>
        {categories.map((category) => (
          <li key={category.id}>
            <a
              href={`#${category.id}`}
              className={styles.link}
              aria-current={current === category.id ? "true" : undefined}
              onClick={() => {
                target.current = category.id;
                setCurrent(category.id);
              }}
            >
              {category.name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
