// Pieces used by both workspaces.
import { useSyncExternalStore, type ReactNode } from "react";
import { creditText } from "./describe";
import { dataMode } from "../../api/client";
import { densityLegendLabel, POINTS_LEGEND_LABEL } from "../../api/useDataMode";
import type { Photo } from "../../api/types";
import { Segmented } from "../../components/Segmented";
import type { Workspace } from "./urlState";
import s from "./shared.module.css";

export function WorkspaceSwitch({ value, onChange }: { value: Workspace; onChange: (w: Workspace) => void }) {
  return (
    <Segmented<Workspace>
      legend="Explore workspace"
      size="lg"
      value={value}
      onChange={onChange}
      className={s.switch}
      options={[
        { value: "discover", label: "Discover" },
        { value: "research", label: "Research" },
      ]}
    />
  );
}

/** Visible whenever the app shows recorded sample data instead of the live API. */
export function FixtureBanner() {
  const mode = useSyncExternalStore(dataMode.subscribe, dataMode.get);
  if (mode.active !== "fixtures") return null;
  return (
    <div className={s.fixture} role="status">
      <strong>Showing recorded sample data, not live iNaturalist results.</strong>{" "}
      {mode.reason === "network_fallback"
        ? "The live API could not be reached, so the app switched to real responses recorded on 2026-12-21 (UTC)."
        : "This build is set to recorded responses (VITE_DATA_MODE=fixtures), captured from the live API on 2026-12-21 (UTC)."}{" "}
      Only the two example searches have recorded data.
      {mode.reason === "network_fallback" && (
        <button type="button" className={s.fixtureRetry} onClick={() => dataMode.tryLive()}>
          Try live data again
        </button>
      )}
    </div>
  );
}

/** Photo credit: license + attribution are always shown with a photo. */
export function PhotoCredit({ photo, className }: { photo: Photo; className?: string }) {
  return (
    <p className={[s.credit, className ?? ""].join(" ")}>
      {creditText(photo)}
    </p>
  );
}

export function LegendBox({ items, title = "Map legend" }: { items: Array<{ key: string; swatch: ReactNode; label: string }>; title?: string }) {
  return (
    <section className={s.legend} aria-label={title}>
      <p className={s.legendTitle}>
        <span aria-hidden="true" className={s.legendInfo}>
          i
        </span>
        {title}
      </p>
      <ul className={s.legendItems}>
        {items.map((i) => (
          <li key={i.key}>
            {i.swatch}
            {i.label}
          </li>
        ))}
      </ul>
    </section>
  );
}

export const Swatch = {
  boundary: <span className={`${s.sw} ${s.swBoundary}`} aria-hidden="true" />,
  draft: <span className={`${s.sw} ${s.swDraft}`} aria-hidden="true" />,
  density: <span className={`${s.sw} ${s.swDensity}`} aria-hidden="true" />,
  photo: <span className={`${s.sw} ${s.swPhoto}`} aria-hidden="true" />,
  dot: <span className={`${s.sw} ${s.swDot}`} aria-hidden="true" />,
  points: <span className={`${s.sw} ${s.swPoints}`} aria-hidden="true" />,
  selected: <span className={`${s.sw} ${s.swSelected}`} aria-hidden="true" />,
};

/** Legend lines for the iNaturalist density grid and points layer, shared by both maps. Live data only. */
export function densityLegendItems(fixtures: boolean, total?: number) {
  return [
    { key: "d", swatch: Swatch.density, label: densityLegendLabel(fixtures, total) },
    ...(fixtures ? [] : [{ key: "p", swatch: Swatch.points, label: POINTS_LEGEND_LABEL }]),
  ];
}

/**
 * Tablet breakpoint (Steph, 2026-12-21): at or below this width panels fold or overlay.
 * CSS can't import it, so each matching @media rule says "max-width: 1279px" and points here.
 */
export const NARROW_QUERY = "(max-width: 1279px)";
export const isNarrow = () => window.matchMedia(NARROW_QUERY).matches;
