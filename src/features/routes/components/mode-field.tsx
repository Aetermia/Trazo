"use client";

import { Field } from "@/shared/ui";
import type { EditorState } from "./editor-types";

const modeLabels: Record<EditorState["mode"], string> = {
  walk: "A pie",
  drive: "En auto",
  mixed: "Combinado (a pie y en auto)",
};

/** Route mode picker (S4/S6): author confirms the suggested mode. */
export function ModeField({
  value,
  onPatch,
}: {
  value: EditorState["mode"];
  onPatch: (patch: Partial<EditorState>) => void;
}) {
  return (
    <Field label="Modo del recorrido">
      {(id) => (
        <select
          id={id}
          value={value}
          onChange={(event) => onPatch({ mode: event.target.value as EditorState["mode"] })}
          className="min-h-11 rounded-sm border border-line-strong bg-paper-raised px-3 text-[15px] focus:outline-accent"
        >
          {(Object.keys(modeLabels) as EditorState["mode"][]).map((mode) => (
            <option key={mode} value={mode}>
              {modeLabels[mode]}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}
