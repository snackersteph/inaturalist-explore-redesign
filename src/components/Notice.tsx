import type { ReactNode } from "react";
import { CircleAlert, Info } from "lucide-react";
import s from "./ui.module.css";

interface Props {
  tone?: "warning" | "info" | "danger";
  children: ReactNode;
  /** "status" for polite updates (default), "alert" for failures. */
  role?: "status" | "alert" | "note";
  className?: string;
}

export function Notice({ tone = "warning", children, role = "status", className }: Props) {
  const toneCls = tone === "warning" ? s.noticeWarning : tone === "info" ? s.noticeInfo : s.noticeDanger;
  const Icon = tone === "danger" ? CircleAlert : Info;
  return (
    <div className={[s.notice, toneCls, className ?? ""].join(" ")} role={role === "note" ? undefined : role}>
      <Icon size={16} className={s.noticeIcon} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
