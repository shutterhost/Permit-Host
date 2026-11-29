// The site's own photos (src/site/photos/, resized to 800 and 1600 px wide
// with all camera and location metadata stripped). Copied to dist/photos/.

import { esc } from "./html.ts";

export interface Photo {
  /** File stem in src/site/photos/: <file>-800.jpg and <file>-1600.jpg. */
  file: string;
  alt: string;
  /** Size of the 1600 version, so the browser keeps the space while loading. */
  width: number;
  height: number;
  /** CSS object-position for the crop. */
  focus?: string;
}

const tekapoChurch: Photo = {
  file: "tekapo-church",
  alt: "The Church of the Good Shepherd at Lake Tekapo, with snow on the mountains behind and a Drones are not permitted sign by the path",
  width: 1600,
  height: 1066,
  focus: "50% 45%",
};

const antarcticaShip: Photo = {
  file: "antarctica-ship",
  alt: "A zodiac lowered by crane from an expedition ship's snowy deck, with a large iceberg behind, Antarctica",
  width: 1600,
  height: 1066,
  focus: "45% 68%",
};

const tasmanLake: Photo = {
  file: "tasman-lake",
  alt: "Icebergs in the milky water of Tasman Lake under low cloud, Aoraki / Mount Cook National Park",
  width: 1600,
  height: 1066,
  focus: "50% 60%",
};

const hookerValley: Photo = {
  file: "hooker-valley",
  alt: "A glacial river running through the valley below snow covered peaks in Aoraki / Mount Cook National Park",
  width: 1600,
  height: 1066,
  focus: "50% 50%",
};

const sydneyOperaHouse: Photo = {
  file: "sydney-opera-house",
  alt: "The Sydney Opera House across Circular Quay under grey cloud, seen from stone stairs in The Rocks",
  width: 1600,
  height: 1066,
  focus: "55% 42%",
};

const twelveApostles: Photo = {
  file: "twelve-apostles",
  alt: "The Twelve Apostles limestone stacks in late afternoon light, with surf and the beach below the cliffs, Port Campbell National Park",
  width: 1600,
  height: 1066,
  focus: "50% 55%",
};

const wanakaTree: Photo = {
  file: "wanaka-tree",
  alt: "That Wanaka Tree standing in still water at dawn, with snow covered mountains lit pink behind, Lake Wanaka",
  width: 1600,
  height: 900,
  focus: "40% 55%",
};

/** Every photo on the site is the owner's own. */
export const CREDIT = { name: "Craig Turnbull", url: "https://ctphotography.com.au/" };

/** The credit line shown with each photo. */
export function credit(): string {
  return `Photo: <a href="${CREDIT.url}">${esc(CREDIT.name)}</a>`;
}

export const HOME_PHOTO = tekapoChurch;

/** Header photos for location pages, by location id. */
export const LOCATION_PHOTOS: Record<string, Photo> = {
  "lake-tekapo": tekapoChurch,
  antarctica: antarcticaShip,
  "sydney-opera-house": sydneyOperaHouse,
  "aoraki-mount-cook": hookerValley,
  "twelve-apostles": twelveApostles,
  "wanaka-tree": wanakaTree,
};

/** State and region pages: a header photo, by jurisdiction id. */
export const REGION_PHOTOS: Record<string, Photo> = {
  "au-vic": twelveApostles,
  "nz-otago": wanakaTree,
};

/** Country hubs: a header photo and an optional second photo further down. */
export const HUB_PHOTOS: Record<string, { cover: Photo; extra?: Photo }> = {
  au: { cover: sydneyOperaHouse },
  nz: { cover: tasmanLake, extra: hookerValley },
};

export function img(photo: Photo, root: string, opts: { eager?: boolean; className?: string } = {}): string {
  const src = (w: number) => `${root}photos/${photo.file}-${w}.jpg`;
  return `<img class="${opts.className ?? "photo"}${photo.focus ? ` ph-${photo.file}` : ""}" src="${src(1600)}" srcset="${src(800)} 800w, ${src(1600)} 1600w" sizes="(max-width: 900px) 100vw, 1180px" width="${photo.width}" height="${photo.height}" alt="${esc(photo.alt)}" ${opts.eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}

/** A drone with a question mark: the "can you fly here?" mark on the cover. */
export const DRONE_QUESTION = `<svg class="drone-q" viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><circle cx="14" cy="14" r="8"/><circle cx="50" cy="14" r="8"/><circle cx="14" cy="50" r="8"/><circle cx="50" cy="50" r="8"/><path d="M20 20 27 27M44 20 37 27M20 44 27 37M44 44 37 37"/><rect x="25" y="25" width="14" height="14" rx="4"/></g><circle cx="50" cy="50" r="13" fill="var(--amber)"/><text x="50" y="56" text-anchor="middle" font-size="18" font-weight="800" font-family="Sora, Inter, sans-serif" fill="#1a1300">?</text></svg>`;

/**
 * Each photo's crop as a stylesheet rule. The site's CSP blocks inline
 * style attributes, so the build appends these to styles.css instead.
 */
export function photoCss(): string {
  const all = new Map<string, Photo>();
  for (const p of [HOME_PHOTO, ...Object.values(LOCATION_PHOTOS), ...Object.values(REGION_PHOTOS), ...Object.values(HUB_PHOTOS).flatMap((h) => [h.cover, h.extra])]) {
    if (p?.focus) all.set(p.file, p);
  }
  return [...all.values()].map((p) => `.ph-${p.file}{object-position:${p.focus}}`).join("\n");
}
