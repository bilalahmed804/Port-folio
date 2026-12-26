import { seededRandom } from "@/lib/random";

const WIDTH = 1440;
const HEIGHT = 230;

export function drawSkyline(seed: number) {
  const random = seededRandom(seed);

  const row = (base: number, vary: number, withWindows: boolean) => {
    let buildings = "";
    let windows = "";
    let x = -10;
    while (x < WIDTH + 10) {
      const width = 26 + random() * 54;
      const top = HEIGHT - base - random() * vary;
      const round = (value: number) => value.toFixed(0);
      buildings += `M${round(x)} ${HEIGHT + 1}V${round(top)}h${round(width)}V${HEIGHT + 1}z`;
      if (random() < 0.3) {
        const step = 8 + random() * 14;
        buildings += `M${round(x + width * 0.3)} ${round(top)}v-${round(step)}h${round(width * 0.4)}V${round(top + 1)}z`;
      }
      if (random() < 0.16) buildings += `M${round(x + width / 2)} ${round(top)}v-32h2v32z`;
      if (withWindows) {
        for (let wx = x + 6; wx < x + width - 8; wx += 10) {
          for (let wy = top + 9; wy < HEIGHT - 8; wy += 13) {
            if (random() < 0.32) windows += `M${round(wx)} ${round(wy)}h4.5v6h-4.5z`;
          }
        }
      }
      x += width + (random() < 0.3 ? random() * 16 : 0);
    }
    return { buildings, windows };
  };

  const far = row(88, 92, false);
  const middle = row(52, 74, false);
  const near = row(20, 56, true);
  return { far: far.buildings, middle: middle.buildings, near: near.buildings, windows: near.windows };
}

export function drawStars(count: number, seed: number) {
  const random = seededRandom(seed);
  return Array.from({ length: count }, () => {
    const y = random() * 400;
    return {
      x: Math.round(random() * WIDTH),
      y: Math.round(y),
      radius: Number((0.5 + random() * 1.2).toFixed(1)),
      opacity: Number(((1 - y / 420) * (0.3 + random() * 0.7)).toFixed(2)),
    };
  });
}
