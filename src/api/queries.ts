// TanStack Query hooks. Keys are built from normalized filters (filtersKey), so the same
// committed search is never fetched twice, and stale requests are aborted via `signal`.
// Nothing here runs on map pan or zoom: only committed filter changes create new keys.

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  adaptIdentifiersPage,
  adaptObservationsPage,
  adaptObserversPage,
  adaptPlace,
  adaptSpeciesCountsPage,
  adaptTaxon,
  pickTaxon,
} from "./adapters";
import { apiGet } from "./client";
import type {
  RawIdentifierCount,
  RawObservation,
  RawObserverCount,
  RawPaged,
  RawPlace,
  RawSpeciesCount,
  RawTaxon,
  SearchFilters,
} from "./types";
import { filtersKey, filtersToApiParams, type ParamEntries } from "../lib/filters";

// Fields requested from v2 (keeps payloads ~50× smaller than v1; see docs/api-notes.md).
export const OBSERVATION_FIELDS =
  "(id:!t,uuid:!t,uri:!t,observed_on:!t,time_observed_at:!t,created_at:!t,quality_grade:!t,geoprivacy:!t,taxon_geoprivacy:!t,obscured:!t,location:!t,mappable:!t,place_guess:!t,positional_accuracy:!t,public_positional_accuracy:!t,license_code:!t,community_taxon_id:!t,identifications_count:!t,comments_count:!t,captive:!t,photos:(id:!t,url:!t,license_code:!t,attribution:!t,original_dimensions:all),sounds:(id:!t,license_code:!t,attribution:!t),taxon:(id:!t,name:!t,rank:!t,rank_level:!t,preferred_common_name:!t,iconic_taxon_name:!t,ancestor_ids:!t),user:(id:!t,login:!t,name:!t,icon_url:!t))";
export const TAXON_COUNT_FIELDS =
  "(count:!t,taxon:(id:!t,name:!t,rank:!t,rank_level:!t,preferred_common_name:!t,iconic_taxon_name:!t,ancestor_ids:!t,default_photo:(square_url:!t,medium_url:!t,attribution:!t,license_code:!t)))";
export const USER_COUNT_FIELDS = "(observation_count:!t,species_count:!t,count:!t,user:(id:!t,login:!t,name:!t,icon_url:!t))";

const STALE = 5 * 60_000;

export type ResultSort = { orderBy: "observed_on" | "created_at"; order: "asc" | "desc" };
export const DEFAULT_SORT: ResultSort = { orderBy: "observed_on", order: "desc" };

export function observationsQuery(filters: SearchFilters, opts: { page: number; perPage: number; sort?: ResultSort; enabled?: boolean }) {
  const sort = opts.sort ?? DEFAULT_SORT;
  return {
    queryKey: ["observations", filtersKey(filters), opts.page, opts.perPage, sort.orderBy, sort.order],
    enabled: opts.enabled ?? true,
    staleTime: STALE,
    queryFn: async ({ signal }: { signal: AbortSignal }) => {
      const params: ParamEntries = [
        ...filtersToApiParams(filters),
        ["order_by", sort.orderBy],
        ["order", sort.order],
        ["page", String(opts.page)],
        ["per_page", String(opts.perPage)],
        ["fields", OBSERVATION_FIELDS],
      ];
      return adaptObservationsPage(await apiGet<RawPaged<RawObservation>>("/v2/observations", params, { signal }));
    },
  };
}

export function useObservations(filters: SearchFilters, opts: { page: number; perPage: number; sort?: ResultSort; enabled?: boolean }) {
  return useQuery({ ...observationsQuery(filters, opts), placeholderData: keepPreviousData });
}

export function speciesCountsQuery(filters: SearchFilters, opts: { perPage: number; page?: number; enabled?: boolean }) {
  return {
    queryKey: ["species_counts", filtersKey(filters), opts.page ?? 1, opts.perPage],
    enabled: opts.enabled ?? true,
    staleTime: STALE,
    queryFn: async ({ signal }: { signal: AbortSignal }) =>
      adaptSpeciesCountsPage(
        await apiGet<RawPaged<RawSpeciesCount>>(
          "/v2/observations/species_counts",
          [...filtersToApiParams(filters), ["page", String(opts.page ?? 1)], ["per_page", String(opts.perPage)], ["fields", TAXON_COUNT_FIELDS]],
          { signal },
        ),
      ),
  };
}

export function useSpeciesCounts(filters: SearchFilters, opts: { perPage: number; page?: number; enabled?: boolean }) {
  return useQuery({ ...speciesCountsQuery(filters, opts), placeholderData: keepPreviousData });
}

export function useObservers(filters: SearchFilters, opts: { perPage: number; page?: number; enabled?: boolean }) {
  return useQuery({
    queryKey: ["observers", filtersKey(filters), opts.page ?? 1, opts.perPage],
    enabled: opts.enabled ?? true,
    staleTime: STALE,
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }) =>
      adaptObserversPage(
        await apiGet<RawPaged<RawObserverCount>>(
          "/v2/observations/observers",
          [...filtersToApiParams(filters), ["page", String(opts.page ?? 1)], ["per_page", String(opts.perPage)], ["fields", USER_COUNT_FIELDS]],
          { signal },
        ),
      ),
  });
}

export function useIdentifiers(filters: SearchFilters, opts: { perPage: number; page?: number; enabled?: boolean }) {
  return useQuery({
    queryKey: ["identifiers", filtersKey(filters), opts.page ?? 1, opts.perPage],
    enabled: opts.enabled ?? true,
    staleTime: STALE,
    placeholderData: keepPreviousData,
    queryFn: async ({ signal }) =>
      adaptIdentifiersPage(
        await apiGet<RawPaged<RawIdentifierCount>>(
          "/v2/observations/identifiers",
          [...filtersToApiParams(filters), ["page", String(opts.page ?? 1)], ["per_page", String(opts.perPage)], ["fields", USER_COUNT_FIELDS]],
          { signal },
        ),
      ),
  });
}

/** Autocomplete. Callers pass an already debounced (~300 ms) query string. */
export function useTaxonAutocomplete(q: string) {
  const term = q.trim();
  return useQuery({
    queryKey: ["taxa_autocomplete", term.toLowerCase()],
    enabled: term.length >= 2,
    staleTime: STALE,
    queryFn: async ({ signal }) => {
      const raw = await apiGet<RawPaged<RawTaxon>>("/v1/taxa/autocomplete", [["q", term], ["per_page", "8"]], { signal });
      return raw.results.map(adaptTaxon);
    },
  });
}

export function usePlaceAutocomplete(q: string) {
  const term = q.trim();
  return useQuery({
    queryKey: ["places_autocomplete", term.toLowerCase()],
    enabled: term.length >= 3,
    staleTime: STALE,
    queryFn: async ({ signal }) => {
      const raw = await apiGet<RawPaged<RawPlace>>("/v1/places/autocomplete", [["q", term], ["per_page", "8"]], { signal });
      return raw.results.map(adaptPlace);
    },
  });
}

export function useTaxon(id: number | undefined) {
  return useQuery({
    queryKey: ["taxon", id],
    enabled: id !== undefined,
    staleTime: Infinity,
    queryFn: async ({ signal }) => pickTaxon(await apiGet<{ results: RawTaxon[] }>(`/v1/taxa/${id}`, [], { signal }), id!) ?? null,
  });
}

export function usePlace(id: number | undefined) {
  return useQuery({
    queryKey: ["place", id],
    enabled: id !== undefined,
    staleTime: Infinity,
    queryFn: async ({ signal }) => {
      const raw = await apiGet<{ results: RawPlace[] }>(`/v1/places/${id}`, [], { signal });
      const p = raw.results[0];
      return p ? adaptPlace(p) : null;
    },
  });
}
