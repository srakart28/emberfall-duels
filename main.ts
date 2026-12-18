// Emberfall Duels — hand-in program.
//
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with the kit's buildDossier, exactly
// as the bounty requires. Before copying it validates the entry the way
// the gate will: plain files only, screenshot count/size/dimensions, and
// the index page present. Deterministic: sorted traversal, no timestamps,
// so two runs write identical bytes.

import { buildDossier } from './vendor/makefun-game.ts';
import {
  existsSync, lstatSync, mkdirSync, readdirSync, readFileSync,
  rmSync, statSync, writeFileSync, copyFileSync,
} from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const ENTRY_DIR = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The gate's caps, from the competition rules.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};
const SHOT_LONG_SIDE_MAX = 1280;
const SHOT_SHORT_SIDE_MIN = 480;

function fail(message) {
  console.error(`emberfall hand-in: ${message}`);
  process.exit(1);
}

function listTree(root) {
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir).sort()) {
      const path = join(dir, name);
      const info = lstatSync(path);
      if (info.isSymbolicLink()) fail(`symlink not allowed: ${relative(ENTRY_DIR, path)}`);
      if (info.isDirectory()) walk(path);
      else if (info.isFile()) files.push(path);
      else fail(`not a plain file: ${relative(ENTRY_DIR, path)}`);
    }
  };
  walk(root);
  return files;
}

// Read pixel dimensions from a PNG or JPEG header without decoding it.
function imageSize(bytes, name) {
  if (bytes.length > 24 && bytes.readUInt32BE(0) === 0x89504e47) {
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20), kind: 'PNG' };
  }
  if (bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < bytes.length) {
      if (bytes[offset] !== 0xff) break;
      const marker = bytes[offset + 1];
      const length = bytes.readUInt16BE(offset + 2);
      if (marker >= 0xc0 && marker <= 0xc3) {
        return { height: bytes.readUInt16BE(offset + 5), width: bytes.readUInt16BE(offset + 7), kind: 'JPEG' };
      }
      offset += 2 + length;
    }
  }
  fail(`screenshot ${name} is not a readable PNG or JPEG`);
}

function validateScreenshots(shotDir) {
  const names = readdirSync(shotDir).filter((n) => !n.startsWith('.')).sort();
  if (names.length < 3 || names.length > CAPS.screenshots.max) {
    fail(`screenshots/ must hold 3 or 4 images, found ${names.length}`);
  }
  return names.map((name) => {
    const path = join(shotDir, name);
    const bytes = readFileSync(path);
    if (bytes.length > CAPS.screenshots.max_bytes) {
      fail(`screenshot ${name} is ${bytes.length} bytes, over the 256 KiB cap`);
    }
    const { width, height, kind } = imageSize(bytes, name);
    const longSide = Math.max(width, height);
    const shortSide = Math.min(width, height);
    if (longSide > SHOT_LONG_SIDE_MAX) fail(`screenshot ${name} long side ${longSide} > ${SHOT_LONG_SIDE_MAX}`);
    if (shortSide < SHOT_SHORT_SIDE_MIN) fail(`screenshot ${name} short side ${shortSide} < ${SHOT_SHORT_SIDE_MIN}`);
    return { name, kind, width, height, bytes: bytes.length };
  });
}

function validateGame(gameDir) {
  const index = join(gameDir, 'index.html');
  if (!existsSync(index) || !statSync(index).isFile()) fail('game/index.html is missing');
  if (statSync(index).size > 1024 * 1024) fail('game/index.html is over 1 MiB');
  const files = listTree(gameDir);
  const totalBytes = files.reduce((sum, f) => sum + statSync(f).size, 0);
  if (files.length > CAPS.game_max_files) fail(`game/ holds ${files.length} files, over the cap`);
  if (totalBytes > CAPS.game_max_bytes) fail(`game/ is ${totalBytes} bytes, over the cap`);
  // No network references in the page itself: the game must play offline.
  const html = readFileSync(index, 'utf8');
  if (/(?:src|href)\s*=\s*["']https?:\/\//i.test(html)) {
    fail('game/index.html references a network URL');
  }
  return { files, totalBytes };
}

// Empty the output directory without removing the directory itself —
// the grader owns /output and recreating it is not our business.
function emptyOutputDir(dir) {
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

function copyTree(sourceDir, targetDir) {
  for (const file of listTree(sourceDir)) {
    const target = join(targetDir, relative(sourceDir, file));
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(file, target);
  }
}

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function main() {
  const gameDir = join(ENTRY_DIR, 'game');
  const shotDir = join(ENTRY_DIR, 'screenshots');
  if (!existsSync(gameDir)) fail('game/ directory is missing');
  if (!existsSync(shotDir)) fail('screenshots/ directory is missing');

  const game = validateGame(gameDir);
  const shots = validateScreenshots(shotDir);

  emptyOutputDir(OUTPUT_DIR);
  copyTree(gameDir, join(OUTPUT_DIR, 'game'));
  copyTree(shotDir, join(OUTPUT_DIR, 'screenshots'));

  const dossier = buildDossier(OUTPUT_DIR, CAPS);
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);

  console.log('Emberfall Duels — hand-in complete');
  console.log(`  game files : ${game.files.length} (${game.totalBytes} bytes)`);
  for (const shot of shots) {
    console.log(`  screenshot : ${shot.name} ${shot.kind} ${shot.width}x${shot.height} ${shot.bytes} bytes`);
  }
  console.log(`  dossier    : ${dossier.length} bytes sha256 ${sha256(dossier)}`);
}

main();
