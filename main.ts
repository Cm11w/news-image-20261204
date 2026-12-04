// THE WORLD IN ONE DAY — Friday, December 4, 2026.
// A broadsheet front page drawn entirely in code (Node 22, standard library only):
// a hand-built PNG encoder, a small raster canvas rendered at 3x and box-downsampled,
// and a single-stroke vector typeface defined below. No network, no image assets,
// no randomness: two runs write byte-identical output.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// ---------------------------------------------------------------- PNG encoder

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePng(rgba: Uint8Array, w: number, h: number): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type RGBA
  const raw = Buffer.alloc(h * (1 + w * 4));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 4)] = 0; // filter: none
    raw.set(rgba.subarray(y * w * 4, (y + 1) * w * 4), y * (1 + w * 4) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------------- canvas

type RGB = [number, number, number];

const SS = 3; // supersampling factor
const W = 1024;
const H = 1024;
const CW = W * SS;
const CH = H * SS;
const px = new Uint8Array(CW * CH * 4);

function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= CW || y >= CH) return;
  const i = (y * CW + x) * 4;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
  px[i + 3] = 255;
}

function fillAll(c: RGB): void {
  for (let i = 0; i < px.length; i += 4) {
    px[i] = c[0];
    px[i + 1] = c[1];
    px[i + 2] = c[2];
    px[i + 3] = 255;
  }
}

// All drawing helpers take coordinates in final 1024-space and scale by SS.

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.round(x * SS);
  const y0 = Math.round(y * SS);
  const x1 = Math.round((x + w) * SS);
  const y1 = Math.round((y + h) * SS);
  for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) setPx(xx, yy, c);
}

function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  const ccx = cx * SS;
  const ccy = cy * SS;
  const rr = r * SS;
  const x0 = Math.floor(ccx - rr);
  const x1 = Math.ceil(ccx + rr);
  const y0 = Math.floor(ccy - rr);
  const y1 = Math.ceil(ccy + rr);
  for (let yy = y0; yy <= y1; yy++) {
    for (let xx = x0; xx <= x1; xx++) {
      const dx = xx - ccx;
      const dy = yy - ccy;
      if (dx * dx + dy * dy <= rr * rr) setPx(xx, yy, c);
    }
  }
}

function ringCircle(cx: number, cy: number, r: number, width: number, c: RGB): void {
  const ccx = cx * SS;
  const ccy = cy * SS;
  const rr = r * SS;
  const ww = (width * SS) / 2;
  const x0 = Math.floor(ccx - rr - ww);
  const x1 = Math.ceil(ccx + rr + ww);
  const y0 = Math.floor(ccy - rr - ww);
  const y1 = Math.ceil(ccy + rr + ww);
  for (let yy = y0; yy <= y1; yy++) {
    for (let xx = x0; xx <= x1; xx++) {
      const d = Math.hypot(xx - ccx, yy - ccy);
      if (Math.abs(d - rr) <= ww) setPx(xx, yy, c);
    }
  }
}

function thickLine(x1: number, y1: number, x2: number, y2: number, width: number, c: RGB): void {
  const ax = x1 * SS;
  const ay = y1 * SS;
  const bx = x2 * SS;
  const by = y2 * SS;
  const hw = (width * SS) / 2;
  const minX = Math.floor(Math.min(ax, bx) - hw - 1);
  const maxX = Math.ceil(Math.max(ax, bx) + hw + 1);
  const minY = Math.floor(Math.min(ay, by) - hw - 1);
  const maxY = Math.ceil(Math.max(ay, by) + hw + 1);
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  for (let yy = minY; yy <= maxY; yy++) {
    for (let xx = minX; xx <= maxX; xx++) {
      let t = ((xx - ax) * dx + (yy - ay) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const ex = ax + t * dx - xx;
      const ey = ay + t * dy - yy;
      if (ex * ex + ey * ey <= hw * hw) setPx(xx, yy, c);
    }
  }
}

function polyline(pts: [number, number][], width: number, c: RGB, close = false): void {
  for (let i = 0; i + 1 < pts.length; i++) thickLine(pts[i]![0], pts[i]![1], pts[i + 1]![0], pts[i + 1]![1], width, c);
  if (close && pts.length > 2) thickLine(pts[pts.length - 1]![0], pts[pts.length - 1]![1], pts[0]![0], pts[0]![1], width, c);
}

function fillPolygon(pts: [number, number][], c: RGB): void {
  const sp = pts.map(([x, y]): [number, number] => [x * SS, y * SS]);
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of sp) {
    minY = Math.min(minY, p[1]);
    maxY = Math.max(maxY, p[1]);
  }
  for (let yy = Math.floor(minY); yy <= Math.ceil(maxY); yy++) {
    const xs: number[] = [];
    for (let i = 0; i < sp.length; i++) {
      const [x1, y1] = sp[i]!;
      const [x2, y2] = sp[(i + 1) % sp.length]!;
      if ((y1 <= yy && y2 > yy) || (y2 <= yy && y1 > yy)) xs.push(x1 + ((yy - y1) / (y2 - y1)) * (x2 - x1));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      for (let xx = Math.ceil(xs[i]!); xx <= Math.floor(xs[i + 1]!); xx++) setPx(xx, yy, c);
    }
  }
}

function roundRect(x: number, y: number, w: number, h: number, r: number, c: RGB): void {
  fillRect(x + r, y, w - 2 * r, h, c);
  fillRect(x, y + r, w, h - 2 * r, c);
  fillCircle(x + r, y + r, r, c);
  fillCircle(x + w - r, y + r, r, c);
  fillCircle(x + r, y + h - r, r, c);
  fillCircle(x + w - r, y + h - r, r, c);
}

function frameRect(x: number, y: number, w: number, h: number, width: number, c: RGB): void {
  fillRect(x, y, w, width, c);
  fillRect(x, y + h - width, w, width, c);
  fillRect(x, y, width, h, c);
  fillRect(x + w - width, y, width, h, c);
}

function downsample(): Uint8Array {
  const out = new Uint8Array(W * H * 4);
  const n = SS * SS;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let dy = 0; dy < SS; dy++) {
        for (let dx = 0; dx < SS; dx++) {
          const i = ((y * SS + dy) * CW + (x * SS + dx)) * 4;
          r += px[i]!;
          g += px[i + 1]!;
          b += px[i + 2]!;
        }
      }
      const o = (y * W + x) * 4;
      out[o] = Math.round(r / n);
      out[o + 1] = Math.round(g / n);
      out[o + 2] = Math.round(b / n);
      out[o + 3] = 255;
    }
  }
  return out;
}

// ------------------------------------------------------------- vector type
// Single-stroke glyphs on a grid: x 0..4, cap top y=0, baseline y=6,
// x-height top y=2.4, descenders to y=7.8. Each glyph is a list of polylines.

type Glyph = { w: number; s: [number, number][][] };

const GLYPHS: Record<string, Glyph> = {
  A: { w: 4.6, s: [[[0, 6], [2, 0], [4, 6]], [[0.85, 3.9], [3.15, 3.9]]] },
  B: { w: 4.6, s: [[[0, 6], [0, 0], [2.5, 0], [3.4, 0.7], [3.4, 2.2], [2.5, 3], [0, 3]], [[2.5, 3], [3.6, 3.8], [3.6, 5.2], [2.5, 6], [0, 6]]] },
  C: { w: 4.6, s: [[[3.8, 1.2], [2.8, 0.2], [1.4, 0.2], [0.4, 1.2], [0.4, 4.8], [1.4, 5.8], [2.8, 5.8], [3.8, 4.8]]] },
  D: { w: 4.6, s: [[[0, 6], [0, 0], [2.1, 0], [3.7, 1.6], [3.7, 4.4], [2.1, 6], [0, 6]]] },
  E: { w: 4.4, s: [[[3.6, 0], [0, 0], [0, 6], [3.6, 6]], [[0, 3], [2.7, 3]]] },
  F: { w: 4.2, s: [[[3.6, 0], [0, 0], [0, 6]], [[0, 3], [2.7, 3]]] },
  G: { w: 4.6, s: [[[3.8, 1.2], [2.8, 0.2], [1.4, 0.2], [0.4, 1.2], [0.4, 4.8], [1.4, 5.8], [2.9, 5.8], [3.8, 4.9], [3.8, 3.4], [2.4, 3.4]]] },
  H: { w: 4.6, s: [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]] },
  I: { w: 3.4, s: [[[2, 0], [2, 6]], [[0.7, 0], [3.3, 0]], [[0.7, 6], [3.3, 6]]] },
  J: { w: 4.2, s: [[[3.4, 0], [3.4, 4.8], [2.6, 5.8], [1.2, 5.8], [0.4, 4.9]]] },
  K: { w: 4.6, s: [[[0, 0], [0, 6]], [[3.6, 0], [0.4, 3.2]], [[1.2, 2.6], [3.8, 6]]] },
  L: { w: 4.2, s: [[[0, 0], [0, 6], [3.6, 6]]] },
  M: { w: 4.8, s: [[[0, 6], [0, 0], [2, 3.2], [4, 0], [4, 6]]] },
  N: { w: 4.6, s: [[[0, 6], [0, 0], [4, 6], [4, 0]]] },
  O: { w: 4.6, s: [[[1.2, 0.2], [2.8, 0.2], [3.8, 1.4], [3.8, 4.6], [2.8, 5.8], [1.2, 5.8], [0.2, 4.6], [0.2, 1.4], [1.2, 0.2]]] },
  P: { w: 4.6, s: [[[0, 6], [0, 0], [2.8, 0], [3.8, 0.9], [3.8, 2.4], [2.8, 3.2], [0, 3.2]]] },
  Q: { w: 4.6, s: [[[1.2, 0.2], [2.8, 0.2], [3.8, 1.4], [3.8, 4.6], [2.8, 5.8], [1.2, 5.8], [0.2, 4.6], [0.2, 1.4], [1.2, 0.2]], [[2.6, 4.4], [4.2, 6.2]]] },
  R: { w: 4.6, s: [[[0, 6], [0, 0], [2.8, 0], [3.8, 0.9], [3.8, 2.4], [2.8, 3.2], [0, 3.2]], [[2.2, 3.2], [3.9, 6]]] },
  S: { w: 4.4, s: [[[3.6, 1.1], [2.7, 0.2], [1.3, 0.2], [0.5, 1.1], [0.5, 2.2], [1.3, 3], [2.9, 3.2], [3.6, 4.1], [3.6, 5], [2.7, 5.8], [1.2, 5.8], [0.4, 5]]] },
  T: { w: 4.4, s: [[[0, 0], [4, 0]], [[2, 0], [2, 6]]] },
  U: { w: 4.6, s: [[[0, 0], [0, 4.6], [0.9, 5.8], [3.1, 5.8], [4, 4.6], [4, 0]]] },
  V: { w: 4.6, s: [[[0, 0], [2, 6], [4, 0]]] },
  W: { w: 5.2, s: [[[0, 0], [1, 6], [2, 2.4], [3, 6], [4, 0]]] },
  X: { w: 4.6, s: [[[0, 0], [4, 6]], [[4, 0], [0, 6]]] },
  Y: { w: 4.6, s: [[[0, 0], [2, 2.8], [4, 0]], [[2, 2.8], [2, 6]]] },
  Z: { w: 4.4, s: [[[0, 0], [4, 0], [0, 6], [4, 6]]] },
  a: { w: 4.0, s: [[[3.2, 3.4], [2.4, 2.6], [1.2, 2.6], [0.4, 3.4], [0.4, 5.2], [1.2, 6], [2.4, 6], [3.2, 5.2]], [[3.2, 2.6], [3.2, 6]]] },
  b: { w: 4.2, s: [[[0.4, 0], [0.4, 6]], [[0.4, 3.4], [1.2, 2.6], [2.6, 2.6], [3.4, 3.4], [3.4, 5.2], [2.6, 6], [1.2, 6], [0.4, 5.2]]] },
  c: { w: 4.0, s: [[[3.2, 3.3], [2.4, 2.6], [1.2, 2.6], [0.4, 3.4], [0.4, 5.2], [1.2, 6], [2.4, 6], [3.2, 5.3]]] },
  d: { w: 4.2, s: [[[3.2, 0], [3.2, 6]], [[3.2, 3.4], [2.4, 2.6], [1, 2.6], [0.2, 3.4], [0.2, 5.2], [1, 6], [2.4, 6], [3.2, 5.2]]] },
  e: { w: 4.0, s: [[[0.4, 4.2], [3.2, 4.2], [3.2, 3.4], [2.4, 2.6], [1.2, 2.6], [0.4, 3.4], [0.4, 5.2], [1.2, 6], [2.4, 6], [3.2, 5.3]]] },
  f: { w: 3.4, s: [[[3, 0.6], [2.2, 0], [1.4, 0.4], [1.4, 6]], [[0.4, 2.4], [2.8, 2.4]]] },
  g: { w: 4.0, s: [[[3.2, 3.4], [2.4, 2.6], [1.2, 2.6], [0.4, 3.4], [0.4, 5.2], [1.2, 6], [2.4, 6], [3.2, 5.2]], [[3.2, 2.6], [3.2, 6.8], [2.4, 7.6], [1.2, 7.6], [0.5, 7]]] },
  h: { w: 4.0, s: [[[0.4, 0], [0.4, 6]], [[0.4, 3.4], [1.2, 2.6], [2.4, 2.6], [3.2, 3.4], [3.2, 6]]] },
  i: { w: 2.4, s: [[[1.6, 2.6], [1.6, 6]], [[1.6, 0.9], [1.6, 1.15]]] },
  j: { w: 2.8, s: [[[2.4, 2.6], [2.4, 6.8], [1.6, 7.6], [0.5, 7.6], [0.2, 7]], [[2.4, 0.9], [2.4, 1.15]]] },
  k: { w: 4.0, s: [[[0.4, 0], [0.4, 6]], [[3, 2.6], [0.6, 4.4]], [[1.4, 3.9], [3.2, 6]]] },
  l: { w: 2.4, s: [[[1.6, 0], [1.6, 6]]] },
  m: { w: 5.0, s: [[[0.2, 6], [0.2, 2.6]], [[0.2, 3.4], [0.9, 2.6], [1.7, 2.6], [2.1, 3.4], [2.1, 6]], [[2.1, 3.4], [2.8, 2.6], [3.6, 2.6], [4, 3.4], [4, 6]]] },
  n: { w: 4.0, s: [[[0.4, 6], [0.4, 2.6]], [[0.4, 3.4], [1.2, 2.6], [2.4, 2.6], [3.2, 3.4], [3.2, 6]]] },
  o: { w: 4.0, s: [[[1.2, 2.6], [2.4, 2.6], [3.2, 3.4], [3.2, 5.2], [2.4, 6], [1.2, 6], [0.4, 5.2], [0.4, 3.4], [1.2, 2.6]]] },
  p: { w: 4.2, s: [[[0.4, 2.6], [0.4, 7.8]], [[0.4, 3.4], [1.2, 2.6], [2.6, 2.6], [3.4, 3.4], [3.4, 5.2], [2.6, 6], [1.2, 6], [0.4, 5.2]]] },
  q: { w: 4.2, s: [[[3.2, 2.6], [3.2, 7.8]], [[3.2, 3.4], [2.4, 2.6], [1, 2.6], [0.2, 3.4], [0.2, 5.2], [1, 6], [2.4, 6], [3.2, 5.2]]] },
  r: { w: 3.6, s: [[[0.4, 6], [0.4, 2.6]], [[0.4, 3.4], [1.2, 2.6], [2.2, 2.6], [2.8, 3.2]]] },
  s: { w: 3.8, s: [[[3, 3.2], [2.3, 2.6], [1.2, 2.6], [0.5, 3.2], [0.5, 4], [1.2, 4.4], [2.5, 4.6], [3.1, 5.1], [3.1, 5.6], [2.3, 6], [1.1, 6], [0.4, 5.5]]] },
  t: { w: 3.6, s: [[[1.8, 0.8], [1.8, 5.2], [2.4, 6], [3.2, 6]], [[0.6, 2.4], [3, 2.4]]] },
  u: { w: 4.0, s: [[[0.4, 2.6], [0.4, 5.2], [1.2, 6], [2.4, 6], [3.2, 5.2], [3.2, 2.6]], [[3.2, 5.2], [3.2, 6]]] },
  v: { w: 4.0, s: [[[0.2, 2.6], [1.8, 6], [3.4, 2.6]]] },
  w: { w: 5.0, s: [[[0, 2.6], [0.9, 6], [1.8, 3.6], [2.7, 6], [3.6, 2.6]]] },
  x: { w: 4.0, s: [[[0.3, 2.6], [3.3, 6]], [[3.3, 2.6], [0.3, 6]]] },
  y: { w: 4.0, s: [[[0.2, 2.6], [1.8, 5.4], [3.4, 2.6]], [[1.8, 5.4], [1.6, 7], [0.8, 7.8], [0.2, 7.6]]] },
  z: { w: 3.8, s: [[[0.3, 2.6], [3.3, 2.6], [0.3, 6], [3.3, 6]]] },
  '0': { w: 4.4, s: [[[1.2, 0.2], [2.8, 0.2], [3.7, 1.4], [3.7, 4.6], [2.8, 5.8], [1.2, 5.8], [0.3, 4.6], [0.3, 1.4], [1.2, 0.2]]] },
  '1': { w: 4.0, s: [[[1.1, 1.3], [2.2, 0], [2.2, 6]], [[0.9, 6], [3.4, 6]]] },
  '2': { w: 4.4, s: [[[0.5, 1.2], [1.3, 0.2], [2.7, 0.2], [3.5, 1.1], [3.5, 2.2], [0.4, 6], [3.6, 6]]] },
  '3': { w: 4.4, s: [[[0.5, 1.1], [1.4, 0.2], [2.6, 0.2], [3.4, 1], [3.4, 2.2], [2.6, 3], [1.6, 3]], [[2.6, 3], [3.5, 3.9], [3.5, 5.1], [2.6, 5.8], [1.2, 5.8], [0.4, 5]]] },
  '4': { w: 4.4, s: [[[2.8, 6], [2.8, 0], [0.2, 4.4], [3.8, 4.4]]] },
  '5': { w: 4.4, s: [[[3.5, 0], [0.5, 0], [0.5, 2.8], [2.6, 2.6], [3.5, 3.5], [3.5, 5], [2.6, 5.8], [1.2, 5.8], [0.4, 5]]] },
  '6': { w: 4.4, s: [[[3.4, 1.2], [2.5, 0.2], [1.3, 0.3], [0.5, 1.5], [0.4, 4.9], [1.2, 5.8], [2.6, 5.8], [3.5, 4.9], [3.5, 3.8], [2.6, 3], [1.3, 3], [0.4, 3.8]]] },
  '7': { w: 4.4, s: [[[0.3, 0], [3.7, 0], [1.8, 6]]] },
  '8': { w: 4.4, s: [[[1.3, 3], [0.5, 2.2], [0.5, 1], [1.3, 0.2], [2.7, 0.2], [3.5, 1], [3.5, 2.2], [2.7, 3], [1.3, 3], [0.5, 3.9], [0.5, 5], [1.3, 5.8], [2.7, 5.8], [3.5, 5], [3.5, 3.9], [2.7, 3]]] },
  '9': { w: 4.4, s: [[[0.6, 4.8], [1.5, 5.8], [2.7, 5.7], [3.5, 4.5], [3.6, 1.1], [2.8, 0.2], [1.4, 0.2], [0.5, 1.1], [0.5, 2.2], [1.4, 3], [2.7, 3], [3.6, 2.2]]] },
  ' ': { w: 2.4, s: [] },
  '.': { w: 2.2, s: [[[1.4, 5.7], [1.4, 5.95]]] },
  ',': { w: 2.2, s: [[[1.6, 5.5], [1.2, 6.8]]] },
  ':': { w: 2.2, s: [[[1.4, 2.1], [1.4, 2.35]], [[1.4, 5.2], [1.4, 5.45]]] },
  ';': { w: 2.2, s: [[[1.4, 2.1], [1.4, 2.35]], [[1.6, 5.5], [1.2, 6.8]]] },
  "'": { w: 2.0, s: [[[1.5, 0], [1.2, 1.4]]] },
  '"': { w: 3.0, s: [[[0.9, 0], [0.7, 1.4]], [[2.1, 0], [1.9, 1.4]]] },
  '!': { w: 2.2, s: [[[1.4, 0], [1.4, 4.2]], [[1.4, 5.5], [1.4, 5.75]]] },
  '?': { w: 4.0, s: [[[0.6, 1.1], [1.4, 0.2], [2.6, 0.2], [3.4, 1], [3.4, 2], [2, 3.2], [2, 4.4]], [[2, 5.5], [2, 5.75]]] },
  '-': { w: 3.4, s: [[[0.5, 3], [3, 3]]] },
  '—': { w: 5.2, s: [[[0, 3], [4.6, 3]]] },
  '–': { w: 3.8, s: [[[0.3, 3], [3.3, 3]]] },
  '/': { w: 3.6, s: [[[3.2, 0], [0.4, 6]]] },
  '(': { w: 3.0, s: [[[2.6, 0.2], [1.6, 1.4], [1.2, 3], [1.6, 4.6], [2.6, 5.8]]] },
  ')': { w: 3.0, s: [[[1.2, 0.2], [2.2, 1.4], [2.6, 3], [2.2, 4.6], [1.2, 5.8]]] },
  '%': { w: 5.0, s: [[[0.9, 0.3], [1.7, 0.9], [0.9, 1.6], [0.1, 0.9], [0.9, 0.3]], [[3.9, 0], [0.6, 6]], [[3.1, 4.4], [3.9, 5], [3.1, 5.7], [2.3, 5], [3.1, 4.4]]] },
  $: { w: 4.4, s: [[[3.5, 1.1], [2.7, 0.2], [1.3, 0.2], [0.5, 1.1], [0.5, 2.2], [1.3, 3], [2.9, 3.2], [3.5, 4.1], [3.5, 5], [2.7, 5.8], [1.2, 5.8], [0.4, 5]], [[2, -0.4], [2, 6.4]]] },
  '&': { w: 4.8, s: [[[3.4, 5.6], [1.4, 3.4], [0.7, 2.2], [1, 1], [2, 0.2], [2.9, 0.8], [2.8, 2], [1.2, 3.6], [0.6, 4.6], [1.2, 5.6], [2.4, 5.8], [3.6, 4.8]], [[2.6, 4.6], [3.8, 6]]] },
  '+': { w: 4.0, s: [[[2, 1.2], [2, 4.8]], [[0.4, 3], [3.6, 3]]] },
  '=': { w: 4.0, s: [[[0.4, 2.2], [3.6, 2.2]], [[0.4, 3.8], [3.6, 3.8]]] },
  '°': { w: 2.6, s: [[[1.1, 0.1], [1.8, 0.7], [1.1, 1.3], [0.4, 0.7], [1.1, 0.1]]] },
  '•': { w: 2.6, s: [[[1.3, 2.9], [1.3, 3.1]]] },
  '·': { w: 2.2, s: [[[1.3, 2.9], [1.3, 3.1]]] },
  '|': { w: 2.2, s: [[[1.4, 0], [1.4, 6]]] },
  '*': { w: 3.6, s: [[[1.8, 0.6], [1.8, 3.6]], [[0.6, 1.3], [3, 2.9]], [[3, 1.3], [0.6, 2.9]]] },
  '#': { w: 4.4, s: [[[1.4, 0], [1.1, 6]], [[2.9, 0], [2.6, 6]], [[0.2, 2.2], [3.8, 2.2]], [[0.2, 3.9], [3.8, 3.9]]] },
  '@': { w: 5.0, s: [[[3.6, 4.6], [2.8, 5.6], [1.4, 5.6], [0.4, 4.4], [0.4, 1.8], [1.4, 0.6], [2.8, 0.6], [3.6, 1.6], [3.6, 4.2]], [[2.2, 2.2], [1.4, 2.6], [1.4, 4], [2.2, 4.4], [2.8, 3.8], [2.8, 2.2]]] },
  '→': { w: 5.0, s: [[[0.2, 3], [4.2, 3]], [[3.2, 1.8], [4.4, 3], [3.2, 4.2]]] },
  '↑': { w: 3.4, s: [[[1.8, 5.8], [1.8, 1.4]], [[0.6, 2.6], [1.8, 0.8], [3, 2.6]]] },
  '↓': { w: 3.4, s: [[[1.8, 0.2], [1.8, 4.6]], [[0.6, 3.4], [1.8, 5.2], [3, 3.4]]] },
};

// Accented letters reuse their base glyph plus an acute/tilde stroke; the
// euro sign and a few typographic aliases are defined here so no character
// in the copy ever falls back to '?'.
const ACCENTS: Record<string, { base: string; mark: [number, number][] }> = {
  'á': { base: 'a', mark: [[2.6, 0.4], [3.4, 1.6]] },
  'é': { base: 'e', mark: [[2.6, 0.4], [3.4, 1.6]] },
  'í': { base: 'i', mark: [[1.9, 0.2], [2.6, 1.3]] },
  'ó': { base: 'o', mark: [[2.6, 0.4], [3.4, 1.6]] },
  'ú': { base: 'u', mark: [[2.6, 0.4], [3.4, 1.6]] },
  'Á': { base: 'A', mark: [[2.7, -1.5], [3.5, -0.3]] },
  'É': { base: 'E', mark: [[2.7, -1.5], [3.5, -0.3]] },
  'Í': { base: 'I', mark: [[2.4, -1.5], [3.1, -0.3]] },
  'Ó': { base: 'O', mark: [[2.7, -1.5], [3.5, -0.3]] },
  'Ú': { base: 'U', mark: [[2.7, -1.5], [3.5, -0.3]] },
  'ñ': { base: 'n', mark: [[0.7, 1.2], [1.5, 0.7], [2.3, 1.2], [3.1, 0.7]] },
  'Ñ': { base: 'N', mark: [[0.7, -1.2], [1.5, -1.7], [2.3, -1.2], [3.1, -1.7]] },
  'č': { base: 'c', mark: [[1.2, 0.5], [1.9, 1.2], [2.6, 0.5]] },
  'ć': { base: 'c', mark: [[2.6, 0.4], [3.4, 1.6]] },
  'Č': { base: 'C', mark: [[1.2, -1.5], [1.9, -0.8], [2.6, -1.5]] },
  'Ć': { base: 'C', mark: [[2.7, -1.5], [3.5, -0.3]] },
};

GLYPHS['€'] = { w: 4.4, s: [[[3.7, 1.2], [2.7, 0.2], [1.3, 0.2], [0.4, 1.2], [0.4, 4.8], [1.3, 5.8], [2.7, 5.8], [3.7, 4.8]], [[0.2, 2.3], [3, 2.3]], [[0.2, 3.7], [3, 3.7]]] };
GLYPHS['−'] = GLYPHS['-']!;
GLYPHS['’'] = GLYPHS["'"]!;
GLYPHS['‘'] = GLYPHS["'"]!;
GLYPHS['“'] = GLYPHS['"']!;
GLYPHS['”'] = GLYPHS['"']!;

function glyphOf(ch: string): Glyph {
  const direct = GLYPHS[ch];
  if (direct) return direct;
  const acc = ACCENTS[ch];
  if (acc) {
    const base = GLYPHS[acc.base]!;
    return { w: base.w, s: [...base.s, acc.mark] };
  }
  return GLYPHS['?']!;
}

function textWidth(text: string, size: number, tracking = 0): number {
  const sc = size / 6;
  let w = 0;
  for (const ch of text) w += glyphOf(ch).w * sc + tracking;
  return w;
}

type TextOpts = { bold?: boolean; align?: 'left' | 'center' | 'right'; tracking?: number; widthMul?: number };

// Draws one line; (x, y) is the top-left of the cap box (baseline at y + size).
function drawText(x: number, y: number, size: number, text: string, c: RGB, o: TextOpts = {}): number {
  const sc = size / 6;
  const tracking = o.tracking ?? 0;
  const total = textWidth(text, size, tracking);
  let cx = o.align === 'center' ? x - total / 2 : o.align === 'right' ? x - total : x;
  const sw = size * (o.bold ? 0.17 : 0.105) * (o.widthMul ?? 1);
  for (const ch of text) {
    const g = glyphOf(ch);
    for (const stroke of g.s) {
      const pts = stroke.map(([gx, gy]): [number, number] => [cx + gx * sc, y + gy * sc]);
      polyline(pts, sw, c);
    }
    cx += g.w * sc + tracking;
  }
  return total;
}

function wrapText(text: string, size: number, maxW: number, tracking = 0): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const word of words) {
    const trial = cur ? `${cur} ${word}` : word;
    if (textWidth(trial, size, tracking) <= maxW || !cur) cur = trial;
    else {
      lines.push(cur);
      cur = word;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// Draws wrapped text; returns the y just below the block.
function drawBlock(
  x: number,
  y: number,
  size: number,
  lineH: number,
  maxW: number,
  text: string,
  c: RGB,
  o: TextOpts & { maxLines?: number } = {},
): number {
  const lines = wrapText(text, size, maxW, o.tracking ?? 0);
  const shown = o.maxLines ? lines.slice(0, o.maxLines) : lines;
  shown.forEach((line, i) => {
    const lx = o.align === 'center' ? x + maxW / 2 : o.align === 'right' ? x + maxW : x;
    drawText(lx, y + i * lineH, size, line, c, o);
  });
  return y + shown.length * lineH;
}

// ------------------------------------------------------------------- palette

const PAPER: RGB = [247, 242, 230];
const INK: RGB = [26, 32, 46];
const FAINT: RGB = [96, 104, 122];
const RED: RGB = [178, 34, 44];
const TEAL: RGB = [0, 110, 110];
const GOLD: RGB = [176, 124, 22];
const BLUE: RGB = [30, 80, 160];
const GREEN: RGB = [34, 120, 62];
const PLUM: RGB = [110, 52, 130];
const PANEL: RGB = [255, 253, 247];
const LINE: RGB = [196, 188, 168];

// --------------------------------------------------------------------- icons
// Simple geometric pictograms drawn inside a square box (x, y, s).

type IconKind =
  | 'globe' | 'chartUp' | 'chartDown' | 'ball' | 'flame' | 'wave' | 'civic'
  | 'plane' | 'chip' | 'pulse' | 'leaf' | 'coin' | 'rocket' | 'ballot'
  | 'scale' | 'trophy' | 'ship' | 'sun' | 'train' | 'star';

function drawIcon(kind: IconKind, x: number, y: number, s: number, c: RGB): void {
  const cx = x + s / 2;
  const cy = y + s / 2;
  const u = s / 10;
  const lw = Math.max(1.6, s * 0.055);
  switch (kind) {
    case 'globe': {
      ringCircle(cx, cy, s * 0.42, lw, c);
      polyline([[cx - s * 0.42, cy], [cx + s * 0.42, cy]], lw * 0.7, c);
      polyline([[cx, cy - s * 0.42], [cx - s * 0.16, cy], [cx, cy + s * 0.42]], lw * 0.7, c);
      polyline([[cx, cy - s * 0.42], [cx + s * 0.16, cy], [cx, cy + s * 0.42]], lw * 0.7, c);
      break;
    }
    case 'chartUp': {
      polyline([[x + u, y + s - u], [x + u, y + u]], lw, c);
      polyline([[x + u, y + s - u], [x + s - u, y + s - u]], lw, c);
      polyline([[x + 1.6 * u, y + 7 * u], [x + 4 * u, y + 4.6 * u], [x + 6 * u, y + 5.6 * u], [x + 8.6 * u, y + 2 * u]], lw, c);
      polyline([[x + 6.8 * u, y + 1.8 * u], [x + 8.7 * u, y + 1.9 * u], [x + 8.6 * u, y + 3.8 * u]], lw, c);
      break;
    }
    case 'chartDown': {
      polyline([[x + u, y + s - u], [x + u, y + u]], lw, c);
      polyline([[x + u, y + s - u], [x + s - u, y + s - u]], lw, c);
      polyline([[x + 1.6 * u, y + 3 * u], [x + 4 * u, y + 5.2 * u], [x + 6 * u, y + 4.2 * u], [x + 8.6 * u, y + 7.6 * u]], lw, c);
      polyline([[x + 6.8 * u, y + 7.8 * u], [x + 8.7 * u, y + 7.7 * u], [x + 8.6 * u, y + 5.8 * u]], lw, c);
      break;
    }
    case 'ball': {
      ringCircle(cx, cy, s * 0.42, lw, c);
      fillPolygon(
        [[cx, cy - 1.6 * u], [cx + 1.5 * u, cy - 0.5 * u], [cx + 0.9 * u, cy + 1.3 * u], [cx - 0.9 * u, cy + 1.3 * u], [cx - 1.5 * u, cy - 0.5 * u]],
        c,
      );
      polyline([[cx, cy - 1.6 * u], [cx, cy - 4 * u]], lw * 0.7, c);
      polyline([[cx + 1.5 * u, cy - 0.5 * u], [cx + 3.9 * u, cy - 1.2 * u]], lw * 0.7, c);
      polyline([[cx - 1.5 * u, cy - 0.5 * u], [cx - 3.9 * u, cy - 1.2 * u]], lw * 0.7, c);
      polyline([[cx + 0.9 * u, cy + 1.3 * u], [cx + 2.4 * u, cy + 3.4 * u]], lw * 0.7, c);
      polyline([[cx - 0.9 * u, cy + 1.3 * u], [cx - 2.4 * u, cy + 3.4 * u]], lw * 0.7, c);
      break;
    }
    case 'flame': {
      fillPolygon(
        [[cx, y + 0.8 * u], [cx + 2.2 * u, y + 3.6 * u], [cx + 2.6 * u, y + 6 * u], [cx + 1.4 * u, y + 8.6 * u], [cx - 1.4 * u, y + 8.6 * u], [cx - 2.6 * u, y + 6 * u], [cx - 1.8 * u, y + 3.8 * u], [cx - 0.6 * u, y + 5 * u], [cx - 0.2 * u, y + 3 * u]],
        c,
      );
      break;
    }
    case 'wave': {
      polyline([[x + u, y + 3.4 * u], [x + 3 * u, y + 2.2 * u], [x + 5 * u, y + 3.4 * u], [x + 7 * u, y + 2.2 * u], [x + 9 * u, y + 3.4 * u]], lw, c);
      polyline([[x + u, y + 5.8 * u], [x + 3 * u, y + 4.6 * u], [x + 5 * u, y + 5.8 * u], [x + 7 * u, y + 4.6 * u], [x + 9 * u, y + 5.8 * u]], lw, c);
      polyline([[x + u, y + 8.2 * u], [x + 3 * u, y + 7 * u], [x + 5 * u, y + 8.2 * u], [x + 7 * u, y + 7 * u], [x + 9 * u, y + 8.2 * u]], lw, c);
      break;
    }
    case 'civic': {
      polyline([[x + 1.2 * u, y + 3.4 * u], [cx, y + 1.2 * u], [x + 8.8 * u, y + 3.4 * u]], lw, c);
      polyline([[x + 1.2 * u, y + 3.4 * u], [x + 8.8 * u, y + 3.4 * u]], lw, c);
      for (const dx of [-3, -1, 1, 3]) polyline([[cx + dx * u, y + 4.4 * u], [cx + dx * u, y + 7.4 * u]], lw, c);
      polyline([[x + 1.2 * u, y + 8.6 * u], [x + 8.8 * u, y + 8.6 * u]], lw, c);
      break;
    }
    case 'plane': {
      fillPolygon(
        [[cx, y + 0.8 * u], [cx + 1 * u, y + 3.4 * u], [cx + 4 * u, y + 5.6 * u], [cx + 4 * u, y + 7 * u], [cx + 1 * u, y + 6 * u], [cx + 1 * u, y + 8 * u], [cx + 2 * u, y + 9.2 * u], [cx - 2 * u, y + 9.2 * u], [cx - 1 * u, y + 8 * u], [cx - 1 * u, y + 6 * u], [cx - 4 * u, y + 7 * u], [cx - 4 * u, y + 5.6 * u], [cx - 1 * u, y + 3.4 * u]],
        c,
      );
      break;
    }
    case 'chip': {
      frameRect(x + 2.4 * u, y + 2.4 * u, 5.2 * u, 5.2 * u, lw, c);
      frameRect(x + 3.9 * u, y + 3.9 * u, 2.2 * u, 2.2 * u, lw * 0.8, c);
      for (const t of [3.4, 5, 6.6]) {
        polyline([[x + t * u, y + 2.4 * u], [x + t * u, y + 0.9 * u]], lw * 0.8, c);
        polyline([[x + t * u, y + 7.6 * u], [x + t * u, y + 9.1 * u]], lw * 0.8, c);
        polyline([[x + 2.4 * u, y + t * u], [x + 0.9 * u, y + t * u]], lw * 0.8, c);
        polyline([[x + 7.6 * u, y + t * u], [x + 9.1 * u, y + t * u]], lw * 0.8, c);
      }
      break;
    }
    case 'pulse': {
      polyline([[x + 0.8 * u, cy], [x + 3.4 * u, cy], [x + 4.4 * u, y + 2 * u], [x + 5.8 * u, y + 8 * u], [x + 6.8 * u, cy], [x + 9.2 * u, cy]], lw, c);
      break;
    }
    case 'leaf': {
      fillPolygon(
        [[cx - 3 * u, cy + 3 * u], [cx - 3.2 * u, cy - 1 * u], [cx - 1 * u, cy - 3.2 * u], [cx + 3 * u, cy - 3 * u], [cx + 3.2 * u, cy + 1 * u], [cx + 1 * u, cy + 3.2 * u]],
        c,
      );
      polyline([[cx - 3 * u, cy + 3 * u], [cx + 2.6 * u, cy - 2.6 * u]], lw * 0.7, PAPER);
      break;
    }
    case 'coin': {
      ringCircle(cx, cy, s * 0.42, lw, c);
      drawText(cx, cy - s * 0.21, s * 0.42, '$', c, { bold: true, align: 'center' });
      break;
    }
    case 'rocket': {
      fillPolygon(
        [[cx, y + 0.6 * u], [cx + 1.8 * u, y + 2.6 * u], [cx + 1.8 * u, y + 6 * u], [cx + 3.2 * u, y + 8.4 * u], [cx + 1.2 * u, y + 8 * u], [cx + 0.8 * u, y + 9.4 * u], [cx - 0.8 * u, y + 9.4 * u], [cx - 1.2 * u, y + 8 * u], [cx - 3.2 * u, y + 8.4 * u], [cx - 1.8 * u, y + 6 * u], [cx - 1.8 * u, y + 2.6 * u]],
        c,
      );
      fillCircle(cx, y + 3.6 * u, 0.8 * u, PAPER);
      break;
    }
    case 'ballot': {
      frameRect(x + 1.6 * u, y + 4.6 * u, 6.8 * u, 4.4 * u, lw, c);
      polyline([[x + 3.2 * u, y + 4.6 * u], [x + 6.8 * u, y + 4.6 * u]], lw, c);
      fillRect(x + 3.6 * u, y + 1 * u, 2.8 * u, 3.2 * u, c);
      polyline([[cx - 0.7 * u, y + 2.6 * u], [cx - 0.1 * u, y + 3.2 * u], [cx + 0.9 * u, y + 1.8 * u]], lw * 0.8, PAPER);
      break;
    }
    case 'scale': {
      polyline([[cx, y + 1.4 * u], [cx, y + 8.2 * u]], lw, c);
      polyline([[x + 1.4 * u, y + 2.6 * u], [x + 8.6 * u, y + 2.6 * u]], lw, c);
      fillCircle(cx, y + 1.4 * u, 0.7 * u, c);
      polyline([[x + 1.4 * u, y + 2.6 * u], [x + 0.6 * u, y + 5.2 * u]], lw * 0.8, c);
      polyline([[x + 1.4 * u, y + 2.6 * u], [x + 2.2 * u, y + 5.2 * u]], lw * 0.8, c);
      polyline([[x + 0.4 * u, y + 5.2 * u], [x + 2.4 * u, y + 5.2 * u], [x + 1.4 * u, y + 6.2 * u]], lw * 0.8, c);
      polyline([[x + 8.6 * u, y + 2.6 * u], [x + 7.8 * u, y + 5.2 * u]], lw * 0.8, c);
      polyline([[x + 8.6 * u, y + 2.6 * u], [x + 9.4 * u, y + 5.2 * u]], lw * 0.8, c);
      polyline([[x + 7.6 * u, y + 5.2 * u], [x + 9.6 * u, y + 5.2 * u], [x + 8.6 * u, y + 6.2 * u]], lw * 0.8, c);
      polyline([[x + 3 * u, y + 8.8 * u], [x + 7 * u, y + 8.8 * u]], lw, c);
      break;
    }
    case 'trophy': {
      fillPolygon(
        [[x + 2.4 * u, y + 1 * u], [x + 7.6 * u, y + 1 * u], [x + 7.2 * u, y + 4.4 * u], [cx + 1 * u, y + 5.6 * u], [cx + 1 * u, y + 7.6 * u], [x + 6.8 * u, y + 7.6 * u], [x + 6.8 * u, y + 9 * u], [x + 3.2 * u, y + 9 * u], [x + 3.2 * u, y + 7.6 * u], [cx - 1 * u, y + 7.6 * u], [cx - 1 * u, y + 5.6 * u], [x + 2.8 * u, y + 4.4 * u]],
        c,
      );
      polyline([[x + 2.4 * u, y + 1.6 * u], [x + 0.8 * u, y + 2.4 * u], [x + 1.4 * u, y + 4.4 * u], [x + 2.8 * u, y + 4.8 * u]], lw * 0.8, c);
      polyline([[x + 7.6 * u, y + 1.6 * u], [x + 9.2 * u, y + 2.4 * u], [x + 8.6 * u, y + 4.4 * u], [x + 7.2 * u, y + 4.8 * u]], lw * 0.8, c);
      break;
    }
    case 'ship': {
      fillPolygon([[x + 1 * u, y + 6.4 * u], [x + 9 * u, y + 6.4 * u], [x + 7.6 * u, y + 8.8 * u], [x + 2.4 * u, y + 8.8 * u]], c);
      fillRect(x + 2.6 * u, y + 4.4 * u, 3 * u, 2 * u, c);
      fillRect(x + 5.8 * u, y + 5 * u, 2.2 * u, 1.4 * u, c);
      polyline([[x + 3.4 * u, y + 4.4 * u], [x + 3.4 * u, y + 1.8 * u]], lw, c);
      polyline([[x + 3.4 * u, y + 1.8 * u], [x + 5.6 * u, y + 2.6 * u], [x + 3.4 * u, y + 3.4 * u]], lw * 0.8, c);
      break;
    }
    case 'sun': {
      fillCircle(cx, cy, s * 0.2, c);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        thickLine(cx + Math.cos(a) * s * 0.28, cy + Math.sin(a) * s * 0.28, cx + Math.cos(a) * s * 0.44, cy + Math.sin(a) * s * 0.44, lw, c);
      }
      break;
    }
    case 'train': {
      frameRect(x + 2 * u, y + 1.4 * u, 6 * u, 5.4 * u, lw, c);
      polyline([[x + 2 * u, y + 4 * u], [x + 8 * u, y + 4 * u]], lw * 0.8, c);
      fillCircle(x + 3.6 * u, y + 5.4 * u, 0.55 * u, c);
      fillCircle(x + 6.4 * u, y + 5.4 * u, 0.55 * u, c);
      polyline([[x + 3 * u, y + 6.8 * u], [x + 1.6 * u, y + 9 * u]], lw, c);
      polyline([[x + 7 * u, y + 6.8 * u], [x + 8.4 * u, y + 9 * u]], lw, c);
      polyline([[x + 1 * u, y + 9 * u], [x + 9 * u, y + 9 * u]], lw * 0.8, c);
      break;
    }
    case 'star': {
      const pts: [number, number][] = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 === 0 ? s * 0.44 : s * 0.18;
        pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
      }
      fillPolygon(pts, c);
      break;
    }
  }
}


// ------------------------------------------------------------------ content
// Every story below happened, or was first reported, on Friday 4 December 2026.
// Sourcing and date notes: research-04dec.md in this repository.

type Pill = 'CONFIRMED' | 'OFFICIAL' | 'CLAIM' | 'REPORTED FRI';

const PILL_COLOR: Record<Pill, RGB> = {
  CONFIRMED: GREEN,
  OFFICIAL: BLUE,
  CLAIM: [184, 120, 10],
  'REPORTED FRI': PLUM,
};

type Lead = {
  n: number; kicker: string; color: RGB; headline: string; dek: string;
  why: string; sources: string; pill: Pill; scene: 'venezuela' | 'kyiv' | 'papua';
};

const LEADS: Lead[] = [
  {
    n: 1, kicker: 'AMERICAS · DIPLOMACY', color: BLUE, scene: 'venezuela',
    headline: "Venezuela's exiled winner comes home",
    dek: 'Edmundo González, 77, recognised 2024 winner, landed at Maiquetía after 2 years in exile to chants of "elections now".',
    why: 'Machado demands a 2027 vote; pardons promised for 300+ prisoners.',
    sources: 'AP · BBC · Al Jazeera', pill: 'REPORTED FRI',
  },
  {
    n: 2, kicker: 'EUROPE · WAR IN UKRAINE', color: RED, scene: 'kyiv',
    headline: 'Kyiv bombed third day; mall hit, 4 dead',
    dek: 'A missile hit the Oasis mall before 09:00 with no warning; 5 died in Kyiv Thursday. Ukraine: 33+ dead in 3 days.',
    why: 'Germany summoned Russia\'s ambassador, pledged more IRIS-T missiles.',
    sources: 'AP · BBC · Al Jazeera', pill: 'REPORTED FRI',
  },
  {
    n: 3, kicker: 'ASIA-PACIFIC · INDONESIA', color: [160, 90, 10], scene: 'papua',
    headline: 'Papua unrest toll rises to 62, police say',
    dek: 'Police said Friday 13:50 WIT: 62 dead since Tuesday, 69 wounded, 11,111 displaced; 39 in Wamena. Reuters could not verify it.',
    why: '1961-declaration protests turned to riots after a viral rumour.',
    sources: 'Reuters · Xinhua', pill: 'OFFICIAL',
  },
];

type Card = {
  n: number; kicker: string; color: RGB; icon: IconKind; headline: string;
  dek: string; sources: string; pill: Pill;
};

const CARDS: Card[] = [
  {
    n: 4, kicker: 'MIDEAST · GAZA', color: TEAL, icon: 'wave',
    headline: 'Gaza: 500-strong force planned; floods swamp tents',
    dek: 'Force in 60 days; floods drowned a boy of 5.',
    sources: 'Al Jazeera · UN', pill: 'CONFIRMED',
  },
  {
    n: 5, kicker: 'ASIA · MARKETS', color: GOLD, icon: 'chartDown',
    headline: 'KOSPI plunges 5.01%; Bitcoin sinks 13%',
    dek: 'Seoul 5,241.55 on OpenAI report; Nikkei −2.7%.',
    sources: 'Yonhap', pill: 'CONFIRMED',
  },
  {
    n: 6, kicker: 'INDIA · RATES', color: GREEN, icon: 'coin',
    headline: 'India hikes rates 50bp to 6.00%',
    dek: 'RBI Friday 04:30Z, 5–1; inflation 6.09%.',
    sources: 'RBI', pill: 'CONFIRMED',
  },
  {
    n: 7, kicker: 'INDIA · DEMOCRACY', color: BLUE, icon: 'ballot',
    headline: 'India to expand parliament to 850 seats',
    dek: '177–65 vote: 543 → 850 seats, 1/3 women.',
    sources: 'Reuters · AP', pill: 'REPORTED FRI',
  },
  {
    n: 8, kicker: 'GULF · ENERGY', color: RED, icon: 'ship',
    headline: 'Iran says 3 tankers hit mines in Hormuz',
    dek: 'Mines claimed since Thu; US: 163 turned back.',
    sources: 'Reuters', pill: 'CLAIM',
  },
  {
    n: 9, kicker: 'GLOBAL · CLIMATE', color: TEAL, icon: 'globe',
    headline: 'UN shipping talks end with no carbon deal',
    dek: 'London talks ended Friday; price waits to 2029.',
    sources: 'Reuters', pill: 'CONFIRMED',
  },
  {
    n: 10, kicker: 'OCEANIA · WEATHER', color: [196, 110, 10], icon: 'sun',
    headline: 'Sydney bakes at 41.7°C; fire bans in place',
    dek: '41.7°C at 13:00; total fire bans in force.',
    sources: 'Reuters', pill: 'CONFIRMED',
  },
  {
    n: 11, kicker: 'ASIA · COURTS', color: PLUM, icon: 'scale',
    headline: 'Three jailed for life for Abby Choi murder',
    dek: 'Ex-husband, father, brother convicted Friday.',
    sources: 'Reuters · AP', pill: 'CONFIRMED',
  },
  {
    n: 12, kicker: 'TECH · US–CHINA', color: TEAL, icon: 'chip',
    headline: 'Nvidia chief: chips were smuggled to China',
    dek: 'Huang: AI-chip computers reached China.',
    sources: 'AP · Reuters', pill: 'REPORTED FRI',
  },
  {
    n: 13, kicker: 'EUROPE · CLIMATE', color: GREEN, icon: 'flame',
    headline: "Europe's extreme summer to cost €112bn",
    dek: 'Heat, drought, floods cut EU activity 0.66%.',
    sources: 'Nature · AFP', pill: 'REPORTED FRI',
  },
];

const STATS: { value: string; label: string; card: number }[] = [
  { value: '62', label: 'Papua deaths', card: 3 },
  { value: '−5.01%', label: 'KOSPI close', card: 5 },
  { value: '6.00%', label: 'RBI repo +50bp', card: 6 },
  { value: '500', label: 'Gaza force / 60d', card: 4 },
  { value: '41.7°C', label: 'Sydney 13:00', card: 10 },
  { value: '850', label: 'India seats', card: 7 },
];

const TIMELINE: { time: string; label: string }[] = [
  { time: '02:00Z', label: 'Sydney hits 41.7°C' },
  { time: '04:30Z', label: 'RBI hikes to 6.00%' },
  { time: '04:50Z', label: 'Papua toll 62 given' },
  { time: '06:30Z', label: 'Seoul close −5.01%' },
  { time: 'FRI', label: 'Hong Kong life terms' },
  { time: 'FRI', label: 'London IMO ends, no deal' },
];

type Brief = { n: number; region: string; text: string };

const BRIEFS: Brief[] = [
  { n: 14, region: 'AFRICA', text: 'Gambia votes Saturday; Barrow seeks a third term.' },
  { n: 15, region: 'EUROPE', text: '5 dead in fire at Sarov nuclear centre; no radiation threat, officials say.' },
  { n: 16, region: 'GLOBAL', text: 'Billionaires pass 3,000: 3,302 people, $19.7tn (UBS).' },
  { n: 17, region: 'AMERICAS', text: 'Trump signs 63 pardons; second-term total passes 220.' },
  { n: 18, region: 'AMERICAS', text: 'California counts El Niño floods; $100m farm damage.' },
  { n: 19, region: 'SCIENCE', text: 'Gaia: 9,600 planet candidates, 23 black holes (this week).' },
  { n: 20, region: 'SPORT', text: 'Woods returns after 867 days, shoots 77, last of 20.' },
  { n: 21, region: 'SPORT', text: 'NBA: Cavs 116–104 Bulls; Harden 9,001 assists; Heat 125–121.' },
  { n: 22, region: 'SPORT', text: 'Football: Spurs 1–1 Fulham; Juve 2–1; Sevilla 8–1.' },
  { n: 23, region: 'CULTURE', text: 'UNESCO lists Algerian zellige; Morocco protests.' },
  { n: 24, region: 'ASIA', text: 'China patrols East China Sea; Japan scrambles jets.' },
  { n: 25, region: 'EUROPE', text: 'EU asylum pool cut: 30,000 becomes 10,732 places.' },
  { n: 26, region: 'EUROPE', text: 'Vučić party to boycott Serbia vote on 27 December.' },
  { n: 27, region: 'AFRICA', text: 'Ethiopia backs Abiy move from premier to president.' },
  { n: 28, region: 'SCIENCE', text: 'Europa Clipper swings past Earth toward Jupiter.' },
  { n: 29, region: 'EUROPE', text: 'Ireland takes record €10.8bn corporate tax in November.' },
];

const DEK_LINE = 'González comes home · Kyiv hit again · Papua toll 62 · KOSPI −5.01% · RBI hikes to 6% · Gaza force planned';
const DATE_CHECK =
  'DATE CHECK — Thursday events first reported Friday are marked REPORTED FRI (Venezuela landing, Kyiv strikes, India vote, Nvidia hearing, EU study). ' +
  'Gaia\'s data release was 2 Dec, so it is labelled "this week", not Friday news. Hormuz mines are Iran\'s claim, unverified by Reuters.';
const FOOTER_SOURCES = 'Sources: Reuters · AP · BBC · AFP · Yonhap · RBI · UN';

// ------------------------------------------------------------------ scenes

function sceneVenezuela(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h * 0.62, [250, 205, 140]);
  fillRect(x, y + h * 0.62, w, h * 0.38, [70, 84, 120]);
  fillCircle(x + w * 0.82, y + h * 0.3, h * 0.2, [255, 240, 180]);
  // descending plane
  const px0 = x + w * 0.52;
  const py0 = y + h * 0.34;
  fillPolygon([[px0 - 46, py0 + 10], [px0 + 30, py0 - 12], [px0 + 44, py0 - 6], [px0 - 30, py0 + 16]], [40, 48, 80]);
  fillPolygon([[px0 - 8, py0 + 2], [px0 + 8, py0 - 16], [px0 + 16, py0 - 14], [px0 + 2, py0 + 6]], [40, 48, 80]);
  fillPolygon([[px0 - 40, py0 + 8], [px0 - 30, py0 - 8], [px0 - 24, py0 - 6], [px0 - 30, py0 + 10]], [40, 48, 80]);
  // Venezuelan flag: yellow, blue, red bands with white stars
  const fx = x + 14;
  const fy = y + 10;
  const fw = 58;
  const fh = 38;
  thickLine(fx, fy - 2, fx, fy + fh + 12, 2.4, [60, 50, 40]);
  fillRect(fx, fy, fw, fh / 3, [250, 200, 40]);
  fillRect(fx, fy + fh / 3, fw, fh / 3, [30, 70, 160]);
  fillRect(fx, fy + (2 * fh) / 3, fw, fh / 3, [200, 40, 50]);
  for (let i = 0; i < 5; i++) fillCircle(fx + 12 + i * 9, fy + fh / 2 + (i % 2 ? 2.4 : -2.4), 1.7, [255, 255, 255]);
  // crowd
  for (let i = 0; i < 26; i++) {
    const gx = x + 12 + (i * (w - 24)) / 25;
    const gy = y + h * 0.66 + (i % 3) * 3.4;
    fillCircle(gx, gy, 3.4, [255, 246, 220]);
    fillRect(gx - 3, gy + 3, 6, 8, [255, 246, 220]);
  }
  fillRect(x, y + h - 18, w, 18, [30, 36, 58]);
  drawText(x + 10, y + h - 14.5, 10.5, 'MAIQUETÍA · CARACAS', [255, 250, 235], { bold: true, tracking: 0.5 });
}

function sceneKyiv(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h * 0.66, [168, 176, 190]);
  fillRect(x, y + h * 0.66, w, h * 0.34, [84, 88, 102]);
  const base = y + h * 0.66;
  const towers: [number, number, number][] = [
    [0.03, 0.34, 0.1], [0.15, 0.48, 0.08], [0.25, 0.3, 0.11], [0.38, 0.52, 0.07],
    [0.62, 0.44, 0.08], [0.72, 0.3, 0.1], [0.84, 0.4, 0.09],
  ];
  for (const [fx, fh, fw] of towers) {
    fillRect(x + w * fx, base - h * fh, w * fw, h * fh, [52, 58, 74]);
    for (let wy = 0; wy < 3; wy++) fillRect(x + w * fx + 4, base - h * fh + 5 + wy * ((h * fh - 10) / 3), 4, 4.6, [255, 222, 150]);
  }
  // struck mall with broken roof + smoke
  const mx = x + w * 0.44;
  fillRect(mx, base - h * 0.3, w * 0.16, h * 0.3, [66, 70, 88]);
  fillPolygon([[mx - 3, base - h * 0.3], [mx + w * 0.08, base - h * 0.38], [mx + w * 0.16 + 3, base - h * 0.3]], [40, 44, 58]);
  fillPolygon([[mx + w * 0.05, base - h * 0.36], [mx + w * 0.09, base - h * 0.36], [mx + w * 0.07, base - h * 0.3]], [255, 150, 60]);
  for (let i = 0; i < 5; i++) fillCircle(mx + w * 0.07 + i * 7, base - h * (0.42 + i * 0.07), 6 + i * 2.2, [120, 124, 138]);
  fillRect(x, y + h - 18, w, 18, [30, 36, 58]);
  drawText(x + 10, y + h - 14.5, 10.5, 'OBOLON · KYIV', [255, 250, 235], { bold: true, tracking: 0.5 });
}

function scenePapua(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h * 0.55, [186, 220, 196]);
  fillRect(x, y + h * 0.55, w, h * 0.45, [96, 140, 92]);
  fillPolygon([[x, y + h * 0.55], [x + w * 0.3, y + h * 0.14], [x + w * 0.55, y + h * 0.55]], [70, 116, 78]);
  fillPolygon([[x + w * 0.4, y + h * 0.55], [x + w * 0.68, y + h * 0.2], [x + w * 0.95, y + h * 0.55]], [58, 100, 68]);
  fillPolygon([[x + w * 0.24, y + h * 0.26], [x + w * 0.3, y + h * 0.14], [x + w * 0.36, y + h * 0.26]], [245, 248, 240]);
  // village houses
  for (let i = 0; i < 6; i++) {
    const hx = x + 16 + i * (w - 40) / 5.4;
    const hy = y + h * 0.72 + (i % 2) * 8;
    fillRect(hx, hy, 20, 13, [240, 232, 205]);
    fillPolygon([[hx - 2, hy], [hx + 10, hy - 8], [hx + 22, hy]], [120, 76, 44]);
  }
  // river
  polyline([[x + w * 0.08, y + h * 0.86], [x + w * 0.34, y + h * 0.76], [x + w * 0.6, y + h * 0.84], [x + w * 0.9, y + h * 0.74]], 4, [140, 190, 220]);
  fillRect(x, y + h - 18, w, 18, [30, 36, 58]);
  drawText(x + 10, y + h - 14.5, 10.5, 'WAMENA · PAPUA', [255, 250, 235], { bold: true, tracking: 0.5 });
}

// --------------------------------------------------------------------- map

const CONTINENTS: [number, number][][] = [
  [[-168, 66], [-140, 70], [-125, 71], [-110, 68], [-95, 69], [-85, 66], [-80, 62], [-78, 58], [-65, 50], [-55, 47], [-65, 44], [-70, 42], [-74, 39], [-76, 35], [-80, 32], [-81, 26], [-84, 30], [-89, 29], [-94, 29], [-97, 26], [-97, 22], [-94, 18], [-90, 14], [-83, 9], [-79, 9], [-83, 15], [-88, 16], [-92, 15], [-97, 16], [-102, 18], [-105, 20], [-110, 23], [-114, 29], [-117, 33], [-122, 37], [-124, 42], [-124, 47], [-130, 54], [-140, 60], [-155, 60], [-165, 60]],
  [[-79, 9], [-72, 12], [-64, 10], [-52, 5], [-44, -3], [-35, -8], [-39, -13], [-40, -20], [-48, -26], [-52, -33], [-58, -39], [-62, -41], [-65, -45], [-67, -50], [-69, -54], [-71, -54], [-74, -50], [-74, -44], [-73, -37], [-71, -30], [-70, -20], [-70, -18], [-75, -15], [-79, -8], [-81, -4], [-80, 1], [-77, 4]],
  [[-9, 43], [-2, 44], [0, 46], [-2, 49], [2, 51], [8, 54], [8, 57], [18, 56], [21, 60], [25, 66], [30, 70], [40, 68], [55, 68], [68, 69], [60, 60], [50, 52], [40, 50], [30, 46], [28, 41], [23, 36], [19, 40], [12, 44], [7, 44], [3, 43], [-2, 37], [-6, 36], [-9, 37]],
  [[-6, 50], [-2, 51], [-1, 53], [-3, 56], [-6, 57], [-8, 54]],
  [[-6, 35], [10, 37], [20, 32], [32, 31], [35, 28], [38, 22], [40, 15], [43, 12], [48, 11], [51, 10], [48, 5], [41, -2], [40, -10], [36, -18], [33, -26], [28, -33], [20, -35], [17, -32], [15, -27], [12, -18], [13, -10], [9, -1], [9, 4], [4, 6], [-3, 5], [-8, 5], [-13, 8], [-17, 15], [-16, 21], [-15, 27], [-10, 31]],
  [[40, 50], [50, 52], [60, 55], [70, 55], [80, 55], [90, 55], [100, 55], [110, 55], [120, 55], [130, 55], [140, 55], [150, 60], [160, 60], [170, 66], [178, 66], [170, 60], [160, 55], [155, 50], [142, 50], [140, 42], [135, 35], [129, 33], [122, 31], [120, 25], [110, 20], [108, 12], [105, 6], [100, 6], [98, 10], [94, 17], [91, 22], [88, 22], [80, 13], [77, 8], [72, 19], [66, 25], [61, 25], [57, 26], [50, 29], [48, 30], [44, 29], [42, 32], [36, 36], [30, 41], [28, 41]],
  [[42, 12], [45, 12], [52, 15], [55, 17], [59, 22], [55, 24], [50, 29], [48, 30], [42, 32], [39, 21]],
  [[130, 31], [133, 34], [137, 35], [140, 36], [141, 40], [142, 44], [140, 42], [139, 38], [135, 34], [131, 32]],
  [[95, 5], [105, 0], [110, -3], [100, -2]],
  [[110, -7], [120, -8], [128, -9], [115, -9]],
  [[131, -1], [141, -3], [147, -6], [138, -7], [132, -4]],
  [[113, -22], [114, -28], [115, -34], [118, -35], [124, -33], [130, -32], [135, -35], [138, -35], [140, -38], [145, -38], [150, -37], [153, -32], [153, -27], [150, -22], [146, -19], [143, -11], [142, -11], [136, -15], [135, -12], [132, -11], [126, -14], [122, -17], [117, -20]],
];

const PINS: { n: number; lon: number; lat: number }[] = [
  { n: 1, lon: -66, lat: 7 }, { n: 2, lon: 31, lat: 50 }, { n: 3, lon: 139, lat: -4 },
  { n: 4, lon: 34, lat: 31 }, { n: 5, lon: 127, lat: 37 }, { n: 6, lon: 73, lat: 19 },
  { n: 7, lon: 77, lat: 29 }, { n: 8, lon: 56, lat: 26 }, { n: 9, lon: 0, lat: 51 },
  { n: 10, lon: 151, lat: -34 }, { n: 11, lon: 114, lat: 22 }, { n: 12, lon: -77, lat: 39 },
  { n: 13, lon: 9, lat: 47 },
];

function drawMap(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [214, 226, 232]);
  frameRect(x, y, w, h, 1.6, INK);
  drawText(x + 10, y + 8, 12.5, 'WHERE IT HAPPENED · PINS 1–13', INK, { bold: true, tracking: 0.6 });
  const mx = x + 8;
  const my = y + 30;
  const mw = w - 16;
  const mh = h - 40;
  const proj = (lon: number, lat: number): [number, number] => [
    mx + ((lon + 170) / 360) * mw,
    my + ((75 - lat) / 135) * mh,
  ];
  for (const poly of CONTINENTS) fillPolygon(poly.map(([lo, la]) => proj(lo, la)), [196, 188, 152]);
  for (const pin of PINS) {
    const [pxx, pyy] = proj(pin.lon, pin.lat);
    fillCircle(pxx, pyy, 8.6, RED);
    ringCircle(pxx, pyy, 8.6, 1.6, [255, 255, 255]);
    drawText(pxx, pyy - 5.2, 10.5, String(pin.n), [255, 255, 255], { bold: true, align: 'center' });
  }
}

// -------------------------------------------------------------------- page

const NAVY: RGB = [22, 34, 64];

function drawPill(x: number, y: number, pill: Pill): number {
  const w = textWidth(pill, 9.5, 0.4) + 14;
  roundRect(x, y, w, 16, 8, PILL_COLOR[pill]);
  drawText(x + 7, y + 3.4, 9.5, pill, [255, 255, 255], { bold: true, tracking: 0.4 });
  return w;
}

function drawPage(): void {
  fillAll(PAPER);
  const M = 20;
  const CW2 = W - 2 * M;
  const cx = W / 2;

  // masthead: navy band, date is the largest element
  fillRect(M, 0, CW2, 126, NAVY);
  drawText(M + 12, 6, 10.5, 'THE WORLD IN ONE DAY · MAKE.FUN PICTURE OF THE DAY', [190, 200, 220], { tracking: 1.2 });
  drawText(M + CW2 - 12, 6, 10.5, '29 SOURCED STORIES · 6 CONTINENTS', [190, 200, 220], { align: 'right', tracking: 1.2 });
  drawText(cx, 27, 56, 'FRIDAY, DECEMBER 4, 2026', [255, 252, 244], { align: 'center', bold: true, tracking: 0.6 });
  fillRect(M, 88, CW2, 30, RED);
  drawText(cx, 95, 14.5, DEK_LINE, [255, 250, 240], { align: 'center', bold: true, tracking: 0.2 });

  // Friday in numbers
  const numY = 132;
  drawText(M, numY, 13.5, 'FRIDAY IN NUMBERS', INK, { bold: true, tracking: 1 });
  fillRect(M + textWidth('FRIDAY IN NUMBERS', 13.5, 1) + 10, numY + 5, CW2 - textWidth('FRIDAY IN NUMBERS', 13.5, 1) - 10, 1.3, LINE);
  const boxW = (CW2 - 5 * 8) / 6;
  STATS.forEach((s, i) => {
    const bx = M + i * (boxW + 8);
    const by = numY + 18;
    fillRect(bx, by, boxW, 44, PANEL);
    frameRect(bx, by, boxW, 44, 1.3, INK);
    fillRect(bx, by, boxW, 4, [RED, GOLD, GREEN, TEAL, [196, 110, 10], BLUE][i]!);
    drawText(bx + boxW / 2, by + 8, 21, s.value, INK, { bold: true, align: 'center' });
    drawText(bx + boxW - 5, by + 6, 9, String(s.card), RED, { bold: true, align: 'right' });
    drawBlock(bx + 3, by + 31, 9.3, 10.5, boxW - 6, s.label.toUpperCase(), FAINT, { align: 'center', maxLines: 1 });
  });

  // timeline strip (UTC)
  const tlY = numY + 70;
  fillRect(M, tlY + 16, CW2, 1.6, LINE);
  TIMELINE.forEach((t, i) => {
    const tx = M + (CW2 * (i + 0.5)) / TIMELINE.length;
    fillCircle(tx, tlY + 16.8, 4.2, RED);
    drawText(tx, tlY, 11, t.time, RED, { bold: true, align: 'center' });
    drawBlock(tx - CW2 / TIMELINE.length / 2 + 4, tlY + 24, 9.8, 11.5, CW2 / TIMELINE.length - 8, t.label, [52, 58, 74], { align: 'center', maxLines: 2 });
  });

  // three lead cards
  const leadY = tlY + 50;
  const leadH = 232;
  const leadW = (CW2 - 2 * 9) / 3;
  LEADS.forEach((lead, i) => {
    const x = M + i * (leadW + 9);
    fillRect(x, leadY, leadW, leadH, PANEL);
    frameRect(x, leadY, leadW, leadH, 1.4, LINE);
    if (lead.scene === 'venezuela') sceneVenezuela(x + 1, leadY + 1, leadW - 2, 62);
    else if (lead.scene === 'kyiv') sceneKyiv(x + 1, leadY + 1, leadW - 2, 62);
    else scenePapua(x + 1, leadY + 1, leadW - 2, 62);
    fillCircle(x + 16, leadY + 76, 10, RED);
    drawText(x + 16, leadY + 70.4, 11.5, String(lead.n), [255, 255, 255], { bold: true, align: 'center' });
    drawText(x + 32, leadY + 70, 11, lead.kicker, lead.color, { bold: true, tracking: 0.5 });
    let yy = drawBlock(x + 10, leadY + 88, 19, 21.5, leadW - 20, lead.headline, INK, { bold: true, maxLines: 2 });
    yy = drawBlock(x + 10, yy + 2, 11.5, 14, leadW - 20, lead.dek, [52, 58, 74], { maxLines: 3 });
    drawBlock(x + 10, yy + 2, 10.8, 13, leadW - 20, `WHY IT MATTERS: ${lead.why}`, [40, 46, 62], { maxLines: 2 });
    const py = leadY + leadH - 24;
    const pw = drawPill(x + 10, py, lead.pill);
    drawText(x + 16 + pw, py + 3, 9.8, lead.sources, FAINT);
  });

  // ten secondary cards, 5 x 2
  const cardsY = leadY + leadH + 8;
  const cardW = (CW2 - 4 * 8) / 5;
  const cardH = 112;
  CARDS.forEach((card, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const x = M + col * (cardW + 8);
    const y = cardsY + row * (cardH + 8);
    fillRect(x, y, cardW, cardH, PANEL);
    frameRect(x, y, cardW, cardH, 1.2, LINE);
    fillRect(x, y, cardW, 4, card.color);
    drawIcon(card.icon, x + cardW - 30, y + 7, 23, card.color);
    drawText(x + 8, y + 8, 11, String(card.n), RED, { bold: true });
    drawText(x + 8 + textWidth(String(card.n), 11) + 5, y + 8.4, 9.6, card.kicker, card.color, { bold: true, tracking: 0.2 });
    let yy = drawBlock(x + 8, y + 22, 13.4, 15.5, cardW - 16, card.headline, INK, { bold: true, maxLines: 3 });
    drawBlock(x + 8, yy + 1, 10, 11, cardW - 16, card.dek, [52, 58, 74], { maxLines: 2 });
    const py = y + cardH - 20;
    drawPill(x + 8, py, card.pill);
    drawText(x + cardW - 8, py + 3.6, 8.8, card.sources, FAINT, { align: 'right' });
  });

  // map + briefs
  const botY = cardsY + 2 * cardH + 16;
  drawMap(M, botY, 330, 196);
  const briefX = M + 342;
  const briefW = CW2 - 342;
  drawText(briefX, botY, 13.5, 'AROUND THE WORLD IN BRIEF', INK, { bold: true, tracking: 1 });
  fillRect(briefX + textWidth('AROUND THE WORLD IN BRIEF', 13.5, 1) + 10, botY + 5, briefW - textWidth('AROUND THE WORLD IN BRIEF', 13.5, 1) - 10, 1.3, LINE);
  const bColW = (briefW - 12) / 2;
  BRIEFS.forEach((b, i) => {
    const col = Math.floor(i / 8);
    const row = i % 8;
    const x = briefX + col * (bColW + 12);
    const y = botY + 16 + row * 24;
    const head = `${b.n} ${b.region} — `;
    const lines = wrapText(head + b.text, 10, bColW);
    const hw = textWidth(head, 10);
    drawText(x, y, 10, head, RED, { bold: true });
    if (lines[0]) drawText(x + hw, y, 10, lines[0].slice(head.length), [40, 46, 62]);
    if (lines[1]) drawText(x, y + 10.5, 10, lines[1], [40, 46, 62]);
  });

  // date check strip
  const dcY = botY + 210;
  fillRect(M, dcY, CW2, 30, [252, 244, 232]);
  frameRect(M, dcY, CW2, 30, 1.6, RED);
  drawBlock(M + 10, dcY + 4, 10.4, 12, CW2 - 20, DATE_CHECK, [90, 40, 30], { maxLines: 2 });

  // footer: pill legend + sources
  const footY = dcY + 34;
  let lx = M;
  const legend: [Pill, string][] = [
    ['CONFIRMED', 'multi-source'],
    ['OFFICIAL', 'official Friday'],
    ['CLAIM', 'unverified claim'],
    ['REPORTED FRI', 'Thu event, reported Fri'],
  ];
  for (const [pill, label] of legend) {
    const pw = drawPill(lx, footY, pill);
    drawText(lx + pw + 5, footY + 3, 9.8, label, FAINT);
    lx += pw + 5 + textWidth(label, 9.8) + 18;
  }
  drawText(cx, footY + 20, 10.5, `${FOOTER_SOURCES} · Illustrations are drawings, not photographs`, FAINT, { align: 'center' });
}

// --------------------------------------------------------------------- gate

function assertGateReady(png: Buffer): void {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (!sig.every((v, i) => png[i] === v)) throw new Error('gate: bad PNG signature');
  if (png.length > 1048576) throw new Error(`gate: ${png.length} bytes over 1 MiB`);
  const w = png.readUInt32BE(16);
  const h = png.readUInt32BE(20);
  if (w > 1024 || h > 1024 || w < 1 || h < 1) throw new Error(`gate: size ${w}x${h}`);
  let at = 8;
  let sawIend = false;
  while (at + 8 <= png.length) {
    const len = png.readUInt32BE(at);
    const type = png.toString('ascii', at + 4, at + 8);
    const stored = png.readUInt32BE(at + 8 + len);
    if (crc32(png.subarray(at + 4, at + 8 + len)) !== stored) throw new Error(`gate: CRC mismatch in ${type}`);
    if (type === 'IEND') sawIend = true;
    at += 12 + len;
  }
  if (!sawIend || at !== png.length) throw new Error('gate: truncated PNG');
}

function main(): void {
  drawPage();
  const png = encodePng(downsample(), W, H);
  assertGateReady(png);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'entry.png'), png);
  console.error(`entry.png written: ${png.length} bytes, ${W}x${H}`);
}

main();
