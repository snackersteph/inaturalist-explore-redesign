import { useEffect, useMemo, useState } from "react";
import type { SearchFilters } from "../../api/types";
import { useIdentifiers, useObservations, useObservers, usePlace, useSpeciesCounts, useTaxon } from "../../api/queries";
import { filtersKey, isDefaultFilters } from "../../lib/filters";

/** Page sizes. The first page of each list doubles as its tab count (one request per tab). */
export const PAGE = { discoverObs: 6, species: 10, people: 10, researchObs: 25, researchTaxa: 25, researchPeople: 25 } as const;

/** Taxon + place names for the committed filters. */
export function useNames(f: SearchFilters) {
  const taxon = useTaxon(f.taxonId);
  const place = usePlace(f.placeId);
  return { taxon: taxon.data ?? null, place: place.data ?? null, placeQuery: place };
}

/** Draft vs committed: edits stay local until Search / Run query. */
export function useDraft(committed: SearchFilters) {
  const [draft, setDraft] = useState<SearchFilters>(committed);
  const key = filtersKey(committed);
  useEffect(() => {
    setDraft(committed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const dirty = useMemo(() => filtersKey(draft) !== key, [draft, key]);
  return { draft, setDraft, dirty, reset: () => setDraft(committed) };
}

/** Counts shared by both workspaces; each is page 1 of the matching list. */
export function useCounts(f: SearchFilters, perPage: { obs: number; species: number; people: number }, page = 1, opts: { enabled?: boolean; global?: boolean } = {}) {
  const active = (opts.enabled ?? true) && (opts.global || !isDefaultFilters(f));
  const observations = useObservations(f, { page, perPage: perPage.obs, enabled: active });
  const species = useSpeciesCounts(f, { perPage: perPage.species, enabled: active });
  const observers = useObservers(f, { perPage: perPage.people, enabled: active });
  const identifiers = useIdentifiers(f, { perPage: perPage.people, enabled: active });
  return { active, observations, species, observers, identifiers };
}
