"use strict";

/* Starfall Survey — game controller: input, the mission loop, scanning,
   docking, win/lose, and the ?scene= presets the screenshots are taken from.
   Every screenshot is a real render of this code, nothing edited. */

const SCAN_SECONDS = 2.2;
const SCORE_PER_ORE = 2;
const SCORE_PER_SURVEY = 500;
const SCORE_DOCK_BONUS = 1000;

const game = {
  phase: "title",
  system: buildSystem(),
  ship: null,
  camera: makeCamera(),
  log: [],
  time: 0,
  missionTime: 0,
  objective: "Survey a planet — fly close, press E",
  scanTarget: null,
  scanning: null,
  endReason: "",
  keys: {},
};

game.ship = createShip(game.system.station.x + 120, game.system.station.y + 60);

function addLog(text, kind) {
  const stamp = "T+" + String(Math.floor(game.missionTime)).padStart(3, "0") + "s";
  game.log.push({ text: stamp + "  " + text, kind: kind || "info" });
  if (game.log.length > 40) game.log.shift();
}

function resetMission() {
  game.system = buildSystem();
  game.ship = createShip(game.system.station.x + 120, game.system.station.y + 60);
  game.log = [];
  game.missionTime = 0;
  game.phase = "playing";
  game.objective = "Survey a planet — fly close, press E";
  game.scanTarget = null;
  game.scanning = null;
  game.endReason = "";
  addLog("Launched from Haven Station.", "info");
  addLog("Five planets to survey. Fuel is limited.", "info");
}

function nearestPlanetNameAt(ship) {
  let best = null;
  let bestD = Infinity;
  for (let i = 0; i < game.system.planets.length; i++) {
    const p = game.system.planets[i];
    const d = distanceBetween(ship.x, ship.y, p.x, p.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function tryScan(dt) {
  const target = nearestPlanetInRange(game.ship, game.system.planets);
  game.scanTarget = target;
  if (!target) {
    game.scanning = null;
    return;
  }
  if (!game.keys.scan && !game.scanHeld) return;
  if (game.scanning !== target) {
    game.scanning = target;
    target.scanProgress = 0;
    addLog("Scanning " + target.name + "…", "info");
  }
  target.scanProgress += dt / SCAN_SECONDS;
  if (Math.random() < dt * 6) soundScanTick();
  if (target.scanProgress >= 1) {
    target.scanProgress = 0;
    target.surveyed = true;
    game.ship.ore += target.ore;
    game.ship.score += SCORE_PER_SURVEY + target.ore * SCORE_PER_ORE;
    game.scanning = null;
    soundDiscovery();
    addLog("SURVEYED " + target.name + ": " + target.note + ".", "find");
    addLog("+" + target.ore + " t ore recovered from " + target.name + ".", "find");
    const done = countSurveyed(game.system.planets);
    if (done === 5) {
      game.objective = "All surveyed — dock at Haven Station!";
      addLog("All five planets charted. Return to Haven!", "find");
    } else {
      game.objective = "Surveyed " + done + " / 5 — next planet awaits";
    }
  }
}

function tryDock(dt) {
  const st = game.system.station;
  const d = distanceBetween(game.ship.x, game.ship.y, st.x, st.y);
  if (d < SHIP_CONFIG.dockRange) {
    game.ship.docked = true;
    if (game.ship.fuel < 100) {
      game.ship.fuel = Math.min(100, game.ship.fuel + SHIP_CONFIG.refuelRate * dt);
    }
    if (countSurveyed(game.system.planets) === 5 && game.phase === "playing") {
      game.ship.score += SCORE_DOCK_BONUS;
      game.phase = "victory";
      addLog("Docked at Haven Station. Survey complete!", "find");
      soundVictory();
    }
  } else {
    game.ship.docked = false;
  }
}

function stepGame(dt) {
  game.time += dt;
  if (game.phase !== "playing") return;
  game.missionTime += dt;

  const input = {
    left: !!(game.keys["a"] || game.keys["arrowleft"]),
    right: !!(game.keys["d"] || game.keys["arrowright"]),
    thrust: !!(game.keys["w"] || game.keys["arrowup"]),
    brake: !!(game.keys["s"] || game.keys["arrowdown"]),
    scan: false,
  };

  const hit = stepShip(game.ship, input, dt, game.system);
  if (hit === "asteroid") {
    soundAlarm();
    addLog("Asteroid strike! Hull down to " + Math.round(game.ship.hull) + "%.", "warn");
  }
  stepAsteroids(game.system, dt);
  tryScan(dt);
  tryDock(dt);

  if (game.ship.fuel <= 0 && !game.ship.docked) {
    game.ship.fuel = 0;
  }
  if (game.ship.hull <= 0) {
    game.phase = "lost";
    game.endReason = "Hull breached — the survey ship is gone.";
    soundAlarm();
    return;
  }
  if (game.ship.fuel <= 0 && !game.ship.docked) {
    game.phase = "lost";
    game.endReason = "Out of fuel, adrift in the dark between planets.";
    soundAlarm();
    return;
  }
  if (game.ship.fuel < 25 && !game.lowFuelWarned) {
    game.lowFuelWarned = true;
    addLog("Fuel low. Haven Station can refuel you.", "warn");
    soundAlarm();
  }
  if (game.ship.fuel > 40) game.lowFuelWarned = false;

  updateCamera(game.camera, game.ship);
}

/* Deterministic screenshot presets. Each ?scene= puts the real game into a
   fixed state and the canvas renders it — these are the shots the maker
   takes, not mock-ups. */
function applyScenePreset(scene) {
  resetMission();
  const sys = game.system;
  const ship = game.ship;

  if (scene === "title") {
    // Title screen: keep the world behind the overlay, phase stays title.
    game.phase = "title";
    updateCamera(game.camera, ship);
    return;
  }
  if (scene === "orbit") {
    ship.x = sys.centerX + 700;
    ship.y = sys.centerY - 260;
    ship.vx = 40;
    ship.vy = -12;
    ship.angle = -0.4;
    ship.fuel = 78;
    ship.hull = 92;
    ship.ore = 150;
    ship.score = 940;
    sys.planets[0].surveyed = true;
    sys.planets[1].surveyed = false;
    game.missionTime = 148;
    game.objective = "Surveyed 1 / 5 — next planet awaits";
    addLog("Launched from Haven Station.", "info");
    addLog("SURVEYED Verdant: chlorophyll seas,", "find");
    addLog("breathable air. +120 t ore recovered.", "find");
    addLog("Autopilot set for Cinder — volcanic", "info");
    addLog("plains ahead. Asteroid belt to starboard.", "warn");
    ship.autopilot = { x: sys.planets[1].x, y: sys.planets[1].y };
    updateCamera(game.camera, ship);
  } else if (scene === "planet") {
    const p = sys.planets[2];
    ship.x = p.x - p.size - 120;
    ship.y = p.y + 40;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = 0.15;
    ship.fuel = 64;
    ship.hull = 88;
    ship.ore = 300;
    ship.score = 2100;
    sys.planets[0].surveyed = true;
    sys.planets[1].surveyed = true;
    p.scanProgress = 0.62;
    game.scanning = p;
    game.missionTime = 322;
    game.objective = "Surveyed 2 / 5 — scanning Tidefall…";
    addLog("SURVEYED Verdant: chlorophyll seas.", "find");
    addLog("SURVEYED Cinder: volcanic plains,", "find");
    addLog("rich in iron. +180 t ore recovered.", "find");
    addLog("Scanning Tidefall… deep oceans,", "info");
    addLog("tidal locked. Hold position.", "info");
    game.scanTarget = p;
    updateCamera(game.camera, ship);
  } else if (scene === "victory") {
    for (let i = 0; i < sys.planets.length; i++) sys.planets[i].surveyed = true;
    ship.x = sys.station.x + 40;
    ship.y = sys.station.y + 20;
    ship.fuel = 58;
    ship.hull = 81;
    ship.ore = 920;
    ship.score = 5340;
    game.missionTime = 612;
    game.phase = "victory";
    game.objective = "Survey complete!";
    addLog("SURVEYED Frostmere: methane ice,", "find");
    addLog("old crash site. +210 t ore.", "find");
    addLog("SURVEYED Kestrel: storm bands,", "find");
    addLog("rare crystals. +260 t ore.", "find");
    addLog("All five planets charted.", "find");
    addLog("Docked at Haven Station. Survey complete!", "find");
    updateCamera(game.camera, ship);
  }
  // "title" (or anything else) keeps the title screen.
}

function screenToWorld(clientX, clientY) {
  const canvas = document.getElementById("stage");
  const rect = canvas.getBoundingClientRect();
  const scaleX = VIEW_W / rect.width;
  const scaleY = VIEW_H / rect.height;
  return {
    x: (clientX - rect.left) * scaleX + game.camera.x,
    y: (clientY - rect.top) * scaleY + game.camera.y,
  };
}

function onCanvasClick(event) {
  ensureAudio();
  if (game.phase === "title") {
    resetMission();
    return;
  }
  if (game.phase === "victory" || game.phase === "lost") {
    resetMission();
    return;
  }
  const canvas = document.getElementById("stage");
  const rect = canvas.getBoundingClientRect();
  const sx = (event.clientX - rect.left) * (VIEW_W / rect.width);
  const sy = (event.clientY - rect.top) * (VIEW_H / rect.height);

  // SCAN button.
  if (sx > VIEW_W / 2 - 90 && sx < VIEW_W / 2 + 90 && sy > VIEW_H - 78 && sy < VIEW_H - 44) {
    game.scanHeld = true;
    setTimeout(function () { game.scanHeld = false; }, 400);
    return;
  }

  const world = screenToWorld(event.clientX, event.clientY);
  let best = null;
  let bestD = Infinity;
  for (let i = 0; i < game.system.planets.length; i++) {
    const p = game.system.planets[i];
    const d = distanceBetween(world.x, world.y, p.x, p.y);
    if (d < p.size + 60 && d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best) {
    game.ship.autopilot = { x: best.x, y: best.y };
    addLog("Autopilot set for " + best.name + ".", "info");
  } else {
    game.ship.autopilot = { x: world.x, y: world.y };
  }
}

function onKeyDown(event) {
  const key = event.key.toLowerCase();
  if (key === "m") {
    const nowMuted = toggleMute();
    addLog(nowMuted ? "Sound muted." : "Sound on.", "info");
    return;
  }
  if (game.phase === "title" && (key === "enter" || key === " ")) {
    resetMission();
    return;
  }
  if ((game.phase === "victory" || game.phase === "lost") && key === "r") {
    resetMission();
    return;
  }
  if (key === "e") {
    game.keys.scan = true;
    game.scanHeld = true;
    return;
  }
  game.keys[key] = true;
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].indexOf(key) >= 0) {
    event.preventDefault();
  }
}

function onKeyUp(event) {
  const key = event.key.toLowerCase();
  if (key === "e") {
    game.keys.scan = false;
    game.scanHeld = false;
    return;
  }
  game.keys[key] = false;
}

function boot() {
  const canvas = document.getElementById("stage");
  const ctx = canvas.getContext("2d");
  canvas.addEventListener("click", onCanvasClick);
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  const params = new URLSearchParams(window.location.search);
  const scene = params.get("scene");
  if (scene) {
    applyScenePreset(scene);
  } else {
    updateCamera(game.camera, game.ship);
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    stepGame(dt);
    drawFrame(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
