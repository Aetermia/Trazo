import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border px-4 font-sans text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "border-accent bg-accent text-accent-ink hover:opacity-90 active:opacity-80",
  secondary: "border-line-strong bg-transparent text-ink hover:bg-paper-sunken active:bg-paper-sunken",
  ghost: "border-transparent bg-transparent text-ink-soft hover:bg-paper-sunken active:bg-paper-sunken",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

export function Button({ variant = "primary", className = "", ...rest }: ButtonProps) {
  return <button className={`${base} ${variants[variant]} ${className}`} {...rest} />;
}

export type { ReactNode };
