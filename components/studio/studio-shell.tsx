"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { WinterLogo } from "@/components/brand/winter-logo";
import { winter } from "@/lib/brand";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Studio" },
  { href: "/desk", label: "Regietafel" },
  { href: "/knoppen", label: "Knoppen" },
  { href: "/schema", label: "Schema" },
  { href: "/preview", label: "Preview" },
  { href: "/overlay", label: "Overlay" },
  { href: "/gebruikers", label: "Gebruikers" },
];

export function StudioShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.replace("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="studio-shell flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b border-w3-lijn bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3">
          <Link href="/" className="flex items-center gap-8">
            <WinterLogo className="w-[148px]" />
            <span className="font-sans text-sm font-semibold text-w3-zacht">
              Visual Radio
            </span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <nav className="flex flex-wrap gap-1">
              {NAV.map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "rounded-full px-3 py-2 font-sans text-[13px] font-semibold",
                      active
                        ? "bg-w3-donker text-white"
                        : "text-w3-zacht hover:text-w3-rood",
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <button
              type="button"
              onClick={() => void logout()}
              disabled={loggingOut}
              className="rounded-full px-3 py-2 font-sans text-[13px] font-semibold text-w3-zacht ring-1 ring-w3-lijn hover:bg-w3-ijs disabled:opacity-50"
            >
              {loggingOut ? "…" : "Uitloggen"}
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">{children}</main>
      <footer className="bg-w3-rood text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4 font-sans text-[15px] font-semibold">
          <span>Winter3Daagse · Visual Radio</span>
          <a href={winter.site} className="hover:underline">
            {winter.siteLabel}
          </a>
        </div>
      </footer>
    </div>
  );
}

export function StudioHero({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-10 max-w-3xl">
      <p className="font-cta text-[13px] text-w3-rood">Visual Radio</p>
      <h1 className="font-kop text-4xl text-w3-nacht md:text-5xl">{title}</h1>
      {children ? (
        <div className="mt-4 max-w-2xl font-sans text-base text-w3-zacht md:text-lg">
          {children}
        </div>
      ) : null}
    </div>
  );
}
