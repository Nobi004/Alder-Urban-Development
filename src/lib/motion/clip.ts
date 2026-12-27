/**
 * Silent shots over a still. Short ones play once and hold their last frame,
 * which is the still; the film's loop. One that is late or refused leaves no gap.
 *
 * A shot is fetched whole. Streaming several videos at once can use up the
 * browser's connections to the server, and then none of them starts. It stays in
 * memory until `releaseClip`.
 *
 * Never wait for a picture before `play()`: iPhones load none until they are asked
 * to play, so the shot would never start.
 */

import { MEDIA } from "./tokens";

/** Times a shot is asked for on one visit, so a missing one is not asked for on every scroll. */
const MAX_TRIES = 2;

const loads = new WeakMap<HTMLVideoElement, { ready: Promise<void>; request: AbortController }>();
const tries = new WeakMap<HTMLVideoElement, number>();
/** Shots that should be playing, also while they still load. */
const wanted = new WeakSet<HTMLVideoElement>();

/** Videos the browser refused to start, and whether each should still play. */
const refused = new Map<HTMLVideoElement, () => boolean>();

function retryRefused(event: Event): void {
  // A button decides for its own video.
  if (event.target instanceof Element && event.target.closest("button")) return;
  const waiting = [...refused];
  refused.clear();
  removeEventListener("touchend", retryRefused);
  removeEventListener("click", retryRefused);
  for (const [video, isWanted] of waiting) {
    if (isWanted()) startVideo(video, isWanted).catch(() => undefined);
  }
}

/**
 * Plays a video and shows it once it moves. Some phones, such as an iPhone saving
 * power, refuse until the visitor taps. Then the next tap tries again, if
 * `isWanted` still says so.
 */
export async function startVideo(video: HTMLVideoElement, isWanted: () => boolean): Promise<void> {
  try {
    await video.play();
  } catch (error) {
    if (error instanceof DOMException && error.name === "NotAllowedError") {
      refused.set(video, isWanted);
      // Both: an iPhone sends no click for a tap on plain text or a picture.
      addEventListener("touchend", retryRefused);
      addEventListener("click", retryRefused);
    }
    throw error;
  }
  refused.delete(video);
  video.style.opacity = "1";
}

/** Resolves when the shot is fetched and can be asked to play. */
export function loadClip(video: HTMLVideoElement | null | undefined): Promise<void> {
  if (!video?.dataset.src) return Promise.resolve();
  const started = loads.get(video);
  if (started) return started.ready;

  const tried = tries.get(video) ?? 0;
  if (tried >= MAX_TRIES) return Promise.reject(new Error("No clip"));
  tries.set(video, tried + 1);

  const { src, phoneSrc } = video.dataset;
  const request = new AbortController();
  const { signal } = request;
  const ready = fetch((window.matchMedia(MEDIA.phone).matches && phoneSrc) || src, { signal })
    .then((response) => (response.ok ? response.blob() : Promise.reject(new Error("No clip"))))
    .then((blob) => {
      signal.throwIfAborted();
      // Broken footage: the still stays.
      video.addEventListener("error", () => unload(video), { once: true, signal });
      video.preload = "auto";
      video.src = URL.createObjectURL(blob);
    });
  loads.set(video, { ready, request });
  // The still stays.
  ready.catch(() => {
    if (loads.get(video)?.ready === ready) unload(video);
  });
  return ready;
}

/** Stops the request, or gives the memory of the shot back. */
function unload(video: HTMLVideoElement): void {
  const load = loads.get(video);
  if (!load) return;
  loads.delete(video);
  refused.delete(video);
  load.request.abort();
  video.style.opacity = "";
  if (!video.src) return;
  URL.revokeObjectURL(video.src);
  video.removeAttribute("src");
  // Without this the browser keeps the shot although its address is gone.
  video.load();
}

/** Plays a shot from its start. False when it should play but cannot. */
export async function playClip(video: HTMLVideoElement | null | undefined): Promise<boolean> {
  if (!video) return false;
  wanted.add(video);
  try {
    await loadClip(video);
    if (!wanted.has(video)) return true;
    video.currentTime = 0;
    await startVideo(video, () => wanted.has(video) && !video.closest("[data-motion-paused]"));
    return true;
  } catch {
    // Stopped while starting, or it cannot play: the still shows.
    if (!wanted.has(video)) return true;
    video.style.opacity = "0";
    return false;
  }
}

export function stopClip(video: HTMLVideoElement | null | undefined): void {
  if (!video) return;
  wanted.delete(video);
  video.pause();
}

/** When the page is left. Back on it, the shot loads again as on a first visit. */
export function releaseClip(video: HTMLVideoElement): void {
  stopClip(video);
  unload(video);
  tries.delete(video);
}
