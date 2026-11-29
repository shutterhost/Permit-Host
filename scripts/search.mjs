// Search for PermitHost, run by the server (scripts/serve.mjs) on each
// /search/?q= request. Plain JavaScript with no dependencies, so the server
// stays dependency free. The build writes the index (dist/search-index.json)
// and the results page template (dist/search/index.html); this matches a
// query against the index and fills the template. Every value that reaches
// the page goes through esc().

/** Words that say nothing about the place: "can I fly a drone at Bondi". */
const STOP = new Set(
  "a an and are at can do does drone drones fly flying for i in is it me my need of on or permit permits photo photography photos rule rules the to we what where you".split(
    " ",
  ),
);

/** The longest query the server reads; anything after is ignored. */
export const MAX_QUERY = 100;

/** The most results one page shows. */
export const MAX_RESULTS = 30;

export function esc(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Lower case words without accents or apostrophes: "K'gari" to ["kgari"]. */
export function words(text) {
  return String(text)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['‘’`]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/** The words of a query worth matching on. */
export function queryWords(q) {
  return words(String(q).slice(0, MAX_QUERY)).filter((w) => !STOP.has(w));
}

/**
 * Prepares the built index for matching. Each entry: name, path, place
 * (region and country), manager, pill { label, cls }, and terms (other
 * names it's searched by).
 */
export function prepare(index) {
  return index.map((e) => ({
    ...e,
    nameWords: words(e.name),
    termWords: words(e.terms.join(" ")),
    placeWords: words(`${e.place} ${e.manager}`),
  }));
}

/** How well one query word matches a list of words: whole word 2, start 1. */
function hit(word, list) {
  let best = 0;
  for (const w of list) {
    if (w === word) return 2;
    if (w.startsWith(word)) best = 1;
  }
  return best;
}

/**
 * Entries matching every query word, best first. A word can match the name,
 * another name the place is searched by, or its state, region, country or
 * land manager, with name matches ranked highest.
 */
export function search(prepared, q) {
  const qw = queryWords(q);
  if (!qw.length) return [];
  const results = [];
  for (const e of prepared) {
    let score = 0;
    let all = true;
    for (const w of qw) {
      const s = Math.max(hit(w, e.nameWords) * 3, hit(w, e.termWords) * 2, hit(w, e.placeWords));
      if (!s) {
        all = false;
        break;
      }
      score += s;
    }
    if (all) results.push({ e, score: score + (e.kind === "hub" ? 0.5 : 0) });
  }
  return results
    .sort((a, b) => b.score - a.score || a.e.name.localeCompare(b.e.name))
    .slice(0, MAX_RESULTS)
    .map((r) => r.e);
}

/** The results section of the page, for a query (already trimmed). */
export function renderResults(prepared, q, root = "../") {
  if (!q) return `<p class="checked">Type a park, beach, landmark, town, state or land manager.</p>`;
  if (!queryWords(q).length) {
    return `<p class="checked">Add the name of a place, a state or a land manager to search for.</p>`;
  }
  const found = search(prepared, q);
  if (!found.length) {
    return `<p class="checked">No places match &ldquo;${esc(q)}&rdquo; yet. PermitHost is adding places all the time: try a nearby park or the state, or browse <a href="${root}">every place</a>.</p>`;
  }
  const items = found
    .map(
      (e) =>
        `<a class="spot" href="${root}${esc(e.path)}"><strong>${esc(e.name)}</strong>${
          e.pill ? `<span class="pill ${esc(e.pill.cls)}">${esc(e.pill.label)}</span>` : ""
        }<small>${esc(e.place)}${e.manager ? `. ${esc(e.manager)}` : ""}</small></a>`,
    )
    .join("");
  return `<p class="checked">${found.length} ${found.length === 1 ? "place matches" : "places match"} &ldquo;${esc(q)}&rdquo;.</p><div class="list">${items}</div>`;
}

/** Fills the template's query box and results. */
export function renderSearchPage(template, prepared, q) {
  const query = String(q ?? "").slice(0, MAX_QUERY).trim();
  return template
    .replace("__SEARCH_QUERY__", esc(query))
    .replace("__SEARCH_TITLE__", query ? `${esc(query)}: search` : "Search")
    .replace("__SEARCH_RESULTS__", renderResults(prepared, query));
}
