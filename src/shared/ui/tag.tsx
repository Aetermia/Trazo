import type { HTMLAttributes, ReactNode } from "react";

type Tone = "neutral" | "accent";

interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
  children: ReactNode;
}

/** Inline label for categories, types and counts. Text only, no icons. */
export function Tag({ tone = "neutral", className = "", ...rest }: TagProps) {
  const tones: Record<Tone, string> = {
    neutral: "border-line text-ink-soft bg-paper-sunken",
    accent: "border-accent text-accent bg-transparent",
  };
  return (
    <span
      className={`inline-flex items-center rounded-sm border px-1.5 py-0.5 text-xs ${tones[tone]} ${className}`}
      {...rest}
    />
  );
}
