"use client";

import { Icon } from "@/components/icon";
import { fareFor, type LogEntry, type Point } from "@/lib/ride-simulation";
import { useRide } from "./ride-provider";
import styles from "./system-panels.module.css";

const verbColor: Record<LogEntry["verb"], string> = {
  POST: styles.coral,
  PATCH: styles.coral,
  SAVE: styles.gold,
  EMIT: styles.sky,
};
const formatPoint = (point: Point) => `[${point.join(", ")}]`;

export function SystemPanels() {
  const { snapshot } = useRide();
  const { ride, status, driver, log } = snapshot;

  return (
    <div className={styles.panels}>
      <section className={styles.panel}>
        <h2><Icon name="nodejs" />Server log</h2>
        <ol className={styles.code}>
          {log.map((entry) => (
            <li key={entry.key}>
              <span className={styles.dim}>{entry.time}</span>{" "}
              <b className={verbColor[entry.verb]}>{entry.verb.padEnd(5)}</b> {entry.text}
            </li>
          ))}
        </ol>
      </section>
      <section className={styles.panel}>
        <h2><Icon name="mongodb" />Ride in MongoDB</h2>
        <pre className={styles.code}>
          {"{\n  _id: "}<span className={styles.sky}>{ride.id}</span>
          {"\n  status: "}<span key={status} className={styles.changed}>{`"${status}"`}</span>
          {"\n  pickup: "}<span className={styles.gold}>{formatPoint(ride.pickup)}</span>
          {"\n  drop: "}<span className={styles.gold}>{formatPoint(ride.dropoff)}</span>
          {"\n  driver: "}<span className={styles.gold}>{formatPoint(driver)}</span>
          {"\n  fare: "}<span className={styles.sky}>{fareFor(ride.blocks)}</span>
          {"\n}"}
        </pre>
      </section>
      <p className={styles.note}>
        Simulated ride-sharing demo, sample data.
        <span data-needs-city> Click any street to ride there.</span>
      </p>
    </div>
  );
}
