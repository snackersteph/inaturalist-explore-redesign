// "Data information" side panel (R17). Explanations only; no data is computed here.
import type { RefObject } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import s from "./inspectors.module.css";

const NOTES: Array<{ title: string; text: string }> = [
  { title: "Sampling bias", text: "Records reflect where and when people looked, not where organisms are. Cities, roads, trails and popular parks are over-represented." },
  { title: "Geographic coverage", text: "Density shows documented encounters. Areas without records are not evidence of absence." },
  { title: "Taxonomic representation", text: "Conspicuous, photogenic or easy-to-identify taxa are recorded more often than others." },
  { title: "Quality grade", text: "Research Grade means the record meets iNaturalist's data-quality criteria and has community agreement at species level or lower. It is a category, not a confidence score." },
  { title: "Geographic accuracy", text: "Obscured and private locations are shown only at their public, randomized point or not at all. Coordinates are never refined here." },
  { title: "Licensing", text: "Each observation and photo carries its own license. Check it before reuse and credit the observer." },
  { title: "Dataset changes", text: "Counts change as people add records and identifications. Note the date you queried the data." },
];

export function DataInfoDialog({ open, onOpenChange, returnFocusRef }: { open: boolean; onOpenChange: (o: boolean) => void; returnFocusRef?: RefObject<HTMLElement | null> }) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className={s.scrim} />
        <Dialog.Content
          className={s.dialog}
          onCloseAutoFocus={(e) => {
            // Opened from a plain button, not a Dialog.Trigger, so return focus by hand (QA-07).
            if (returnFocusRef?.current) {
              e.preventDefault();
              returnFocusRef.current.focus();
            }
          }}
        >
          <header className={s.head}>
            <div className={s.headRow}>
              <p className={s.eyebrow}>Data information</p>
              <Dialog.Close className={s.close} aria-label="Close data information">
                <X size={14} aria-hidden="true" />
              </Dialog.Close>
            </div>
            <Dialog.Title className={s.dialogTitle}>Interpreting this dataset</Dialog.Title>
            <Dialog.Description className={s.sub}>Use these notes to interpret the mapped and tabulated records.</Dialog.Description>
          </header>
          <div className={s.body}>
            {NOTES.map((n) => (
              <section key={n.title} className={s.note}>
                <h3 className={s.groupTitle}>{n.title}</h3>
                <p className={s.noteText}>{n.text}</p>
              </section>
            ))}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
