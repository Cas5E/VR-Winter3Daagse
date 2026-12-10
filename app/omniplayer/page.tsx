"use client";

import { useEffect, useState } from "react";

import { StudioHero, StudioShell } from "@/components/studio/studio-shell";
import type { OmniPlayerCapture } from "@/lib/omniplayer-types";

type CaptureResponse = {
  ok: boolean;
  hint: string;
  count: number;
  captures: OmniPlayerCapture[];
};

function formatTime(ms: number) {
  return new Intl.DateTimeFormat("nl-NL", {
    dateStyle: "short",
    timeStyle: "medium",
    timeZone: "Europe/Amsterdam",
  }).format(new Date(ms));
}

export default function OmniPlayerCapturePage() {
  const [data, setData] = useState<CaptureResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const response = await fetch("/api/omniplayer", { cache: "no-store" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const next = (await response.json()) as CaptureResponse;
        if (!cancelled) {
          setData(next);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Laden mislukt");
        }
      }
    };

    void load();
    const id = window.setInterval(() => void load(), 2000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  return (
    <StudioShell>
      <StudioHero title="OmniPlayer HTTP POST-test">
        <p>
          Stuur de JSON-RPC POST naar{" "}
          <code className="font-mono text-sm">/api/omniplayer</code>. MultiMedia
          1 = artiest, 2 = titel, 4 = macro. Dezelfde TitleID achter elkaar
          triggert now playing niet opnieuw. Raw blijft in geheugen +{" "}
          <code className="font-mono text-sm">data/omniplayer-raw.log</code>
          . Deze pagina ververst elke 2 seconden.
        </p>
      </StudioHero>

      {error ? (
        <p className="border-l-4 border-w3-rood bg-white px-4 py-3 text-sm">
          {error}
        </p>
      ) : null}

      {!data || data.captures.length === 0 ? (
        <p className="bg-white p-6 font-sans text-sm text-w3-zacht ring-1 ring-w3-lijn">
          Nog geen POST ontvangen. Wacht op OmniPlayer of stuur een test.
        </p>
      ) : (
        <div className="space-y-4">
          <p className="font-cta text-xs tracking-[0.16em] text-w3-nacht uppercase">
            {data.count} capture{data.count === 1 ? "" : "s"}
          </p>
          {data.captures.map((capture) => (
            <article
              key={capture.receivedAt}
              className="bg-white p-5 ring-1 ring-w3-lijn"
            >
              <p className="font-cta text-[11px] text-w3-donker">
                {formatTime(capture.receivedAt)} · {capture.contentType || "geen content-type"} ·{" "}
                {capture.raw.length} bytes
              </p>
              {capture.parseError ? (
                <p className="mt-2 font-sans text-sm text-w3-donker">
                  Parse: {capture.parseError}
                </p>
              ) : null}
              {capture.apply ? (
                <p className="mt-2 font-sans text-sm text-w3-nacht">
                  {capture.apply.duplicate
                    ? "Overgeslagen (zelfde TitleID)"
                    : capture.apply.applied
                      ? "Now playing bijgewerkt"
                      : "Niet toegepast"}
                  {capture.apply.artist || capture.apply.title
                    ? ` · ${capture.apply.artist} — ${capture.apply.title}`
                    : ""}
                  {capture.apply.titleId
                    ? ` · TitleID ${capture.apply.titleId}`
                    : ""}
                  {capture.apply.macro ? ` · macro ${capture.apply.macro}` : ""}
                </p>
              ) : null}
              <pre className="mt-3 max-h-[420px] overflow-auto bg-[#111] p-4 font-mono text-xs leading-relaxed text-[#d8f5e8] whitespace-pre-wrap">
                {capture.raw || "(leeg)"}
              </pre>
            </article>
          ))}
        </div>
      )}
    </StudioShell>
  );
}
