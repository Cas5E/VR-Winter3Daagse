"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { OverlayPatch, OverlayState } from "@/lib/types";

export function useBroadcastState() {
  const [state, setState] = useState<OverlayState | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sourceRef = useRef<EventSource | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/state", { cache: "no-store" });
      if (!response.ok) throw new Error("Kon de uitzendstatus niet laden.");
      const data = (await response.json()) as OverlayState;
      setState(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Onbekende fout.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let retry: number | undefined;

    const connect = () => {
      if (cancelled) return;
      const source = new EventSource("/api/events");
      sourceRef.current = source;
      source.onmessage = (event) => {
        try {
          setState(JSON.parse(event.data) as OverlayState);
          setConnected(true);
          setError(null);
        } catch {
          setError("Ongeldige live-update ontvangen.");
        }
      };
      source.onerror = () => {
        setConnected(false);
        source.close();
        sourceRef.current = null;
        if (cancelled) return;
        retry = window.setTimeout(() => {
          void load();
          connect();
        }, 2500);
      };
    };

    connect();
    const poll = window.setInterval(() => {
      if (!sourceRef.current || sourceRef.current.readyState !== EventSource.OPEN) {
        void load();
      }
    }, 4000);

    return () => {
      cancelled = true;
      window.clearInterval(poll);
      if (retry) window.clearTimeout(retry);
      sourceRef.current?.close();
    };
  }, [load]);

  const patch = useCallback(async (partial: OverlayPatch) => {
    const response = await fetch("/api/state", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(partial),
    });
    if (!response.ok) {
      throw new Error("Bijwerken van de overlays is mislukt.");
    }
    const data = (await response.json()) as OverlayState;
    setState(data);
    return data;
  }, []);

  return { state, connected, error, patch, reload: load };
}
