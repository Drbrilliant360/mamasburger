"use client";

import { memo, useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { cx } from "./cx";
import { Icon } from "./Icon";
import styles from "./Sheet.module.css";
import { useSwipeDown } from "./useSwipeDown";

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  side?: "bottom" | "right";
}

interface PanelProps extends Pick<SheetProps, "title" | "children" | "footer" | "onClose"> {
  titleId: string;
  swipe: ReturnType<typeof useSwipeDown>["handlers"];
  frozen: boolean;
}

/**
 * While closing, the panel keeps its last content. The parent may clear its data
 * the moment it closes the sheet, and the sheet must not go blank on its way out.
 */
const Panel = memo(
  function Panel({ title, children, footer, onClose, titleId, swipe }: PanelProps) {
    return (
      <>
        <header className={styles.header} {...swipe}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <button type="button" className={styles.close} aria-label="Close" onClick={onClose}>
            <Icon name="close" size={22} />
          </button>
        </header>
        <div className={styles.body}>{children}</div>
        {footer != null && footer !== false && <footer className={styles.footer}>{footer}</footer>}
      </>
    );
  },
  (_, next) => next.frozen,
);

/* Page scroll lock, shared by every open sheet. Padding replaces the scrollbar so nothing shifts. */
let locks = 0;
function lockScroll() {
  const root = document.documentElement;
  if (locks++ === 0) {
    const scrollbar = window.innerWidth - root.clientWidth;
    root.style.overflow = "hidden";
    if (scrollbar > 0) root.style.paddingRight = `${scrollbar}px`;
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--locks === 0) {
      root.style.overflow = "";
      root.style.paddingRight = "";
    }
  };
}

const settled = (dialog: HTMLDialogElement) =>
  Promise.race([
    Promise.allSettled(dialog.getAnimations().map((animation) => animation.finished)),
    new Promise((resolve) => setTimeout(resolve, 600)),
  ]);

const isOutside = (event: { clientX: number; clientY: number }, element: Element) => {
  const box = element.getBoundingClientRect();
  return (
    event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom
  );
};

export function Sheet({ open, onClose, title, children, footer, side = "bottom" }: SheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);
  const titleId = useId();

  const swipe = useSwipeDown(dialogRef, onClose);
  const resetSwipe = swipe.reset;

  // `present` outlives `open` until the exit finishes. `session` gives each opening fresh content state.
  const [{ wasOpen, present, session, shownSide }, setState] = useState({
    wasOpen: open,
    present: open,
    session: 0,
    shownSide: side,
  });
  if (open !== wasOpen) {
    setState({
      wasOpen: open,
      present: true,
      session: open ? session + 1 : session,
      shownSide: open ? side : shownSide,
    });
  }

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      dialog.removeAttribute("data-closing");
      resetSwipe();
      if (!dialog.open) dialog.showModal();
      return lockScroll();
    }

    if (!dialog.open) return;
    let reopened = false;
    const finish = () => {
      if (!reopened) setState((state) => ({ ...state, present: false }));
    };

    if (CSS.supports("overlay", "auto")) {
      // The page is usable again at once, while CSS plays the exit in the top layer.
      dialog.close();
      void settled(dialog).then(finish);
    } else {
      // Safari and Firefox: play the exit first, then close.
      dialog.setAttribute("data-closing", "");
      void settled(dialog).then(() => {
        if (reopened) return;
        dialog.removeAttribute("data-closing");
        dialog.close();
        finish();
      });
    }
    return () => {
      reopened = true;
    };
  }, [open, resetSwipe]);

  // If the parent removes the sheet while it is open, close it first so focus still returns.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    return () => dialog?.close();
  }, []);

  // Browsers may close a dialog without asking first, for example on a second Escape or back gesture.
  const latest = useRef({ open, onClose });
  useLayoutEffect(() => {
    latest.current = { open, onClose };
  });
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onNativeClose = () => {
      if (latest.current.open && !dialog.open) latest.current.onClose();
    };
    dialog.addEventListener("close", onNativeClose);
    return () => dialog.removeEventListener("close", onNativeClose);
  }, []);

  const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
    const dialog = event.currentTarget;
    // Press and release must both be outside, so dragging a text selection out does not close it.
    if (open && pressedOutside.current && event.target === dialog && isOutside(event, dialog)) onClose();
    pressedOutside.current = false;
  };

  return (
    <dialog
      ref={dialogRef}
      className={cx(styles.sheet, (open ? side : shownSide) === "right" && styles.right)}
      aria-labelledby={titleId}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        if (open) onClose();
      }}
      onPointerDown={(event) => {
        pressedOutside.current = event.target === event.currentTarget && isOutside(event, event.currentTarget);
      }}
      onClick={handleClick}
    >
      {present && (
        <Panel key={session} titleId={titleId} title={title} footer={footer} onClose={onClose} swipe={swipe.handlers} frozen={!open}>
          {children}
        </Panel>
      )}
    </dialog>
  );
}
