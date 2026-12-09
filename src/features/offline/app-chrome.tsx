"use client";

import { useEffect } from "react";
import { useServiceWorker } from "./sw-register";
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
    </>
  );
}
