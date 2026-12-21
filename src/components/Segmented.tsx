import { useId } from "react";
import s from "./ui.module.css";

export interface SegmentOption<V extends string> {
  value: V;
  label: string;
}

interface Props<V extends string> {
  /** Accessible group name (visible legend is optional). */
  legend: string;
  hideLegend?: boolean;
  value: V;
  options: SegmentOption<V>[];
  onChange: (v: V) => void;
  size?: "md" | "lg";
  className?: string;
}

/** Single-choice toggle group built on native radios (arrow keys work for free). */
export function Segmented<V extends string>({ legend, hideLegend = true, value, options, onChange, size = "md", className }: Props<V>) {
  const name = useId();
  return (
    <fieldset className={[s.segmented, size === "lg" ? s.segmentedLg : "", className ?? ""].join(" ")}>
      <legend className={hideLegend ? "visually-hidden" : undefined}>{legend}</legend>
      {options.map((o) => (
        <label key={o.value} className={s.segment}>
          <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
          <span>{o.label}</span>
        </label>
      ))}
    </fieldset>
  );
}
