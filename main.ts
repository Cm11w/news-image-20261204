// THE WORLD IN ONE DAY — Friday, 4 December 2026.
//
// Revision entry for make.fun bounty news-image-20261204. The front page is
// rendered ahead of time by build.py (Python + Pillow) into entry.png, which
// ships in this repository. This program (Node 22, standard library only, no
// network) verifies that image and copies it byte-for-byte to the output
// directory, so two runs always write identical bytes.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const EXPECTED_SHA256 = '0fe9b6275e50f030eda143cd3d4803f3b5cc82bea1b25110493200ba40cc16ae';
const MAX_BYTES = 1048576;
const EXPECTED_W = 1024;
const EXPECTED_H = 1024;

function fail(message: string): never {
  console.error(`entry check failed: ${message}`);
  process.exit(1);
}

const srcPath = fileURLToPath(new URL('./entry.png', import.meta.url));
const png: Buffer = readFileSync(srcPath);

if (png.length > MAX_BYTES) fail(`entry.png is ${png.length} bytes, limit is ${MAX_BYTES}`);

const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
for (let i = 0; i < signature.length; i++) {
  if (png[i] !== signature[i]) fail('entry.png does not start with the PNG signature');
}

if (png.length < 33 || png.toString('ascii', 12, 16) !== 'IHDR') fail('entry.png has no IHDR chunk');
const width = png.readUInt32BE(16);
const height = png.readUInt32BE(20);
if (width !== EXPECTED_W || height !== EXPECTED_H) {
  fail(`entry.png is ${width}x${height}, expected ${EXPECTED_W}x${EXPECTED_H}`);
}

const digest = createHash('sha256').update(png).digest('hex');
if (digest !== EXPECTED_SHA256) fail(`entry.png sha256 ${digest} does not match the pinned digest`);

const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry.png'), png);
console.log(`wrote ${join(outDir, 'entry.png')} (${png.length} bytes, sha256 ${digest})`);
