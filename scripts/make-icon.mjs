/**
 * Generates the desktop icon locally: a gold "N" on a black lacquered badge.
 * Produces desktop/icon.png (256x256) and desktop/icon.ico (Windows).
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = process.cwd();
const desktop = path.join(root, "desktop");
fs.mkdirSync(desktop, { recursive: true });

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="badge" cx="38%" cy="28%" r="80%">
      <stop offset="0%" stop-color="#2b2415"/>
      <stop offset="45%" stop-color="#15120c"/>
      <stop offset="100%" stop-color="#050504"/>
    </radialGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f0dba5"/>
      <stop offset="45%" stop-color="#d1ab58"/>
      <stop offset="100%" stop-color="#a87f2f"/>
    </linearGradient>
    <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="10" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>
  <circle cx="256" cy="256" r="236" fill="url(#badge)"/>
  <circle cx="256" cy="256" r="236" fill="none" stroke="url(#gold)" stroke-width="7"/>
  <circle cx="256" cy="256" r="216" fill="none" stroke="#c9a24a" stroke-opacity="0.28" stroke-width="3"/>
  <text x="256" y="350" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="300" font-weight="700" fill="url(#gold)" filter="url(#glow)">N</text>
</svg>`;

const png = await sharp(Buffer.from(svg)).resize(256, 256).png().toBuffer();
fs.writeFileSync(path.join(desktop, "icon.png"), png);

// ICO containing a single 256x256 PNG-compressed image.
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // type: icon
header.writeUInt16LE(1, 4); // image count

const entry = Buffer.alloc(16);
entry.writeUInt8(0, 0); // width: 0 means 256
entry.writeUInt8(0, 1); // height: 0 means 256
entry.writeUInt8(0, 2); // palette
entry.writeUInt8(0, 3); // reserved
entry.writeUInt16LE(1, 4); // color planes
entry.writeUInt16LE(32, 6); // bits per pixel
entry.writeUInt32LE(png.length, 8);
entry.writeUInt32LE(6 + 16, 12);

fs.writeFileSync(path.join(desktop, "icon.ico"), Buffer.concat([header, entry, png]));
console.log("Created desktop/icon.png and desktop/icon.ico");
