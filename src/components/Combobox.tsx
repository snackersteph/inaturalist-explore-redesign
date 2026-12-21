import { useId, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { useDebounced } from "../lib/useDebounced";
import s from "./ui.module.css";

export interface ComboboxSource<T> {
  items: T[] | undefined;
  isFetching: boolean;
  isError: boolean;
  /** Minimum characters before results are fetched. */
  minChars: number;
}

interface Props<T> {
  label: string;
  hideLabel?: boolean;
  placeholder: string;
  icon?: ReactNode;
  /** Text shown when a value is selected and the field is not being edited. */
  selectedText?: string;
  useSource: (debouncedQuery: string) => ComboboxSource<T>;
  getKey: (item: T) => string | number;
  getText: (item: T) => string;
  renderOption: (item: T) => ReactNode;
  onSelect: (item: T) => void;
  onClear?: () => void;
  helper?: ReactNode;
  emptyText?: string;
  className?: string;
}

/**
 * WAI-ARIA 1.2 combobox with a listbox popup. Debounced (300 ms); the query hook cancels
 * stale requests through TanStack Query's AbortSignal.
 */
export function Combobox<T>({
  label,
  hideLabel,
  placeholder,
  icon,
  selectedText,
  useSource,
  getKey,
  getText,
  renderOption,
  onSelect,
  onClear,
  helper,
  emptyText = "No matches",
  className,
}: Props<T>) {
  const id = useId();
  const listId = `${id}-list`;
  const helperId = `${id}-helper`;
  const [editing, setEditing] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounced = useDebounced(query, 300);
  const src = useSource(editing ? debounced : "");
  const items = src.items ?? [];
  const open = editing && query.trim().length >= src.minChars;

  const commit = (item: T) => {
    onSelect(item);
    setEditing(false);
    setQuery("");
    setActive(-1);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!editing) setEditing(true);
      setActive((a) => Math.min(items.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter") {
      const item = items[active];
      if (open && item) {
        e.preventDefault();
        commit(item);
      }
    } else if (e.key === "Escape") {
      if (editing) {
        e.preventDefault();
        setEditing(false);
        setQuery("");
        setActive(-1);
      }
    }
  };

  const shown = editing ? query : selectedText ?? "";
  const status = !open
    ? null
    : src.isError
      ? "Couldn't load suggestions. Keep typing to retry."
      : items.length === 0 && (src.isFetching || debounced !== query)
        ? "Searching…"
        : items.length === 0
          ? emptyText
          : null;

  return (
    <div className={className} style={{ position: "relative" }}>
      <label htmlFor={id} className={hideLabel ? "visually-hidden" : s.fieldLabel}>
        {label}
      </label>
      <div className={s.field}>
        {icon}
        <input
          ref={inputRef}
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && active >= 0 ? `${id}-opt-${active}` : undefined}
          aria-describedby={helper ? helperId : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          value={shown}
          onFocus={(e) => {
            if (!selectedText) setEditing(true);
            // Select the chosen name so typing replaces it instead of appending (QA-08).
            else e.currentTarget.select();
          }}
          onMouseUp={(e) => {
            // Keep the select-all from focus when the field was focused by a click.
            if (selectedText && !editing) e.preventDefault();
          }}
          onChange={(e) => {
            let v = e.target.value;
            // If the caret was left after the chosen name, start a fresh search with the typed text.
            if (!editing && selectedText && v.startsWith(selectedText) && v.length > selectedText.length) v = v.slice(selectedText.length);
            setEditing(true);
            setQuery(v);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          onBlur={() => {
            // Delay so a click on an option registers first.
            setTimeout(() => {
              setEditing(false);
              setQuery("");
              setActive(-1);
            }, 120);
          }}
        />
        {selectedText && onClear && !editing && (
          <button
            type="button"
            className={s.clear}
            aria-label={`Clear ${label}: ${selectedText}`}
            onClick={() => {
              onClear();
              inputRef.current?.focus();
            }}
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>
      {helper && (
        <div id={helperId} className={s.helper}>
          {helper}
        </div>
      )}
      <ul id={listId} role="listbox" aria-label={`${label} suggestions`} className={s.listbox} hidden={!open}>
        {status && (
          <li role="presentation" className={s.optionStatus} aria-live="polite">
            {status}
          </li>
        )}
        {open &&
          items.map((item, i) => (
            <li
              key={getKey(item)}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              aria-label={getText(item)}
              className={s.option}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => commit(item)}
            >
              {renderOption(item)}
            </li>
          ))}
      </ul>
    </div>
  );
}
