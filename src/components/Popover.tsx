import * as RP from "@radix-ui/react-popover";
import type { ReactNode } from "react";
import s from "./ui.module.css";

interface Props {
  trigger: ReactNode;
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: "start" | "center" | "end";
  side?: "top" | "bottom" | "left" | "right";
  width?: number;
  label: string;
  className?: string;
}

export function Popover({ trigger, children, open, onOpenChange, align = "start", side = "bottom", width, label, className }: Props) {
  return (
    <RP.Root open={open} onOpenChange={onOpenChange}>
      <RP.Trigger asChild>{trigger}</RP.Trigger>
      <RP.Portal>
        <RP.Content
          className={[s.popover, className ?? ""].join(" ")}
          align={align}
          side={side}
          sideOffset={6}
          collisionPadding={12}
          style={{ width }}
          aria-label={label}
        >
          {children}
        </RP.Content>
      </RP.Portal>
    </RP.Root>
  );
}

export const PopoverClose = RP.Close;
