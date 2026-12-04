#!/usr/bin/env node
/**
 * Starfall Survey — entry hand-in.
 *
 * Copies the game and its screenshots into the grader's output directory
 * and writes /output/dossier.json with the kit's buildDossier.
 *
 * The output directory itself is grader-mounted, so this program never
 * removes it — it only clears what is inside it before laying out a
 * fresh entry. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for
 * /output (default /output).
 */

import { cp, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";

const ENTRY_LIMITS = {
  textMaxBytes: 163840,
  screenshotMaxCount: 4,
  screenshotMaxBytes: 262144,
  gameMaxFiles: 993,
  gameMaxBytes: 50331648,
  gamePathMaxBytes: 1000,
};

const REQUIRED_SHOTS = 3;

interface HandInReport {
  outputDir: string;
  gameFiles: number;
  screenshots: string[];
  dossierBytes: number;
}

function outputDirOf(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  return fromEnv && fromEnv.length > 0 ? resolve(fromEnv) : "/output";
}

function repoRootOf(): string {
  return dirname(fileURLToPath(import.meta.url));
}

function fail(message: string): never {
  console.error(`starfall-survey hand-in refused: ${message}`);
  process.exit(1);
}

/** Check the repository side of the entry before anything is copied. */
async function validate(root: string): Promise<string[]> {
  const gameDir = join(root, "game");
  const shotsDir = join(root, "screenshots");
  if (!existsSync(join(gameDir, "index.html"))) {
    fail("game/index.html is missing — the game cannot be served");
  }
  if (!existsSync(shotsDir)) {
    fail("screenshots/ is missing — the entry needs 3 or 4 renders");
  }
  let shotNames: string[];
  try {
    shotNames = (await readdir(shotsDir)).filter((n) => !n.startsWith(".")).sort();
  } catch {
    fail("screenshots/ could not be read");
  }
  if (shotNames.length < REQUIRED_SHOTS || shotNames.length > ENTRY_LIMITS.screenshotMaxCount) {
    fail(
      `screenshots/ holds ${shotNames.length} images, need ${REQUIRED_SHOTS} to ${ENTRY_LIMITS.screenshotMaxCount}`,
    );
  }
  for (const name of shotNames) {
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(name)) {
      fail(`screenshot name ${JSON.stringify(name)} is not a plain file name`);
    }
    if (!/\.(png|jpe?g)$/i.test(name)) {
      fail(`screenshot ${name} is not a PNG or JPEG`);
    }
  }
  // The grader copies game/ into /output and rejects dotfiles there, so
  // refuse early if one slipped in (e.g. a stray .gitkeep).
  const gameEntries = await readdir(gameDir, { recursive: true });
  for (const entry of gameEntries as string[]) {
    const base = entry.split("/").pop() ?? "";
    if (base.startsWith(".")) {
      fail(`game/ holds a dotfile (${entry}) — remove it before handing in`);
    }
  }
  return shotNames;
}

/** Empty the output directory's contents, leaving the directory itself. */
async function clearOutputContents(outputDir: string): Promise<void> {
  await mkdir(outputDir, { recursive: true });
  const entries = await readdir(outputDir);
  for (const entry of entries) {
    await rm(join(outputDir, entry), { recursive: true, force: true });
  }
}

async function handIn(): Promise<HandInReport> {
  const root = repoRootOf();
  const outputDir = outputDirOf();
  const shotNames = await validate(root);

  await clearOutputContents(outputDir);
  await cp(join(root, "game"), join(outputDir, "game"), { recursive: true });
  await cp(join(root, "screenshots"), join(outputDir, "screenshots"), { recursive: true });

  let dossier: Uint8Array;
  try {
    dossier = buildDossier(outputDir, {
      text_max_bytes: ENTRY_LIMITS.textMaxBytes,
      screenshots: {
        max: ENTRY_LIMITS.screenshotMaxCount,
        max_bytes: ENTRY_LIMITS.screenshotMaxBytes,
      },
      game_max_files: ENTRY_LIMITS.gameMaxFiles,
      game_max_bytes: ENTRY_LIMITS.gameMaxBytes,
      game_path_max_bytes: ENTRY_LIMITS.gamePathMaxBytes,
    });
  } catch (err) {
    if (err instanceof DossierError) {
      fail(`dossier refused (${err.limit ?? "unknown cap"}): ${err.message}`);
    }
    throw err;
  }

  await writeFile(join(outputDir, "dossier.json"), dossier);

  const gameEntries = await readdir(join(outputDir, "game"), { recursive: true });
  return {
    outputDir,
    gameFiles: gameEntries.length,
    screenshots: shotNames,
    dossierBytes: dossier.length,
  };
}

handIn()
  .then((report) => {
    console.log(
      `starfall-survey handed in: ${report.gameFiles} game entries, ` +
        `screenshots [${report.screenshots.join(", ")}], ` +
        `dossier.json ${report.dossierBytes} bytes -> ${report.outputDir}`,
    );
  })
  .catch((err: unknown) => {
    fail(err instanceof Error ? err.message : String(err));
  });
