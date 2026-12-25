/**
 * When things happen in the film. Free of three.js, so the page can place its
 * captions without loading the scene.
 *
 * The film runs on "reel time". 0 is the moment the crate reaches the loading
 * dock and 1 is the open road at night; earlier shots are negative.
 */
export const REEL = { start: -0.62, end: 1.62 } as const;

export function toReel(progress: number): number {
  return REEL.start + (REEL.end - REEL.start) * progress;
}

function toProgress(reel: number): number {
  return (reel - REEL.start) / (REEL.end - REEL.start);
}

/** One per shot, in order: harvest, cold store, loading, road, fuel, hotel. */
export const CAPTIONS = [
  { from: 0, to: toProgress(-0.36) },
  { from: toProgress(-0.27), to: toProgress(-0.05) },
  { from: toProgress(0.08), to: toProgress(0.44) },
  { from: toProgress(0.6), to: toProgress(1) },
  { from: toProgress(1.1), to: toProgress(1.29) },
  { from: toProgress(1.44), to: 1 },
] as const;

/** When the still of each shot replaces the one before it. */
export const STILL_CHANGES = [-0.28, -0.03, 0.56, 1.07, 1.38].map(toProgress);

export function ease(value: number, from: number, to: number): number {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/** The hero crate: filled in the grove, carried to the dock, handed over. */
export const HERO = {
  fill: { from: -0.6, to: -0.45 },
  carry: { from: -0.43, to: -0.03 },
  deliver: { from: 1.48, to: 1.57 },
} as const;

/** Metres from the start of the road at which the truck stops. */
export const STATION_AT = 386.8;
export const HOTEL_AT = 556.8;

const DEPART = 0.53;
const ROAD_LENGTH = 300;
const ROAD_POWER = 1.7;
/** Metres per unit of reel time at the end of the road. */
const ROAD_SPEED = (ROAD_LENGTH * ROAD_POWER) / (1 - DEPART);
/** Braking evenly from that speed ends exactly at the station. */
const BRAKING = (2 * (STATION_AT - ROAD_LENGTH)) / ROAD_SPEED;
const REFUELLED = 1.25;
const ARRIVED = 1.46;

function distanceAt(reel: number): number {
  if (reel <= DEPART) return 0;
  if (reel <= 1) return ROAD_LENGTH * ((reel - DEPART) / (1 - DEPART)) ** ROAD_POWER;
  if (reel <= REFUELLED) {
    const time = Math.min(reel - 1, BRAKING);
    return ROAD_LENGTH + ROAD_SPEED * (time - (time * time) / (2 * BRAKING));
  }
  return STATION_AT + (HOTEL_AT - STATION_AT) * ease(reel, REFUELLED, ARRIVED);
}

/** How far the truck has pulled off to its right after `distance` metres. */
function pullOffAt(distance: number): number {
  return (
    11 * ease(distance, 318, 378) * (1 - ease(distance, 396, 448)) + 13 * ease(distance, 476, 550)
  );
}

export interface Drive {
  /** Metres driven by scrolling. */
  distance: number;
  /** Metres to the right of the road. */
  aside: number;
  /** Rotation of the truck, in radians. */
  heading: number;
  doors: number;
  lights: number;
  night: number;
  /** Share of full speed at which the truck keeps rolling between scrolls. */
  cruise: number;
}

export function driveAt(reel: number): Drive {
  const distance = distanceAt(reel);
  return {
    distance,
    aside: pullOffAt(distance),
    heading: -Math.atan(pullOffAt(distance + 0.5) - pullOffAt(distance - 0.5)),
    doors: 1 - ease(reel, 0.44, 0.52) + ease(reel, 1.45, 1.5),
    lights: ease(reel, 0.5, 0.55),
    night: ease(reel, 0.53, 0.66),
    // Only while neither the dock nor the station is in sight, or they would
    // seem to stand still while the road runs.
    cruise: ease(reel, 0.7, 0.78) * (1 - ease(reel, 0.93, 1.02)),
  };
}
