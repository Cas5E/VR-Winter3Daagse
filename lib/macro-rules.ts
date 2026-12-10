import type {
  OverlayMacroRule,
  OverlayMacroTarget,
  OverlayPatch,
} from "@/lib/types";

export type { OverlayMacroRule, OverlayMacroTarget };

/** Dropdown: duidelijke namen + wat de macro doet. */
export const MACRO_TARGETS: {
  id: OverlayMacroTarget;
  label: string;
  description: string;
}[] = [
  {
    id: "traffic",
    label: "Files & flitsers",
    description: "ANWB file-overlay in of uit beeld",
  },
  {
    id: "schedule",
    label: "Schema / Nu Live",
    description: "Programma-kaart rechtsonder (Nu Live / Straks)",
  },
  {
    id: "ticker",
    label: "Ticker",
    description: "Onderbalk met nieuws of eigen tekst",
  },
  {
    id: "nowPlaying",
    label: "Now playing (balk)",
    description: "Nu te horen-balk 15 seconden tonen",
  },
  {
    id: "nowPlayingFullscreen",
    label: "Now playing (fullscreen)",
    description: "Grote now-playing fullscreen-laag",
  },
  {
    id: "lowerThird",
    label: "Lower third",
    description: "Naamkaart persoon linksonder",
  },
  {
    id: "guest",
    label: "Gastkaart",
    description: "Gast presentator rechts in beeld",
  },
  {
    id: "comingUp",
    label: "Coming up / Straks",
    description: "Programmalijst ‘straks’ rechtsboven",
  },
  {
    id: "logo",
    label: "Logo-bug",
    description: "Winter3Daagse-logo rechtsboven",
  },
  {
    id: "clock",
    label: "Klok",
    description: "Tijd rechts in de ticker, rode cel (Europe/Amsterdam)",
  },
  {
    id: "live",
    label: "Live-badge",
    description: "Rode Live-indicator",
  },
];

const TARGET_IDS = new Set<string>(MACRO_TARGETS.map((item) => item.id));

export function newMacroRuleId() {
  return `macro-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function defaultMacroRules(): OverlayMacroRule[] {
  return [
    {
      id: "macro-verkeer",
      word: "MACRO-VERKEER",
      target: "traffic",
      show: true,
    },
    {
      id: "macro-schema",
      word: "MACRO-SCHEMA",
      target: "schedule",
      show: true,
    },
    {
      id: "macro-ticker",
      word: "MACRO-TICKER",
      target: "ticker",
      show: true,
    },
  ];
}

export function normalizeMacroWord(word: string) {
  return word.trim().toUpperCase();
}

export function macroTargetLabel(target: OverlayMacroTarget) {
  return MACRO_TARGETS.find((item) => item.id === target)?.label ?? target;
}

export function macroTargetDescription(target: OverlayMacroTarget) {
  return MACRO_TARGETS.find((item) => item.id === target)?.description ?? "";
}

export function normalizeMacroRules(rules: OverlayMacroRule[]): OverlayMacroRule[] {
  const seen = new Set<string>();
  const next: OverlayMacroRule[] = [];
  for (const rule of rules) {
    if (!TARGET_IDS.has(rule.target)) continue;
    const id = rule.id.trim() || newMacroRuleId();
    if (seen.has(id)) continue;
    seen.add(id);
    next.push({
      id,
      word: rule.word.trim(),
      target: rule.target,
      show: Boolean(rule.show),
    });
  }
  return next;
}

function tokens(macro: string) {
  return normalizeMacroWord(macro)
    .split(/[,;|/\s]+/)
    .filter(Boolean);
}

export function ruleMatchesMacro(macro: string, word: string) {
  const needle = normalizeMacroWord(word);
  if (!needle) return false;
  const haystack = normalizeMacroWord(macro);
  return haystack === needle || tokens(macro).includes(needle);
}

function withTarget(
  patch: OverlayPatch,
  target: OverlayMacroTarget,
  show: boolean,
): OverlayPatch {
  switch (target) {
    case "traffic":
      return { ...patch, traffic: { ...patch.traffic, visible: show } };
    case "lowerThird":
      return { ...patch, lowerThird: { ...patch.lowerThird, visible: show } };
    case "guest":
      return { ...patch, guest: { ...patch.guest, visible: show } };
    case "comingUp":
      return { ...patch, comingUp: { ...patch.comingUp, visible: show } };
    case "schedule":
      return { ...patch, schedule: { ...patch.schedule, visible: show } };
    case "ticker":
      return { ...patch, ticker: { ...patch.ticker, visible: show } };
    case "nowPlaying":
      return { ...patch, nowPlayingVisible: show };
    case "nowPlayingFullscreen":
      return { ...patch, nowPlayingFullscreen: show };
    case "logo":
      return { ...patch, logoVisible: show };
    case "clock":
      return { ...patch, clockVisible: show };
    case "live":
      return { ...patch, live: show };
  }
}

export function overlayTargetPatch(
  target: OverlayMacroTarget,
  show: boolean,
): OverlayPatch {
  return withTarget({}, target, show);
}

export function patchFromMacro(
  macro: string,
  rules: OverlayMacroRule[],
): OverlayPatch {
  if (!normalizeMacroWord(macro)) return {};
  let patch: OverlayPatch = {};
  for (const rule of rules) {
    if (!ruleMatchesMacro(macro, rule.word)) continue;
    patch = withTarget(patch, rule.target, rule.show);
  }
  return patch;
}

export function isEmptyOverlayPatch(patch: OverlayPatch) {
  return Object.keys(patch).length === 0;
}
