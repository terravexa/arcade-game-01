// A small seeded random source (mulberry32). The game takes one at boot: a
// fixed seed makes a screenshot scene reproducible, a random seed makes each
// real run different. Nothing here touches Math.random after construction.
/** @returns a function yielding a float in [0, 1). */
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [min, max) from `rand`. */
export function range(rand, min, max) {
  return min + rand() * (max - min);
}

/** An integer in [min, max] from `rand`. */
export function int(rand, min, max) {
  return min + Math.floor(rand() * (max - min + 1));
}

/** One element of `list`, picked by `rand`. */
export function pick(rand, list) {
  return list[Math.floor(rand() * list.length)];
}
