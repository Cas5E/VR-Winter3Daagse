import { ScheduleConsole } from "@/components/desk/schedule-console";
import { StudioHero, StudioShell } from "@/components/studio/studio-shell";

export default function SchemaPage() {
  return (
    <StudioShell>
      <StudioHero title="Schema van de uitzending.">
        <p>
          Blokken met programmanaam, DJ, tijden en gasten. De bediening
          (in beeld, timeout, interval, Nu Live/Straks) staat ook op de
          regietafel.
        </p>
      </StudioHero>
      <ScheduleConsole />
    </StudioShell>
  );
}
