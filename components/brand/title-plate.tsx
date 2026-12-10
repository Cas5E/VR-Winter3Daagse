import { OL } from "@/lib/brand";
import { cn } from "@/lib/utils";

export type TitlePlateTone = "red" | "black";

type TitlePlateProps = {
  tone?: TitlePlateTone;
  className?: string;
  contentClassName?: string;
  children?: React.ReactNode;
};

/**
 * Rechthoekig tekstvlak in Winter3Daagse-stijl.
 * Winterrood of nachtblauw met witte tekst. Geen rood op nachtblauw.
 */
export function TitlePlate({
  tone = "red",
  className,
  contentClassName,
  children,
}: TitlePlateProps) {
  const fill = tone === "red" ? OL.rood : OL.zwart;

  return (
    <div
      className={cn("relative isolate", className)}
      style={{ backgroundColor: fill, color: OL.wit }}
    >
      <div
        className={cn(
          "relative flex flex-col items-start px-6 py-4 text-left",
          contentClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}

/** Kop + subkop in een TitlePlate. */
export function PlateLines({
  title,
  subtitle,
  size = 40,
}: {
  title: string;
  subtitle?: string;
  size?: number;
}) {
  return (
    <div className="flex w-full min-w-0 flex-col items-start text-left">
      <p
        className="font-kop w-full text-left"
        style={{
          fontSize: size,
          lineHeight: 1.05,
        }}
      >
        {title}
      </p>
      {subtitle ? (
        <p
          className="font-heading w-full text-left font-medium opacity-90"
          style={{
            fontSize: size * 0.72,
            lineHeight: 1.3,
          }}
        >
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}

/** Accentbalk / label — rood, kapitalen, wit. */
export function AccentBlock({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "inline-flex items-center justify-start bg-ol-rood px-[1.25em] py-[0.55em] text-left text-white",
        "font-cta leading-none tracking-[0.06em] uppercase",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** TitlePlate + optionele accentregel eronder. */
export function TitlePlateWithAccent({
  tone = "black",
  accent,
  className,
  children,
}: TitlePlateProps & { accent?: React.ReactNode }) {
  return (
    <div className={cn("relative inline-flex flex-col items-start", className)}>
      <TitlePlate tone={tone}>{children}</TitlePlate>
      {accent ? <AccentBlock>{accent}</AccentBlock> : null}
    </div>
  );
}
