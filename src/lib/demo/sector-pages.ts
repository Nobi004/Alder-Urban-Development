import type { SectorKey } from "@/lib/content/sector";

interface Shot {
  picture: string;
  clip?: string;
  phoneClip?: string;
}

const footage = (name: string) => `/media/footage/${name}`;
const strip = (name: string): Shot => ({
  picture: footage(`strip-${name}.jpg`),
  clip: footage(`strip-${name}.mp4`),
  phoneClip: footage(`strip-${name}-phone.mp4`),
});
const station = (name: string): Shot => ({
  picture: footage(`station-${name}.jpg`),
  clip: footage(`station-${name}.mp4`),
});

/** One picture for each service on a sector page, used in order. */
export const servicePictures: Record<SectorKey, readonly Shot[]> = {
  food: [
    strip("orchard"),
    strip("loading"),
    { picture: footage("still-storage.jpg") },
    { picture: footage("still-truck.jpg") },
  ],
  // The rooms bring their own.
  hospitality: [],
  fuel: [station("fuel"), station("shop"), station("care")],
};

/** The strip of pictures. Titles and descriptions are in `SectorPages`. */
export const pageGallery: Partial<Record<SectorKey, readonly Shot[]>> = {
  food: [strip("sorting"), { picture: "/media/gallery/food-1.jpg" }, { picture: footage("still-dusk.jpg") }],
  hospitality: [
    { picture: "/media/gallery/hospitality-1.jpg" },
    { picture: "/media/gallery/hospitality-2.jpg" },
    { picture: "/media/gallery/hospitality-3.jpg" },
  ],
};
