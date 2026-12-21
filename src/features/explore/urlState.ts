// Committed state lives in the URL (filters use live iNaturalist param names; see lib/filters.ts).
// Prototype-only UI params: ws (workspace), tab, view, rpage (Research table page).
// Draft edits never touch the URL until the person presses Search / Run query.

import { useCallback, useSyncExternalStore } from "react";
import type { SearchFilters } from "../../api/types";
import { filtersFromUrl, filtersToUrlSearch, type ParamEntries } from "../../lib/filters";

export type Workspace = "discover" | "research";
export type ResultTab = "observations" | "species" | "identifiers" | "observers";
export type ResearchView = "split" | "map" | "table";

export interface UiState {
  ws: Workspace;
  tab: ResultTab;
  view: ResearchView;
  rpage: number;
  /** Research: a global query was run with default filters (no criteria). */
  all: boolean;
}

const TABS: ResultTab[] = ["observations", "species", "identifiers", "observers"];
const VIEWS: ResearchView[] = ["split", "map", "table"];

export function uiFromUrl(search: string): UiState {
  const p = new URLSearchParams(search);
  const ws = p.get("ws") === "research" ? "research" : "discover";
  const tab = (TABS as string[]).includes(p.get("tab") ?? "") ? (p.get("tab") as ResultTab) : "observations";
  const view = (VIEWS as string[]).includes(p.get("view") ?? "") ? (p.get("view") as ResearchView) : "split";
  const rp = Number(p.get("rpage"));
  return { ws, tab, view, rpage: Number.isInteger(rp) && rp > 1 ? rp : 1, all: p.get("all") === "1" };
}

export function uiToEntries(ui: UiState): ParamEntries {
  const e: ParamEntries = [];
  if (ui.ws !== "discover") e.push(["ws", ui.ws]);
  if (ui.tab !== "observations") e.push(["tab", ui.tab]);
  if (ui.view !== "split") e.push(["view", ui.view]);
  if (ui.rpage > 1) e.push(["rpage", String(ui.rpage)]);
  if (ui.all) e.push(["all", "1"]);
  return e;
}

const EVT = "explore:navigate";
function subscribe(fn: () => void) {
  window.addEventListener("popstate", fn);
  window.addEventListener(EVT, fn);
  return () => {
    window.removeEventListener("popstate", fn);
    window.removeEventListener(EVT, fn);
  };
}
const getSearch = () => window.location.search;

// Cache parsed objects per search string so consumers get stable references.
let cache: { search: string; filters: SearchFilters; ui: UiState } | null = null;
function parse(search: string) {
  if (!cache || cache.search !== search) cache = { search, filters: filtersFromUrl(search), ui: uiFromUrl(search) };
  return cache;
}

export function navigate(filters: SearchFilters, ui: UiState, mode: "push" | "replace" = "push") {
  const url = `${window.location.pathname}${filtersToUrlSearch(filters, uiToEntries(ui))}`;
  if (url === `${window.location.pathname}${window.location.search}`) return;
  if (mode === "push") window.history.pushState(null, "", url);
  else window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event(EVT));
}

export function useExploreUrl() {
  const search = useSyncExternalStore(subscribe, getSearch);
  const { filters, ui } = parse(search);
  /** Commit a new search. Resets Research paging. */
  const commit = useCallback((f: SearchFilters, patch: Partial<UiState> = {}) => {
    const cur = parse(window.location.search);
    navigate(f, { ...cur.ui, rpage: 1, all: false, ...patch }, "push");
  }, []);
  /** Change a UI param without changing the search. */
  const setUi = useCallback((patch: Partial<UiState>, mode: "push" | "replace" = "replace") => {
    const cur = parse(window.location.search);
    navigate(cur.filters, { ...cur.ui, ...patch }, mode);
  }, []);
  return { filters, ui, commit, setUi };
}
