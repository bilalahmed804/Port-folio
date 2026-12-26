"use client";

import { useSyncExternalStore } from "react";

const subscribe = (onChange: () => void) => {
  const timer = setInterval(onChange, 10_000);
  return () => clearInterval(timer);
};
const now = () =>
  new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Karachi" });

/** The local time, for clients in other time zones. It is left out of the server's HTML, which would be out of date. */
export function KarachiTime() {
  return useSyncExternalStore(subscribe, now, () => null);
}
