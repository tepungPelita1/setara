// Draws the placeholder app icons: an ink tile with an "S" (DESIGN.md, Known Gaps).
// The PNGs are committed. Run again only when the artwork changes: node scripts/make-icons.mjs
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const INK = "#17191d"; // colors.light.primary
const PAPER = "#ffffff"; // colors.light.primary-foreground

// The letter is a stroke, not text, so the result does not depend on installed fonts.
const S = "M337 196C331 158 299 136 256 136C210 136 177 160 177 196C177 236 214 246 256 255C301 265 339 277 339 319C339 354 304 377 256 377C211 377 178 354 172 315";

/** `radius` rounds the tile; `scale` shrinks the letter for icons the system crops itself. */
const tile = ({ radius = 0, scale = 1 }) => Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <rect width="512" height="512" rx="${radius}" fill="${INK}"/>
    <path d="${S}" fill="none" stroke="${PAPER}" stroke-width="56" transform="translate(256 256) scale(${scale}) translate(-256 -256)"/>
  </svg>`,
);
const png = (svg, size) => sharp(svg).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

/** An .ico file is a small directory followed by the images, which may be PNGs. */
function ico(images) {
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, i) => {
    const at = 6 + i * 16;
    header.writeUInt8(size, at);
    header.writeUInt8(size, at + 1);
    header.writeUInt16LE(1, at + 4); // colour planes
    header.writeUInt16LE(32, at + 6); // bits per pixel
    header.writeUInt32LE(data.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map((i) => i.data)]);
}

const rounded = tile({ radius: 128 }); // same 25% corner as the Logo component
const maskable = tile({ scale: 0.85 }); // Android crops to any shape inside the central 80%
const square = tile({}); // iOS rounds the corners itself and shows transparency as black

const files = {
  "public/icons/icon-192.png": await png(rounded, 192),
  "public/icons/icon-512.png": await png(rounded, 512),
  "public/icons/maskable-192.png": await png(maskable, 192),
  "public/icons/maskable-512.png": await png(maskable, 512),
  "src/app/apple-icon.png": await png(square, 180),
  "src/app/icon.png": await png(rounded, 96),
  "src/app/favicon.ico": ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(rounded, size) })))),
};

await mkdir(`${root}public/icons`, { recursive: true });
for (const [path, data] of Object.entries(files)) {
  await writeFile(root + path, data);
  console.log(`${path} (${data.length} bytes)`);
}
