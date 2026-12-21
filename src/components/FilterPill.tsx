import { X } from "lucide-react";
import s from "./ui.module.css";

interface Props {
  className?: string;
  label: string;
  /** Omit to render a read-only chip. */
  onRemove?: () => void;
  removeLabel?: string;
}

export function FilterPill({ label, onRemove, removeLabel, className }: Props) {
  return (
    <span className={className ? `${s.chip} ${className}` : s.chip}>
      {label}
      {onRemove && (
        <button type="button" className={s.chipRemove} onClick={onRemove} aria-label={removeLabel ?? `Remove ${label}`}>
          <X size={10} strokeWidth={2.2} aria-hidden="true" />
        </button>
      )}
    </span>
  );
}
