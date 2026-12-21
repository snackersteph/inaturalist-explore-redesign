import { useSyncExternalStore } from "react";
import { dataMode } from "./client";

/** True while the app shows recorded fixtures instead of the live API. */
export function useFixtureMode(): boolean {
  return useSyncExternalStore(dataMode.subscribe, dataMode.get).active === "fixtures";
}

/** Legend label for the density layer, which is live-only (QA-09). */
export function densityLegendLabel(fixtures: boolean, total?: number): string {
  if (fixtures) return "Observation density: hidden for recorded data";
  return total === undefined ? "Observation density, all matching observations" : `Observation density, all ${new Intl.NumberFormat("en-US").format(total)} observations`;
}

/** Legend line for iNaturalist's points layer, shown from POINTS_FROM_ZOOM in. */
export const POINTS_LEGEND_LABEL = "Each observation (zoom in to see)";
