import { useEffect, useRef } from "react";

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;
const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js";

// Loads the official Turnstile script once and renders the widget.
// No extra library: just the Cloudflare script + render API.
type TurnstileFieldProps = {
  onTokenChange: (token: string) => void;
};

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, options: Record<string, unknown>) => string;
      reset: (id?: string) => void;
    };
    __turnstileReady?: Promise<void>;
  }
}

function loadTurnstileScript(): Promise<void> {
  if (window.turnstile) {
    return Promise.resolve();
  }
  if (!window.__turnstileReady) {
    window.__turnstileReady = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SCRIPT_URL;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Failed to load Turnstile"));
      document.head.appendChild(script);
    });
  }
  return window.__turnstileReady;
}

export function TurnstileField({ onTokenChange }: TurnstileFieldProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onTokenChange);
  callbackRef.current = onTokenChange;

  useEffect(() => {
    if (!SITE_KEY) {
      // Not configured yet: the backend will answer TURNSTILE_NOT_CONFIGURED.
      return;
    }
    let widgetId: string | undefined;

    loadTurnstileScript()
      .then(() => {
        if (!containerRef.current || !window.turnstile) return;
        widgetId = window.turnstile.render(containerRef.current, {
          sitekey: SITE_KEY,
          callback: (token: string) => callbackRef.current(token),
          "expired-callback": () => callbackRef.current(""),
        });
      })
      .catch(() => {
        // Widget stays empty; submit will surface the backend error.
      });

    return () => {
      if (widgetId !== undefined) {
        window.turnstile?.reset(widgetId);
      }
    };
  }, []);

  if (!SITE_KEY) {
    return null;
  }

  return <div ref={containerRef} className="mt-4" />;
}
