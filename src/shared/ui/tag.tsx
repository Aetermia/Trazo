import type { HTMLAttributes, ReactNode } from "react";

type Tone = "neutral" | "accent";

interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
  children: ReactNode;
}

/** Inline label for categories, types and counts. Text only, no icons. */
export function Tag({ tone = "neutral", className = "", ...rest }: TagProps) {
  const tones: Record<Tone, string> = {
    neutral: "border-transparent text-ink-soft bg-paper-sunken",
    accent: "border-transparent text-accent bg-accent-soft",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${tones[tone]} ${className}`}
      {...rest}
    />
  );
}
