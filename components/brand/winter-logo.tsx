import { cn } from "@/lib/utils";

type LogoVariant = "primary" | "white" | "black";

const SRC: Record<LogoVariant, string> = {
  primary: "/brand/winter3daagse-logo.svg",
  white: "/brand/winter3daagse-logo-wit.svg",
  black: "/brand/winter3daagse-logo-zwart.svg",
};

type WinterLogoProps = {
  className?: string;
  /** Primair op wit/licht. Wit op rood, donker of foto. */
  variant?: LogoVariant;
};

/** Officieel Winter3Daagse-logo (blok + muts). Niet vervormen, geen effecten. */
export function WinterLogo({
  className,
  variant = "primary",
}: WinterLogoProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- origineel huisstijlbestand
    <img
      src={SRC[variant]}
      alt="Winter3Daagse"
      className={cn("h-auto w-auto max-w-none object-contain", className)}
    />
  );
}
