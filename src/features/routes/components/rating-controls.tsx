"use client";

export function RatingPicker({
  rating,
  onPick,
}: {
  rating: number | null;
  onPick: (value: number) => void;
}) {
  return (
    <>
      <p className="text-sm font-medium">¿Cómo te fue? (opcional)</p>
      <div className="mt-2 flex gap-1" role="group" aria-label="Puntuación del 1 al 5">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={rating === value}
            onClick={() => onPick(value)}
            aria-label={`${value} de 5`}
            className={`h-11 w-11 rounded-full text-xl transition ${
              rating !== null && value <= rating ? "bg-accent-soft text-accent" : "bg-paper-sunken text-ink-faint hover:text-accent"
            }`}
          >
            ★
          </button>
        ))}
      </div>
    </>
  );
}

export function RecommendToggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="mt-3 flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-[#b9532a]"
      />
      ¿Lo recomendarías?
    </label>
  );
}

