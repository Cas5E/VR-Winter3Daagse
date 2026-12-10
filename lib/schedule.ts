import type { ScheduleSlot } from "@/lib/types";

function parseMinutes(value: string) {
  const match = value.trim().match(/^(\d{1,2})[:.](\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function amsterdamMinutes(date = new Date()) {
  const parts = new Intl.DateTimeFormat("nl-NL", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Europe/Amsterdam",
  }).formatToParts(date);
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? "0");
  const minute = Number(
    parts.find((part) => part.type === "minute")?.value ?? "0",
  );
  return hour * 60 + minute;
}

function amsterdamDateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Europe/Amsterdam",
  }).formatToParts(date);
  const y = parts.find((part) => part.type === "year")?.value ?? "1970";
  const m = parts.find((part) => part.type === "month")?.value ?? "01";
  const d = parts.find((part) => part.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

function slotContains(slot: ScheduleSlot, nowMin: number) {
  const from = parseMinutes(slot.from);
  const to = parseMinutes(slot.to);
  if (from == null || to == null) return false;
  if (from === to) return nowMin === from;
  // Overnight blocks (bijv. 22:00–03:00)
  if (from < to) return nowMin >= from && nowMin < to;
  return nowMin >= from || nowMin < to;
}

function addDays(dateKey: string, days: number) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function slotOnDate(slot: ScheduleSlot, dateKey: string, nowMin: number) {
  const slotDate = (slot.date ?? "").trim();
  if (!slotDate) return true;
  if (slotDate === dateKey) return true;
  // Nachtblok (22:00–03:00): na middernacht hoort bij startdatum + 1.
  const from = parseMinutes(slot.from);
  const to = parseMinutes(slot.to);
  if (from != null && to != null && from > to && nowMin < to) {
    return addDays(slotDate, 1) === dateKey;
  }
  return false;
}

function usableSlots(slots: ScheduleSlot[]) {
  return slots.filter(
    (slot) =>
      slot.dj.trim() ||
      slot.title.trim() ||
      slot.from.trim() ||
      slot.to.trim(),
  );
}

export function formatSlotRange(slot: ScheduleSlot) {
  const from = slot.from.trim() || "—";
  const to = slot.to.trim() || "—";
  return `${from} – ${to}`;
}

export function formatGuests(slot: ScheduleSlot) {
  const names = slot.guests.map((name) => name.trim()).filter(Boolean);
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} en ${names[1]}`;
  return `${names.slice(0, -1).join(", ")} en ${names[names.length - 1]}`;
}

export function emptyScheduleSlot(): ScheduleSlot {
  return {
    id:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `slot-${Date.now()}`,
    date: "",
    from: "",
    to: "",
    title: "",
    dj: "",
    guests: ["", "", ""],
  };
}

export type SchedulePick = {
  slot: ScheduleSlot;
  kind: "now" | "next";
};

function findNextSlot(
  usable: ScheduleSlot[],
  nowMin: number,
  excludeId?: string,
): ScheduleSlot | null {
  let best: { slot: ScheduleSlot; wait: number } | null = null;
  for (const slot of usable) {
    if (excludeId && slot.id === excludeId) continue;
    const from = parseMinutes(slot.from);
    if (from == null) continue;
    const wait = (from - nowMin + 24 * 60) % (24 * 60);
    if (wait === 0) continue;
    if (!best || wait < best.wait) best = { slot, wait };
  }
  return best?.slot ?? null;
}

/** Huidig blok, of anders het eerstvolgende. */
export function pickScheduleSlot(
  slots: ScheduleSlot[],
  date = new Date(),
): SchedulePick | null {
  const pair = pickSchedulePair(slots, date);
  if (pair.now) return { slot: pair.now, kind: "now" };
  if (pair.next) return { slot: pair.next, kind: "next" };
  return null;
}

/**
 * Beide: huidige uitzending + volgende.
 * Blokken met datum tellen alleen op die dag; zonder datum altijd.
 */
export function pickSchedulePair(
  slots: ScheduleSlot[],
  date = new Date(),
): { now: ScheduleSlot | null; next: ScheduleSlot | null } {
  const dateKey = amsterdamDateKey(date);
  const nowMin = amsterdamMinutes(date);
  const usable = usableSlots(slots).filter((slot) =>
    slotOnDate(slot, dateKey, nowMin),
  );
  if (usable.length === 0) return { now: null, next: null };
  const current = usable.find((slot) => slotContains(slot, nowMin)) ?? null;
  const next = findNextSlot(usable, nowMin, current?.id);

  if (current) return { now: current, next };

  if (next) return { now: null, next };

  const fallback = usable.find((slot) => slot.dj.trim() || slot.title.trim());
  return { now: fallback ?? null, next: null };
}
