import { cn } from "@/lib/utils";

/** Eenvoudige rode accentstreep (legacy helper). */
export function BrandStripes({
  className,
}: {
  className?: string;
  direction?: "vertical" | "horizontal";
}) {
  return (
    <div
      aria-hidden
      className={cn("flex h-3 w-48 items-end gap-1", className)}
    >
      <span className="h-2 w-16 bg-ol-rood" />
      <span className="h-3 w-8 bg-ol-rood" />
      <span className="h-1 w-24 bg-ol-rood" />
    </div>
  );
}

export function SteppedCaption({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("flex h-3 w-full justify-end", className)}>
      <span className="h-2 w-16 bg-ol-rood" />
      <span className="h-3 w-8 bg-ol-rood" />
    </div>
  );
}
