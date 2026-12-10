import Link from "next/link";

import { WinterLogo } from "@/components/brand/winter-logo";
import { StudioHero, StudioShell } from "@/components/studio/studio-shell";
import { winter } from "@/lib/brand";

const OVERLAYS = [
  {
    href: "/overlay",
    title: "Volledige overlay",
    copy: "Alles in één browserbron: logo, klok, now playing, schema, lower third, ticker, coming up en files.",
  },
  {
    href: "/overlay/lower-third",
    title: "Lower third",
    copy: "Titelbalk persoon: winterrood vlak met naam, nachtblauwe regel voor de rol.",
  },
  {
    href: "/overlay/now-playing",
    title: "Now playing",
    copy: "Fade-in bij nieuwe data, 15 seconden in beeld, met Deezer-albumhoes.",
  },
  {
    href: "/overlay/now-playing-full",
    title: "Now playing fullscreen",
    copy: "Alleen de grote now-playing, 15 seconden. Aan via het vinkje op de regietafel.",
  },
  {
    href: "/overlay/logo",
    title: "Logo-bug",
    copy: "Winter3Daagse-logo rechtsboven, transparant.",
  },
  {
    href: "/overlay/clock",
    title: "Klok",
    copy: "Tijd rechts in de ticker: rode cel, even hoog als de balk.",
  },
  {
    href: "/overlay/ticker",
    title: "Ticker",
    copy: "Onderbalk in nachtblauw met witte lopende tekst.",
  },
  {
    href: "/overlay/coming-up",
    title: "Coming up",
    copy: "Programma straks, in een nachtblauw vlak.",
  },
  {
    href: "/overlay/files",
    title: "File-informatie",
    copy: "ANWB files en flitsers. Scrollt als de lijst lang is.",
  },
  {
    href: "/overlay/on-air",
    title: "Schema / on air",
    copy: "DJ en gasten rechtsonder, met van/tot. Rood balkje Nu Live, of Straks voor het volgende blok.",
  },
];

const SWATCHES = [
  ["Winterrood", winter.colors.red],
  ["Donkerrood", winter.colors.darkRed],
  ["Nachtblauw", winter.colors.night],
  ["IJsblauw", winter.colors.ice],
  ["Sneeuwwit", winter.colors.snow],
] as const;

export default function HomePage() {
  return (
    <StudioShell>
      <StudioHero title="Jouw gebaar is onmisbaar.">
        <p>
          Overlays voor live radio en tv, in de huisstijl van {winter.name}.
          Drie dagen lang voor de Voedselbank.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/desk"
            className="inline-flex items-center rounded-full bg-w3-donker px-5 py-3 font-sans text-[15px] font-bold text-white hover:bg-w3-nacht"
          >
            Open de regietafel
          </Link>
          <Link
            href="/knoppen"
            className="inline-flex items-center rounded-full bg-white px-5 py-3 font-sans text-[15px] font-bold text-w3-donker ring-1 ring-w3-lijn hover:bg-w3-ijs"
          >
            Snelknoppen
          </Link>
          <Link
            href="/preview"
            className="inline-flex items-center rounded-full bg-white px-5 py-3 font-sans text-[15px] font-bold text-w3-donker ring-1 ring-w3-lijn hover:bg-w3-ijs"
          >
            Bekijk preview
          </Link>
          <Link
            href="/omniplayer"
            className="inline-flex items-center rounded-full bg-white px-5 py-3 font-sans text-[15px] font-bold text-w3-donker ring-1 ring-w3-lijn hover:bg-w3-ijs"
          >
            OmniPlayer POST-log
          </Link>
        </div>
      </StudioHero>

      <section className="grid gap-6 md:grid-cols-3">
        <Step
          n="01"
          title="OBS-browserbron"
          copy="Voeg een Browser Source toe, 1920×1080, 50 fps. Achtergrond is al transparant — geen Custom CSS nodig."
        />
        <Step
          n="02"
          title="Regietafel openen"
          copy="Op een tweede scherm /desk. Push lower thirds, stuur now playing. Overlays volgen via SSE."
        />
        <Step
          n="03"
          title="Radio koppelen"
          copy="OmniPlayer POST naar /api/omniplayer (HTTP via het domein). MultiMedia 1/2/4 → artiest, titel, macro."
        />
      </section>

      <section className="mt-12">
        <h2 className="font-kop text-3xl text-w3-rood">Overlay-URL&apos;s voor OBS</h2>
        <p className="mt-2 max-w-2xl font-sans text-base text-w3-zacht">
          Breedte 1920, hoogte 1080. Eén scene: gebruik de volledige overlay.
          Liever losse lagen: zet now playing, lower third en logo elk in een eigen bron.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {OVERLAYS.map((overlay) => (
            <Link
              key={overlay.href}
              href={overlay.href}
              className="group rounded-[14px] border border-w3-lijn bg-white p-5"
            >
              <h3 className="font-kop text-2xl text-w3-nacht">{overlay.title}</h3>
              <p className="mt-2 font-sans text-sm text-w3-zacht">{overlay.copy}</p>
              <p className="mt-3 font-mono text-xs text-w3-zacht group-hover:text-w3-donker">
                {overlay.href}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-12 rounded-[14px] border border-w3-lijn bg-white p-6 md:p-8">
        <div className="flex flex-wrap items-center gap-8">
          <WinterLogo className="w-[200px]" />
          <div>
            <h2 className="font-kop text-3xl text-w3-nacht">Huisstijl</h2>
            <p className="mt-2 max-w-xl font-sans text-sm text-w3-zacht">
              {winter.tagline}. Titels in {winter.fonts.heading.web}, lopende tekst
              in {winter.fonts.body.web}. Wit als basis, winterrood als accent.
            </p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          {SWATCHES.map(([label, hex]) => (
            <div key={label} className="w-32">
              <div
                className="h-14 rounded-[14px] border border-w3-lijn"
                style={{ background: hex }}
              />
              <p className="mt-2 text-sm font-semibold text-w3-nacht">{label}</p>
              <p className="text-xs tracking-wide text-w3-zacht uppercase">{hex}</p>
            </div>
          ))}
        </div>
      </section>
    </StudioShell>
  );
}

function Step({
  n,
  title,
  copy,
}: {
  n: string;
  title: string;
  copy: string;
}) {
  return (
    <article className="rounded-[14px] border border-w3-lijn bg-white p-6">
      <p className="font-cta text-xs text-w3-rood">{n}</p>
      <h3 className="mt-2 font-kop text-2xl text-w3-nacht">{title}</h3>
      <p className="mt-2 font-sans text-sm leading-relaxed text-w3-zacht">{copy}</p>
    </article>
  );
}
