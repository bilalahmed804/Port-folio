/** The same numbers for the same seed, so drawings are identical on the server, in the browser and on every visit. */
export function seededRandom(seed: number) {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}
