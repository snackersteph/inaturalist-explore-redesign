// Records real iNaturalist API responses as fixtures. GET only, no auth, spaced 2 s apart.
// Run once: node scripts/record-fixtures.mjs   (only re-run deliberately; it makes ~11 API calls)
import { writeFile, readFile } from "node:fs/promises";

const OBS_FIELDS =
  "(id:!t,uuid:!t,uri:!t,observed_on:!t,time_observed_at:!t,created_at:!t,quality_grade:!t,geoprivacy:!t,taxon_geoprivacy:!t,obscured:!t,location:!t,mappable:!t,place_guess:!t,positional_accuracy:!t,public_positional_accuracy:!t,license_code:!t,community_taxon_id:!t,identifications_count:!t,comments_count:!t,captive:!t,photos:(id:!t,url:!t,license_code:!t,attribution:!t,original_dimensions:all),sounds:(id:!t,license_code:!t,attribution:!t),taxon:(id:!t,name:!t,rank:!t,rank_level:!t,preferred_common_name:!t,iconic_taxon_name:!t,ancestor_ids:!t),user:(id:!t,login:!t,name:!t,icon_url:!t))";
const TAXON_FIELDS =
  "(count:!t,taxon:(id:!t,name:!t,rank:!t,rank_level:!t,preferred_common_name:!t,iconic_taxon_name:!t,ancestor_ids:!t,default_photo:(square_url:!t,medium_url:!t,attribution:!t,license_code:!t)))";
const USER_FIELDS = "(observation_count:!t,species_count:!t,count:!t,user:(id:!t,login:!t,name:!t,icon_url:!t))";

const A = "https://api.inaturalist.org";
const BASE = "verifiable=true&spam=false";
const D = `taxon_id=47157&place_id=68542&month=3,4,5,6&captive=false&photos=true&${BASE}`;
const R = `taxon_id=20978&place_id=14&d1=2020-01-01&d2=2025-12-31&quality_grade=research&captive=false&photos=true&${BASE}`;
const enc = encodeURIComponent;

const jobs = [
  ["discover-observations", `${A}/v2/observations?${D}&order_by=observed_on&order=desc&per_page=6&fields=${enc(OBS_FIELDS)}`],
  ["discover-species-counts", `${A}/v2/observations/species_counts?${D}&per_page=6&fields=${enc(TAXON_FIELDS)}`],
  ["discover-observers", `${A}/v2/observations/observers?${D}&per_page=5&fields=${enc(USER_FIELDS)}`],
  ["discover-identifiers", `${A}/v2/observations/identifiers?${D}&per_page=5&fields=${enc(USER_FIELDS)}`],
  ["research-observations", `${A}/v2/observations?${R}&order_by=observed_on&order=desc&per_page=8&fields=${enc(OBS_FIELDS)}`],
  ["research-species-counts", `${A}/v2/observations/species_counts?${R}&per_page=8&fields=${enc(TAXON_FIELDS)}`],
  ["research-observers", `${A}/v2/observations/observers?${R}&per_page=7&fields=${enc(USER_FIELDS)}`],
  ["research-identifiers", `${A}/v2/observations/identifiers?${R}&per_page=7&fields=${enc(USER_FIELDS)}`],
  ["place-14", `${A}/v1/places/14`],
  ["empty-observations", `${A}/v2/observations?taxon_id=47157&place_id=68542&month=1&captive=false&photos=true&sounds=true&${BASE}&order_by=observed_on&order=desc&per_page=6&fields=${enc(OBS_FIELDS)}`],
  ["featured-global", `${A}/v2/observations?${BASE}&quality_grade=research&photos=true&order_by=created_at&order=desc&per_page=10&fields=${enc(OBS_FIELDS)}`],
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const only = process.argv.slice(2);
for (const [name, url] of jobs) {
  if (only.length && !only.includes(name)) continue;
  const res = await fetch(url, { headers: { "User-Agent": "inat-explore-redesign-prototype (read-only demo)" } });
  const body = await res.json();
  const out = { request_url: url, method: "GET", retrieved_at: new Date().toISOString(), status: res.status, response: body };
  await writeFile(`src/fixtures/${name}.json`, JSON.stringify(out, null, 2) + "\n");
  console.log(res.status, name, body.total_results);
  await sleep(2000);
}

// Wrap responses already probed earlier in the session (passed as path=name pairs).
for (const pair of process.env.WRAP?.split(" ").filter(Boolean) ?? []) {
  const [path, name, url, when] = pair.split("|");
  const body = JSON.parse(await readFile(path, "utf8"));
  await writeFile(`src/fixtures/${name}.json`, JSON.stringify({ request_url: url, method: "GET", retrieved_at: when, status: 200, response: body }, null, 2) + "\n");
  console.log("wrapped", name);
}
