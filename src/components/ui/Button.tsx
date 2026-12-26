"use client";

import Link from "next/link";
import type { ComponentProps, MouseEvent, ReactNode } from "react";
import { cx } from "./cx";
import { LinkPending } from "./LinkPending";
import styles from "./Button.module.css";

interface Look {
  variant?: "primary" | "outline" | "text";
  size?: "md" | "lg";
  full?: boolean;
  loading?: boolean;
  children?: ReactNode;
}

const look = ({ variant = "primary", size = "md", full, loading }: Look, className?: string) =>
  cx(styles.button, styles[variant], styles[size], full && styles.full, loading && styles.loading, className);

export type ButtonProps = Look & ComponentProps<"button">;

/** Defaults to type="button". Pass type="submit" inside forms. */
export function Button({ variant, size, full, loading, className, children, onClick, type = "button", ...rest }: ButtonProps) {
  // While loading the button stays focusable, but clicks and form submits stop here.
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (loading) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    onClick?.(event);
  };

  return (
    <button
      {...rest}
      type={type}
      className={look({ variant, size, full, loading }, className)}
      aria-busy={loading || undefined}
      aria-disabled={loading || rest["aria-disabled"]}
      onClick={handleClick}
    >
      {children}
    </button>
  );
}

export type ButtonLinkProps = Look & ComponentProps<typeof Link>;

export function ButtonLink({ variant, size, full, loading, className, children, onClick, ...rest }: ButtonLinkProps) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (loading) event.preventDefault();
    else onClick?.(event);
  };

  return (
    <Link
      {...rest}
      className={look({ variant, size, full, loading }, className)}
      aria-busy={loading || undefined}
      aria-disabled={loading || rest["aria-disabled"]}
      onClick={handleClick}
    >
      {children}
      <LinkPending />
    </Link>
  );
}
