import { drawSkyline } from "@/lib/skyline";

/** Three rows of city silhouettes, the nearest with lit windows. It ends in the page's night colour. */
export function Skyline({ seed, className }: { seed: number; className?: string }) {
  const { far, middle, near, windows } = drawSkyline(seed);
  return (
    <svg className={className} viewBox="0 0 1440 230" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d={far} fill="#b8664a" />
      <path d={middle} fill="#4d4550" />
      <path d={near} fill="var(--night)" />
      <path d={windows} fill="#ffc873" />
    </svg>
  );
}
