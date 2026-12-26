"use client";

import { useLinkStatus } from "next/link";
import { useEffect, useState } from "react";

/** Inside a link button: marks it as busy while the next page is still on its way. */
export function LinkPending() {
  const { pending } = useLinkStatus();
  const [slow, setSlow] = useState(false);
  // Most pages are ready at once. Only a real wait deserves a spinner.
  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setSlow(true), 120);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [pending]);
  return <span hidden data-pending={slow || undefined} />;
}
