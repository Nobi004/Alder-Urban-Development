# Asset Licences — `public/media/`

Every video,
poster and gallery still shipped in this folder is stock footage
downloaded from **Pexels** and re-encoded locally for the web. Nothing is
hotlinked; nothing is unlicensed.

**Licence:** all items are covered by the [Pexels License](https://www.pexels.com/license/):
free for commercial and non-commercial use, no attribution required, modification
allowed. Attribution is given here as good practice.

**Retrieved:** 5–6 December 2026; `footage/` on 26 December 2026. Direct file URLs are the Pexels CDN links the
originals were downloaded from; page URLs are the canonical author pages.

---

## Footage in use (`footage/`)

Made with `scripts/build-footage.mjs`: cut, cropped, graded in one colour
treatment and compressed. Objects in 14554258, 14603999, 6079419,
10817415 and 6474637 were repainted with the Alder colours and logo, and other
companies' names on them removed (`scripts/brand-footage/`). The lettering on the
vest in 10817415 is blurred. All under the Pexels License. The people shown are
not Alder staff and do not endorse Alder: do not write copy that says so.

| Files | Title | Author | Source page |
| --- | --- | --- | --- |
| `hero-*`, `still-dusk` | Aerial Footage of Truck on the Road | Kelly | <https://www.pexels.com/video/aerial-footage-of-truck-on-the-road-9339061/> |
| `film-harvest*`, `still-harvest` | Woman Tending Orange Tree | Gustavo Fring | <https://www.pexels.com/video/woman-tending-orange-tree-5450548/> |
| `film-storage*`, `still-storage` | Workers with Safety Helmets in Warehouse | Низам  DRedd | <https://www.pexels.com/video/workers-with-safety-helmets-in-warehouse-10817415/> |
| `film-loading*`, `strip-loading*`, `still-loading` | A Person Operating a Fork Lifter | Kelly | <https://www.pexels.com/video/a-person-operating-a-fork-lifter-6079419/> |
| `film-road*`, `still-truck` | Truck on Road on Plains | Jaco | <https://www.pexels.com/video/truck-on-road-on-plains-14554258/> |
| `film-fuel*`, `station-fuel` | A Person Refilling Gas on a Car | Shoot With Riyas | <https://www.pexels.com/video/a-person-refilling-gas-on-a-car-9109484/> |
| `film-hotel*`, `card-hotel`, `still-lobby` | Bellboy Walking Behind Two Women | cottonbro studio | <https://www.pexels.com/video/bellboy-walking-behind-two-women-6474637/> |
| `card-food`, `strip-orchard*` | Ripe Oranges on the Tree | hasan kurt | <https://www.pexels.com/video/ripe-oranges-on-the-tree-12177475/> |
| `strip-sorting*` | Workers Sorting Tomatoes | Amar  Preciado | <https://www.pexels.com/video/workers-sorting-tomatoes-8633312/> |
| `hotel-arrive*` (cut from `scene-hospitality.mp4`) | Elegant Chandelier in Luxurious Hotel Lobby | Caleb Oquendo | <https://www.pexels.com/video/elegant-chandelier-in-luxurious-hotel-lobby-34555902/> |
| `card-fuel`, `station-arrive`, `station-wide*`, `still-station` | Gas Station | Konsta Nurkkala | <https://www.pexels.com/video/gas-station-14603999/> |
| `station-shop` | Filling A Cup From An Instant Coffee Making Machine Dispenser | cottonbro studio | <https://www.pexels.com/video/filling-a-cup-from-an-instant-coffee-making-machine-dispenser-3201877/> |
| `station-care` | Person Checking Tire Pressure | Anastasia  Shuraeva | <https://www.pexels.com/video/person-checking-tire-pressure-8470711/> |

The files must be limited range, BT.709, or Chrome can stop with a decode error.

---

## Older videos (no longer used)

Each film ships as `*.mp4` (1080p H.264), `*-720.mp4` (720p H.264),
`*.webm` (VP9) and `*-poster.jpg` — all derived from the same source clip.

### `hero.mp4` / `hero.webm` / `hero-720.mp4` / `hero-poster.jpg`

| | |
| --- | --- |
| Title | Aerial View of City Skyline at Twilight |
| Author | Cristian Manieri ([@cristian-manieri-3039599](https://www.pexels.com/@cristian-manieri-3039599/)) |
| Source page | https://www.pexels.com/video/aerial-view-of-city-skyline-at-twilight-34566842/ |
| Original file | https://videos.pexels.com/video-files/34566842/14645726_1920_1080_60fps.mp4 |
| Licence | Pexels License |

### `scene-food.mp4` / `scene-food.webm` / `scene-food-720.mp4` / `scene-food-poster.jpg`

| | |
| --- | --- |
| Title | Aerial View of Large Food Processing Facility |
| Author | Jonathan David ([@jonathan-david-1312107](https://www.pexels.com/@jonathan-david-1312107/)) |
| Source page | https://www.pexels.com/video/aerial-view-of-large-food-processing-facility-32611142/ |
| Original file | https://videos.pexels.com/video-files/32611142/13906881_1920_1080_30fps.mp4 |
| Licence | Pexels License |

### `scene-hospitality.mp4` / `scene-hospitality.webm` / `scene-hospitality-720.mp4` / `scene-hospitality-poster.jpg`

| | |
| --- | --- |
| Title | Elegant Chandelier in Luxurious Hotel Lobby |
| Author | Caleb Oquendo ([@caleboquendo](https://www.pexels.com/@caleboquendo/)) |
| Source page | https://www.pexels.com/video/elegant-chandelier-in-luxurious-hotel-lobby-34555902/ |
| Original file | https://videos.pexels.com/video-files/34555902/14641676_1366_720_24fps.mp4 |
| Licence | Pexels License |

### `scene-fuel.mp4` / `scene-fuel.webm` / `scene-fuel-720.mp4` / `scene-fuel-poster.jpg`

| | |
| --- | --- |
| Title | A gas station with a car parked in front of it |
| Author | Allen Boguslavsky ([@allen-boguslavsky-1344061](https://www.pexels.com/@allen-boguslavsky-1344061/)) |
| Source page | https://www.pexels.com/video/a-gas-station-with-a-car-parked-in-front-of-it-28501094/ |
| Original file | https://videos.pexels.com/video-files/28501094/12400968_1920_1080_60fps.mp4 |
| Licence | Pexels License |

---

## Gallery stills (`gallery/*.jpg`)

Each still is a single frame extracted from one of the source clips below
(frame timestamps noted where determinable; sources confirmed by pixel-level
PSNR matching against the downloaded originals).

### `gallery/food-1.jpg` — produce packing

| | |
| --- | --- |
| Title | Fresh Green Bananas Packed for Distribution |
| Author | Suarez Media ([@suarezmedia](https://www.pexels.com/@suarezmedia/)) |
| Source page | https://www.pexels.com/video/fresh-green-bananas-packed-for-distribution-40951870/ |
| Original file | https://videos.pexels.com/video-files/40951870/17513445_1920_1080_60fps.mp4 |
| Frame | ≈ 7.0 s |
| Licence | Pexels License |

### `gallery/food-2.jpg` — warehouse sorting

| | |
| --- | --- |
| Title | Efficient Package Sorting in Modern Warehouse |
| Author | Kiwi and Camera ([@kiwi-and-camera-2158354883](https://www.pexels.com/@kiwi-and-camera-2158354883/)) |
| Source page | https://www.pexels.com/video/efficient-package-sorting-in-modern-warehouse-39052996/ |
| Original file | https://videos.pexels.com/video-files/39052996/16618101_1920_1080_25fps.mp4 |
| Frame | ≈ 5.5 s |
| Licence | Pexels License |

### `gallery/food-3.jpg` — aerial logistics yard

| | |
| --- | --- |
| Title | Aerial View of Large Food Processing Facility |
| Author | Jonathan David ([@jonathan-david-1312107](https://www.pexels.com/@jonathan-david-1312107/)) |
| Source page | https://www.pexels.com/video/aerial-view-of-large-food-processing-facility-32611142/ |
| Original file | https://videos.pexels.com/video-files/32611142/13906881_1920_1080_30fps.mp4 |
| Frame | ≈ 5.0 s (same clip as `scene-food`) |
| Licence | Pexels License |

### `gallery/hospitality-1.jpg` — bright hotel lobby

| | |
| --- | --- |
| Title | Luxurious Hotel Lobby in Chongzuo, China |
| Author | LayG Traveller ([@layg-traveller-593127578](https://www.pexels.com/@layg-traveller-593127578/)) |
| Source page | https://www.pexels.com/video/luxurious-hotel-lobby-in-chongzuo-china-39693412/ |
| Original file | https://videos.pexels.com/video-files/39693412/16930194_1920_1080_50fps.mp4 |
| Frame | ≈ 2.0 s |
| Licence | Pexels License |

### `gallery/hospitality-2.jpg` — hotel corridor

| | |
| --- | --- |
| Title | Elegant Hotel Corridor Interior View |
| Author | Dominik Žátka ([@dominik-zitka-911305321](https://www.pexels.com/@dominik-zitka-911305321/)) |
| Source page | https://www.pexels.com/video/elegant-hotel-corridor-interior-view-31751335/ |
| Original file | https://videos.pexels.com/video-files/31751335/13528197_1920_1080_25fps.mp4 |
| Frame | ≈ 8.5 s |
| Licence | Pexels License |

### `gallery/hospitality-3.jpg` — lobby / reception

| | |
| --- | --- |
| Title | Elegant Chandelier in Luxurious Hotel Lobby |
| Author | Caleb Oquendo ([@caleboquendo](https://www.pexels.com/@caleboquendo/)) |
| Source page | https://www.pexels.com/video/elegant-chandelier-in-luxurious-hotel-lobby-34555902/ |
| Original file | https://videos.pexels.com/video-files/34555902/14641676_1366_720_24fps.mp4 |
| Frame | The last frame of `footage/hotel-arrive.mp4`. The clip ends before a bar comes into view, and the name of another venue is blurred. |
| Licence | Pexels License |

### `gallery/hospitality-4.jpg` — hotel lounge

| | |
| --- | --- |
| Title | Luxurious Hotel Lobby in Chongzuo, China |
| Author | LayG Traveller ([@layg-traveller-593127578](https://www.pexels.com/@layg-traveller-593127578/)) |
| Source page | https://www.pexels.com/video/luxurious-hotel-lobby-in-chongzuo-china-39693412/ |
| Original file | https://videos.pexels.com/video-files/39693412/16930194_1920_1080_50fps.mp4 |
| Frame | ≈ 6.5 s |
| Licence | Pexels License |

### `gallery/room-1.jpg` — deluxe king room

| | |
| --- | --- |
| Title | Luxurious Modern Bedroom with Natural Light |
| Author | Alef Morais ([@alef-morais-336305364](https://www.pexels.com/@alef-morais-336305364/)) |
| Source page | https://www.pexels.com/video/luxurious-modern-bedroom-with-natural-light-39024331/ |
| Original file | https://videos.pexels.com/video-files/39024331/16605507_1920_1080_30fps.mp4 |
| Frame | ≈ 4.5 s |
| Licence | Pexels License |

### `gallery/room-2.jpg` — double deluxe (wide)

| | |
| --- | --- |
| Title | Bedroom in Hotel |
| Author | utopia 36 ([@utopia36](https://www.pexels.com/@utopia36/)) |
| Source page | https://www.pexels.com/video/bedroom-in-hotel-12188719/ |
| Original file | https://videos.pexels.com/video-files/12188719/12188719-hd_1920_1080_25fps.mp4 |
| Frame | ≈ 5.0 s |
| Licence | Pexels License |

### `gallery/room-3.jpg` — executive suite

| | |
| --- | --- |
| Title | Showcase of Hotel Room |
| Author | Alex Kad ([@alex-kad-196942](https://www.pexels.com/@alex-kad-196942/)) |
| Source page | https://www.pexels.com/video/showcase-of-hotel-room-11050698/ |
| Original file | https://videos.pexels.com/video-files/11050698/11050698-hd_1920_1080_60fps.mp4 |
| Frame | ≈ 5.5 s |
| Licence | Pexels License |

---

## Pipeline notes

- Sources were downloaded at HD resolution from the Pexels CDN, screened for
  competitor branding (clips showing readable fuel-brand or price signage were
  rejected), then re-encoded with ffmpeg:
  - seamless loop (1.5 s tail-to-head crossfade), no audio track,
  - H.264 CRF 21 @1080p, CRF 23 @720p, VP9 CRF 34 for WebM, `+faststart`,
  - poster extracted from the loop master at t = 0.4 s.
- Gallery stills are single frames extracted from the same licensed clips;
  provenance verified by PSNR frame-matching against the originals.
- Raw master files (`*-loop.mp4`) and downloads are intentionally **not**
  committed — only the optimised web deliverables listed above.
- All media in this folder is tracked by Git LFS (see `.gitattributes`).
