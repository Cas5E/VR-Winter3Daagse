import { DeskConsole } from "@/components/desk/desk-console";
import { StudioHero, StudioShell } from "@/components/studio/studio-shell";

export default function DeskPage() {
  return (
    <StudioShell>
      <StudioHero title="Regelen dat de uitzending blijft stromen.">
        <p>
          Wat je hier zet, staat direct in de OBS-overlays. Now playing komt van OmniPlayer of van deze tafel.
        </p>
      </StudioHero>
      <DeskConsole />
    </StudioShell>
  );
}
