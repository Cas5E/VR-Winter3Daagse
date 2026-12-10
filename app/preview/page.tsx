"use client";

import { PreviewStage } from "@/components/studio/preview-stage";
import { StudioHero, StudioShell } from "@/components/studio/studio-shell";

export default function PreviewPage() {
  return (
    <StudioShell>
      <StudioHero title="Controleren dat beeld en geluid samenvallen.">
        <p>
          Mock-scène 16:9. De overlay zelf blijft transparant — net als in OBS.
        </p>
      </StudioHero>
      <div className="border border-w3-lijn">
        <PreviewStage />
      </div>
      <p className="mt-4 font-sans text-sm font-light text-w3-zacht">
        Schaal: de overlay is 1920×1080 en wordt naar dit frame geschaald. In OBS
        gebruik je die resolutie 1:1.
      </p>
    </StudioShell>
  );
}
