import { CircleCheck, CircleHelp, CircleMinus } from "lucide-react";
import type { QualityGrade } from "../api/types";
import s from "./ui.module.css";

const QUALITY: Record<QualityGrade, { label: string; cls: string; Icon: typeof CircleCheck }> = {
  research: { label: "Research Grade", cls: s.badgeResearch!, Icon: CircleCheck },
  needs_id: { label: "Needs ID", cls: s.badgeNeedsId!, Icon: CircleHelp },
  casual: { label: "Casual", cls: s.badgeCasual!, Icon: CircleMinus },
};

/** Quality grade = data-quality category, not a confidence score. Text + icon, never color alone. */
export function QualityBadge({ grade, short }: { grade: QualityGrade; short?: boolean }) {
  const q = QUALITY[grade];
  return (
    <span className={`${s.badge} ${q.cls}`}>
      <q.Icon size={10} strokeWidth={2.2} aria-hidden="true" />
      {short && grade === "research" ? "Research" : q.label}
    </span>
  );
}

export function qualityLabel(grade: QualityGrade): string {
  return QUALITY[grade].label;
}

export function CountBadge({ children, label }: { children: React.ReactNode; label?: string }) {
  return (
    <span className={s.countBadge} aria-label={label}>
      {children}
    </span>
  );
}

export function NeutralBadge({ children }: { children: React.ReactNode }) {
  return <span className={`${s.badge} ${s.badgeNeutral}`}>{children}</span>;
}
