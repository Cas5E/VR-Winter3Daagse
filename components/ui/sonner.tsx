"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      position="bottom-right"
      toastOptions={{
        classNames: {
          toast:
            "rounded-[14px] border border-w3-lijn bg-white text-w3-nacht font-sans",
        },
      }}
      {...props}
    />
  );
}
