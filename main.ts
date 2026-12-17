// Night Shift Operator — retro-futuristic mission patch.
// Pure procedural drawing: no assets, no dependencies, no image model.
// A hand-built framebuffer + a small PNG encoder (node:zlib only).
import { deflateSync } from "node:zlib";
import { existsSync, writeFileSync } from "node:fs";

const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 3);

type RGB = [number, number, number];
const NAVY: RGB = [18, 32, 66];
const NAVY_DEEP: RGB = [10, 18, 40];
const FIELD: RGB = [22, 42, 84];
const CREAM: RGB = [244, 231, 199];
const ORANGE: RGB = [240, 116, 44];
const ORANGE_DK: RGB = [196, 82, 30];
const TEAL: RGB = [46, 164, 156];
const TEAL_DK: RGB = [28, 110, 108];
const INK: RGB = [12, 20, 44];

function blend(x: number, y: number, c: RGB, a: number): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = Math.round(px[i] * (1 - a) + c[0] * a);
  px[i + 1] = Math.round(px[i + 1] * (1 - a) + c[1] * a);
  px[i + 2] = Math.round(px[i + 2] * (1 - a) + c[2] * a);
}
function put(x: number, y: number, c: RGB): void {
  blend(Math.round(x), Math.round(y), c, 1);
}
function fillAll(c: RGB): void {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0]; px[i * 3 + 1] = c[1]; px[i * 3 + 2] = c[2];
  }
}
function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = Math.floor(cy - r); y <= cy + r; y++)
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= r - 0.5) put(x, y, c);
      else if (d <= r + 0.5) blend(x, y, c, r + 0.5 - d);
    }
}
function ring(cx: number, cy: number, r: number, thick: number, c: RGB): void {
  const R = r + thick / 2;
  for (let y = Math.floor(cy - R); y <= cy + R; y++)
    for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const d = Math.abs(Math.hypot(x - cx, y - cy) - r);
      if (d <= thick / 2 - 0.5) put(x, y, c);
      else if (d <= thick / 2 + 0.5) blend(x, y, c, thick / 2 + 0.5 - d);
    }
}
function rect(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  // round both ends so adjacent letter cells fuse into solid strokes
  for (let y = Math.round(y0); y <= Math.round(y1); y++)
    for (let x = Math.round(x0); x <= Math.round(x1); x++) put(x, y, c);
}
function roundRect(x0: number, y0: number, x1: number, y1: number, r: number, c: RGB): void {
  for (let y = Math.floor(y0); y <= y1; y++)
    for (let x = Math.floor(x0); x <= x1; x++) {
      const qx = Math.max(x0 + r - x, 0, x - (x1 - r));
      const qy = Math.max(y0 + r - y, 0, y - (y1 - r));
      const d = Math.hypot(qx, qy);
      if (d <= r - 0.5) put(x, y, c);
      else if (d <= r + 0.5) blend(x, y, c, r + 0.5 - d);
    }
}
function thickLine(x0: number, y0: number, x1: number, y1: number, thick: number, c: RGB): void {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    disc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, thick / 2, c);
  }
}
function polygon(pts: Array<[number, number]>, c: RGB): void {
  const ys = pts.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      if ((ay <= y && by > y) || (by <= y && ay > y))
        xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) rect(xs[i], y, xs[i + 1], y, c);
  }
}
// Four-point sparkle star, the classic screen-print night-sky mark.
function sparkle(cx: number, cy: number, r: number, c: RGB): void {
  const w = r * 0.22;
  polygon(
    [[cx, cy - r], [cx + w, cy - w], [cx + r, cy], [cx + w, cy + w],
     [cx, cy + r], [cx - w, cy + w], [cx - r, cy], [cx - w, cy - w]],
    c,
  );
}

// ---- geometric block lettering, drawn by hand (5x7 grid) ----
const GLYPH: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  ":": ["00000", "00110", "00110", "00000", "00110", "00110", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "00110", "00110"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};
function glyph(ch: string, cx: number, cy: number, scale: number, c: RGB): void {
  const rows = GLYPH[ch] ?? GLYPH[" "];
  const w = 5 * scale;
  const h = 7 * scale;
  for (let r = 0; r < 7; r++)
    for (let col = 0; col < 5; col++)
      if (rows[r][col] === "1")
        rect(cx - w / 2 + col * scale, cy - h / 2 + r * scale,
             cx - w / 2 + (col + 1) * scale - 1, cy - h / 2 + (r + 1) * scale - 1, c);
}
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function straightText(s: string, cx: number, cy: number, scale: number, c: RGB): void {
  let x = cx - textWidth(s, scale) / 2 + 2.5 * scale;
  for (const ch of s) {
    glyph(ch, x, cy, scale, c);
    x += 6 * scale;
  }
}
// Letters set upright along a circular arc, like embroidered patch type.
// dir = +1 reads left-to-right over the top; dir = -1 under the bottom.
function arcText(s: string, cx: number, cy: number, radius: number,
                 centerAngle: number, dir: number, scale: number, c: RGB): void {
  const step = (6.4 * scale) / radius;
  const start = centerAngle - dir * step * (s.length - 1) / 2;
  for (let i = 0; i < s.length; i++) {
    const a = start + dir * step * i;
    glyph(s[i], cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, scale, c);
  }
}

// ---- the patch itself ----
const CX = 512;
const CY = 512;

fillAll(NAVY_DEEP);

// faint halftone dots on the backdrop, screen-print flavour
for (let y = 24; y < H; y += 34)
  for (let x = 24 + ((y / 34) % 2) * 17; x < W; x += 34)
    disc(x, y, 2.2, [22, 34, 68]);

// patch body: cream rim, orange band, navy field
disc(CX, CY, 478, INK);
disc(CX, CY, 470, CREAM);
disc(CX, CY, 438, ORANGE);
disc(CX, CY, 424, FIELD);

// stitched seam: dashed ring sitting on the cream rim
for (let i = 0; i < 72; i++) {
  const a = (i / 72) * Math.PI * 2;
  const a2 = a + 0.045;
  thickLine(CX + Math.cos(a) * 454, CY + Math.sin(a) * 454,
            CX + Math.cos(a2) * 454, CY + Math.sin(a2) * 454, 5, ORANGE_DK);
}

// halftone shading inside the field, denser toward the lower half
for (let y = 110; y < 920; y += 26)
  for (let x = 110; x < 920; x += 26) {
    if (Math.hypot(x - CX, y - CY) > 408) continue;
    const t = (y - 110) / 810;
    if (t > 0.35) disc(x + ((y / 26) % 2) * 13, y, 1.6 + t * 2.2, [30, 54, 102]);
  }

// scattered night stars (kept clear of the lettering arcs)
const stars: Array<[number, number, number, RGB]> = [
  [238, 330, 20, CREAM], [786, 318, 16, ORANGE], [196, 470, 13, TEAL],
  [830, 462, 20, CREAM], [268, 640, 14, ORANGE], [762, 648, 13, TEAL],
  [330, 238, 12, TEAL], [700, 232, 12, CREAM], [512, 196, 0, CREAM],
];
for (const [x, y, r, c] of stars) if (r > 0) sparkle(x, y, r, c);
for (const [x, y] of [[300, 420], [724, 420], [240, 560], [788, 556], [392, 226], [640, 700]] as const)
  disc(x, y, 5, CREAM);

// crescent moon rising behind the operator, upper right
disc(668, 332, 104, CREAM);
disc(714, 300, 92, FIELD);

// orbit ring sweeping around the head, tilted like a satellite path
for (let i = 0; i < 420; i++) {
  const t = (i / 420) * Math.PI * 2;
  const ex = Math.cos(t) * 308;
  const ey = Math.sin(t) * 112;
  const tilt = -0.30;
  const x = CX + ex * Math.cos(tilt) - ey * Math.sin(tilt);
  const y = 486 + ex * Math.sin(tilt) + ey * Math.cos(tilt);
  if (Math.hypot(x - CX, y - CY) < 412) disc(x, y, 5.5, TEAL);
}
disc(226, 574, 13, ORANGE); // the little satellite riding the orbit
ring(226, 574, 22, 4, CREAM);

// ---- the operator: one bold silhouette, readable at sleeve size ----
// screen-print misregistration shadow first
roundRect(366, 338, 686, 628, 88, ORANGE);
// shoulders / torso
polygon([[372, 742], [414, 622], [610, 622], [652, 742]], TEAL_DK);
polygon([[396, 742], [428, 640], [596, 640], [628, 742]], TEAL);
// ear caps (headset)
roundRect(318, 452, 362, 556, 20, TEAL);
roundRect(662, 452, 706, 556, 20, TEAL);
disc(340, 504, 11, ORANGE);
disc(684, 504, 11, ORANGE);
// head shell
roundRect(356, 328, 668, 618, 88, INK);
roundRect(368, 340, 656, 606, 80, CREAM);
// forehead band with three indicator lamps
roundRect(368, 340, 656, 414, 80, ORANGE);
rect(368, 392, 656, 414, ORANGE);
for (const x of [452, 512, 572]) disc(x, 378, 13, NAVY);
disc(512, 378, 13, CREAM);
// antenna with its signal star
thickLine(512, 340, 512, 282, 13, CREAM);
sparkle(512, 252, 34, ORANGE);
disc(512, 252, 9, CREAM);
// visor: deep navy, two wide-awake eyes, grille mouth
roundRect(404, 436, 620, 552, 52, NAVY);
roundRect(438, 472, 488, 506, 16, ORANGE);
roundRect(536, 472, 586, 506, 16, ORANGE);
disc(463, 489, 7, CREAM);
disc(561, 489, 7, CREAM);
for (let i = 0; i < 4; i++) thickLine(478 + i * 23, 526, 478 + i * 23, 540, 7, TEAL);
// chin plate + neck post
rect(478, 618, 546, 648, ORANGE_DK);
disc(512, 664, 17, ORANGE); // chest lamp: on duty
ring(512, 664, 25, 5, CREAM);

// ---- ribbon banner carrying the two hard facts of the shift ----
polygon([[224, 716], [282, 700], [282, 772], [224, 756], [250, 736]], ORANGE_DK);
polygon([[800, 716], [742, 700], [742, 772], [800, 756], [774, 736]], ORANGE_DK);
roundRect(272, 696, 752, 776, 18, ORANGE);
straightText("03:00-EST.2026", CX, 737, 5, NAVY);

// ---- patch lettering on the arcs ----
arcText("NIGHT SHIFT", CX, CY, 350, -Math.PI / 2, 1, 9, CREAM);
arcText("OPERATOR", CX, CY, 350, Math.PI / 2, -1, 9, CREAM);
// divider stars between the two arcs
sparkle(150, 512, 22, ORANGE);
sparkle(874, 512, 22, ORANGE);

// thin inner keyline to close the composition
ring(CX, CY, 416, 4, TEAL);

// ---- minimal PNG writer (RGB, filter 0, zlib deflate) ----
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}
function encodePng(): Uint8Array {
  const raw = new Uint8Array(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = new Uint8Array(13);
  const v = new DataView(ihdr.buffer);
  v.setUint32(0, W);
  v.setUint32(4, H);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  const parts = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", new Uint8Array(0)),
  ];
  const total = parts.reduce((n, p) => n + p.length, 0);
  const png = new Uint8Array(total);
  let off = 0;
  for (const p of parts) { png.set(p, off); off += p.length; }
  return png;
}

const png = encodePng();
if (W !== 1024 || H !== 1024) throw new Error(`bad dimensions ${W}x${H}`);
if (png.length > 1024 * 1024) throw new Error(`PNG too large: ${png.length} bytes`);
const target = existsSync("/output") ? "/output/entry.png" : "./entry.png";
writeFileSync(target, png);
console.log(`wrote ${target}: ${W}x${H}, ${png.length} bytes`);
