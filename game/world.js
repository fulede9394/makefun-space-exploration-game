"use strict";

/* The star system: one ember star, five surveyable planets, a home station,
   an asteroid belt and a radiation halo around the star. All positions come
   from the seeded rng, so the map never changes between runs. */

const SYSTEM_SEED = 20261204;
const WORLD_WIDTH = 4200;
const WORLD_HEIGHT = 3200;

const PLANET_DEFS = [
  { name: "Verdant",  color: "#58d68d", glow: "#1e8449", orbit: 620,  size: 46, ore: 120, note: "chlorophyll seas, breathable air" },
  { name: "Cinder",   color: "#e67e22", glow: "#7e5109", orbit: 950,  size: 38, ore: 180, note: "volcanic plains, rich in iron" },
  { name: "Tidefall", color: "#2e86c1", glow: "#154360", orbit: 1280, size: 54, ore: 150, note: "deep oceans, tidal locked" },
  { name: "Frostmere",color: "#aed6f1", glow: "#5d6d7e", orbit: 1620, size: 42, ore: 210, note: "methane ice, old crash site" },
  { name: "Kestrel",  color: "#af7ac5", glow: "#5b2c6f", orbit: 1960, size: 34, ore: 260, note: "storm bands, rare crystals" },
];

function buildSystem() {
  const rng = makeRng(SYSTEM_SEED);
  const cx = WORLD_WIDTH / 2;
  const cy = WORLD_HEIGHT / 2;

  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: rng() * WORLD_WIDTH,
      y: rng() * WORLD_HEIGHT,
      r: 0.5 + rng() * 1.6,
      twinkle: rng() * Math.PI * 2,
    });
  }

  const planets = PLANET_DEFS.map(function (def, index) {
    const angle = (index / PLANET_DEFS.length) * Math.PI * 2 + 0.35;
    return {
      name: def.name,
      color: def.color,
      glow: def.glow,
      orbit: def.orbit,
      size: def.size,
      ore: def.ore,
      note: def.note,
      angle: angle,
      x: cx + Math.cos(angle) * def.orbit,
      y: cy + Math.sin(angle) * def.orbit * 0.82,
      surveyed: false,
      scanProgress: 0,
    };
  });

  const station = {
    name: "Haven Station",
    x: cx + 260,
    y: cy - 180,
    size: 26,
  };

  const asteroids = [];
  for (let i = 0; i < 46; i++) {
    const angle = rng() * Math.PI * 2;
    const radius = 1080 + rng() * 260;
    asteroids.push({
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius * 0.85,
      vx: (rng() - 0.5) * 14,
      vy: (rng() - 0.5) * 14,
      r: 6 + rng() * 14,
      spin: (rng() - 0.5) * 1.4,
      rot: rng() * Math.PI * 2,
    });
  }

  return {
    centerX: cx,
    centerY: cy,
    starRadius: 110,
    radiationRadius: 330,
    stars: stars,
    planets: planets,
    station: station,
    asteroids: asteroids,
  };
}

function planetPosition(planet) {
  return { x: planet.x, y: planet.y };
}

function countSurveyed(planets) {
  let n = 0;
  for (let i = 0; i < planets.length; i++) {
    if (planets[i].surveyed) n++;
  }
  return n;
}
