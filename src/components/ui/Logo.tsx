import Image from "next/image";

const RATIO = 292 / 311;

/** size is the height in pixels. */
export function Logo({ size = 72, className }: { size?: number; className?: string }) {
  return (
    <Image
      className={className}
      src="/images/logo.webp"
      alt="Big Mamma's Burger"
      width={Math.round(size * RATIO)}
      height={size}
      loading="eager"
      style={{ flex: "none", objectFit: "contain" }}
    />
  );
}
