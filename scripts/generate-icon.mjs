import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const buildDir = path.join(rootDir, 'build');

fs.mkdirSync(buildDir, { recursive: true });

// CRC32 helper for PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, combined, crcBuf]);
}

function encodePngRgba(width, height, rgba) {
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 4);
    raw[rowStart] = 0; // filter type 0
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function renderPrepTrackIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const ss = 3; // 3x3 supersampling for clean anti-aliasing
  const invSs2 = 1 / (ss * ss);

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let rAcc = 0;
      let gAcc = 0;
      let bAcc = 0;
      let aAcc = 0;

      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const u = (px + (sx + 0.5) / ss) / size;
          const v = (py + (sy + 0.5) / ss) / size;

          // Rounded square signed distance in normalized [0,1] space
          const margin = 0.06;
          const radius = 0.22;
          const cx = Math.abs(u - 0.5) - (0.5 - margin - radius);
          const cy = Math.abs(v - 0.5) - (0.5 - margin - radius);
          const outsideDist =
            Math.hypot(Math.max(cx, 0), Math.max(cy, 0)) +
            Math.min(Math.max(cx, cy), 0) -
            radius;

          const bgAlpha = clamp01(0.5 - outsideDist * size * 0.8);
          if (bgAlpha <= 0) continue;

          // Deep indigo-slate gradient background (#0f172a -> #1e293b -> #312e81)
          const grad = clamp01(u * 0.45 + v * 0.65);
          let r = 15 + grad * 28;
          let g = 23 + grad * 24;
          let b = 42 + grad * 86;

          // Subtle inner glow ring
          const ringDist = Math.abs(outsideDist + 0.035);
          const ringMask = clamp01(1 - ringDist * size * 0.9) * 0.25;
          r += ringMask * (99 - r);
          g += ringMask * (102 - g);
          b += ringMask * (241 - b);

          // Geometric 'P' stem + track bars + emerald upward checkmark/arrow
          // Left vertical bar of 'P' / progress track
          const stemDist = distToSegment(u, v, 0.30, 0.27, 0.30, 0.74) - 0.055;
          const loopArcCenterDist = Math.abs(Math.hypot(u - 0.40, v - 0.39) - 0.12) - 0.05;
          const loopMask = u >= 0.30 ? clamp01(0.5 - loopArcCenterDist * size) : 0;
          const stemMask = clamp01(0.5 - stemDist * size);

          // Top bar connecting stem to arc
          const topBarDist = distToSegment(u, v, 0.30, 0.27, 0.41, 0.27) - 0.05;
          const midBarDist = distToSegment(u, v, 0.30, 0.51, 0.41, 0.51) - 0.05;
          const pMask = Math.max(
            stemMask,
            loopMask,
            clamp01(0.5 - topBarDist * size),
            clamp01(0.5 - midBarDist * size)
          );

          if (pMask > 0) {
            r = r * (1 - pMask) + 248 * pMask;
            g = g * (1 - pMask) + 250 * pMask;
            b = b * (1 - pMask) + 252 * pMask;
          }

          // Emerald accent upward checkmark / milestone trajectory on bottom-right
          const check1 = distToSegment(u, v, 0.47, 0.63, 0.57, 0.73) - 0.045;
          const check2 = distToSegment(u, v, 0.57, 0.73, 0.75, 0.49) - 0.045;
          const checkMask = Math.max(
            clamp01(0.5 - check1 * size),
            clamp01(0.5 - check2 * size)
          );

          if (checkMask > 0) {
            // Emerald-400 (#34d399)
            r = r * (1 - checkMask) + 52 * checkMask;
            g = g * (1 - checkMask) + 211 * checkMask;
            b = b * (1 - checkMask) + 153 * checkMask;
          }

          rAcc += r * bgAlpha;
          gAcc += g * bgAlpha;
          bAcc += b * bgAlpha;
          aAcc += bgAlpha;
        }
      }

      const idx = (py * size + px) * 4;
      const a = aAcc * invSs2;
      if (a > 0) {
        rgba[idx] = Math.round(rAcc / aAcc);
        rgba[idx + 1] = Math.round(gAcc / aAcc);
        rgba[idx + 2] = Math.round(bAcc / aAcc);
        rgba[idx + 3] = Math.round(clamp01(a) * 255);
      }
    }
  }

  return encodePngRgba(size, size, rgba);
}

function buildIco(sizes) {
  const images = sizes.map((size) => ({
    size,
    png: renderPrepTrackIcon(size),
  }));

  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type 1 = ICO
  header.writeUInt16LE(images.length, 4);

  const entries = [];
  let offset = 6 + images.length * 16;

  for (const img of images) {
    const entry = Buffer.alloc(16);
    entry[0] = img.size >= 256 ? 0 : img.size;
    entry[1] = img.size >= 256 ? 0 : img.size;
    entry[2] = 0; // palette colors
    entry[3] = 0; // reserved
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(img.png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += img.png.length;
    entries.push(entry);
  }

  return {
    ico: Buffer.concat([header, ...entries, ...images.map((i) => i.png)]),
    png256: images.find((i) => i.size === 256).png,
  };
}

const { ico, png256 } = buildIco([16, 24, 32, 48, 64, 128, 256]);
fs.writeFileSync(path.join(buildDir, 'icon.ico'), ico);
fs.writeFileSync(path.join(buildDir, 'icon.png'), png256);

console.log(`Generated build/icon.ico (${ico.length} bytes) and build/icon.png (${png256.length} bytes)`);
