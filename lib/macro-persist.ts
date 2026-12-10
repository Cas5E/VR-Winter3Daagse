import { mkdir, writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import path from "node:path";

import {
  normalizeMacroRules,
  type OverlayMacroRule,
} from "@/lib/macro-rules";

function rulesPath() {
  return path.join(process.cwd(), "data", "macro-rules.json");
}

export function loadMacroRulesSync(): OverlayMacroRule[] | null {
  try {
    const raw = readFileSync(rulesPath(), "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    return normalizeMacroRules(parsed as OverlayMacroRule[]);
  } catch {
    return null;
  }
}

export async function saveMacroRules(rules: OverlayMacroRule[]) {
  try {
    const dir = path.join(process.cwd(), "data");
    await mkdir(dir, { recursive: true });
    await writeFile(
      rulesPath(),
      `${JSON.stringify(normalizeMacroRules(rules), null, 2)}\n`,
      "utf8",
    );
  } catch (error) {
    console.error("[macro] regels schrijven mislukt", error);
  }
}
