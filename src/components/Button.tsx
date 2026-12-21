import { forwardRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import s from "./ui.module.css";

export type ButtonVariant = "primary" | "cta" | "secondary" | "neutral" | "quiet" | "link";
export type ButtonSize = "md" | "sm" | "xs";

function cls(variant: ButtonVariant, size: ButtonSize, block?: boolean, extra?: string) {
  return [s.button, s[variant], variant === "link" ? "" : s[size], block ? s.block : "", extra ?? ""].filter(Boolean).join(" ");
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", size = "md", block, className, type = "button", ...rest },
  ref,
) {
  return <button ref={ref} type={type} className={cls(variant, size, block, className)} {...rest} />;
});

interface LinkButtonProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Opens a page on inaturalist.org in a new tab and says so to everyone. */
  external?: boolean;
  children: ReactNode;
}

/** A link styled as a button. External links always say they leave the prototype. */
export function LinkButton({ variant = "secondary", size = "md", external, className, children, ...rest }: LinkButtonProps) {
  return (
    <a
      className={cls(variant, size, false, className)}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      {...rest}
    >
      {children}
      {external && (
        <>
          <ExternalLink size={13} aria-hidden="true" />
          <span className="visually-hidden">(opens iNaturalist in a new tab)</span>
        </>
      )}
    </a>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Required: icon buttons have no visible text. */
  label: string;
  bare?: boolean;
  children: ReactNode;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, bare, className, type = "button", children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={[s.iconButton, bare ? s.iconButtonBare : "", className ?? ""].join(" ")}
      {...rest}
    >
      {children}
    </button>
  );
});
