import { useEffect, useRef } from "react";

/** While something is open over the page, the phone's Back button closes it instead of leaving the page. */
export function useBackCloses(open: boolean, close: () => void) {
  const latest = useRef(close);
  useEffect(() => {
    latest.current = close;
  });

  useEffect(() => {
    if (!open) return;
    const page = window.location.href;
    let gone = false;
    window.history.pushState({ ...window.history.state, panel: true }, "", page);
    const onBack = () => {
      gone = true;
      latest.current();
    };
    window.addEventListener("popstate", onBack);
    return () => {
      window.removeEventListener("popstate", onBack);
      // Closed another way: take our extra step out again. Not after going on to another page.
      if (!gone && window.history.state?.panel && window.location.href === page) window.history.back();
    };
  }, [open]);
}
