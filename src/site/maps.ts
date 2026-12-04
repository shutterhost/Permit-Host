// Park boundary maps: a simple outline drawn from official boundary data, with
// the attribution the data's licence asks for. No map tiles, no scripts, no
// third party at view time: the outline is plain SVG in the page.
//
// Places without an official boundary (a beach, a building, a town) get no
// map rather than a guessed one.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { esc, niceDate } from "./html.ts";

export type MapSourceKey = "capad-terrestrial" | "capad-marine" | "doc-pcl" | "doc-marine-reserves";

/** The official datasets, with their licence and the attribution they ask for. */
export const DATASETS: Record<MapSourceKey, { endpoint: string; attribution: (fetched: string) => string }> = {
  "capad-terrestrial": {
    endpoint: "https://gis.environment.gov.au/gispubmap/rest/services/ogc_services/CAPAD/FeatureServer/0/query",
    attribution: () =>
      "Boundary: Collaborative Australian Protected Areas Database (CAPAD) 2024, Commonwealth of Australia 2025, from the Australian Government Department of Climate Change, Energy, the Environment and Water, under CC BY. Current as at 30 June 2024.",
  },
  "capad-marine": {
    endpoint: "https://gis.environment.gov.au/gispubmap/rest/services/ogc_services/CAPAD/FeatureServer/1/query",
    attribution: () =>
      "Boundary: Collaborative Australian Protected Areas Database (CAPAD) 2024, Commonwealth of Australia 2025, from the Australian Government Department of Climate Change, Energy, the Environment and Water, under CC BY. Current as at 30 June 2024.",
  },
  "doc-pcl": {
    endpoint: "https://services1.arcgis.com/3JjYDyG3oajxU6HO/arcgis/rest/services/DOC_Public_Conservation_Land_FHV/FeatureServer/0/query",
    attribution: (fetched) =>
      `Boundary: Crown Copyright: Department of Conservation Te Papa Atawhai ${fetched.slice(0, 4)}, under CC BY 4.0. Acquired ${niceDate(fetched)} and may now be out of date.`,
  },
  "doc-marine-reserves": {
    endpoint: "https://services1.arcgis.com/3JjYDyG3oajxU6HO/arcgis/rest/services/DOC_Marine_Reserves_FHV/FeatureServer/0/query",
    attribution: (fetched) =>
      `Boundary: Crown Copyright: Department of Conservation Te Papa Atawhai ${fetched.slice(0, 4)}, under CC BY 4.0. Acquired ${niceDate(fetched)} and may now be out of date.`,
  },
};

/** Which official feature each location's map is drawn from. */
export const MAP_SOURCES: Record<string, { source: MapSourceKey; feature: string; query: string }> = {
  "blue-mountains": { source: "capad-terrestrial", feature: "Blue Mountains National Park", query: "PA_ID='NSW_N0004'" },
  "royal-national-park": { source: "capad-terrestrial", feature: "Royal National Park", query: "PA_ID='NSW_N0030'" },
  "jervis-bay": { source: "capad-terrestrial", feature: "Booderee National Park", query: "PA_ID='CWTH_03'" },
  uluru: { source: "capad-terrestrial", feature: "Uluru-Kata Tjuta National Park", query: "PA_ID='CWTH_12'" },
  "cradle-mountain": { source: "capad-terrestrial", feature: "Cradle Mountain-Lake St Clair National Park", query: "PA_ID='TAS_50238'" },
  "bruny-island": { source: "capad-terrestrial", feature: "South Bruny National Park", query: "PA_ID='TAS_50251'" },
  "kangaroo-island": { source: "capad-terrestrial", feature: "Flinders Chase National Park", query: "PA_ID='SA_0225'" },
  "whitehaven-beach": { source: "capad-terrestrial", feature: "Whitsunday Islands National Park", query: "PA_ID='QLD_0058WHS001'" },
  kosciuszko: { source: "capad-terrestrial", feature: "Kosciuszko National Park", query: "PA_ID='NSW_N0018'" },
  "sydney-harbour-national-park": { source: "capad-terrestrial", feature: "Sydney Harbour National Park", query: "PA_ID='NSW_N0039'" },
  "twelve-apostles": { source: "capad-terrestrial", feature: "Port Campbell National Park", query: "PA_ID='VIC_3307'" },
  "mornington-peninsula": { source: "capad-terrestrial", feature: "Mornington Peninsula National Park", query: "PA_ID='VIC_3290'" },
  "dandenong-ranges": { source: "capad-terrestrial", feature: "Dandenong Ranges National Park", query: "PA_ID='VIC_3291'" },
  "barrenjoey-lighthouse": { source: "capad-terrestrial", feature: "Ku-ring-gai Chase National Park", query: "PA_ID='NSW_N0019'" },
  "cape-byron-lighthouse": { source: "capad-terrestrial", feature: "Walgun Cape Byron State Conservation Area", query: "PA_ID='NSW_N0634'" },
  pinnacles: { source: "capad-terrestrial", feature: "Nambung National Park", query: "PA_ID='WA_24522'" },
  karijini: { source: "capad-terrestrial", feature: "Karijini National Park", query: "PA_ID='WA_30082'" },
  kalbarri: { source: "capad-terrestrial", feature: "Kalbarri National Park", query: "PA_ID='WA_27004'" },
  "bay-of-fires": { source: "capad-terrestrial", feature: "Bay of Fires Conservation Area and Mount William National Park", query: "PA_ID IN ('TAS_50015','TAS_50247')" },
  "flinders-ranges": { source: "capad-terrestrial", feature: "Ikara-Flinders Ranges National Park", query: "PA_ID='SA_0012'" },
  "noosa-national-park": { source: "capad-terrestrial", feature: "Noosa National Park", query: "PA_ID='QLD_0106NSA001'" },
  kgari: { source: "capad-terrestrial", feature: "Great Sandy National Park, K'gari section (mainland Cooloola section left off)", query: "PA_ID='QLD_0182GSY001'" },
  litchfield: { source: "capad-terrestrial", feature: "Litchfield National Park", query: "PA_ID='NT_PA85'" },
  "kings-canyon": { source: "capad-terrestrial", feature: "Watarrka National Park", query: "PA_ID='NT_PA96'" },
  "nitmiluk": { source: "capad-terrestrial", feature: "Nitmiluk National Park", query: "PA_ID='NT_PA88'" },
  "west-macdonnell": { source: "capad-terrestrial", feature: "Tjoritja / West MacDonnell National Park", query: "PA_ID='NT_PA97'" },
  "karlu-karlu": { source: "capad-terrestrial", feature: "Karlu Karlu / Devils Marbles Conservation Reserve", query: "PA_ID='NT_PA36'" },
  "palm-valley": { source: "capad-terrestrial", feature: "Finke Gorge National Park", query: "PA_ID='NT_PA59'" },
  namadgi: { source: "capad-terrestrial", feature: "Namadgi National Park", query: "PA_ID='ACT_39'" },
  bouddi: { source: "capad-terrestrial", feature: "Bouddi National Park", query: "PA_ID='NSW_N0005'" },
  murramarang: { source: "capad-terrestrial", feature: "Murramarang National Park", query: "PA_ID='NSW_N0025'" },
  "mount-buffalo": { source: "capad-terrestrial", feature: "Mount Buffalo National Park", query: "PA_ID='VIC_3303'" },
  "point-nepean": { source: "capad-terrestrial", feature: "Point Nepean National Park", query: "PA_ID='VIC_4711'" },
  "lucky-bay": { source: "capad-terrestrial", feature: "Cape Le Grand National Park", query: "PA_ID='WA_22795'" },
  "mount-field": { source: "capad-terrestrial", feature: "Mount Field National Park", query: "PA_ID='TAS_50246'" },
  "tasman-national-park": { source: "capad-terrestrial", feature: "Tasman National Park", query: "PA_ID='TAS_50254'" },
  "rainbow-valley": { source: "capad-terrestrial", feature: "Rainbow Valley Conservation Reserve", query: "PA_ID='NT_PA61'" },
  "great-otway": { source: "capad-terrestrial", feature: "Great Otway National Park (managed partly by Parks Victoria, partly by the Great Ocean Road Coast and Parks Authority)", query: "PA_ID='VIC_4710'" },
  "west-head": { source: "capad-terrestrial", feature: "Ku-ring-gai Chase National Park", query: "PA_ID='NSW_N0019'" },
  "francois-peron": { source: "capad-terrestrial", feature: "Francois Peron National Park", query: "PA_ID='WA_42471'" },
  "hamelin-pool": { source: "capad-marine", feature: "Hamelin Pool Marine Nature Reserve", query: "PA_ID='253'" },
  beowa: { source: "capad-terrestrial", feature: "Beowa National Park", query: "PA_ID='NSW_N0003'" },
  "leeuwin-naturaliste": { source: "capad-terrestrial", feature: "Leeuwin-Naturaliste National Park", query: "PA_ID='WA_08428'" },
  "maria-island": { source: "capad-terrestrial", feature: "Maria Island National Park", query: "PA_ID='TAS_50244'" },
  "innes-national-park": { source: "capad-terrestrial", feature: "Dhilba Guuranda-Innes National Park", query: "PA_ID='SA_0224'" },
  "cathedral-range": { source: "capad-terrestrial", feature: "Cathedral Range State Park", query: "PA_ID='VIC_3332'" },
  "booti-booti": { source: "capad-terrestrial", feature: "Booti Booti National Park", query: "PA_ID='NSW_N0081'" },
  lesueur: { source: "capad-terrestrial", feature: "Lesueur National Park", query: "PA_ID='WA_42032'" },
  purnululu: { source: "capad-terrestrial", feature: "Purnululu National Park", query: "PA_ID='WA_39897'" },
  "cape-range": { source: "capad-terrestrial", feature: "Cape Range National Park", query: "PA_ID IN ('WA_27288','WA_53770')" },
  "liffey-falls": { source: "capad-terrestrial", feature: "Liffey Falls State Reserve", query: "PA_ID='TAS_50444'" },
  "kamay-botany-bay": { source: "capad-terrestrial", feature: "Kamay Botany Bay National Park", query: "PA_ID='NSW_N0066'" },
  "myall-lakes": { source: "capad-terrestrial", feature: "Myall Lakes National Park", query: "PA_ID='NSW_N0026'" },
  croajingolong: { source: "capad-terrestrial", feature: "Croajingolong National Park", query: "PA_ID='VIC_3311'" },
  grampians: { source: "capad-terrestrial", feature: "Grampians National Park", query: "PA_ID='VIC_3316'" },
  "wilsons-promontory": { source: "capad-terrestrial", feature: "Wilsons Promontory National Park", query: "PA_ID='VIC_3308'" },
  kakadu: { source: "capad-terrestrial", feature: "Kakadu National Park", query: "PA_ID='CWTH_06'" },
  "wineglass-bay": { source: "capad-terrestrial", feature: "Freycinet National Park", query: "PA_ID='TAS_50241'" },
  "great-barrier-reef": { source: "capad-marine", feature: "Great Barrier Reef Marine Park", query: "AUTHORITY='GBRMPA'" },
  "milford-sound": { source: "doc-pcl", feature: "Fiordland National Park", query: "NaPALIS_ID=2801633" },
  "doubtful-sound": { source: "doc-pcl", feature: "Fiordland National Park", query: "NaPALIS_ID=2801633" },
  "aoraki-mount-cook": { source: "doc-pcl", feature: "Aoraki/Mount Cook National Park", query: "NaPALIS_ID=2805070" },
  "franz-josef-glacier": { source: "doc-pcl", feature: "Westland Tai Poutini National Park", query: "NaPALIS_ID=2805330" },
  punakaiki: { source: "doc-pcl", feature: "Paparoa National Park", query: "NaPALIS_ID=2808379" },
  "lake-matheson": { source: "doc-pcl", feature: "Westland Tai Poutini National Park", query: "NaPALIS_ID=2805330" },
  "hokitika-gorge": { source: "doc-pcl", feature: "Hokitika Gorge Scenic Reserve", query: "NaPALIS_ID=2805735" },
  "nugget-point": { source: "doc-pcl", feature: "Nugget Point reserves (lighthouse reserve, scenic reserve and islands conservation area)", query: "NaPALIS_ID IN (2805396,2805395,2983312)" },
  "rangitoto-island": { source: "doc-pcl", feature: "Rangitoto Island Scenic Reserve", query: "NaPALIS_ID=2798140" },
  "auckland-islands": { source: "doc-pcl", feature: "Auckland Islands Nature Reserve", query: "NaPALIS_ID=2795078" },
  "campbell-island": { source: "doc-pcl", feature: "Campbell Islands Nature Reserve", query: "NaPALIS_ID=2795080" },
  "mount-taranaki": { source: "doc-pcl", feature: "Te Papa-Kura-o-Taranaki (formerly Egmont National Park)", query: "NaPALIS_ID=2792897" },
  "arthurs-pass": { source: "doc-pcl", feature: "Arthur's Pass National Park", query: "NaPALIS_ID=2806320" },
  "mount-aspiring": { source: "doc-pcl", feature: "Mount Aspiring National Park", query: "NaPALIS_ID=2801099" },
  "cape-reinga": { source: "doc-pcl", feature: "Te Paki Recreation Reserve (the lighthouse is in Te Rerenga Wairua Historic Reserve, owned by Ngāti Kuri, not shown)", query: "NaPALIS_ID=2796089" },
  "wharariki-beach": { source: "doc-pcl", feature: "Puponga Farm Park", query: "NaPALIS_ID=2803474" },
  "castle-hill": { source: "doc-pcl", feature: "Kura Tāwhiti (Castle Hill) Scenic Reserve", query: "NaPALIS_ID IN (2808592,2831652)" },
  "moeraki-boulders": { source: "doc-pcl", feature: "Moeraki Boulders/Kaihinaki Scenic Reserve and carpark reserve", query: "NaPALIS_ID IN (2808536,2808537)" },
  "fox-glacier": { source: "doc-pcl", feature: "Westland Tai Poutini National Park", query: "NaPALIS_ID=2805330" },
  "blue-pools": { source: "doc-pcl", feature: "Mount Aspiring National Park", query: "NaPALIS_ID=2801099" },
  "tunnel-beach": { source: "doc-pcl", feature: "Tunnel Beach Recreation Reserve and marginal strip", query: "NaPALIS_ID IN (3599087,2805851)" },
  "kaikoura-peninsula": { source: "doc-pcl", feature: "Kaikōura Peninsula scenic reserves and conservation area", query: "NaPALIS_ID IN (2802444,2803352,2831650,2803410)" },
  "mirror-lakes": { source: "doc-pcl", feature: "Fiordland National Park", query: "NaPALIS_ID=2801633" },
  "key-summit": { source: "doc-pcl", feature: "Fiordland National Park", query: "NaPALIS_ID=2801633" },
  "purakaunui-falls": { source: "doc-pcl", feature: "Purakaunui Falls Scenic Reserve", query: "NaPALIS_ID=2805231" },
  "abel-tasman": { source: "doc-pcl", feature: "Abel Tasman National Park", query: "NaPALIS_ID=2803470" },
  "tongariro-alpine-crossing": { source: "doc-pcl", feature: "Tongariro National Park", query: "NaPALIS_ID=2793719" },
  "roys-peak": { source: "doc-pcl", feature: "The Stack Conservation Area", query: "NaPALIS_ID=2804495" },
  "warrumbungle": { source: "capad-terrestrial", feature: "Warrumbungle National Park", query: "PA_ID='NSW_N0035'" },
  "mungo": { source: "capad-terrestrial", feature: "Mungo National Park", query: "PA_ID='NSW_N0049'" },
  "dorrigo": { source: "capad-terrestrial", feature: "Dorrigo National Park", query: "PA_ID='NSW_N0011'" },
  "te-waikoropupu-springs": { source: "doc-pcl", feature: "Te Waikoropupu Springs Scenic Reserve", query: "NaPALIS_ID=2803480" },
  "lake-marian": { source: "doc-pcl", feature: "Fiordland National Park", query: "NaPALIS_ID=2801633" },
  "tane-mahuta": { source: "doc-pcl", feature: "Waipoua Forest (Pt Northland Conservation Park)", query: "NaPALIS_ID=2796069" },
  "lake-eyre": { source: "capad-terrestrial", feature: "Kati Thanda-Lake Eyre National Park", query: "PA_ID='SA_0227'" },
  "tower-hill": { source: "capad-terrestrial", feature: "Tower Hill Wildlife Reserve", query: "PA_ID='VIC_446'" },
  "walpole-nornalup": { source: "capad-terrestrial", feature: "Walpole-Nornalup National Park", query: "PA_ID='WA_13045'" },
  "alpine-national-park": { source: "capad-terrestrial", feature: "Alpine National Park", query: "PA_ID='VIC_3319'" },
  "werribee-gorge": { source: "capad-terrestrial", feature: "Werribee Gorge State Park", query: "PA_ID='VIC_3352'" },
  "organ-pipes": { source: "capad-terrestrial", feature: "Organ Pipes National Park", query: "PA_ID='VIC_3306'" },
  "nelson-lakes": { source: "doc-pcl", feature: "Nelson Lakes National Park", query: "NaPALIS_ID=2803471" },
  "kepler-track": { source: "doc-pcl", feature: "Fiordland National Park", query: "NaPALIS_ID=2801633" },
  "cape-foulwind": { source: "doc-pcl", feature: "Cape Foulwind Scenic and Recreation Reserves", query: "NaPALIS_ID IN (2808259,2808301)" },
  "southwest-national-park": { source: "capad-terrestrial", feature: "Southwest National Park", query: "PA_ID='TAS_50252'" },
  "hastings-caves": { source: "capad-terrestrial", feature: "Hastings Caves State Reserve", query: "PA_ID='TAS_50435'" },
  "narawntapu": { source: "capad-terrestrial", feature: "Narawntapu National Park", query: "PA_ID='TAS_50248'" },
  "stirling-range": { source: "capad-terrestrial", feature: "Stirling Range National Park", query: "PA_ID='WA_01090'" },
  "torndirrup": { source: "capad-terrestrial", feature: "Torndirrup National Park", query: "PA_ID='WA_05225'" },
  "porongurup": { source: "capad-terrestrial", feature: "Porongurup National Park", query: "PA_ID='WA_18987'" },
  "coorong": { source: "capad-terrestrial", feature: "Coorong National Park", query: "PA_ID='SA_0014'" },
  "deep-creek": { source: "capad-terrestrial", feature: "Deep Creek National Park", query: "PA_ID='SA_0001'" },
  "mount-remarkable": { source: "capad-terrestrial", feature: "Mount Remarkable National Park", query: "PA_ID='SA_0002'" },
  "barrington-tops": { source: "capad-terrestrial", feature: "Barrington Tops National Park", query: "PA_ID='NSW_N0002'" },
  "mount-kaputar": { source: "capad-terrestrial", feature: "Mount Kaputar National Park", query: "PA_ID='NSW_N0038'" },
  "murray-sunset": { source: "capad-terrestrial", feature: "Murray-Sunset National Park", query: "PA_ID='VIC_3320'" },
  "hattah-kulkyne": { source: "capad-terrestrial", feature: "Hattah-Kulkyne National Park", query: "PA_ID='VIC_3296'" },
  "little-desert": { source: "capad-terrestrial", feature: "Little Desert National Park", query: "PA_ID='VIC_3298'" },
  "curio-bay": { source: "doc-pcl", feature: "Curio Bay Scientific Reserve", query: "NaPALIS_ID=2800551" },
  "kahurangi": { source: "doc-pcl", feature: "Kahurangi National Park", query: "NaPALIS_ID=2799319" },
  "mount-william": { source: "capad-terrestrial", feature: "Mount William National Park", query: "PA_ID='TAS_50247'" },
  "arthur-pieman": { source: "capad-terrestrial", feature: "Arthur-Pieman Conservation Area", query: "PA_ID='TAS_50014'" },
  "ben-lomond": { source: "capad-terrestrial", feature: "Ben Lomond National Park", query: "PA_ID='TAS_50237'" },
  "kanangra-boyd": { source: "capad-terrestrial", feature: "Kanangra-Boyd National Park", query: "PA_ID='NSW_N0016'" },
  "wollumbin": { source: "capad-terrestrial", feature: "Wollumbin National Park", query: "PA_ID='NSW_N0183'" },
  "rakiura": { source: "doc-pcl", feature: "Rakiura National Park", query: "NaPALIS_ID=2801496" },
  "goat-island": { source: "doc-marine-reserves", feature: "Cape Rodney-Okakari Point Marine Reserve and its extension", query: "NaPALIS_ID IN (2797331,4703131)" },
  "walls-of-jerusalem": { source: "capad-terrestrial", feature: "Walls of Jerusalem National Park", query: "PA_ID='TAS_50255'" },
  "franklin-gordon": { source: "capad-terrestrial", feature: "Franklin-Gordon Wild Rivers National Park", query: "PA_ID='TAS_50240'" },
  "rocky-cape": { source: "capad-terrestrial", feature: "Rocky Cape National Park", query: "PA_ID='TAS_50249'" },
  "cathedral-cove": { source: "doc-marine-reserves", feature: "Te Whanganui-o-Hei / Cathedral Cove Marine Reserve", query: "NaPALIS_ID IN (2794421,4703132)" },
};

export interface MapFile {
  id: string;
  source: MapSourceKey;
  feature: string;
  /** The where clause used on the dataset's query endpoint. */
  query: string;
  /** Date the boundary was fetched, YYYY-MM-DD. */
  fetched: string;
  /** Outline rings as [longitude, latitude], WGS 84. */
  rings: [number, number][][];
}

export function loadMaps(dir = "data/maps"): Map<string, MapFile> {
  const maps = new Map<string, MapFile>();
  let names: string[] = [];
  try {
    names = readdirSync(dir).filter((n) => n.endsWith(".json"));
  } catch {
    return maps;
  }
  for (const n of names) {
    const m = JSON.parse(readFileSync(join(dir, n), "utf8")) as MapFile;
    maps.set(m.id, m);
  }
  return maps;
}

const W = 640;
const H = 400;
const PAD = 20;

/** A round number of kilometres at most `max` long. */
function niceKm(max: number): number {
  const steps = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
  return [...steps].reverse().find((s) => s <= max) ?? 1;
}

/** The outline as SVG, with a scale bar and the dataset's attribution. */
export function renderMap(map: MapFile): string {
  let minLon = Infinity, maxLon = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const r of map.rings) {
    for (const [lon, lat] of r) {
      if (lon < minLon) minLon = lon;
      if (lon > maxLon) maxLon = lon;
      if (lat < minY) minY = lat;
      if (lat > maxY) maxY = lat;
    }
  }
  const kx = Math.cos(((minY + maxY) / 2) * (Math.PI / 180));
  const minX = minLon * kx;
  const maxX = maxLon * kx;
  const scale = Math.min((W - 2 * PAD) / (maxX - minX || 1e-9), (H - 2 * PAD - 24) / (maxY - minY || 1e-9));
  const ox = (W - (maxX - minX) * scale) / 2;
  const oy = (H - 24 - (maxY - minY) * scale) / 2;
  const X = (lon: number) => (ox + (lon * kx - minX) * scale).toFixed(1);
  const Y = (lat: number) => (oy + (maxY - lat) * scale).toFixed(1);
  const d = map.rings.map((r) => `M${r.map(([lon, lat]) => `${X(lon)} ${Y(lat)}`).join("L")}Z`).join("");

  // Scale bar: one degree of latitude is about 111.32 km.
  const kmPerPx = 111.32 / scale;
  const km = niceKm((W / 4) * kmPerPx);
  const barPx = km / kmPerPx;
  const by = H - 14;

  return `<figure class="map">
<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Outline of ${esc(map.feature)}">
<path d="${d}" fill="var(--amber)" fill-opacity=".18" stroke="var(--amber-ink)" stroke-width="1.5" stroke-linejoin="round" fill-rule="evenodd"/>
<g fill="var(--muted)" font-size="12"><rect x="${PAD}" y="${by - 4}" width="${barPx.toFixed(1)}" height="3" rx="1.5"/><text x="${(PAD + barPx + 8).toFixed(1)}" y="${by}">${km} km</text></g>
</svg>
<figcaption><strong>${esc(map.feature)}</strong>. ${esc(DATASETS[map.source].attribution(map.fetched))}</figcaption>
</figure>`;
}
