"use strict";

/* Seeded random numbers, so the star system layout is identical every run.
   Every screenshot the maker takes is a reproducible render of this code. */
function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickFrom(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

function clampNumber(value, low, high) {
  if (value < low) return low;
  if (value > high) return high;
  return value;
}

function distanceBetween(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}
