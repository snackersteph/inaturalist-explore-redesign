import type { InputHTMLAttributes, ReactNode } from "react";
import s from "./ui.module.css";

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}

export function Checkbox({ checked, onChange, children, className, ...rest }: Props) {
  return (
    <label className={[s.checkbox, className ?? ""].join(" ")}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} {...rest} />
      <span>{children}</span>
    </label>
  );
}
