"use client";

import { useEffect, useState } from "react";

const labels = { idle: "Copy email address", copied: "Copied", failed: "Could not copy it" };

export function CopyEmail({ email }: { email: string }) {
  const [state, setState] = useState<keyof typeof labels>("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2400);
    return () => clearTimeout(timer);
  }, [state]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setState("copied");
    } catch {
      setState("failed");
    }
  };

  return <button type="button" className="button button-outline" onClick={copy} aria-live="polite">{labels[state]}</button>;
}
