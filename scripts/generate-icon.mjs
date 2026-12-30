import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const RES_DIR = '/home/antigravity/taksi-simulator/android/app/src/main/res';

const SIZES = [
  { dir: 'mipmap-mdpi', size: 48 },
  { dir: 'mipmap-hdpi', size: 72 },
  { dir: 'mipmap-xhdpi', size: 96 },
  { dir: 'mipmap-xxhdpi', size: 144 },
  { dir: 'mipmap-xxxhdpi', size: 192 },
];

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function setPx(buf, size, x, y, r, g, b, a = 255) {
  if (x < 0 || y < 0 || x >= size || y >= size) return;
  const i = (y * size + x) * 4;
  if (a < 255) {
    const t = a / 255;
    buf[i] = Math.round(buf[i] * (1 - t) + r * t);
    buf[i + 1] = Math.round(buf[i + 1] * (1 - t) + g * t);
    buf[i + 2] = Math.round(buf[i + 2] * (1 - t) + b * t);
    buf[i + 3] = 255;
  } else {
    buf[i] = r;
    buf[i + 1] = g;
    buf[i + 2] = b;
    buf[i + 3] = 255;
  }
}

function fillRect(buf, size, x0, y0, x1, y1, r, g, b, a = 255) {
  const ix0 = Math.max(0, Math.floor(x0 * size));
  const iy0 = Math.max(0, Math.floor(y0 * size));
  const ix1 = Math.min(size, Math.ceil(x1 * size));
  const iy1 = Math.min(size, Math.ceil(y1 * size));
  for (let y = iy0; y < iy1; y++) {
    for (let x = ix0; x < ix1; x++) {
      setPx(buf, size, x, y, r, g, b, a);
    }
  }
}

function renderIcon(size, roundMask = false) {
  const buf = Buffer.alloc(size * size * 4);
  // Dark asphalt base
  fillRect(buf, size, 0, 0, 1, 1, 30, 41, 59);
  // Green grass edge right
  fillRect(buf, size, 0.86, 0, 1, 1, 34, 197, 94);
  // Sidewalk light gray strip
  fillRect(buf, size, 0.72, 0, 0.86, 1, 203, 213, 225);
  // Red-white curb
  for (let i = 0; i < 6; i++) {
    const y0 = i / 6;
    const y1 = (i + 1) / 6;
    const red = i % 2 === 0;
    fillRect(buf, size, 0.67, y0, 0.72, y1, red ? 220 : 248, red ? 38 : 250, red ? 38 : 252);
  }
  // Dashed lane mark left
  for (let i = 0; i < 4; i++) {
    fillRect(buf, size, 0.14, 0.06 + i * 0.25, 0.18, 0.18 + i * 0.25, 241, 245, 249);
  }
  // Drop shadow under blocky yellow taxi
  fillRect(buf, size, 0.21, 0.18, 0.63, 0.89, 9, 13, 24, 175);
  // Main boxy yellow taxi body
  fillRect(buf, size, 0.24, 0.16, 0.64, 0.85, 250, 204, 21);
  // Hood highlight
  fillRect(buf, size, 0.26, 0.17, 0.62, 0.26, 254, 240, 138);
  // Roof panel
  fillRect(buf, size, 0.28, 0.30, 0.60, 0.64, 234, 179, 8);
  // Windshield & rear window (sky blue glass)
  fillRect(buf, size, 0.29, 0.25, 0.59, 0.32, 14, 165, 233);
  fillRect(buf, size, 0.29, 0.63, 0.59, 0.72, 14, 165, 233);
  // Checkered taxi side stripes
  for (let i = 0; i < 8; i++) {
    const black = i % 2 === 0;
    const y0 = 0.22 + i * 0.07;
    fillRect(buf, size, 0.24, y0, 0.27, y0 + 0.07, black ? 15 : 254, black ? 23 : 240, black ? 42 : 138);
    fillRect(buf, size, 0.61, y0, 0.64, y0 + 0.07, black ? 15 : 254, black ? 23 : 240, black ? 42 : 138);
  }
  // Top-center green glowing TAKSİ roof beacon
  fillRect(buf, size, 0.34, 0.42, 0.54, 0.50, 22, 163, 74);
  fillRect(buf, size, 0.36, 0.44, 0.52, 0.48, 254, 240, 138);
  // Taillights
  fillRect(buf, size, 0.27, 0.80, 0.36, 0.84, 239, 68, 68);
  fillRect(buf, size, 0.52, 0.80, 0.61, 0.84, 239, 68, 68);
  // White license plate
  fillRect(buf, size, 0.39, 0.80, 0.49, 0.84, 248, 250, 252);
  // Bottom black-yellow checkered border accent
  const cols = 12;
  for (let c = 0; c < cols; c++) {
    const x0 = c / cols;
    const x1 = (c + 1) / cols;
    const blk = c % 2 === 0;
    fillRect(buf, size, x0, 0.93, x1, 1.0, blk ? 15 : 250, blk ? 23 : 204, blk ? 42 : 21);
  }
  // Rounded or circular alpha mask
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      if (roundMask) {
        const dx = x + 0.5 - size / 2;
        const dy = y + 0.5 - size / 2;
        if (dx * dx + dy * dy > (size / 2) * (size / 2)) {
          buf[i + 3] = 0;
        }
      } else {
        const r = size * 0.19;
        const cx = Math.max(r, Math.min(size - r, x + 0.5));
        const cy = Math.max(r, Math.min(size - r, y + 0.5));
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        if (dx * dx + dy * dy > r * r) {
          buf[i + 3] = 0;
        }
      }
    }
  }
  return encodePng(size, size, buf);
}

for (const { dir, size } of SIZES) {
  const outDir = path.join(RES_DIR, dir);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'ic_launcher.png'), renderIcon(size, false));
  fs.writeFileSync(path.join(outDir, 'ic_launcher_round.png'), renderIcon(size, true));
}
console.log('Generated Android launcher icons in mipmap-* directories.');
