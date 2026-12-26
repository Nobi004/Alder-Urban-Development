/**
 * Cuts, grades and compresses the filmed clips of the site.
 *
 *   node scripts/build-footage.mjs <folder with the originals> [name ...]
 *
 * The originals are `<Pexels id>.mp4`; `public/media/ASSET-LICENSES.md` lists
 * them. They are not in the repository. `scripts/brand-footage/` puts the Alder
 * look on some of them first. Needs ffmpeg on the PATH.
 */
import { execFile } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { cpus } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const [source, ...only] = process.argv.slice(2);
if (!source) throw new Error("Usage: node scripts/build-footage.mjs <originals> [name ...]");
const OUT = "public/media/footage";
mkdirSync(OUT, { recursive: true });
const run = promisify(execFile);

/** One look for every clip: softer colour, warm lights, green-black shadows. */
const LOOK =
  "eq=saturation=0.82:contrast=1.04," +
  "colorbalance=rs=-0.02:gs=0.015:bs=0.005:rm=0.02:bm=-0.025:rh=0.03:bh=-0.045";

/** Seconds the end of a loop takes to dissolve into its start. */
const DISSOLVE = 0.8;

/**
 * `crop` is [width, height, x, y] in the original's pixels, `size` the width of
 * the result. A `loop` starts at `from` and runs to `to`, then dissolves into
 * `lead`..`from`, so it ends exactly where it began. The others play once.
 * `blur` hides lettering: a list of [width, height, x, y], where `t` is the second.
 * `slow` stretches a clip to almost that many seconds and lets it come to rest.
 */
const ROAD = { id: "9339061", fix: "eq=contrast=1.14:brightness=-0.01:gamma=1.2", loop: true, lead: 0, from: 1.6, to: 11.5 };
const HARVEST = { id: "5450548", fix: "eq=gamma=0.86", loop: true, from: 4.8, to: 12.5 };
const STORAGE = { id: "10817415", blur: [[130, 44, "975+(t-3.2)*13", 478]], fix: "eq=gamma=0.98", loop: true, from: 3.8, to: 12 };
const LOADING = { id: "6079419", fix: "eq=gamma=0.9", loop: true, from: 10.8, to: 18.5 };
const OPEN_ROAD = { id: "14554258", fix: "eq=gamma=0.8:contrast=1.12:saturation=1.2,colortemperature=5600", fps: 25, loop: true, from: 0.8, to: 9 };
const REFUEL = { id: "9109484", fix: "eq=gamma=0.8:saturation=0.8" };
const LOBBY = { id: "6474637", fix: "eq=gamma=0.86" };
/** A place that moves: `[second, pixel]` pairs, straight lines between them. */
const path = (points) =>
  points
    .slice(1)
    .reduceRight(
      (rest, [t, y], i) => {
        const [t0, y0] = points[i];
        return `if(lt(t,${t}),${y0}+(t-${t0})*${((y - y0) / (t - t0)).toFixed(3)},${rest})`;
      },
      String(points.at(-1)[1]),
    );
/** The name of another venue on the wall, followed while the camera tilts. */
const WALL_SIGN = path([[0.25, 939], [0.5, 894], [1, 820], [1.5, 759], [2, 708], [2.5, 666], [3, 629], [3.5, 592], [4, 565], [4.5, 541], [5, 528], [5.5, 515]]);

/** From the repository: an older cut, whose original is no longer kept. */
const CHANDELIER = {
  file: "public/media/scene-hospitality.mp4",
  // The sign, and the glasses that hang under it and on the other side.
  blur: [[228, 130, 505, `${WALL_SIGN}-30`], [200, 110, 1690, `${WALL_SIGN}-20`]],
  fix: "eq=gamma=1.12",
  // Later the camera reaches a bar with bottles. Keep them out of the picture.
  from: 0.3,
  to: 1.8,
  slow: 5,
};
const PUMP = { id: "14603999", fix: "colortemperature=5400" };

/** The middle of a tall crop for phones, as a share of the picture's width. */
const tall = (width, height, focus) => {
  const w = 2 * Math.round(height * 0.3);
  return [w, height, 2 * Math.round(Math.min(width - w, Math.max(0, width * focus - w / 2)) / 2), 0];
};
const film = (name, shot, focus, width = 1920) => ({
  [`film-${name}`]: { ...shot, crop: [1920, 1080, (width - 1920) / 2, 0], size: 1920, crf: 26 },
  [`film-${name}-phone`]: { ...shot, crop: tall(width, 1080, focus), size: 648, crf: 26 },
});

/** A wide shot that plays once in the food section's strip of pictures. */
const strip = (name, shot) => ({
  [`strip-${name}`]: { ...shot, crop: [1920, 1080, 0, 0], size: 1600, crf: 27 },
  [`strip-${name}-phone`]: { ...shot, crop: [1920, 1080, 0, 0], size: 960, crf: 27 },
});

const JOBS = {
  // The road runs beside the headline: right of it in English, left in Arabic.
  "hero-ltr": { ...ROAD, crop: [2000, 1124, 0, 130], size: 1920, crf: 23, webm: true },
  "hero-rtl": { ...ROAD, crop: [2000, 1124, 560, 130], size: 1920, crf: 23, webm: true },
  "hero-phone": { ...ROAD, crop: [586, 1040, 1010, 400], size: 720, crf: 25 },
  ...film("harvest", HARVEST, 0.4),
  ...film("storage", STORAGE, 0.66),
  ...film("loading", LOADING, 0.5),
  ...film("road", OPEN_ROAD, 0.45),
  ...film("fuel", { ...REFUEL, loop: true, from: 2.8, to: 7 }, 0.33),
  ...film("hotel", { ...LOBBY, loop: true, from: 6.3, to: 13 }, 0.55, 2048),
  "card-food": { id: "12177475", fix: "eq=gamma=0.9", from: 1, to: 6, crop: [864, 1080, 150, 0], size: 864 },
  "card-hotel": { ...LOBBY, from: 1.6, to: 6.2, crop: [864, 1080, 480, 0], size: 864 },
  "card-fuel": { ...PUMP, from: 0, to: 3.2, crop: [864, 1080, 520, 0], size: 864 },
  ...strip("orchard", { id: "12177475", fix: "eq=gamma=0.9", from: 8, to: 13 }),
  ...strip("sorting", { id: "8633312", fix: "eq=gamma=0.9", from: 0.5, to: 5.5 }),
  ...strip("loading", { ...LOADING, loop: false, from: 12, to: 17 }),
  "hotel-arrive": { ...CHANDELIER, crop: [1920, 1012, 0, 0], size: 1920, crf: 24 },
  "hotel-arrive-phone": { ...CHANDELIER, crop: [700, 1012, 566, 0], size: 720, crf: 25 },
  "station-arrive": { ...PUMP, from: 0, to: 3.2, crop: [1200, 1080, 330, 0], size: 1200 },
  // The page about the stations: the whole width of the same shot.
  "station-wide": { ...PUMP, from: 0, to: 3.2, crop: [1920, 1080, 0, 0], size: 1920 },
  "station-wide-phone": { ...PUMP, from: 0, to: 3.2, crop: tall(1920, 1080, 0.48), size: 648, crf: 26 },
  "station-fuel": { ...REFUEL, from: 2, to: 7, crop: [1200, 1080, 100, 0], size: 1200 },
  "station-shop": { id: "3201877", fix: "eq=gamma=1.05,colortemperature=5600", from: 3, to: 8, crop: [1200, 1080, 330, 0], size: 1200 },
  "station-care": { id: "8470711", fix: "eq=gamma=1.08,colortemperature=5400", from: 2, to: 7, crop: [800, 720, 300, 0], size: 1200 },
};

/** Single frames, for sections without moving footage. */
const STILLS = {
  "still-harvest": { ...HARVEST, at: 9 },
  "still-loading": { ...LOADING, at: 13 },
  "still-storage": { ...STORAGE, at: 10 },
  "still-station": { ...PUMP, at: 2.2 },
  "still-lobby": { ...LOBBY, at: 10.5 },
  "still-truck": { ...OPEN_ROAD, at: 0.6 },
  "still-dusk": { ...ROAD, at: 3 },
};

const TAGS = ["-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"];
const finish = "format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709";
const ffmpeg = (...args) => run("ffmpeg", ["-v", "error", "-y", ...args]);

/** The clip as Alder's, from `scripts/brand-footage/`, or else the original. */
const original = (id) => {
  const branded = join(source, `${id}-alder.mp4`);
  return existsSync(branded) ? branded : join(source, `${id}.mp4`);
};

/** The original, with its lettering blurred. */
const hide = (blur) => {
  if (!blur) return "[0:v]null";
  const steps = blur.map(
    ([w, h, x, y], i) =>
      `split[whole${i}][part${i}];[part${i}]crop=${w}:${h}:'${x}':'${y}',gblur=sigma=11[soft${i}];` +
      `[whole${i}][soft${i}]overlay='${x}':'${y}'`,
  );
  return `[0:v]${steps.join(",")}`;
};

/** Slow motion with drawn in-between frames, easing out to a standstill. */
const ease = (length, seconds) =>
  `setpts='${seconds}*(1-pow(max(0,1-T/${length}),0.65))/TB',` +
  `minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:vsbmc=1,`;

async function clip(name, job) {
  const { id, file: kept, fix, crop, size, crf = 25, fps, blur, loop, from, to, lead = from - DISSOLVE, slow, webm } = job;
  const input = kept ?? original(id);
  const file = join(OUT, name);
  const shape = `crop=${crop.join(":")},${fix},${LOOK},scale=${size}:-2:flags=lanczos,settb=AVTB${fps ? `,fps=${fps}` : ""}`;
  const graph = loop
    ? `${hide(blur)},split[a][b];[a]trim=${from}:${to},setpts=PTS-STARTPTS,${shape}[body];` +
      `[b]trim=${lead}:${from},setpts=PTS-STARTPTS,${shape}[head];` +
      `[body][head]xfade=duration=${DISSOLVE - 0.02}:offset=${(to - from - DISSOLVE).toFixed(3)},${finish}[v]`
    : `${hide(blur)},trim=${from}:${to},setpts=PTS-STARTPTS,${slow ? ease(to - from, slow) : ""}${shape},${finish}[v]`;
  const common = ["-copyts", "-i", input, "-filter_complex", graph, "-map", "[v]", "-an", ...TAGS];
  await ffmpeg(...common, "-c:v", "libx264", "-preset", "slow", "-crf", String(crf), "-movflags", "+faststart", `${file}.mp4`);
  if (webm) await ffmpeg(...common, "-c:v", "libvpx-vp9", "-crf", "34", "-b:v", "0", "-row-mt", "1", "-cpu-used", "3", `${file}.webm`);
  // The still under a loop is its first frame, under the others the last one.
  await ffmpeg(...(loop ? [] : ["-sseof", "-0.15"]), "-i", `${file}.mp4`, ...(loop ? ["-frames:v", "1"] : ["-update", "1"]), "-q:v", "3", `${file}.jpg`);
}

const still = (name, { id, fix, blur, at }) =>
  ffmpeg(
    ...["-copyts", "-i", original(id), "-frames:v", "1", "-filter_complex"],
    `${hide(blur)},trim=start=${at},setpts=PTS-STARTPTS,${fix},${LOOK},scale=1920:-2[v]`,
    ...["-map", "[v]", "-q:v", "3", join(OUT, `${name}.jpg`)],
  );

const wanted = ([name]) => only.length === 0 || only.some((part) => name.startsWith(part));
const queue = [
  ...Object.entries(JOBS).filter(wanted).map(([name, job]) => () => clip(name, job)),
  ...Object.entries(STILLS).filter(wanted).map(([name, job]) => () => still(name, job)),
];
await Promise.all(
  Array.from({ length: Math.max(1, Math.floor(cpus().length / 4)) }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) await next();
  }),
);
