import { ChevronDown, Plus, Search } from "lucide-react";
import type { SearchFilters } from "../../api/types";
import { INAT_ORIGIN, buildIdentifyUrl } from "../../lib/filters";
import s from "./GlobalNav.module.css";

/**
 * Static global navigation (DECISIONS.md C07): links go to the live site in a new tab.
 * No account, notifications or avatar in this prototype. "Identify" carries the
 * committed filters (C15).
 */
export function GlobalNav({ filters }: { filters: SearchFilters }) {
  const ext = { target: "_blank", rel: "noopener noreferrer" } as const;
  const newTab = <span className="visually-hidden"> (opens iNaturalist in a new tab)</span>;
  return (
    <header className={s.nav}>
      <a href="/" className={s.brand} aria-label="Explore redesign prototype home">
        <span className={s.wordmark} aria-hidden="true">
          <span className={s.i}>i</span>Naturalist
        </span>
        <span className={s.proto}>Redesign prototype</span>
      </a>
      <nav aria-label="Site sections">
        <ul className={s.sections}>
          <li>
            <a href="/" aria-current="page" className={s.section} data-active="true">
              Explore
            </a>
          </li>
          <li>
            <a href={`${INAT_ORIGIN}/home`} className={s.section} {...ext}>
              Your Observations{newTab}
            </a>
          </li>
          <li>
            <a href={`${INAT_ORIGIN}/people`} className={s.section} {...ext}>
              Community <ChevronDown size={12} aria-hidden="true" />
              {newTab}
            </a>
          </li>
          <li>
            <a href={buildIdentifyUrl(filters)} className={s.section} {...ext}>
              Identify
              <span className="visually-hidden"> with the current filters (opens iNaturalist in a new tab)</span>
            </a>
          </li>
          <li>
            <a href={`${INAT_ORIGIN}/pages/help`} className={s.section} {...ext}>
              More <ChevronDown size={12} aria-hidden="true" />
              {newTab}
            </a>
          </li>
        </ul>
      </nav>
      <div className={s.spacer} />
      <form className={s.search} action={`${INAT_ORIGIN}/search`} method="get" target="_blank" role="search">
        <Search size={16} aria-hidden="true" />
        <label htmlFor="site-search" className="visually-hidden">
          Search iNaturalist (opens in a new tab)
        </label>
        <input id="site-search" name="q" placeholder="Search iNaturalist" autoComplete="off" />
      </form>
      <a className={s.upload} href={`${INAT_ORIGIN}/observations/upload`} {...ext}>
        <Plus size={16} aria-hidden="true" />
        <span className={s.uploadText}>Upload</span>
        {newTab}
      </a>
    </header>
  );
}
