/**
 * A small ride-sharing backend that runs in the browser.
 * It has no React or 3D code: the city, the log, the database record, the phone
 * and the admin panel all read from this one source.
 */

/** A street corner on the 7 x 7 city grid, or a position between two corners. */
export type Point = readonly [number, number];
export type RideStatus = "requested" | "accepted" | "on_trip" | "completed" | "cancelled";
/** Data moving between the layers. The 3D scene draws these as pulses. */
export type Signal = "request" | "save" | "read" | "emit";

export interface Ride {
  id: number;
  pickup: Point;
  dropoff: Point;
  toPickup: Point[];
  trip: Point[];
  blocks: number;
}
export interface RideRow {
  id: number;
  blocks: number;
  status: RideStatus;
}
export interface LogEntry {
  key: number;
  time: string;
  verb: "POST" | "PATCH" | "SAVE" | "EMIT";
  text: string;
}
export interface RideSnapshot {
  ride: Ride;
  status: RideStatus;
  driver: Point;
  headline: string;
  detail: string;
  /** 0 to 100, over the whole ride. */
  progress: number;
  rides: readonly RideRow[];
  log: readonly LogEntry[];
  playing: boolean;
}
export interface Frame {
  dt: number;
  playing: boolean;
  position: Point;
  heading: number;
}

export const LAST_CORNER = 6;
const SPEED = 0.85; // blocks per second
const LOG_LINES = 8;

export const fareFor = (blocks: number) => 120 + blocks * 40;

const distance = (a: Point, b: Point) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
const isSame = (a: Point, b: Point) => a[0] === b[0] && a[1] === b[1];
const lengthOf = (path: Point[]) => path.slice(1).reduce((sum, point, i) => sum + distance(path[i], point), 0);
const randomInt = (max: number) => Math.floor(Math.random() * max);
const plural = (count: number) => `${count} block${count === 1 ? "" : "s"}`;
const toCorner = ([x, y]: Point): Point => [Math.round(x), Math.round(y)];
const formatPoint = (point: Point) => `[${point.map((value) => Number(value.toFixed(1))).join(", ")}]`;

/** Follow the streets from a to b with one turn at most. */
function route(a: Point, b: Point, alongFirstAxis: boolean): Point[] {
  const turn: Point = alongFirstAxis ? [b[0], a[1]] : [a[0], b[1]];
  return [a, turn, b].filter((point, i, all) => i === 0 || !isSame(point, all[i - 1]));
}

function walk(path: Point[], travelled: number): { position: Point; heading: number | null } {
  let left = travelled;
  for (let i = 1; i < path.length; i++) {
    const [from, to] = [path[i - 1], path[i]];
    const length = distance(from, to);
    if (left <= length) {
      const t = left / length;
      return {
        position: [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t],
        heading: Math.atan2(-Math.sign(to[1] - from[1]), Math.sign(to[0] - from[0])),
      };
    }
    left -= length;
  }
  return { position: path[path.length - 1], heading: null };
}

function planRide(id: number, from: Point, pickup: Point, dropoff: Point, turns: [boolean, boolean]): Ride {
  const trip = route(pickup, dropoff, turns[0]);
  return { id, pickup, dropoff, toPickup: route(from, pickup, turns[1]), trip, blocks: lengthOf(trip) };
}

const EARLIER_RIDES: RideRow[] = [
  { id: 1046, blocks: 6, status: "completed" },
  { id: 1045, blocks: 4, status: "completed" },
  { id: 1044, blocks: 9, status: "completed" },
  { id: 1043, blocks: 3, status: "cancelled" },
  { id: 1042, blocks: 7, status: "completed" },
];

export class RideSimulation {
  // The first state is fixed (no clock, no random numbers) so that the server and the browser render the same HTML.
  private position: Point = [5, 6];
  private heading = 0;
  private phaseTime = 0;
  private travelled = 0;
  private sinceEmit = 0;
  private saved = false;
  private begun = false;
  private logKey = 0;
  private scheduled: { wait: number; signal: Signal }[] = [];
  private snapshot: RideSnapshot;

  private readonly listeners = new Set<() => void>();
  private readonly frameListeners = new Set<(frame: Frame) => void>();
  private readonly signalListeners = new Set<(signal: Signal) => void>();

  constructor() {
    const ride = planRide(1047, this.position, [5, 3], [2, 6], [true, true]);
    this.snapshot = {
      ride,
      status: "requested",
      driver: this.position,
      headline: "Ready for a ride",
      detail: `${plural(ride.blocks)}, Rs ${fareFor(ride.blocks)}`,
      progress: 0,
      rides: [{ id: ride.id, blocks: ride.blocks, status: "requested" }, ...EARLIER_RIDES],
      log: [],
      playing: false,
    };
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };
  getSnapshot = () => this.snapshot;

  onFrame(listener: (frame: Frame) => void) {
    this.frameListeners.add(listener);
    return () => void this.frameListeners.delete(listener);
  }
  onSignal(listener: (signal: Signal) => void) {
    this.signalListeners.add(listener);
    return () => void this.signalListeners.delete(listener);
  }

  /** Start the first ride. With autoplay off, it waits for the visitor. */
  begin(autoplay: boolean) {
    if (this.begun) return;
    this.begun = true;
    this.log("POST", `/rides ${this.snapshot.ride.id}`);
    if (autoplay) this.update({ playing: true, headline: "Finding a driver" });
  }

  toggle() {
    this.update({ playing: !this.snapshot.playing });
  }

  /** Request a new ride, to a chosen corner or a random one. An unfinished ride is cancelled first. */
  request(chosen?: Point) {
    const { ride: current, status, rides } = this.snapshot;
    let history = rides;
    if (status !== "completed") {
      history = this.withStatus(current.id, "cancelled");
      this.log("PATCH", `/rides/${current.id}`);
      this.log("EMIT", "ride:cancelled");
    }
    this.position = toCorner(this.position);

    const { pickup, dropoff } = this.chooseCorners(chosen);
    const ride = planRide(current.id + 1, this.position, pickup, dropoff, [Math.random() < 0.5, Math.random() < 0.5]);
    this.phaseTime = this.travelled = this.sinceEmit = 0;
    this.saved = false;
    this.scheduled = [];
    this.log("POST", `/rides ${ride.id}`);
    this.update({
      ride,
      status: "requested",
      driver: this.position,
      headline: "Finding a driver",
      detail: `${plural(ride.blocks)}, Rs ${fareFor(ride.blocks)}`,
      progress: 0,
      rides: [{ id: ride.id, blocks: ride.blocks, status: "requested" as const }, ...history].slice(0, 40),
      playing: true,
    });
    this.signal("request");
  }

  /** Advance by dt seconds and tell the frame listeners. Called once per animation frame. */
  tick(dt: number) {
    if (this.snapshot.playing) this.step(dt);
    const frame: Frame = { dt, playing: this.snapshot.playing, position: this.position, heading: this.heading };
    this.frameListeners.forEach((listener) => listener(frame));
  }

  private step(dt: number) {
    this.phaseTime += dt;
    this.scheduled = this.scheduled.filter((item) => {
      item.wait -= dt;
      if (item.wait <= 0) this.signal(item.signal);
      return item.wait > 0;
    });

    switch (this.snapshot.status) {
      case "requested":
        if (!this.saved && this.phaseTime > 0.8) {
          this.saved = true;
          this.log("SAVE", "rides.insertOne()");
          this.signal("save");
        }
        if (this.phaseTime > 2) {
          this.signal("read");
          this.scheduled.push({ wait: 0.6, signal: "emit" });
          this.log("EMIT", "ride:accepted");
          this.enter("accepted");
        }
        break;
      case "accepted":
      case "on_trip":
        this.drive(dt);
        break;
      case "completed":
        if (this.phaseTime > 3.2) this.request();
        break;
    }
  }

  private drive(dt: number) {
    const { ride, status } = this.snapshot;
    const pickingUp = status === "accepted";
    const path = pickingUp ? ride.toPickup : ride.trip;
    const total = lengthOf(path);
    this.travelled = Math.min(total, this.travelled + dt * SPEED);

    const { position, heading } = walk(path, this.travelled);
    this.position = position;
    if (heading !== null) this.heading = heading;

    this.sinceEmit += dt;
    if (this.sinceEmit > 1.5) {
      this.sinceEmit = 0;
      this.log("EMIT", `location ${formatPoint(position)}`);
      this.signal("emit");
    }

    const done = total === 0 ? 1 : this.travelled / total;
    const left = plural(Math.ceil(total - this.travelled));
    this.update({
      driver: [Number(position[0].toFixed(1)), Number(position[1].toFixed(1))],
      headline: pickingUp ? "Driver on the way" : "On the trip",
      detail: pickingUp ? `${left} from pickup` : `${left} to go, Rs ${fareFor(ride.blocks)}`,
      progress: Math.round(pickingUp ? 35 * done : 35 + 65 * done),
    });
    if (done < 1) return;

    this.log("PATCH", `/rides/${ride.id}`);
    if (pickingUp) {
      this.log("EMIT", "ride:started");
      this.enter("on_trip");
    } else {
      this.log("SAVE", `earnings +${fareFor(ride.blocks)}`);
      this.signal("request");
      this.scheduled.push({ wait: 0.7, signal: "save" });
      this.enter("completed", { headline: "Arrived", detail: `Rs ${fareFor(ride.blocks)} paid` });
    }
  }

  private enter(status: RideStatus, extra: Partial<RideSnapshot> = {}) {
    this.phaseTime = this.travelled = 0;
    this.update({ status, rides: this.withStatus(this.snapshot.ride.id, status), ...extra });
  }

  private chooseCorners(chosen?: Point): { pickup: Point; dropoff: Point } {
    // The far corner is hidden behind towers, so random rides stay on the near side.
    const nearCorner = (): Point => {
      for (;;) {
        const corner: Point = [randomInt(LAST_CORNER + 1), randomInt(LAST_CORNER + 1)];
        if (corner[0] + corner[1] >= 5) return corner;
      }
    };
    for (let attempt = 0; attempt < 200; attempt++) {
      const dropoff = chosen ?? nearCorner();
      const pickup: Point = [2 + randomInt(5), 2 + randomInt(5)];
      const approach = distance(pickup, this.position);
      if (distance(pickup, dropoff) >= 4 && approach >= 2 && approach <= 6) return { pickup, dropoff };
    }
    const dropoff = chosen ?? nearCorner();
    return { pickup: [dropoff[0] > 3 ? dropoff[0] - 3 : dropoff[0] + 3, dropoff[1]], dropoff };
  }

  private withStatus(id: number, status: RideStatus): RideRow[] {
    return this.snapshot.rides.map((row) => (row.id === id ? { ...row, status } : row));
  }

  private log(verb: LogEntry["verb"], text: string) {
    const entry = { key: this.logKey++, time: new Date().toLocaleTimeString("en-GB"), verb, text };
    this.update({ log: [...this.snapshot.log, entry].slice(-LOG_LINES) });
  }

  private signal(signal: Signal) {
    this.signalListeners.forEach((listener) => listener(signal));
  }

  /** Replace the snapshot only when something visible changed, so React renders no more than it needs to. */
  private update(patch: Partial<RideSnapshot>) {
    const current = this.snapshot;
    const changed = (Object.keys(patch) as (keyof RideSnapshot)[]).some((key) =>
      key === "driver" && patch.driver ? !isSame(patch.driver, current.driver) : patch[key] !== current[key],
    );
    if (!changed) return;
    this.snapshot = { ...current, ...patch };
    this.listeners.forEach((listener) => listener());
  }
}
