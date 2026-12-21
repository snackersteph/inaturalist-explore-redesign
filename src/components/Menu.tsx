import * as DM from "@radix-ui/react-dropdown-menu";
import type { ReactNode } from "react";
import s from "./ui.module.css";

export function Menu({ trigger, children, align = "end" }: { trigger: ReactNode; children: ReactNode; align?: "start" | "end" }) {
  return (
    <DM.Root>
      <DM.Trigger asChild>{trigger}</DM.Trigger>
      <DM.Portal>
        <DM.Content className={s.menu} align={align} sideOffset={6}>
          {children}
        </DM.Content>
      </DM.Portal>
    </DM.Root>
  );
}

export function MenuItem({ children, onSelect }: { children: ReactNode; onSelect: () => void }) {
  return (
    <DM.Item className={s.menuItem} onSelect={onSelect}>
      {children}
    </DM.Item>
  );
}

export function MenuLink({ children, href }: { children: ReactNode; href: string }) {
  return (
    <DM.Item asChild className={s.menuItem}>
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    </DM.Item>
  );
}

export function MenuRadioGroup({ value, onValueChange, children }: { value: string; onValueChange: (v: string) => void; children: ReactNode }) {
  return (
    <DM.RadioGroup value={value} onValueChange={onValueChange}>
      {children}
    </DM.RadioGroup>
  );
}

export function MenuRadioItem({ value, children }: { value: string; children: ReactNode }) {
  return (
    <DM.RadioItem value={value} className={s.menuItem}>
      {children}
    </DM.RadioItem>
  );
}
