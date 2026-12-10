import { FirePad } from "@/components/desk/fire-pad";
import { StudioHero, StudioShell } from "@/components/studio/studio-shell";

export default function KnoppenPage() {
  return (
    <StudioShell>
      <StudioHero title="Snel afvuren.">
        <p>
          Vierkante knoppen voor de overlays. Momentary zet aan zolang je
          indrukt. AAN/UIT schakelt met één tik.
        </p>
      </StudioHero>
      <FirePad />
    </StudioShell>
  );
}
