"use client";

import { useEffect, useState } from "react";
import { Button } from "@/shared/ui";
import { idb } from "./idb";
import { downloadRoute, type DownloadableRoute } from "./download";

/** "Descargar para offline" button on the route detail (SPEC section 8). */
export function DownloadRouteButton({ route }: { route: DownloadableRoute }) {
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    void idb.listSaved().then((list) => {
      if (list.some((item) => item.slug === route.slug)) setSaved(true);
    });
    // route.slug identifies the downloaded entry.
  }, [route.slug]);

  return (
    <div className="flex flex-col gap-1">
      <DownloadPress
        saved={saved}
        busy={busy}
        onDownload={() => void perform(route, { setSaved, setBusy, setStatus })}
      />
      {status ? <p className="text-xs text-ink-soft">{status}</p> : null}
    </div>
  );
}

interface PressProps {
  saved: boolean;
  busy: boolean;
  onDownload: () => void;
}

function DownloadPress({ saved, busy, onDownload }: PressProps) {
  return (
    <Button onClick={onDownload} disabled={busy || saved} variant="secondary">
      <DownloadLabel saved={saved} busy={busy} />
    </Button>
  );
}

function DownloadLabel({ saved, busy }: { saved: boolean; busy: boolean }) {
  if (saved) return <span>Guardado para offline ✓</span>;
  if (busy) return <span>Descargando…</span>;
  return <span>Descargar para offline</span>;
}

type Reporter = {
  setSaved: (v: boolean) => void;
  setBusy: (v: boolean) => void;
  setStatus: (v: string | null) => void;
};

async function perform(route: DownloadableRoute, report: Reporter): Promise<void> {
  report.setBusy(true);
  try {
    const cached = await downloadRoute(route);
    report.setSaved(true);
    report.setStatus(`Listo: ${cached} tiles y el recorrido quedaron guardados.`);
  } catch {
    report.setStatus("No se pudo descargar (¿sin conexión?). Probá de nuevo.");
  }
  report.setBusy(false);
}
