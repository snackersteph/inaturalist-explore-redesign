import { useRef, type ReactNode } from "react";
import s from "./ui.module.css";

export interface TabDef<V extends string> {
  value: V;
  label: ReactNode;
  /** Accessible name when the label has a count, e.g. "Species, 263 species". */
  ariaLabel?: string;
}

interface Props<V extends string> {
  label: string;
  value: V;
  tabs: TabDef<V>[];
  onChange: (v: V) => void;
  idBase: string;
  className?: string;
  tabClassName?: string;
  after?: ReactNode;
}

/** ARIA tabs with roving focus (Left/Right/Home/End). Panels use id `${idBase}-panel`. */
export function Tabs<V extends string>({ label, value, tabs, onChange, idBase, className, tabClassName, after }: Props<V>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const idx = tabs.findIndex((t) => t.value === value);
  const move = (to: number) => {
    const n = (to + tabs.length) % tabs.length;
    const t = tabs[n];
    if (!t) return;
    onChange(t.value);
    refs.current[n]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className={className ?? s.tabs}>
      {tabs.map((t, i) => (
        <button
          key={t.value}
          ref={(el) => {
            refs.current[i] = el;
          }}
          role="tab"
          type="button"
          id={`${idBase}-tab-${t.value}`}
          aria-selected={t.value === value}
          aria-controls={`${idBase}-panel`}
          aria-label={t.ariaLabel}
          tabIndex={t.value === value ? 0 : -1}
          className={tabClassName ?? s.tab}
          onClick={() => onChange(t.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") move(idx + 1);
            else if (e.key === "ArrowLeft") move(idx - 1);
            else if (e.key === "Home") move(0);
            else if (e.key === "End") move(tabs.length - 1);
            else return;
            e.preventDefault();
          }}
        >
          {t.label}
        </button>
      ))}
      {after}
    </div>
  );
}
