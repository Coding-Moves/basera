"use client";

import { Download, Share } from "lucide-react";
import { useEffect, useState } from "react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export function InstallAppButton() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [showIosInstructions, setShowIosInstructions] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [isPrompting, setIsPrompting] = useState(false);
  const [installError, setInstallError] = useState(false);

  useEffect(() => {
    const userAgent = window.navigator.userAgent;
    const isAppleMobile = /iPhone|iPad|iPod/i.test(userAgent) ||
      (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches ||
      ("standalone" in window.navigator &&
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true);

    setIsIos(isAppleMobile);
    setInstalled(isStandalone);

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  async function install() {
    if (!installPrompt || isPrompting) return;

    setIsPrompting(true);
    setInstallError(false);

    try {
      await installPrompt.prompt();
      await installPrompt.userChoice;
    } catch {
      setInstallError(true);
    } finally {
      setInstallPrompt(null);
      setIsPrompting(false);
    }
  }

  if (installed || (!isIos && !installPrompt && !installError)) return null;

  if (isIos) {
    return (
      <div className="relative">
        <button
          aria-expanded={showIosInstructions}
          aria-controls="ios-install-instructions"
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-white/80 px-3.5 text-sm font-semibold text-brand-dark shadow-sm transition hover:bg-white"
          onClick={() => setShowIosInstructions((visible) => !visible)}
          type="button"
        >
          <Share aria-hidden="true" size={16} />
          Add to Home Screen
        </button>
        {showIosInstructions && (
          <div
            className="absolute right-0 top-12 z-20 w-64 rounded-2xl border border-line bg-white p-4 text-sm leading-6 text-muted shadow-lg"
            id="ios-install-instructions"
            role="status"
          >
            In Safari, tap <Share aria-hidden="true" className="mx-1 inline" size={15} /> Share,
            then choose <span className="font-semibold text-ink">Add to Home Screen</span>.
          </div>
        )}
      </div>
    );
  }

  if (installError) {
    return (
      <p className="max-w-48 text-right text-xs leading-5 text-muted" role="status">
        Use your browser menu to install Basera.
      </p>
    );
  }

  return (
    <button
      className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-white/80 px-3.5 text-sm font-semibold text-brand-dark shadow-sm transition hover:bg-white"
      disabled={isPrompting}
      onClick={install}
      type="button"
    >
      <Download aria-hidden="true" size={16} />
      {isPrompting ? "Opening install prompt…" : "Install app"}
    </button>
  );
}
