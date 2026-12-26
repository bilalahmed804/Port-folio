"use client";

import { useEffect, useRef } from "react";
import { fareFor, type Point, type RideStatus } from "@/lib/ride-simulation";
import { useRide } from "./ride-provider";
import styles from "./ride-screens.module.css";

const statusLabel: Record<RideStatus, string> = {
  requested: "Requested",
  accepted: "Accepted",
  on_trip: "On the trip",
  completed: "Completed",
  cancelled: "Cancelled",
};
const isOver = (status: RideStatus) => status === "completed" || status === "cancelled";

export function AdminPanel({ className = "" }: { className?: string }) {
  const { rides } = useRide().snapshot;
  const earnings = rides.reduce((sum, ride) => sum + (ride.status === "completed" ? fareFor(ride.blocks) : 0), 0);
  const totals = [
    { label: "Rides", value: rides.length },
    { label: "Active", value: rides.filter((ride) => !isOver(ride.status)).length },
    { label: "Earnings", value: `Rs ${earnings.toLocaleString("en-US")}` },
  ];

  return (
    <div className={`${styles.admin} ${className}`}>
      <h4>Admin panel</h4>
      <dl className={styles.totals}>
        {totals.map((total) => (
          <div key={total.label}><dt>{total.label}</dt><dd>{total.value}</dd></div>
        ))}
      </dl>
      <table>
        <thead><tr><th scope="col">Ride</th><th scope="col">Status</th><th scope="col">Fare</th></tr></thead>
        <tbody>
          {rides.slice(0, 5).map((ride) => (
            <tr key={ride.id}>
              <td>#{ride.id}</td>
              <td><span className={styles.status} data-status={ride.status}>{statusLabel[ride.status]}</span></td>
              <td>Rs {ride.status === "cancelled" ? 0 : fareFor(ride.blocks)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// The phone's map: one unit of the city grid is 10 units of the drawing.
const toMap = ([x, y]: Point): [number, number] => [5 + x * 10, 12 + y * 10];
const toPath = (path: Point[]) => `M${path.map((point) => toMap(point).join(" ")).join("L")}`;
const mapBlocks = Array.from({ length: 8 * 15 }, (_, i) => {
  const [column, row] = [(i % 8) - 1, Math.floor(i / 8) - 4];
  return { x: 6.4 + column * 10, y: 13.4 + row * 10, isPark: (column * 3 + row * 5) % 11 === 0 };
});

export function RiderApp() {
  const { simulation, snapshot } = useRide();
  const { ride, headline, detail, progress } = snapshot;
  const carRef = useRef<SVGGElement>(null);

  // The car moves on every frame, so it skips React and writes to the drawing directly.
  useEffect(
    () =>
      simulation.onFrame(({ position, heading }) => {
        const [x, y] = toMap(position);
        const degrees = (-heading * 180) / Math.PI;
        carRef.current?.setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${degrees.toFixed(0)})`);
      }),
    [simulation],
  );

  const [pickupX, pickupY] = toMap(ride.pickup);
  const [dropoffX, dropoffY] = toMap(ride.dropoff);
  const [startX, startY] = toMap(ride.toPickup[0]);

  return (
    <div className={styles.app}>
      <svg viewBox="0 -10 70 112" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
        <rect x="-20" y="-40" width="120" height="190" fill="#cfe0ea" />
        {mapBlocks.map((block) => (
          <rect key={`${block.x},${block.y}`} x={block.x} y={block.y} width="7.2" height="7.2" rx="1.2" fill={block.isPark ? "#a9d9a4" : "#fff"} />
        ))}
        <path d={toPath(ride.toPickup)} stroke="#7fb6d6" strokeWidth="1.6" strokeDasharray="2.2 1.8" fill="none" />
        <path d={toPath(ride.trip)} stroke="#ff5a2c" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" fill="none" />
        <circle cx={pickupX} cy={pickupY} r="2.6" fill="#0d2233" />
        <circle cx={pickupX} cy={pickupY} r="1" fill="#fff" />
        <circle cx={dropoffX} cy={dropoffY} r="2.8" fill="#ff5a2c" />
        <circle cx={dropoffX} cy={dropoffY} r="1" fill="#fff" />
        <g ref={carRef} transform={`translate(${startX} ${startY})`}>
          <circle r="4.6" fill="#0d2233" opacity=".16" />
          <rect x="-2.8" y="-1.6" width="5.6" height="3.2" rx="1.1" fill="#0d2233" />
          <rect x="-.6" y="-1.1" width="1.9" height="2.2" rx=".5" fill="#8fd6f7" />
        </g>
      </svg>
      <div className={styles.sheet}>
        <strong>{headline}</strong>
        <span>{detail}</span>
        <div className={styles.progress}><i style={{ width: `${progress}%` }} /></div>
      </div>
    </div>
  );
}
