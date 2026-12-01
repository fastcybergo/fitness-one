/* Генератор иконки приложения: 512x512 PNG без внешних библиотек.
   Рисунок: тёмный скруглённый квадрат, чан (котёл) над зелёным костром на брёвнах. */
const zlib = require('zlib');
const fs = require('fs');
const path = require('path');

const W = 512, H = 512;
const px = new Uint8Array(W * H * 4);

function set(x, y, c, a = 255) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  if (a < 255 && px[i + 3] > 0) { // простое смешивание по альфе
    const k = a / 255;
    px[i] = Math.round(px[i] * (1 - k) + c[0] * k);
    px[i + 1] = Math.round(px[i + 1] * (1 - k) + c[1] * k);
    px[i + 2] = Math.round(px[i + 2] * (1 - k) + c[2] * k);
    px[i + 3] = Math.max(px[i + 3], a);
    return;
  }
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = a;
}

const inRounded = (x, y, x0, y0, x1, y1, r) => {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = Math.max(x0 + r, Math.min(x, x1 - r));
  const cy = Math.max(y0 + r, Math.min(y, y1 - r));
  return (x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r;
};
const inEllipse = (x, y, cx, cy, rx, ry) =>
  ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
const inBar = (x, y, x0, y0, w, h, r) =>
  inRounded(x, y, x0, y0, x0 + w, y0 + h, r);

const BG = [10, 14, 19], POT = [56, 70, 88], POT_HI = [86, 104, 128],
      FLAME1 = [34, 197, 94], FLAME2 = [74, 222, 128], FLAME3 = [134, 239, 172],
      LOG = [169, 113, 66], LOG2 = [139, 94, 52];

for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  // фон — скруглённый квадрат
  if (inRounded(x, y, 8, 8, 504, 504, 96)) {
    let c = BG;
    // тонкая рамка
    if (!inRounded(x, y, 14, 14, 498, 498, 92)) c = [30, 42, 56];
    set(x, y, c);
  }
  // брёвна костра (две перекладины)
  if (inBar(x, y, 132, 446, 248, 16, 8)) set(x, y, LOG);
  if (inBar(x, y, 148, 470, 216, 14, 7)) set(x, y, LOG2);
  // пламя: три наложенных "капли" — снизу больше, сверху ярче
  if (inEllipse(x, y, 256, 408, 78, 34)) set(x, y, FLAME1);
  if (inEllipse(x, y, 256, 388, 56, 44)) set(x, y, FLAME2);
  if (inEllipse(x, y, 256, 372, 34, 46)) set(x, y, FLAME3);
  // чан: тело + горловина + ручки + ножки
  if (inEllipse(x, y, 256, 300, 108, 78)) set(x, y, POT);
  if (inEllipse(x, y, 256, 262, 108, 22)) set(x, y, POT_HI);          // обод
  if (inEllipse(x, y, 256, 258, 92, 14)) set(x, y, [14, 21, 28]);      // отверстие
  if (inEllipse(x, y, 148, 268, 17, 13)) set(x, y, POT_HI);             // ручка Л
  if (inEllipse(x, y, 364, 268, 17, 13)) set(x, y, POT_HI);            // ручка П
  if (inBar(x, y, 176, 366, 26, 26, 8)) set(x, y, POT);               // ножка Л
  if (inBar(x, y, 310, 366, 26, 26, 8)) set(x, y, POT);               // ножка П
  // пузырьки над чаном
  if (inEllipse(x, y, 236, 216, 7, 7)) set(x, y, POT_HI, 190);
  if (inEllipse(x, y, 270, 202, 5, 5)) set(x, y, POT_HI, 150);
}

/* --- минимальный PNG-энкодер --- */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
}

const raw = Buffer.alloc((W * 4 + 1) * H);
for (let y = 0; y < H; y++) {
  raw[y * (W * 4 + 1)] = 0; // фильтр None
  px.subarray(y * W * 4, (y + 1) * W * 4)
    .forEach((v, i) => { raw[y * (W * 4 + 1) + 1 + i] = v; });
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 6; // 8-бит RGBA
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);
const out = path.join(__dirname, 'icon-512.png');
fs.writeFileSync(out, png);
console.log('OK: ' + out + ' (' + png.length + ' bytes)');
