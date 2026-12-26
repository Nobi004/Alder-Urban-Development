/**
 * Silent shots over a still. Short ones play once and hold their last frame,
 * which is the still; the film's loop. One that is late or refused leaves no gap.
 *
 * A shot is fetched whole. Streaming several videos at once can use up the
 * browser's connections to the server, and then none of them starts. It stays in
 * memory until `releaseClip`.
 */

import { MEDIA } from "./tokens";

/** Times a shot is asked for on one visit, so a missing one is not asked for on every scroll. */
const MAX_TRIES = 2;

const loads = new WeakMap<HTMLVideoElement, { ready: Promise<void>; request: AbortController }>();
const tries = new WeakMap<HTMLVideoElement, number>();
/** Shots that should be playing, also while they still load. */
const wanted = new WeakSet<HTMLVideoElement>();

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
    .then(
      (blob) =>
        new Promise<void>((resolve, reject) => {
          signal.throwIfAborted();
          const once = { once: true, signal };
          video.addEventListener("loadeddata", () => resolve(), once);
          video.addEventListener("error", () => reject(new Error("No clip")), once);
          signal.addEventListener("abort", () => reject(signal.reason), { once: true });
          video.preload = "auto";
          video.src = URL.createObjectURL(blob);
        }),
    );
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
  load.request.abort();
  video.style.opacity = "";
  if (!video.src) return;
  URL.revokeObjectURL(video.src);
  video.removeAttribute("src");
  // Without this the browser keeps the shot although its address is gone.
  video.load();
}

export function playClip(video: HTMLVideoElement | null | undefined): void {
  if (!video) return;
  wanted.add(video);
  loadClip(video)
    .then(() => {
      if (!wanted.has(video)) return undefined;
      video.currentTime = 0;
      video.style.opacity = "1";
      return video.play();
    })
    .catch(() => {
      // Stopped while starting, or it cannot play: the still shows.
      if (wanted.has(video)) video.style.opacity = "0";
    });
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
