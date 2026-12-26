import Image from "next/image";
import type { ReactNode } from "react";
import { cx } from "./cx";
import styles from "./FoodImage.module.css";

/**
 * Photos shot on plain white. They are blended into the tile, so the white
 * becomes the tile colour. Add a file here only if its background is white.
 */
const ON_WHITE = new Set([
  "/images/burger-caramelized.webp",
  "/images/burger-cheese.webp",
  "/images/burger-mushroom.webp",
  "/images/smash-caramelized.webp",
  "/images/smash-mushroom.webp",
  "/images/wings-dipped.webp",
]);

const drawings: Record<"burger" | "side" | "drink", ReactNode> = {
  burger: (
    <path d="M10 28a22 16 0 0 1 44 0zM8 34h48M12 40c4 0 4 4 8 4s4-4 8-4 4 4 8 4 4-4 8-4 4 4 8 4M10 49h44v2a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5zM24 21h.1M32 18h.1M40 21h.1" />
  ),
  side: (
    <path d="M14 30h36l-5 26H19zM14 30c6 7 30 7 36 0M19 31V14h6v20M25 33V8h7v27M32 34V11h7v23M39 33V17h6v14" />
  ),
  drink: <path d="M16 20h32l-4 36H20zM13 20h38v-6H13zM32 14l4-9h7M18 34h28" />,
};

export interface FoodImageProps {
  src?: string;
  alt: string;
  tile: "sand" | "peach" | "lilac" | "terracotta";
  kind?: keyof typeof drawings;
  priority?: boolean;
  sizes?: string;
  className?: string;
}

export function FoodImage({
  src,
  alt,
  tile,
  kind = "burger",
  priority,
  sizes = "(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw",
  className,
}: FoodImageProps) {
  const onWhite = src !== undefined && ON_WHITE.has(src);

  return (
    <div className={cx(styles.tile, styles[tile], onWhite && styles.onWhite, className)}>
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          preload={priority}
          fetchPriority={priority ? "high" : undefined}
        />
      ) : (
        <svg className={styles.drawing} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
          {drawings[kind]}
        </svg>
      )}
    </div>
  );
}
