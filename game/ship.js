"use strict";

/* The survey ship: thrust, drift, fuel burn, hull damage and docking.
   Physics is deliberately floaty — thrust you can see, drift you must plan
   around, because fuel is the route decision. */

const SHIP_CONFIG = {
  turnRate: 3.4,
  thrust: 260,
  maxSpeed: 320,
  drag: 0.12,
  fuelBurn: 7.5,
  scanRange: 190,
  dockRange: 90,
  refuelRate: 26,
};

function createShip(x, y) {
  return {
    x: x,
    y: y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: 100,
    hull: 100,
    ore: 0,
    score: 0,
    thrusting: false,
    autopilot: null,
    docked: false,
  };
}

function stepShip(ship, input, dt, system) {
  ship.thrusting = false;

  if (input.left) ship.angle -= SHIP_CONFIG.turnRate * dt;
  if (input.right) ship.angle += SHIP_CONFIG.turnRate * dt;

  let wantThrust = input.thrust;
  if (!wantThrust && ship.autopilot) {
    const dx = ship.autopilot.x - ship.x;
    const dy = ship.autopilot.y - ship.y;
    const want = Math.atan2(dy, dx);
    let diff = want - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > 0.08) {
      ship.angle += clampNumber(diff, -SHIP_CONFIG.turnRate * dt, SHIP_CONFIG.turnRate * dt);
    } else if (distanceBetween(ship.x, ship.y, ship.autopilot.x, ship.autopilot.y) > 60) {
      wantThrust = true;
    }
    if (distanceBetween(ship.x, ship.y, ship.autopilot.x, ship.autopilot.y) < 50) {
      ship.autopilot = null;
    }
  }

  if (input.brake) {
    ship.vx *= Math.pow(0.12, dt);
    ship.vy *= Math.pow(0.12, dt);
  }

  if (wantThrust && ship.fuel > 0 && !ship.docked) {
    ship.vx += Math.cos(ship.angle) * SHIP_CONFIG.thrust * dt;
    ship.vy += Math.sin(ship.angle) * SHIP_CONFIG.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP_CONFIG.fuelBurn * dt);
    ship.thrusting = true;
  }

  const dragFactor = Math.pow(1 - SHIP_CONFIG.drag, dt);
  ship.vx *= dragFactor;
  ship.vy *= dragFactor;

  const speed = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
  if (speed > SHIP_CONFIG.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP_CONFIG.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP_CONFIG.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = clampNumber(ship.x, 40, WORLD_WIDTH - 40);
  ship.y = clampNumber(ship.y, 40, WORLD_HEIGHT - 40);

  // Radiation halo around the ember star slowly eats the hull.
  const starDist = distanceBetween(ship.x, ship.y, system.centerX, system.centerY);
  if (starDist < system.radiationRadius) {
    ship.hull = Math.max(0, ship.hull - 6 * dt);
  }

  // Asteroid impacts: bounce off and take hull damage.
  for (let i = 0; i < system.asteroids.length; i++) {
    const rock = system.asteroids[i];
    const d = distanceBetween(ship.x, ship.y, rock.x, rock.y);
    if (d < rock.r + 14 && d > 0) {
      const nx = (ship.x - rock.x) / d;
      const ny = (ship.y - rock.y) / d;
      ship.vx = nx * 170;
      ship.vy = ny * 170;
      ship.x = rock.x + nx * (rock.r + 16);
      ship.y = rock.y + ny * (rock.r + 16);
      ship.hull = Math.max(0, ship.hull - 9);
      return "asteroid";
    }
  }
  return null;
}

function stepAsteroids(system, dt) {
  for (let i = 0; i < system.asteroids.length; i++) {
    const rock = system.asteroids[i];
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.spin * dt;
    if (rock.x < 60 || rock.x > WORLD_WIDTH - 60) rock.vx *= -1;
    if (rock.y < 60 || rock.y > WORLD_HEIGHT - 60) rock.vy *= -1;
  }
}

function nearestPlanetInRange(ship, planets) {
  for (let i = 0; i < planets.length; i++) {
    const p = planets[i];
    if (!p.surveyed && distanceBetween(ship.x, ship.y, p.x, p.y) < p.size + SHIP_CONFIG.scanRange) {
      return p;
    }
  }
  return null;
}
