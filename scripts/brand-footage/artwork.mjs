/** Draws the Alder artwork that the painters put on the clips, into the current folder. */
import { readFileSync } from "node:fs";
import sharp from "sharp";

const logoFile = new URL("../../public/brand/alder-logo.svg", import.meta.url);
const logo = readFileSync(logoFile, "utf8").replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
const GREEN = "#175440";
const GOLD = "#d6aa48";

/** A green sheet, `width` by `height`, with the logo `logoWidth` wide, `top` from the top. */
const sheet = (width, height, logoWidth, top, extra) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
  `<rect width="${width}" height="${height}" fill="${GREEN}"/>${extra}` +
  `<svg x="${(width - logoWidth) / 2}" y="${top}" width="${logoWidth}" height="${(logoWidth * 300) / 360}" ` +
  `viewBox="0 0 360 300">${logo}</svg></svg>`;
const save = (name, svg) => sharp(Buffer.from(svg)).png().toFile(`a-${name}.png`);

await save("ad", sheet(1060, 1300, 880, 170, `<rect y="1080" width="1060" height="34" fill="${GOLD}"/><rect y="1114" width="1060" height="186" fill="#0f3a2c"/>`));
await save("case", sheet(1050, 740, 700, 90, `<rect x="24" y="24" width="1002" height="692" fill="none" stroke="${GOLD}" stroke-width="9"/>`));
await save("wide", sheet(970, 800, 780, 60, `<rect y="740" width="970" height="26" fill="${GOLD}"/>`));
await save("tall", sheet(620, 830, 540, 140, `<rect y="690" width="620" height="24" fill="${GOLD}"/>`));

const full = await sharp(Buffer.from(readFileSync(logoFile)), { density: 320 }).resize(1200, 1000).png().toBuffer();
const word = await sharp(full).extract({ left: 180, top: 670, width: 870, height: 175 }).png().toBuffer();
for (const name of ["a-full.png", "l-full.png"]) await sharp(full).toFile(name);
for (const name of ["a-word.png", "l-word.png"]) await sharp(word).toFile(name);
await sharp(word).rotate(-90, { background: "#0000" }).png().toFile("a-up.png");

// One-colour print for cartons: the silhouette, with the dark windows left open.
const { data, info } = await sharp(full).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 4) {
  const light = (data[i] + data[i + 1] + data[i + 2]) / 3;
  data[i + 3] = data[i + 3] * Math.min(1, Math.max(0, (light - 40) / 50));
  data[i] = data[i + 1] = data[i + 2] = 255;
}
await sharp(data, { raw: info }).png().toFile("a-ink.png");
