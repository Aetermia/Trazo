"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

const DISMISS_KEY = "trazo-install-dismissed";

/**
 * Install surface (SPEC section 8): native prompt on Android (Chromium),
 * manual iOS instructions shown once until dismissed.
 */
export function InstallBanner() {
  const [state, setState] = useState<BannerState>("unknown");
  useInstallDetection(state, setState);

  switch (state) {
    case "ios":
      return (
        <Banner>
          Para instalar en iPhone o iPad: <strong>Compartir</strong> →{" "}
          <strong>Agregar a inicio</strong>.
          <Dismiss onDismiss={() => dismiss(setState)} />
        </Banner>
      );
    case "native":
      return (
        <Banner>
          ¿Instalar Trazo?
          <NativeInstallButton
            onClick={() => void triggerNative(setState)}
          />
          <Dismiss onDismiss={() => dismiss(setState)} />
        </Banner>
      );
    default:
      return null;
  }
}

let nativeEvent: BeforeInstallPromptEvent | null = null;
const NATIVE_WAIT_MS = 300;

type BannerState = "unknown" | "hidden" | "ios" | "native";

function useInstallDetection(state: BannerState, setState: (next: BannerState) => void) {
  useEffect(() => {
    setState(readInitialState());
  }, [setState]);

  useEffect(() => {
    if (state !== "unknown") return;
    let cancelled = false;

    void detect().then((next) => {
      if (!cancelled && next !== "hidden") setState(next);
    });
    const onPrompt = (event: Event) => {
      event.preventDefault();
      nativeEvent = event as BeforeInstallPromptEvent;
      if (!cancelled) setState("native");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => {
      cancelled = true;
      window.removeEventListener("beforeinstallprompt", onPrompt);
    };
  }, [state, setState]);
}

function readInitialState(): BannerState {
  if (localStorage.getItem(DISMISS_KEY)) return "hidden";
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in navigator && navigator.standalone === true);
  return standalone ? "hidden" : "unknown";
}

async function detect(): Promise<BannerState> {
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) return "ios";
  // give the beforeinstallprompt event a tick to arrive
  return new Promise((resolve) => setTimeout(() => resolve("hidden"), NATIVE_WAIT_MS));
}

function triggerNative(setState: (next: BannerState) => void) {
  const event = nativeEvent;
  if (!event) return dismiss(setState);
  return event.prompt().then(() => dismiss(setState));
}

function dismiss(setState: (next: BannerState) => void) {
  localStorage.setItem(DISMISS_KEY, "1");
  setState("hidden");
}

function Banner({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="note"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md rounded-sm border border-line bg-paper-raised p-3 text-sm shadow-lg"
    >
      {children}
    </div>
  );
}

function NativeInstallButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="mx-2 font-medium text-accent hover:underline">
      Instalar
    </button>
  );
}

function Dismiss({ onDismiss }: { onDismiss: () => void }) {
  return (
    <button
      type="button"
      onClick={onDismiss}
      aria-label="Descartar aviso de instalación"
      className="ml-2 text-ink-faint hover:underline"
    >
      ✕
    </button>
  );
}
