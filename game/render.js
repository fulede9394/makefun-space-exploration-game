"use strict";

/* Everything the player sees: the starfield, the ember star, planets with
   their own colours, the ship, the HUD (fuel / hull / ore / score) and the
   discovery log. The camera follows the ship across the system map. */

const VIEW_W = 1280;
const VIEW_H = 800;

function makeCamera() {
  return { x: 0, y: 0 };
}

function updateCamera(camera, ship) {
  camera.x = clampNumber(ship.x - VIEW_W / 2, 0, WORLD_WIDTH - VIEW_W);
  camera.y = clampNumber(ship.y - VIEW_H / 2, 0, WORLD_HEIGHT - VIEW_H);
}

function drawBar(ctx, x, y, w, h, fraction, fill, label, text) {
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
  ctx.fillStyle = "#1a2332";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * clampNumber(fraction, 0, 1), h);
  ctx.fillStyle = "#eaf2f8";
  ctx.font = "bold 13px monospace";
  ctx.textAlign = "left";
  ctx.fillText(label + "  " + text, x + 6, y + h - 4);
}

function drawHud(ctx, game) {
  const ship = game.ship;
  const surveyed = countSurveyed(game.system.planets);

  ctx.fillStyle = "rgba(3,6,18,0.72)";
  ctx.fillRect(0, 0, VIEW_W, 64);

  ctx.fillStyle = "#f9e79f";
  ctx.font = "bold 20px monospace";
  ctx.textAlign = "left";
  ctx.fillText("STARFALL SURVEY", 16, 26);

  ctx.fillStyle = "#aeb6bf";
  ctx.font = "13px monospace";
  ctx.fillText("Ember System  •  survey all 5 planets, then dock at Haven Station", 16, 48);

  drawBar(ctx, 560, 14, 170, 18, ship.fuel / 100, ship.fuel < 25 ? "#e74c3c" : "#f39c12",
    "FUEL", Math.round(ship.fuel) + "%");
  drawBar(ctx, 560, 38, 170, 18, ship.hull / 100, ship.hull < 30 ? "#e74c3c" : "#2ecc71",
    "HULL", Math.round(ship.hull) + "%");

  ctx.fillStyle = "#eaf2f8";
  ctx.font = "bold 15px monospace";
  ctx.textAlign = "left";
  ctx.fillText("ORE  " + ship.ore + " t", 760, 28);
  ctx.fillText("SCORE  " + ship.score, 760, 50);

  ctx.fillStyle = surveyed === 5 ? "#58d68d" : "#f9e79f";
  ctx.font = "bold 16px monospace";
  ctx.textAlign = "right";
  ctx.fillText("SURVEYED  " + surveyed + " / 5", VIEW_W - 16, 28);
  ctx.fillStyle = "#aeb6bf";
  ctx.font = "13px monospace";
  ctx.fillText(game.objective, VIEW_W - 16, 50);
  ctx.textAlign = "left";
}

function fitText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 0 && ctx.measureText(t + "…").width > maxWidth) t = t.slice(0, -1);
  return t + "…";
}

function drawLogPanel(ctx, game) {
  const x = VIEW_W - 300;
  const y = 76;
  const w = 284;
  const h = 300;
  ctx.fillStyle = "rgba(3,6,18,0.72)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#2e4053";
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = "#f9e79f";
  ctx.font = "bold 14px monospace";
  ctx.fillText("SHIP'S LOG — WHAT WAS FOUND", x + 10, y + 22);

  ctx.font = "12px monospace";
  const entries = game.log.slice(-11);
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    ctx.fillStyle = e.kind === "find" ? "#58d68d" : e.kind === "warn" ? "#f39c12" : "#d6dbdf";
    ctx.fillText(fitText(ctx, e.text, w - 20), x + 10, y + 46 + i * 22);
  }
  if (entries.length === 0) {
    ctx.fillStyle = "#7f8c8d";
    ctx.fillText("No discoveries yet. Fly to a", x + 10, y + 46);
    ctx.fillText("planet and press E to scan.", x + 10, y + 68);
  }
}

function drawControlsHint(ctx, game) {
  ctx.fillStyle = "rgba(3,6,18,0.72)";
  ctx.fillRect(0, VIEW_H - 34, VIEW_W, 34);
  ctx.fillStyle = "#aeb6bf";
  ctx.font = "13px monospace";
  ctx.textAlign = "left";
  ctx.fillText("W / ↑ thrust    A D steer    S brake    E scan    Click a planet to auto-fly    M mute", 16, VIEW_H - 12);

  // SCAN button, bottom centre — clickable with the mouse.
  const near = game.scanTarget;
  ctx.fillStyle = near ? "#1e8449" : "#2c3e50";
  ctx.fillRect(VIEW_W / 2 - 90, VIEW_H - 78, 180, 34);
  ctx.strokeStyle = near ? "#58d68d" : "#5d6d7e";
  ctx.strokeRect(VIEW_W / 2 - 90, VIEW_H - 78, 180, 34);
  ctx.fillStyle = near ? "#ffffff" : "#95a5a6";
  ctx.font = "bold 15px monospace";
  ctx.textAlign = "center";
  ctx.fillText(near ? "SCAN " + near.name.toUpperCase() + "  [E]" : "SCAN — FLY CLOSE TO A PLANET", VIEW_W / 2, VIEW_H - 56);
  ctx.textAlign = "left";
}

function drawWorld(ctx, game, time) {
  const camera = game.camera;
  const system = game.system;

  ctx.fillStyle = "#05060f";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Starfield, with a slow twinkle.
  for (let i = 0; i < system.stars.length; i++) {
    const s = system.stars[i];
    const sx = s.x - camera.x;
    const sy = s.y - camera.y;
    if (sx < -4 || sx > VIEW_W + 4 || sy < -4 || sy > VIEW_H + 4) continue;
    const glow = 0.55 + 0.45 * Math.sin(time * 1.4 + s.twinkle);
    ctx.fillStyle = "rgba(234,242,248," + glow.toFixed(2) + ")";
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Radiation halo around the ember star.
  const starX = system.centerX - camera.x;
  const starY = system.centerY - camera.y;
  const halo = ctx.createRadialGradient(starX, starY, system.starRadius * 0.6, starX, starY, system.radiationRadius);
  halo.addColorStop(0, "rgba(231,76,60,0.20)");
  halo.addColorStop(1, "rgba(231,76,60,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(starX, starY, system.radiationRadius, 0, Math.PI * 2);
  ctx.fill();

  // The ember star itself.
  const starGrad = ctx.createRadialGradient(starX, starY, 8, starX, starY, system.starRadius);
  starGrad.addColorStop(0, "#fdfefe");
  starGrad.addColorStop(0.35, "#f9e79f");
  starGrad.addColorStop(0.7, "#e67e22");
  starGrad.addColorStop(1, "rgba(230,126,34,0)");
  ctx.fillStyle = starGrad;
  ctx.beginPath();
  ctx.arc(starX, starY, system.starRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fdebd0";
  ctx.font = "bold 13px monospace";
  ctx.textAlign = "center";
  ctx.fillText("EMBER  •  radiation — keep clear", starX, starY + system.starRadius + 18);

  // Orbit rings, faint, so the map reads at a glance.
  ctx.strokeStyle = "rgba(174,182,191,0.16)";
  ctx.lineWidth = 1;
  for (let i = 0; i < system.planets.length; i++) {
    ctx.beginPath();
    ctx.ellipse(system.centerX - camera.x, system.centerY - camera.y,
      system.planets[i].orbit, system.planets[i].orbit * 0.82, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Haven Station.
  const st = system.station;
  const stX = st.x - camera.x;
  const stY = st.y - camera.y;
  ctx.strokeStyle = "#f9e79f";
  ctx.lineWidth = 2;
  ctx.strokeRect(stX - 22, stY - 10, 44, 20);
  ctx.fillStyle = "#f9e79f";
  ctx.fillRect(stX - 4, stY - 4, 8, 8);
  ctx.font = "bold 13px monospace";
  ctx.fillText("HAVEN STATION — refuel + dock", stX, stY - 30);

  // Asteroid belt.
  for (let i = 0; i < system.asteroids.length; i++) {
    const rock = system.asteroids[i];
    const rx = rock.x - camera.x;
    const ry = rock.y - camera.y;
    if (rx < -30 || rx > VIEW_W + 30 || ry < -30 || ry > VIEW_H + 30) continue;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(rock.rot);
    ctx.fillStyle = "#7f8c8d";
    ctx.beginPath();
    ctx.moveTo(-rock.r, -rock.r * 0.4);
    ctx.lineTo(-rock.r * 0.3, -rock.r);
    ctx.lineTo(rock.r, -rock.r * 0.5);
    ctx.lineTo(rock.r * 0.7, rock.r * 0.7);
    ctx.lineTo(-rock.r * 0.6, rock.r * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Planets, each with its own colour and a label.
  for (let i = 0; i < system.planets.length; i++) {
    const p = system.planets[i];
    const px = p.x - camera.x;
    const py = p.y - camera.y;
    if (px < -120 || px > VIEW_W + 120 || py < -120 || py > VIEW_H + 120) continue;

    const grad = ctx.createRadialGradient(px - p.size * 0.3, py - p.size * 0.3, p.size * 0.1, px, py, p.size);
    grad.addColorStop(0, p.color);
    grad.addColorStop(1, p.glow);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, p.size, 0, Math.PI * 2);
    ctx.fill();

    // Surface bands, so each planet reads as a place.
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px, py - p.size * 0.25, p.size * 0.75, 0.3, Math.PI - 0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, py + p.size * 0.3, p.size * 0.6, Math.PI + 0.4, Math.PI * 2 - 0.4);
    ctx.stroke();

    if (p.surveyed) {
      ctx.strokeStyle = "#58d68d";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, p.size + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#58d68d";
      ctx.font = "bold 13px monospace";
      ctx.fillText("✓ SURVEYED", px, py - p.size - 26);
    }

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 15px monospace";
    ctx.fillText(p.name.toUpperCase(), px, py - p.size - 8);
    ctx.fillStyle = "#d6dbdf";
    ctx.font = "12px monospace";
    ctx.fillText(p.ore + " t ore  •  scan range", px, py + p.size + 18);

    if (p.scanProgress > 0 && !p.surveyed) {
      ctx.strokeStyle = "#f9e79f";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(px, py, p.size + 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.scanProgress);
      ctx.stroke();
      ctx.fillStyle = "#f9e79f";
      ctx.font = "bold 14px monospace";
      ctx.fillText("SCANNING " + Math.round(p.scanProgress * 100) + "%", px, py + p.size + 38);
    }
  }

  // Autopilot target marker.
  if (game.ship.autopilot) {
    const tx = game.ship.autopilot.x - camera.x;
    const ty = game.ship.autopilot.y - camera.y;
    ctx.strokeStyle = "#f9e79f";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(tx, ty, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tx - 34, ty);
    ctx.lineTo(tx - 18, ty);
    ctx.moveTo(tx + 18, ty);
    ctx.lineTo(tx + 34, ty);
    ctx.moveTo(tx, ty - 34);
    ctx.lineTo(tx, ty - 18);
    ctx.moveTo(tx, ty + 18);
    ctx.lineTo(tx, ty + 34);
    ctx.stroke();
  }

  drawShip(ctx, game.ship, camera);
  ctx.textAlign = "left";
}

function drawShip(ctx, ship, camera) {
  const sx = ship.x - camera.x;
  const sy = ship.y - camera.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    ctx.fillStyle = "#f39c12";
    ctx.beginPath();
    ctx.moveTo(-12, 7);
    ctx.lineTo(-26 - Math.random() * 8, 0);
    ctx.lineTo(-12, -7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "#eaf2f8";
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, 10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#e74c3c";
  ctx.beginPath();
  ctx.arc(4, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTitleScreen(ctx, game) {
  drawWorld(ctx, game, game.time);
  ctx.fillStyle = "rgba(3,6,18,0.66)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = "#f9e79f";
  ctx.font = "bold 64px monospace";
  ctx.textAlign = "center";
  ctx.fillText("STARFALL SURVEY", VIEW_W / 2, 250);
  ctx.fillStyle = "#eaf2f8";
  ctx.font = "20px monospace";
  ctx.fillText("Chart the Ember System. Survey all five planets.", VIEW_W / 2, 300);
  ctx.fillText("Mind your fuel — the asteroids and the star's", VIEW_W / 2, 332);
  ctx.fillText("radiation do not forgive a careless route.", VIEW_W / 2, 364);
  ctx.fillStyle = "#58d68d";
  ctx.font = "bold 22px monospace";
  ctx.fillText("Press ENTER or click to launch", VIEW_W / 2, 440);
  ctx.fillStyle = "#aeb6bf";
  ctx.font = "15px monospace";
  ctx.fillText("W thrust  •  A D steer  •  S brake  •  E scan  •  click a planet to auto-fly  •  M mute", VIEW_W / 2, 500);
  ctx.textAlign = "left";
}

function drawEndScreen(ctx, game, won) {
  drawWorld(ctx, game, game.time);
  ctx.fillStyle = won ? "rgba(6,30,16,0.78)" : "rgba(30,6,6,0.78)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = won ? "#58d68d" : "#e74c3c";
  ctx.font = "bold 56px monospace";
  ctx.textAlign = "center";
  ctx.fillText(won ? "SURVEY COMPLETE" : "MISSION LOST", VIEW_W / 2, 220);
  ctx.fillStyle = "#eaf2f8";
  ctx.font = "20px monospace";
  if (won) {
    ctx.fillText("All five planets charted. The Ember System is yours.", VIEW_W / 2, 272);
  } else {
    ctx.fillText(game.endReason, VIEW_W / 2, 272);
  }
  ctx.font = "bold 24px monospace";
  ctx.fillStyle = "#f9e79f";
  ctx.fillText("FINAL SCORE  " + game.ship.score + "    •    ORE  " + game.ship.ore + " t", VIEW_W / 2, 330);
  ctx.fillStyle = "#d6dbdf";
  ctx.font = "16px monospace";
  ctx.fillText("Planets surveyed: " + countSurveyed(game.system.planets) + " / 5", VIEW_W / 2, 372);
  ctx.fillStyle = "#58d68d";
  ctx.font = "bold 20px monospace";
  ctx.fillText("Press R to fly again", VIEW_W / 2, 440);
  ctx.textAlign = "left";
}

function drawFrame(ctx, game) {
  if (game.phase === "title") {
    drawTitleScreen(ctx, game);
    return;
  }
  if (game.phase === "victory" || game.phase === "lost") {
    drawEndScreen(ctx, game, game.phase === "victory");
    return;
  }
  drawWorld(ctx, game, game.time);
  drawHud(ctx, game);
  drawLogPanel(ctx, game);
  drawControlsHint(ctx, game);

  if (game.ship.fuel < 25 && game.ship.fuel > 0) {
    ctx.fillStyle = "#e74c3c";
    ctx.font = "bold 18px monospace";
    ctx.textAlign = "center";
    ctx.fillText("⚠ LOW FUEL — dock at Haven Station to refuel", VIEW_W / 2, 96);
    ctx.textAlign = "left";
  }
  if (game.ship.fuel <= 0) {
    ctx.fillStyle = "#e74c3c";
    ctx.font = "bold 18px monospace";
    ctx.textAlign = "center";
    ctx.fillText("OUT OF FUEL — drifting…", VIEW_W / 2, 96);
    ctx.textAlign = "left";
  }
}
