"use client";

import { useEffect } from "react";

export const SW_UPDATE_EVENT = "trazo:sw-update";

/**
 * Registers the service worker once and notifies when an updated version
 * finishes installing while a worker already controls the page (S7).
 */
export function useServiceWorker(): void {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    void navigator.serviceWorker
      .register("/sw.js", { updateViaCache: "none" })
      .then((registration) => {
        registration.addEventListener("updatefound", () => {
          const installing = registration.installing;
          installing?.addEventListener("statechange", () => {
            if (installing.state === "installed" && navigator.serviceWorker.controller) {
              window.dispatchEvent(new Event(SW_UPDATE_EVENT));
            }
          });
        });
        if (registration.waiting) window.dispatchEvent(new Event(SW_UPDATE_EVENT));
      }, () => undefined);
  }, []);
}

/** Tells the waiting worker to take over, then reloads when it does. */
export async function activateUpdateAndReload(): Promise<void> {
  const registration = await navigator.serviceWorker.getRegistration();
  registration?.waiting?.postMessage("SKIP_WAITING");
  await new Promise<void>((resolve) => {
    navigator.serviceWorker.addEventListener("controllerchange", () => resolve(), { once: true });
    setTimeout(resolve, 3000);
  });
  location.reload();
}
