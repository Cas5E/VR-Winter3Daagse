import { cn } from "@/lib/utils";

type RoadKind = "A" | "N" | "S" | "other";

function roadKind(road: string): RoadKind {
  const trimmed = road.trim();
  if (/^A\d/i.test(trimmed)) return "A";
  if (/^N\d/i.test(trimmed)) return "N";
  if (/^S\d/i.test(trimmed)) return "S";
  return "other";
}

/**
 * Nederlands wegnummerschild: A rood/wit, N geel/zwart, S blauw/wit.
 * Witte rand op A/S zodat het op donkere/rode TitlePlates blijft lezen.
 */
export function RoadShield({
  road,
  size = "md",
  className,
}: {
  road: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const label = road.trim() || "—";
  const kind = roadKind(label);
  const compact = size === "sm";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center font-cta leading-none tracking-normal uppercase",
        compact
          ? "h-6 min-w-[2.35rem] px-1 text-[11px]"
          : "h-8 min-w-[3.15rem] px-1.5 text-[15px]",
        kind === "A" && "border-2 border-white bg-[#e30613] text-white",
        kind === "N" && "bg-[#f5c400] text-black",
        kind === "S" && "border-2 border-white bg-[#003082] text-white",
        kind === "other" && "bg-white text-ol-zwart",
        className,
      )}
      style={{ borderRadius: compact ? 3 : 4 }}
    >
      {label}
    </span>
  );
}

/** Vertragingshokje, zelfde maat als een wegschild. IJsblauw op de donkere kaart. */
export function DelayBadge({
  label,
  size = "md",
  className,
}: {
  label: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const compact = size === "sm";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center border-2 border-white bg-w3-ijs font-cta leading-none tracking-normal text-w3-nacht tabular-nums",
        compact
          ? "h-6 min-w-[3.1rem] px-1 text-[11px]"
          : "h-8 min-w-[4.4rem] px-1.5 text-[15px]",
        className,
      )}
      style={{ borderRadius: compact ? 3 : 4 }}
    >
      {label}
    </span>
  );
}
