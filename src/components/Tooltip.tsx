import * as RT from "@radix-ui/react-tooltip";
import type { ReactNode } from "react";
import s from "./ui.module.css";

export const TooltipProvider = RT.Provider;

/** Supplementary text only: anything essential must also be visible or in an accessible name. */
export function Tooltip({ content, children, side = "top" }: { content: ReactNode; children: ReactNode; side?: "top" | "bottom" | "left" | "right" }) {
  return (
    <RT.Root>
      <RT.Trigger asChild>{children}</RT.Trigger>
      <RT.Portal>
        <RT.Content className={s.tooltip} side={side} sideOffset={6}>
          {content}
        </RT.Content>
      </RT.Portal>
    </RT.Root>
  );
}
