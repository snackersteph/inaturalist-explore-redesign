// MapLibre map: OpenFreeMap basemap (keyless) + iNaturalist v1 density tiles for the
// COMMITTED search + photo markers for the current page of results.
//
// Rules this file enforces (docs/api-notes.md, DECISIONS.md C05/C14):
// - Panning or zooming never changes the search and never refetches the API.
//   (Raster tiles load per view, like any web map; they are cached by the browser.)
// - After the person moves the map, "Search this area" can STAGE the viewport as a draft area.
//   Only Search / Run query commits it.
// - Obscured observations are drawn at their public point, never refined.

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFixtureMode } from "../../../api/useDataMode";
import maplibregl, { type LngLatBoundsLike, type Map as MlMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Crosshair, Layers, Maximize, MapPin, Minus, Plus } from "lucide-react";
import type { Feature, FeatureCollection } from "geojson";
import type { Bounds, Observation, Place, RawGeoJSON, SearchFilters } from "../../../api/types";
import { buildTileUrl, filtersKey } from "../../../lib/filters";
import { Checkbox } from "../../../components/Checkbox";
import { Popover } from "../../../components/Popover";
import { fmtDate, taxonLabel, creditText } from "../describe";
import s from "./MapView.module.css";

/** Zoom at which the density grid hands over to individual observation points. */
export const POINTS_FROM_ZOOM = 9;
export const BASEMAP_STYLE = "https://tiles.openfreemap.org/styles/liberty"; // Steph, 2026-12-21: colour basemap (was positron)
const WORLD: LngLatBoundsLike = [
  [-170, -58],
  [190, 75],
];

export interface MapViewProps {
  /** Committed search; drives the density tiles. Undefined = no density layer. */
  filters?: SearchFilters;
  /** Applied iNaturalist Place (boundary drawn, map fitted to it). */
  place?: Place | null;
  /** Staged (draft) area, drawn dashed. */
  draftBounds?: Bounds;
  observations?: Observation[];
  markerStyle?: "photo" | "dot";
  selectedId?: number;
  onSelect?: (id: number | undefined) => void;
  /** Called with the current viewport when the person presses "Search this area". */
  onSearchArea?: (b: Bounds) => void;
  /** A click on the map itself (not a marker or control, and not the end of a drag). */
  onMapClick?: () => void;
  controls?: "full" | "compact";
  /** Accessible description of what the map shows. */
  label: string;
  children?: ReactNode;
  className?: string;
  /** Extra padding (px) so fitBounds keeps results clear of floating panels. */
  fitPadding?: { top: number; bottom: number; left: number; right: number };
  /** Lets a parent read the current viewport (Research: "Use current map viewport"). */
  viewportRef?: React.MutableRefObject<(() => Bounds | undefined) | null>;
}

function geojsonBounds(g: RawGeoJSON): Bounds | undefined {
  let swlng = Infinity,
    swlat = Infinity,
    nelng = -Infinity,
    nelat = -Infinity;
  const walk = (c: unknown): void => {
    if (Array.isArray(c) && typeof c[0] === "number") {
      const [lng, lat] = c as number[];
      swlng = Math.min(swlng, lng!);
      nelng = Math.max(nelng, lng!);
      swlat = Math.min(swlat, lat!);
      nelat = Math.max(nelat, lat!);
    } else if (Array.isArray(c)) c.forEach(walk);
  };
  walk(g.coordinates);
  return Number.isFinite(swlng) ? { swlng, swlat, nelng, nelat } : undefined;
}

const toLL = (b: Bounds): LngLatBoundsLike => [
  [b.swlng, b.swlat],
  [b.nelng, b.nelat],
];

function boundsPolygon(b: Bounds): Feature {
  return {
    type: "Feature",
    properties: {},
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [b.swlng, b.swlat],
          [b.nelng, b.swlat],
          [b.nelng, b.nelat],
          [b.swlng, b.nelat],
          [b.swlng, b.swlat],
        ],
      ],
    },
  };
}

const EMPTY: FeatureCollection = { type: "FeatureCollection", features: [] };

export function MapView({
  filters,
  place,
  draftBounds,
  observations,
  markerStyle = "photo",
  selectedId,
  onSelect,
  onSearchArea,
  onMapClick,
  controls = "full",
  label,
  children,
  className,
  fitPadding = { top: 40, bottom: 40, left: 40, right: 40 },
  viewportRef,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const [ready, setReady] = useState(false);
  const [moved, setMoved] = useState(false);
  const [density, setDensity] = useState(true);
  // Density tiles always come from the live API, so they are hidden while the app shows
  // recorded responses; otherwise they would disagree with the recorded lists (QA-09).
  const fixtures = useFixtureMode();
  const showDensity = density && !fixtures;
  const [hover, setHover] = useState<{ obs: Observation; x: number; y: number } | null>(null);
  const markersRef = useRef<Map<number, maplibregl.Marker>>(new Map());
  const paddingRef = useRef(fitPadding);
  paddingRef.current = fitPadding;
  const onMapClickRef = useRef(onMapClick);
  onMapClickRef.current = onMapClick;

  /* ---------- create map once ---------- */
  useEffect(() => {
    if (!containerRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: BASEMAP_STYLE,
      bounds: WORLD,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
      renderWorldCopies: true,
    });
    map.touchZoomRotate.disableRotation();
    map.keyboard.enable();
    map.addControl(
      new maplibregl.AttributionControl({
        compact: false,
        customAttribution: 'Observations &amp; density tiles: <a href="https://www.inaturalist.org" target="_blank" rel="noopener noreferrer">iNaturalist</a>',
      }),
      "bottom-left",
    );
    map.on("load", () => {
      map.addSource("place", { type: "geojson", data: EMPTY });
      map.addLayer({ id: "place-fill", type: "fill", source: "place", paint: { "fill-color": "#dceadc", "fill-opacity": 0.35 } });
      map.addLayer({ id: "place-line", type: "line", source: "place", paint: { "line-color": "#527c60", "line-width": 2 } });
      map.addSource("draft", { type: "geojson", data: EMPTY });
      map.addLayer({ id: "draft-fill", type: "fill", source: "draft", paint: { "fill-color": "#e7c983", "fill-opacity": 0.1 } });
      map.addLayer({ id: "draft-line", type: "line", source: "draft", paint: { "line-color": "#976b2b", "line-width": 2, "line-dasharray": [3, 2] } });
      setReady(true);
    });
    map.on("click", (e) => {
      const t = (e.originalEvent?.target as Element | null) ?? null;
      if (t?.closest(".maplibregl-marker, .maplibregl-ctrl, button, a")) return;
      onMapClickRef.current?.();
    });
    map.on("moveend", (e) => {
      // Only moves the person made (not fitBounds) reveal "Search this area".
      if ((e as unknown as { originalEvent?: Event }).originalEvent) setMoved(true);
    });
    mapRef.current = map;
    // Keep the canvas sized to its container when panels around it are dragged (split view, inspector).
    const ro = new ResizeObserver(() => map.resize());
    ro.observe(containerRef.current);
    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  /* ---------- density tiles for the committed search ---------- */
  const fKey = filters ? filtersKey(filters) : "";
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    for (const id of ["density", "points"]) {
      if (map.getLayer(id)) map.removeLayer(id);
      if (map.getSource(id)) map.removeSource(id);
    }
    if (!filters || !showDensity) return;
    // Zoomed out: iNaturalist's density grid. Zoomed in: its points layer, one small dot per matching
    // observation (Steph, 2026-12-21). Both are server-drawn map tiles, so no extra API data requests.
    map.addSource("density", {
      type: "raster",
      tiles: [buildTileUrl(filters, "grid", { color: "#286047" })],
      tileSize: 256,
      maxzoom: 12,
      attribution: "",
    });
    map.addLayer({ id: "density", type: "raster", source: "density", maxzoom: POINTS_FROM_ZOOM, paint: { "raster-opacity": 0.85 } }, "place-fill"); // up from 0.6 so it reads over Liberty's green parkland
    map.addSource("points", {
      type: "raster",
      tiles: [buildTileUrl(filters, "points", { color: "#3f7a5c" })],
      tileSize: 256,
      minzoom: POINTS_FROM_ZOOM,
      maxzoom: 18,
      attribution: "",
    });
    map.addLayer({ id: "points", type: "raster", source: "points", minzoom: POINTS_FROM_ZOOM, paint: { "raster-opacity": 0.75 } }, "place-fill");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, fKey, showDensity]);

  /* ---------- place boundary + fit ---------- */
  const placeId = place?.id;
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const src = map.getSource("place") as maplibregl.GeoJSONSource | undefined;
    const geom = place?.geometry;
    src?.setData(geom ? ({ type: "Feature", properties: {}, geometry: geom } as Feature) : EMPTY);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, placeId, place?.geometry]);

  const boundsKey = filters?.bounds ? JSON.stringify(filters.bounds) : "";
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const target = filters?.bounds ?? (place?.boundingBox ? geojsonBounds(place.boundingBox) : place?.geometry ? geojsonBounds(place.geometry) : undefined);
    if (target) map.fitBounds(toLL(target), { padding: paddingRef.current, duration: 600, maxZoom: 13 });
    else if (!filters?.placeId) map.fitBounds(WORLD, { padding: paddingRef.current, duration: 600 });
    setMoved(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, placeId, boundsKey, place?.geometry ? 1 : 0]);

  /* ---------- staged draft area ---------- */
  const draftKey = draftBounds ? JSON.stringify(draftBounds) : "";
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    (map.getSource("draft") as maplibregl.GeoJSONSource | undefined)?.setData(draftBounds ? boundsPolygon(draftBounds) : EMPTY);
    if (draftBounds) setMoved(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, draftKey]);

  /* ---------- markers for the current page ---------- */
  const mappable = useMemo(() => (observations ?? []).filter((o) => o.location), [observations]);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const existing = markersRef.current;
    existing.forEach((m) => m.remove());
    existing.clear();
    for (const o of mappable) {
      const el = document.createElement("button");
      el.type = "button";
      el.className = markerStyle === "photo" ? s.photoMarker! : s.dotMarker!;
      const name = taxonLabel(o.taxon) ?? "Unknown organism";
      el.setAttribute(
        "aria-label",
        `${name}, observed ${o.observedOn ? fmtDate(o.observedOn) : "date unknown"}${o.location?.obscured ? ", location obscured" : ""}`,
      );
      el.dataset.id = String(o.id);
      const photo = o.photos[0];
      if (markerStyle === "photo" && photo) {
        const img = document.createElement("img");
        img.src = photo.squareUrl;
        img.alt = "";
        img.loading = "lazy";
        el.appendChild(img);
        // Credit is also in the hover/focus tooltip.
        el.title = `Photo: ${creditText(photo)}`;
      } else if (markerStyle === "photo") {
        el.classList.add(s.photoMarkerEmpty!);
      }
      const show = () => {
        const r = el.getBoundingClientRect();
        const w = wrapRef.current?.getBoundingClientRect();
        if (w) setHover({ obs: o, x: r.left + r.width / 2 - w.left, y: r.top - w.top });
      };
      el.addEventListener("mouseenter", show);
      el.addEventListener("focus", show);
      el.addEventListener("mouseleave", () => setHover(null));
      el.addEventListener("blur", () => setHover(null));
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        onSelectRef.current?.(o.id);
      });
      const m = new maplibregl.Marker({ element: el, anchor: markerStyle === "photo" ? "bottom" : "center" })
        .setLngLat([o.location!.lng, o.location!.lat])
        .addTo(map);
      existing.set(o.id, m);
    }
  }, [mappable, markerStyle]);

  /* ---------- selection ---------- */
  useEffect(() => {
    markersRef.current.forEach((m, id) => {
      const el = m.getElement();
      el.classList.toggle(s.selected!, id === selectedId);
      el.setAttribute("aria-pressed", String(id === selectedId));
      if (id === selectedId) {
        el.style.zIndex = "3";
        const map = mapRef.current;
        const ll = m.getLngLat();
        if (map && !map.getBounds().contains(ll)) map.easeTo({ center: ll, duration: 400 });
      } else el.style.zIndex = "";
    });
  }, [selectedId, mappable]);


  /* ---------- controls ---------- */
  const zoom = (d: number) => mapRef.current?.zoomTo((mapRef.current?.getZoom() ?? 2) + d, { duration: 250 });
  const locate = () => {
    navigator.geolocation?.getCurrentPosition(
      (pos) => mapRef.current?.flyTo({ center: [pos.coords.longitude, pos.coords.latitude], zoom: 9 }),
      () => undefined,
      { maximumAge: 600_000, timeout: 8000 },
    );
  };
  const fullscreen = () => {
    const el = wrapRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  };
  const viewport = (): Bounds | undefined => {
    const b = mapRef.current?.getBounds();
    if (!b) return undefined;
    const r = (n: number) => Math.round(n * 1e6) / 1e6;
    const c = (n: number, lim: number) => Math.max(-lim, Math.min(lim, n));
    return { swlat: r(c(b.getSouth(), 90)), swlng: r(c(b.getWest(), 180)), nelat: r(c(b.getNorth(), 90)), nelng: r(c(b.getEast(), 180)) };
  };
  if (viewportRef) viewportRef.current = viewport;
  const searchArea = () => {
    const b = viewport();
    if (b && onSearchArea) onSearchArea(b);
  };

  const layersButton = (
    <Popover
      label="Map layers"
      side={controls === "full" ? "left" : "bottom"}
      align={controls === "full" ? "end" : "end"}
      width={240}
      trigger={
        controls === "full" ? (
          <button type="button" className={s.navButton} aria-label="Map layers">
            <Layers size={17} aria-hidden="true" />
          </button>
        ) : (
          <button type="button" className={s.layersPill}>
            <Layers size={12} aria-hidden="true" />
            Map layers
          </button>
        )
      }
    >
      <p className={s.popTitle}>Map layers</p>
      <Checkbox checked={showDensity} onChange={setDensity} disabled={!filters || fixtures}>
        {fixtures ? "Observation density (live data only)" : "Observation density"}
      </Checkbox>
      <p className={s.popNote}>
        Density shows documented encounters from iNaturalist, not abundance. Areas without records are not evidence of absence.
      </p>
    </Popover>
  );

  return (
    <div ref={wrapRef} className={[s.wrap, className ?? ""].join(" ")}>
      {/* Overlays first so the keyboard reaches the search before the map's markers. */}
      {children}
      <div ref={containerRef} className={s.map} role="region" aria-label={label} />

      {onSearchArea && moved && (
        <button type="button" className={s.searchArea} onClick={searchArea}>
          <MapPin size={15} aria-hidden="true" />
          Search this area
        </button>
      )}

      {controls === "full" ? (
        <div className={s.nav} role="group" aria-label="Map controls">
          <button type="button" className={s.navButton} onClick={() => zoom(1)} aria-label="Zoom in">
            <Plus size={17} aria-hidden="true" />
          </button>
          <button type="button" className={s.navButton} onClick={() => zoom(-1)} aria-label="Zoom out">
            <Minus size={17} aria-hidden="true" />
          </button>
          <button type="button" className={s.navButton} onClick={locate} aria-label="Show my location on the map (does not change the search)">
            <Crosshair size={17} aria-hidden="true" />
          </button>
          <button type="button" className={s.navButton} onClick={fullscreen} aria-label="Toggle full screen map">
            <Maximize size={17} aria-hidden="true" />
          </button>
          {layersButton}
        </div>
      ) : (
        <div className={s.compactNav}>
          {layersButton}
          <div className={s.compactZoom} role="group" aria-label="Zoom">
            <button type="button" onClick={() => zoom(1)} aria-label="Zoom in">
              <Plus size={12} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => zoom(-1)} aria-label="Zoom out">
              <Minus size={12} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {hover && hover.obs.id !== selectedId && <MarkerTooltip obs={hover.obs} x={hover.x} y={hover.y} />}
    </div>
  );
}

function MarkerTooltip({ obs, x, y }: { obs: Observation; x: number; y: number }) {
  const photo = obs.photos[0];
  return (
    <div className={s.tooltip} style={{ left: x, top: y }} role="tooltip">
      {photo && <img src={photo.squareUrl} alt="" width={40} height={40} />}
      <div>
        <p className={s.ttName}>{taxonLabel(obs.taxon) ?? "Unknown organism"}</p>
        {obs.taxon && <p className={`${s.ttSci} sci`}>{obs.taxon.name}</p>}
        <p className={s.ttMeta}>{obs.observedOn ? `Observed ${fmtDate(obs.observedOn)}` : "Date not recorded"}</p>
        {obs.location?.obscured && <p className={s.ttMeta}>Location obscured</p>}
        {photo && <p className={s.ttCredit}>Photo: {creditText(photo)}</p>}
      </div>
    </div>
  );
}
