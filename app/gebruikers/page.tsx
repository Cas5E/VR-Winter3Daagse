import { StudioHero, StudioShell } from "@/components/studio/studio-shell";
import { UsersConsole } from "@/components/studio/users-console";

export default function GebruikersPage() {
  return (
    <StudioShell>
      <StudioHero title="Gebruikersbeheer">
        <p>
          Beheer wie kan inloggen op de regietafel. OmniPlayer POST en OBS-overlays
          blijven zonder login bereikbaar.
        </p>
      </StudioHero>
      <UsersConsole />
    </StudioShell>
  );
}
