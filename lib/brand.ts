/**
 * Winter3Daagse-huisstijl — huisstijl.winter3daagse.nl (versie 1.0).
 * Wit als basis, winterrood als accent, nachtblauw voor tekst en donkere vlakken.
 * Rood op nachtblauw vermijden.
 */

export const W3 = {
  rood: "#E43530",
  donkerrood: "#B8251F",
  nacht: "#1C2B4A",
  ijs: "#DCEBF5",
  sneeuw: "#F5F6F8",
  lijn: "#E3E6EC",
  zacht: "#4B5873",
  zwart: "#000000",
  wit: "#FFFFFF",
} as const;

/** Vlakken in overlays: winterrood of nachtblauw, altijd met witte tekst. */
export const OL = {
  rood: W3.rood,
  wit: W3.wit,
  zwart: W3.nacht,
  charcoal: W3.nacht,
  cream: W3.sneeuw,
  muted: W3.zacht,
} as const;

export const winter = {
  colors: {
    red: W3.rood,
    darkRed: W3.donkerrood,
    night: W3.nacht,
    ice: W3.ijs,
    snow: W3.sneeuw,
    line: W3.lijn,
    soft: W3.zacht,
    black: W3.zwart,
    white: W3.wit,
  },
  fonts: {
    heading: {
      brand: "Open Sans",
      web: "Open Sans",
    },
    body: {
      brand: "Montserrat",
      web: "Montserrat",
    },
  },
  nowPlayingHoldMs: 15_000,
  tagline: "Jouw gebaar is onmisbaar",
  name: "Winter3Daagse",
  site: "https://winter3daagse.nl",
  siteLabel: "winter3daagse.nl",
} as const;
