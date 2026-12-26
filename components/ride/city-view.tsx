"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import poster from "@/assets/images/city.webp";
import type { CityScene } from "@/lib/city-scene";
import { useRide } from "./ride-provider";
import styles from "./city-view.module.css";

/** Pointer movement, in pixels, that still counts as a click and not as a drag. */
const CLICK_TOLERANCE = 6;

export function CityView() {
  const { simulation, snapshot } = useRide();
  const { ride, headline, playing } = snapshot;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pickupRef = useRef<HTMLSpanElement>(null);
  const dropoffRef = useRef<HTMLSpanElement>(null);
  const [scene, setScene] = useState<CityScene | null>(null);

  // Load three.js and build the city. The poster stays if the browser has no WebGL.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let created: CityScene | null = null;

    async function load(target: HTMLCanvasElement) {
      const { createCityScene } = await import("@/lib/city-scene");
      if (cancelled) return;
      const root = getComputedStyle(document.documentElement);
      created = await createCityScene(target, {
        displayFont: root.getPropertyValue("--font-funnel-display") || "sans-serif",
        bodyFont: root.getPropertyValue("--font-funnel-sans") || "sans-serif",
        still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      });
      if (cancelled) created.dispose();
      else setScene(created);
    }
    load(canvas).catch((error: unknown) => console.warn("The 3D city is unavailable, showing a picture instead.", error));

    return () => {
      cancelled = true;
      created?.dispose();
      setScene(null);
    };
  }, []);

  useEffect(() => {
    scene?.setRide(ride);
  }, [scene, ride]);

  // Draw while the city is on screen, and let visitors drag it or pick a street.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!scene || !canvas) return;

    let visible = true;
    let extraFrames = 30; // drawn even while the ride is paused
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      extraFrames = 5;
    });
    observer.observe(canvas);

    const moveFlag = (flag: HTMLElement | null, [x, y]: [number, number]) => {
      if (flag) flag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    };
    let dragging = false;
    const stopFrames = simulation.onFrame(({ dt, playing: moving, position, heading }) => {
      if (!visible || (!moving && extraFrames <= 0)) return;
      extraFrames--;
      const flags = scene.render({ dt: moving || dragging ? dt : 0, position, heading });
      moveFlag(pickupRef.current, flags.pickup);
      moveFlag(dropoffRef.current, flags.dropoff);
    });
    const stopSignals = simulation.onSignal((signal) => {
      if (visible) scene.pulse(signal);
    });

    let lastX = 0;
    let moved = 0;
    const onDown = (event: PointerEvent) => {
      dragging = true;
      lastX = event.clientX;
      moved = 0;
      canvas.setPointerCapture(event.pointerId);
    };
    const onMove = (event: PointerEvent) => {
      if (!dragging) return;
      scene.turn(event.clientX - lastX);
      moved += Math.abs(event.clientX - lastX);
      lastX = event.clientX;
      extraFrames = 60;
    };
    const onUp = (event: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (moved >= CLICK_TOLERANCE) return;
      const box = canvas.getBoundingClientRect();
      const corner = scene.cornerAt(event.clientX - box.left, event.clientY - box.top);
      if (corner) simulation.request(corner);
    };
    const onCancel = () => { dragging = false; };
    const onResize = () => { extraFrames = 5; };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onCancel);
    window.addEventListener("resize", onResize);

    return () => {
      observer.disconnect();
      stopFrames();
      stopSignals();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("resize", onResize);
    };
  }, [scene, simulation]);

  return (
    <div className={styles.view} data-ready={scene !== null}>
      <Image
        className={styles.poster}
        src={poster}
        alt="A small 3D city at dusk in cutaway: streets and buildings on top, a server room below, and a database at the bottom"
        fill
        sizes="(max-width: 940px) 100vw, 60vw"
        loading="eager"
        fetchPriority="high"
      />
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      <span ref={pickupRef} className={styles.flag} aria-hidden="true">Pickup</span>
      <span ref={dropoffRef} className={`${styles.flag} ${styles.dropoff}`} aria-hidden="true">Drop-off</span>
      <div className={styles.controls}>
        <p>{headline}</p>
        <button type="button" className="button" onClick={() => simulation.request()}>Request a ride</button>
        <button type="button" className={styles.toggle} onClick={() => simulation.toggle()} aria-label={playing ? "Pause" : "Play"}>
          <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d={playing ? "M3 1h4v14H3zM9 1h4v14H9z" : "M3 1l11 7-11 7z"} />
          </svg>
        </button>
      </div>
    </div>
  );
}
