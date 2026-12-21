import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-5 font-sans text-sm font-medium transition duration-150 disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "border-accent bg-accent text-accent-ink shadow-soft hover:brightness-110 active:brightness-95",
  secondary: "border-line-strong bg-paper-raised text-ink hover:border-accent hover:text-accent active:bg-paper-sunken",
  ghost: "border-transparent bg-transparent text-ink-soft hover:bg-paper-sunken active:bg-paper-sunken",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

export function Button({ variant = "primary", className = "", ...rest }: ButtonProps) {
  return <button className={`${base} ${variants[variant]} ${className}`} {...rest} />;
}

export type { ReactNode };
