"use client";

import { useEffect, useState } from "react";
import { activateUpdateAndReload, SW_UPDATE_EVENT, useServiceWorker } from "./sw-register";
import { InstallBanner } from "./install-banner";
import { flushCompletionsQueue, onOnlineSync } from "./sync";

/** Client-side app chrome: SW registration, install banner, queue flush. */
export function AppChrome() {
  useServiceWorker();

  useEffect(() => {
    const stop = onOnlineSync(() => {
      void flushCompletionsQueue();
    });
    void flushCompletionsQueue();
    return stop;
  }, []);

  return (
    <>
      <InstallBanner />
      <UpdateNotice />
    </>
  );
}

/** "New version available" bar; reload activates it (S7). */
function UpdateNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const show = () => setVisible(true);
    window.addEventListener(SW_UPDATE_EVENT, show);
    return () => window.removeEventListener(SW_UPDATE_EVENT, show);
  }, []);

  if (!visible) return null;
  return (
    <div className="fixed inset-x-3 bottom-3 z-[1100] mx-auto flex max-w-md items-center justify-between gap-3 rounded-sm bg-ink px-4 py-3 text-paper shadow-lift">
      <p className="text-sm">Hay una versión nueva de Trazo.</p>
      <button
        type="button"
        onClick={() => void activateUpdateAndReload()}
        className="min-h-11 rounded-full bg-paper px-4 text-sm font-medium text-ink"
      >
        Actualizar
      </button>
    </div>
  );
}
