"use client";

import { createContext, use, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { RideSimulation } from "@/lib/ride-simulation";

const RideContext = createContext<RideSimulation | null>(null);

/** Runs one ride simulation for everything inside it, on one animation loop. */
export function RideProvider({ children }: { children: ReactNode }) {
  const [simulation] = useState(() => new RideSimulation());

  useEffect(() => {
    simulation.begin(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    let last = performance.now();
    let request = requestAnimationFrame(function loop(now) {
      simulation.tick(Math.min(0.05, Math.max(0, now - last) / 1000));
      last = now;
      request = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(request);
  }, [simulation]);

  return <RideContext value={simulation}>{children}</RideContext>;
}

export function useRide() {
  const simulation = use(RideContext);
  if (!simulation) throw new Error("useRide needs a RideProvider above it.");
  const snapshot = useSyncExternalStore(simulation.subscribe, simulation.getSnapshot, simulation.getSnapshot);
  return { simulation, snapshot };
}
