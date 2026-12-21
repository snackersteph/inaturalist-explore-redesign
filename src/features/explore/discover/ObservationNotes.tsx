// Field notes for one observation, opened from a map pin on Discover (Steph, 2026-12-21; not in mocks, derived).
// Reuses the Field guide panel's shell so it opens in the same place.
import { useEffect, useRef, type ReactNode } from "react";
import { ArrowLeft, BookOpen, Image as ImageIcon, MapPin, Volume2 } from "lucide-react";
import type { Observation } from "../../../api/types";
import { INAT_ORIGIN } from "../../../lib/filters";
import { QualityBadge } from "../../../components/Badge";
import { LinkButton } from "../../../components/Button";
import { creditText, fmtDate, plural, rankLabel, taxonLabel } from "../describe";
import g from "./FieldGuide.module.css";
import ui from "../../../components/ui.module.css";
import s from "./ObservationNotes.module.css";

export function ObservationNotes({
  obs,
  backLabel,
  onBack,
  onCollapse,
  collapseIcon,
}: {
  obs: Observation;
  /** Text link back to the list; omitted when there is no list to go back to. */
  backLabel?: string;
  onBack: () => void;
  onCollapse: () => void;
  collapseIcon: ReactNode;
}) {
  const photo = obs.photos[0];
  const name = taxonLabel(obs.taxon) ?? "Unknown organism";
  const backRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  // Move focus into the panel each time a new pin opens it, so keyboard and screen-reader users land here.
  useEffect(() => (backRef.current ?? closeRef.current)?.focus({ preventScroll: true }), [obs.id]);
  const when = obs.timeObservedAt
    ? new Date(obs.timeObservedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })
    : obs.observedOn
      ? fmtDate(obs.observedOn)
      : "Not recorded";
  const where = obs.location?.obscured ? "Location obscured" : !obs.location ? "Location private" : undefined;

  return (
    <aside id="field-notes" className={`${g.guide} ${s.paper}`} aria-label={`Field notes: ${name}`} onKeyDown={(e) => e.key === "Escape" && onBack()}>
      <header className={g.head}>
        <div className={g.eyebrowRow}>
          <BookOpen size={17} className={g.book} aria-hidden="true" />
          <p className={g.eyebrow}>Field notes</p>
          <button ref={closeRef} type="button" className={`${ui.iconBtn} ${g.collapse}`} onClick={onCollapse} aria-label="Close field notes">
            {collapseIcon}
          </button>
        </div>
        {backLabel && (
          <button ref={backRef} type="button" className={s.back} onClick={onBack}>
            <ArrowLeft size={13} aria-hidden="true" /> {backLabel}
          </button>
        )}
        <h2 className={`${g.title} ${s.handTitle}`}>{name}</h2>
        {obs.taxon?.commonName && <p className={`${s.sci} sci`}>{obs.taxon.name}</p>}
        <div className={s.badges}>
          <QualityBadge grade={obs.qualityGrade} />
          {obs.taxon && <span className={s.rank}>{rankLabel(obs.taxon.rank)}</span>}
        </div>
      </header>

      <div className={s.body}>
        {photo ? (
          <figure className={s.figure}>
            <img className={s.photo} src={photo.mediumUrl} alt={`Photo of ${name}`} />
            {(obs.photos.length > 1 || obs.soundsCount > 0) && (
              <span className={s.count} aria-hidden="true">
                {obs.photos.length > 1 && (
                  <>
                    <ImageIcon size={11} /> {obs.photos.length}
                  </>
                )}
                {obs.soundsCount > 0 && (
                  <>
                    <Volume2 size={11} /> {obs.soundsCount}
                  </>
                )}
              </span>
            )}
            <figcaption className={s.credit}>Photo: {creditText(photo)}</figcaption>
          </figure>
        ) : (
          <div className={s.noPhoto}>No photo</div>
        )}

        <dl className={s.facts}>
          <div>
            <dt>Observed</dt>
            <dd>{when}</dd>
          </div>
          <div>
            <dt>Place</dt>
            <dd>
              <MapPin size={11} aria-hidden="true" /> {obs.placeGuess ?? "Not recorded"}
              {where && <span className={s.obscured}>{where}</span>}
            </dd>
          </div>
          <div>
            <dt>Observer</dt>
            <dd>
              <a href={`${INAT_ORIGIN}/people/${obs.user.login}`} target="_blank" rel="noopener noreferrer">
                {obs.user.login}
                <span className="visually-hidden"> (profile on iNaturalist, new tab)</span>
              </a>
            </dd>
          </div>
          <div>
            <dt>Identifications</dt>
            <dd>{plural(obs.identificationsCount, "identification", "identifications")}</dd>
          </div>
          <div>
            <dt>Media</dt>
            <dd>
              {plural(obs.photos.length, "photo", "photos")}
              {obs.soundsCount > 0 ? ` · ${plural(obs.soundsCount, "sound", "sounds")}` : ""}
            </dd>
          </div>
          <div>
            <dt>Observation license</dt>
            <dd>{obs.observationLicenseLabel}</dd>
          </div>
        </dl>
      </div>

      <footer className={s.actions}>
        <LinkButton href={obs.uri} external variant="secondary" size="sm">
          View on iNaturalist
        </LinkButton>
      </footer>
    </aside>
  );
}
