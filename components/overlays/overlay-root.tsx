"use client";

import { cn } from "@/lib/utils";

export function OverlayRoot({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "overlay-stage relative h-[1080px] w-[1920px] overflow-hidden bg-transparent text-white",
        className,
      )}
    >
      {children}
    </div>
  );
}
