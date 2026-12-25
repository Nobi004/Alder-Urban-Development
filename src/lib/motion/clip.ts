/**
 * Silent shots over a still. Short ones play once and hold their last frame,
 * which is the still; the film's loop. One that is late or refused leaves no gap.
 *
 * A shot is fetched whole. Streaming several videos at once can use up the
 * browser's connections to the server, and then none of them starts.
 */

import { MEDIA } from "./tokens";

const loads = new WeakMap<HTMLVideoElement, Promise<void>>();
/** Shots that should be playing, also while they still load. */
const wanted = new WeakSet<HTMLVideoElement>();

export function loadClip(video: HTMLVideoElement | null | undefined): Promise<void> {
  if (!video?.dataset.src) return Promise.resolve();
  const started = loads.get(video);
  if (started) return started;

  const { src, phoneSrc } = video.dataset;
  const load = fetch((window.matchMedia(MEDIA.phone).matches && phoneSrc) || src)
    .then((response) => (response.ok ? response.blob() : Promise.reject(new Error("No clip"))))
    .then(
      (blob) =>
        new Promise<void>((resolve, reject) => {
          const url = URL.createObjectURL(blob);
          video.addEventListener("loadeddata", () => resolve(), { once: true });
          video.addEventListener("error", () => reject(new Error("No clip")), { once: true });
          video.preload = "auto";
          video.src = url;
        }),
    );
  loads.set(video, load);
  // The still stays, and the next visit to it tries again.
  load.catch(() => loads.delete(video));
  return load;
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
