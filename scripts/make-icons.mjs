// Genera icon-192.png e icon-512.png sin dependencias (PNG RGBA + zlib)
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, pixel) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = pixel(x + 0.5, y + 0.5);
      const o = y * (size * 4 + 1) + 1 + x * 4;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; raw[o + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]);
}
const colors = [[99,102,241],[34,211,238],[245,158,11],[16,185,129],[236,72,153],[139,92,246]];
for (const size of [192, 512]) {
  const c = size / 2, r = size * 0.27, ring = size * 0.36, rad = size * 0.22;
  const px = (x, y) => {
    // fondo con esquinas redondeadas
    const dx = Math.max(Math.abs(x - c) - (c - rad), 0), dy = Math.max(Math.abs(y - c) - (c - rad), 0);
    if (Math.hypot(dx, dy) > rad) return [0, 0, 0, 0];
    const d = Math.hypot(x - c, y - c);
    if (d < r * 0.25) return [248, 250, 252, 255];
    if (d < r) {
      let ang = Math.atan2(y - c, x - c) + Math.PI / 2; if (ang < 0) ang += Math.PI * 2;
      return [...colors[Math.floor(ang / (Math.PI / 3)) % 6], 255];
    }
    if (Math.abs(d - ring) < size * 0.012) return [99, 102, 241, 255];
    return [15, 23, 42, 255];
  };
  writeFileSync(`public/icon-${size}.png`, png(size, px));
}
console.log('icons ok');
