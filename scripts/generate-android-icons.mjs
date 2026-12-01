import zlib from 'zlib';
import fs from 'fs';
import path from 'path';

// Minimal pure-Node RGBA PNG encoder using zlib.deflateSync
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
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

  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 4);
    raw[rowStart] = 0; // filter None
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function insideRoundedRect(x, y, rx, ry, rw, rh, rad) {
  if (x < rx || x >= rx + rw || y < ry || y >= ry + rh) return false;
  const cx = Math.max(rx + rad, Math.min(x, rx + rw - rad));
  const cy = Math.max(ry + rad, Math.min(y, ry + rh - rad));
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= rad * rad;
}

function drawWarmPaperIcon(size, opts = { round: false, foregroundOnly: false }) {
  const rgba = Buffer.alloc(size * size * 4);
  const setPx = (x, y, r, g, b, a = 255) => {
    const i = (y * size + x) * 4;
    rgba[i] = r;
    rgba[i + 1] = g;
    rgba[i + 2] = b;
    rgba[i + 3] = a;
  };

  // Colors matching Warm Paper reference
  const CREAM = [250, 246, 240];   // #FAF6F0
  const AMBER = [245, 166, 35];    // #F5A623
  const AMBER_DARK = [234, 160, 35]; // #EAA023
  const WHITE = [255, 255, 255];
  const FOLD = [253, 226, 179];    // #FDE2B3
  const CHARCOAL = [45, 38, 30];   // #2D261E
  const SAND = [216, 206, 191];    // #D8CEBF

  const s = size;
  const center = s / 2;

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const nx = x / s;
      const ny = y / s;

      // Background
      if (opts.foregroundOnly) {
        setPx(x, y, 0, 0, 0, 0);
      } else if (opts.round) {
        const dist = Math.hypot(x - center, y - center);
        if (dist <= s * 0.48) setPx(x, y, ...CREAM, 255);
        else setPx(x, y, 0, 0, 0, 0);
      } else {
        if (insideRoundedRect(x, y, s * 0.04, s * 0.04, s * 0.92, s * 0.92, s * 0.2)) {
          setPx(x, y, ...CREAM, 255);
        } else {
          setPx(x, y, 0, 0, 0, 0);
        }
      }

      // Golden Amber rounded badge tile
      const tilePad = opts.foregroundOnly ? 0.21 : 0.16;
      const tileSize = 1 - tilePad * 2;
      if (insideRoundedRect(nx, ny, tilePad, tilePad, tileSize, tileSize, 0.12)) {
        const grad = (nx + ny) * 0.5;
        const r = Math.round(AMBER[0] * (1 - grad * 0.15) + AMBER_DARK[0] * (grad * 0.15));
        const g = Math.round(AMBER[1] * (1 - grad * 0.15) + AMBER_DARK[1] * (grad * 0.15));
        const b = Math.round(AMBER[2] * (1 - grad * 0.15) + AMBER_DARK[2] * (grad * 0.15));
        setPx(x, y, r, g, b, 255);
      }

      // White folded document sheet inside tile
      const docLeft = opts.foregroundOnly ? 0.34 : 0.30;
      const docRight = opts.foregroundOnly ? 0.66 : 0.70;
      const docTop = opts.foregroundOnly ? 0.29 : 0.25;
      const docBot = opts.foregroundOnly ? 0.71 : 0.75;
      const foldSize = opts.foregroundOnly ? 0.10 : 0.12;

      if (nx >= docLeft && nx <= docRight && ny >= docTop && ny <= docBot) {
        const inCutCorner = nx > docRight - foldSize && ny < docTop + foldSize;
        if (!inCutCorner) {
          setPx(x, y, ...WHITE, 255);
        } else {
          // Diagonal fold triangle
          const localX = nx - (docRight - foldSize);
          const localY = ny - docTop;
          if (localY >= localX) {
            setPx(x, y, ...FOLD, 255);
          }
        }
      }

      // Charcoal & Amber lines on document
      const lineLeft = docLeft + 0.06;
      if (nx >= lineLeft && nx <= docRight - 0.12 && ny >= docTop + 0.15 && ny <= docTop + 0.185) {
        setPx(x, y, ...CHARCOAL, 255);
      }
      if (nx >= lineLeft && nx <= docRight - 0.06 && ny >= docTop + 0.23 && ny <= docTop + 0.265) {
        setPx(x, y, ...AMBER, 255);
      }
      if (nx >= lineLeft && nx <= docRight - 0.09 && ny >= docTop + 0.31 && ny <= docTop + 0.345) {
        setPx(x, y, ...SAND, 255);
      }
    }
  }

  return encodePng(size, size, rgba);
}

function drawSplashScreen(width, height) {
  const rgba = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      rgba[i] = 250;     // #FAF6F0
      rgba[i + 1] = 246;
      rgba[i + 2] = 240;
      rgba[i + 3] = 255;
    }
  }
  const iconSize = Math.min(width, height) > 500 ? 220 : 128;
  const iconRgba = drawWarmPaperIcon(iconSize, { round: false, foregroundOnly: false });
  // Also stamp centered icon directly onto splash buffer
  const ox = Math.floor((width - iconSize) / 2);
  const oy = Math.floor((height - iconSize) / 2);
  for (let y = 0; y < iconSize; y++) {
    for (let x = 0; x < iconSize; x++) {
      const nx = x / iconSize;
      const ny = y / iconSize;
      const gx = ox + x;
      const gy = oy + y;
      if (gx < 0 || gx >= width || gy < 0 || gy >= height) continue;
      const idx = (gy * width + gx) * 4;
      if (insideRoundedRect(nx, ny, 0.16, 0.16, 0.68, 0.68, 0.12)) {
        rgba[idx] = 245;
        rgba[idx + 1] = 166;
        rgba[idx + 2] = 35;
      }
      if (nx >= 0.30 && nx <= 0.70 && ny >= 0.25 && ny <= 0.75) {
        const inCut = nx > 0.58 && ny < 0.37;
        if (!inCut) {
          rgba[idx] = 255;
          rgba[idx + 1] = 255;
          rgba[idx + 2] = 255;
        } else if (ny - 0.25 >= nx - 0.58) {
          rgba[idx] = 253;
          rgba[idx + 1] = 226;
          rgba[idx + 2] = 179;
        }
      }
      if (nx >= 0.36 && nx <= 0.58 && ny >= 0.40 && ny <= 0.435) {
        rgba[idx] = 45; rgba[idx + 1] = 38; rgba[idx + 2] = 30;
      }
      if (nx >= 0.36 && nx <= 0.64 && ny >= 0.48 && ny <= 0.515) {
        rgba[idx] = 245; rgba[idx + 1] = 166; rgba[idx + 2] = 35;
      }
      if (nx >= 0.36 && nx <= 0.60 && ny >= 0.56 && ny <= 0.595) {
        rgba[idx] = 216; rgba[idx + 1] = 206; rgba[idx + 2] = 191;
      }
    }
  }
  void iconRgba;
  return encodePng(width, height, rgba);
}

const resDir = path.resolve('android/app/src/main/res');

const densities = [
  { folder: 'mipmap-mdpi', launcher: 48, fg: 108 },
  { folder: 'mipmap-hdpi', launcher: 72, fg: 162 },
  { folder: 'mipmap-xhdpi', launcher: 96, fg: 216 },
  { folder: 'mipmap-xxhdpi', launcher: 144, fg: 324 },
  { folder: 'mipmap-xxxhdpi', launcher: 192, fg: 432 },
];

for (const d of densities) {
  const dir = path.join(resDir, d.folder);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'ic_launcher.png'), drawWarmPaperIcon(d.launcher, { round: false, foregroundOnly: false }));
  fs.writeFileSync(path.join(dir, 'ic_launcher_round.png'), drawWarmPaperIcon(d.launcher, { round: true, foregroundOnly: false }));
  fs.writeFileSync(path.join(dir, 'ic_launcher_foreground.png'), drawWarmPaperIcon(d.fg, { round: false, foregroundOnly: true }));
}

const splashSpecs = [
  { folder: 'drawable', w: 480, h: 800 },
  { folder: 'drawable-port-mdpi', w: 320, h: 480 },
  { folder: 'drawable-port-hdpi', w: 480, h: 800 },
  { folder: 'drawable-port-xhdpi', w: 720, h: 1280 },
  { folder: 'drawable-port-xxhdpi', w: 960, h: 1600 },
  { folder: 'drawable-port-xxxhdpi', w: 1280, h: 1920 },
  { folder: 'drawable-land-mdpi', w: 480, h: 320 },
  { folder: 'drawable-land-hdpi', w: 800, h: 480 },
  { folder: 'drawable-land-xhdpi', w: 1280, h: 720 },
  { folder: 'drawable-land-xxhdpi', w: 1600, h: 960 },
  { folder: 'drawable-land-xxxhdpi', w: 1920, h: 1280 },
];

for (const sp of splashSpecs) {
  const dir = path.join(resDir, sp.folder);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'splash.png'), drawSplashScreen(sp.w, sp.h));
}

// Also save a 512x512 Play Store icon in public/favicon & docs/
fs.mkdirSync(path.resolve('public'), { recursive: true });
fs.writeFileSync(path.resolve('public/icon-512.png'), drawWarmPaperIcon(512, { round: false, foregroundOnly: false }));

console.log('Generated all Warm Paper Android mipmap icons, splash screens, and 512x512 Play Store icon!');
