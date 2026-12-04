# PermitHost: product plan

The working plan, with the keyword research and the first entries, is kept in
the PermitHost plan document. This is the short version for the repo.

## What it is

PermitHost answers two questions: can I fly my drone here, and do I need a
permit to shoot here? Search a location in Australia, New Zealand or
Antarctica and get the drone rules first, then the photo rules, the land
manager and a link to the official source.

Drones lead because that is what people search for. Keyword research across 77
candidate locations found drone searches carried almost all the demand, and
"photography permit" searches barely registered.

## Who it's for

- Hobbyists and drone pilots bring the search traffic.
- Workshop and tour leaders are the paying audience for the commercial permit
  detail, and reach it through EventHost and Shutter Host rather than Google.

## Launch scope

24 locations where people actually search, plus three drone rules hubs.

- Australia (15): Bondi Beach, Centennial Park, Uluru, Sydney Opera House, Blue
  Mountains, Bruny Island, Cradle Mountain, Great Barrier Reef, Jervis Bay,
  Kangaroo Island, Kings Park, Phillip Island, Rottnest Island, Royal National
  Park, Whitehaven Beach
- New Zealand (8): Queenstown, Lake Tekapo, Abel Tasman, Cathedral Cove,
  Milford Sound, Piha, Roys Peak, Tongariro Alpine Crossing
- Antarctica (1): one general page
- Hubs (3): drone rules in Australian national parks, in New Zealand, and in
  Antarctica

23 of the 24 are researched and in `data/locations/`. Piha waits on Auckland
Council's site, which refuses all requests (HTTP 406), even from a browser in
Auckland.

## Free, as an SEO helper for Shutter Host

Decided 29 Nov 2026: all permit content is free, fees and lead times included.
Search volumes are small, so a paid tier would earn little, and the full answer
is what ranks and earns links. PermitHost brings photographers and workshop
leaders to Shutter Host. Saved locations and rule change alerts will need a
free Shutter Host account, so the tool also brings in sign-ups.

## Hosting

permits.shutterhost.com.au, served by Railway. Account features use the Hub's sign-in, enforced on the server.

## Keeping it accurate

- Every source is rechecked monthly. Pages that allow it are checked by a
  script that flags changes; pages behind bot checks are checked by hand.
- Flagged entries are reviewed by a person before the next check.
- Entries not verified in 6 months show a "may be out of date" note.
- A short disclaimer on every page: this is a guide, the land manager's word is
  final.

## Build steps

1. Plan and name agreed.
2. Keyword research: done.
3. Data schema and validator: done (this repo).
4. First 10 entries: done.
5. Static site on its own subdomain: started. Location pages and the home page
   build from the data with FAQ and breadcrumb schema, a sitemap and
   robots.txt. Maps with park boundaries from official data: done for 129
   places. State and region pages (each with two or more places, e.g.
   /australia/victoria/): done. Still to come: land manager pages. Search by
   place, other name, state or land manager: done, run on the server. Deployed
   on Railway.
6. The remaining 14 locations: 13 done, Piha waiting. Drone hubs: done for
   Australia (/australia/) and New Zealand (/new-zealand/), built from the
   data; Antarctica's location page serves as its hub. Then launch the free site.
7. After launch, more of the candidate list (no measurable search volume, but
   well known photo spots). Done: Wineglass Bay, Kosciuszko, Sydney Harbour
   National Park, Kakadu, the Grampians, Wilsons Promontory, Aoraki / Mount
   Cook, Franz Josef Glacier, Doubtful Sound, Punakaiki, the Twelve Apostles,
   the Bay of Fires, Ikara-Flinders Ranges, Mornington Peninsula, the Dandenong
   Ranges, Barrenjoey and Cape Byron lighthouses, the Pinnacles, Karijini,
   Kalbarri, Lake Matheson, Hokitika Gorge, Nugget Point, Rangitoto Island, the
   Royal Botanic Garden Sydney, Royal Botanic Gardens Melbourne, Macquarie
   Island, the Auckland Islands, Campbell Island, Mauao, Waitomo Caves and
   Busselton Jetty, then Noosa, K'gari, Litchfield, Kings Canyon, Nitmiluk,
   Namadgi, Kiama Blowhole, Brighton Bathing Boxes, Port Willunga, Moeraki
   Boulders, That Wanaka Tree, Lake Pukaki, Te Waikoropupu Springs, Lake
   Marian, Tane Mahuta, the Warrumbungles, Mungo, Dorrigo, Kati Thanda-Lake
   Eyre, Tower Hill, Walpole-Nornalup, Nelson Lakes, the Kepler Track, Cape
   Foulwind, Southwest National Park, Hastings Caves, Narawntapu, the Alpine
   National Park, Werribee Gorge, Organ Pipes, the Stirling Range,
   Torndirrup, Porongurup, the Coorong, Deep Creek, Mount Remarkable, Barrington
   Tops, Mount Kaputar, Curio Bay, Kahurangi, Mount William, Arthur-Pieman, Ben
   Lomond, Murray-Sunset, Hattah-Kulkyne, Little Desert, Kanangra-Boyd,
   Wollumbin, Rakiura, Ship Creek, Goat Island, the Walls of Jerusalem,
   Franklin-Gordon Wild Rivers and Rocky Cape, among others. Held: Jenolan Caves, whose show caves
   and Grand Arch are run by the Jenolan Caves Reserve Trust, not NPWS, and
   Whanganui National Park, which needs a Manawatu-Whanganui jurisdiction first. Pages that block
   automated reading (Queensland and NT parks, the Great Ocean Road authority,
   several councils) were pasted by hand. Not reachable from the build
   environment: Lake Burley Griffin (National Capital Authority) and kunanyi /
   Mount Wellington (Wellington Park Trust).
8. Recheck script and changelog.
9. Free account features: saved locations and rule change alerts through the
   Hub (one email per change, from a daily check of alerts.json), then links
   into EventHost.
