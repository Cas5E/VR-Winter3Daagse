import { fetchAnwbJams, formatAnwbStamp } from "@/lib/anwb";
import { lookupDeezerCover } from "@/lib/deezer";
import { DEFAULT_STATE } from "@/lib/defaults";
import { snapMs } from "@/lib/fps";
import { loadMacroRulesSync, saveMacroRules } from "@/lib/macro-persist";
import {
  isEmptyOverlayPatch,
  normalizeMacroRules,
  patchFromMacro,
  ruleMatchesMacro,
} from "@/lib/macro-rules";
import { fetchNieuwsHeadlines } from "@/lib/nieuws";
import {
  omniplayerDedupKey,
  parseOmniPlayerMixTiming,
  parseOmniPlayerTrack,
  readOmniPlayerMacro,
  shouldHideTitlesNearEnd,
} from "@/lib/omniplayer-parse";
import { normalizeTickerSpeed } from "@/lib/ticker-speed";
import type { OverlayPatch, OverlayState } from "@/lib/types";

type Listener = (state: OverlayState) => void;

type Store = {
  state: OverlayState;
  listeners: Set<Listener>;
  timersStarted: boolean;
};

/** Patches die changedAt niet mogen bump'en (geen nieuwe titel-animatie). */
const SOFT_NP_KEYS = new Set([
  "coverUrl",
  "coverUrlBig",
  "album",
  "runtimeMs",
  "positionMs",
  "endsAt",
  "titlesHeldOff",
]);

const omniDedupGlobal = globalThis as typeof globalThis & {
  __olLastOmniKey?: string;
};

function rememberOmniKey(key: string) {
  omniDedupGlobal.__olLastOmniKey = key;
}

type HoldKey = "lowerThird" | "guest" | "comingUp";

const HOLD_KEYS: HoldKey[] = ["lowerThird", "guest", "comingUp"];

const holdGlobal = globalThis as typeof globalThis & {
  __olHoldTimers?: Partial<Record<HoldKey, ReturnType<typeof setTimeout>>>;
};

function getHoldTimers() {
  if (!holdGlobal.__olHoldTimers) holdGlobal.__olHoldTimers = {};
  return holdGlobal.__olHoldTimers;
}

function clearHold(key: HoldKey) {
  const timers = getHoldTimers();
  if (timers[key] != null) {
    clearTimeout(timers[key]);
    delete timers[key];
  }
}

function scheduleHold(key: HoldKey, holdSec: number) {
  clearHold(key);
  if (holdSec <= 0) return;
  const ms = snapMs(holdSec * 1000);
  getHoldTimers()[key] = setTimeout(() => {
    delete getHoldTimers()[key];
    patchState({ [key]: { visible: false } } as OverlayPatch);
  }, ms);
}

function syncHoldTimers(
  previous: OverlayState,
  next: OverlayState,
  patch: OverlayPatch,
) {
  for (const key of HOLD_KEYS) {
    const isOn = next[key].visible;
    if (!isOn) {
      clearHold(key);
      continue;
    }
    const turnedOn = !previous[key].visible;
    const recued = patch[key]?.visible === true;
    const holdChanged = typeof patch[key]?.holdSec === "number";
    if (turnedOn || recued || holdChanged) {
      scheduleHold(key, next[key].holdSec);
    }
  }
}

function withHoldSec<T extends { holdSec?: number }>(block: T, fallback: number): T {
  if (typeof block.holdSec === "number" && Number.isFinite(block.holdSec)) {
    return block;
  }
  return { ...block, holdSec: fallback };
}

function normalizeSlots(slots: OverlayState["schedule"]["slots"]) {
  return slots.map((slot) => ({
    ...slot,
    date: slot.date ?? "",
    title: slot.title ?? "",
    guests: [slot.guests?.[0] ?? "", slot.guests?.[1] ?? "", slot.guests?.[2] ?? ""],
  }));
}

type TimedVisible = {
  visible: boolean;
  holdSec: number;
  intervalSec: number;
  nextAt: number;
  hideAt: number;
};

function normalizeTimedVisible<T extends TimedVisible>(
  current: T,
  patch: Partial<T>,
  extra: Partial<T> = {},
): T {
  const merged = {
    ...current,
    ...patch,
    ...extra,
  } as T;

  const hold = merged.holdSec ?? 0;
  let interval = merged.intervalSec ?? 0;
  if (!Number.isFinite(interval)) interval = 0;
  interval = Math.max(0, Math.round(interval));
  if (interval > 0 && hold > 0 && interval < hold) interval = hold;

  const now = Date.now();

  if (typeof patch.intervalSec === "number" && interval > 0 && !merged.visible) {
    merged.visible = true;
  }

  const turningOn =
    patch.visible === true || (!current.visible && merged.visible);

  let hideAt = 0;
  let nextAt = 0;

  if (merged.visible) {
    if (hold > 0) {
      hideAt =
        turningOn ||
        typeof patch.holdSec === "number" ||
        !(current.hideAt > now)
          ? now + snapMs(hold * 1000)
          : current.hideAt;
    }
    if (interval > 0) {
      nextAt =
        turningOn || typeof patch.intervalSec === "number"
          ? now + snapMs(interval * 1000)
          : typeof patch.nextAt === "number"
            ? patch.nextAt
            : (current.nextAt ?? 0);
    }
  } else if (interval > 0) {
    nextAt =
      current.nextAt > now + 50
        ? current.nextAt
        : now + snapMs(Math.max(interval - Math.max(hold, 0), 1) * 1000);
  }

  return { ...merged, intervalSec: interval, nextAt, hideAt };
}

function normalizeTraffic(
  current: OverlayState["traffic"],
  patch: Partial<OverlayState["traffic"]>,
): OverlayState["traffic"] {
  return normalizeTimedVisible(current, patch, {
    items: patch.items ?? current.items,
  });
}

function normalizeSchedule(
  current: OverlayState["schedule"],
  patch: Partial<OverlayState["schedule"]>,
): OverlayState["schedule"] {
  let rotateSec = patch.rotateSec ?? current.rotateSec ?? 0;
  if (!Number.isFinite(rotateSec)) rotateSec = 0;
  rotateSec = Math.max(0, Math.round(rotateSec));

  return normalizeTimedVisible(current, patch, {
    slots: normalizeSlots(patch.slots ?? current.slots),
    rotateSec,
  });
}

const overlayClockGlobal = globalThis as typeof globalThis & {
  __olOverlayClock?: ReturnType<typeof setInterval>;
  __olOverlayClockBusy?: boolean;
};

function tickTimedBlock(
  key: "traffic" | "schedule",
  block: TimedVisible,
): boolean {
  const now = Date.now();
  if (block.visible && block.holdSec > 0 && block.hideAt > 0 && now >= block.hideAt) {
    patchState({ [key]: { visible: false, hideAt: 0 } } as OverlayPatch);
    return true;
  }
  if (!block.visible && block.intervalSec > 0 && block.nextAt > 0 && now >= block.nextAt) {
    patchState({ [key]: { visible: true } } as OverlayPatch);
    return true;
  }
  return false;
}

function runOverlayClock() {
  if (overlayClockGlobal.__olOverlayClockBusy) return;
  overlayClockGlobal.__olOverlayClockBusy = true;
  try {
    const state = getState();
    if (tickTimedBlock("traffic", state.traffic)) return;
    tickTimedBlock("schedule", state.schedule);
  } finally {
    overlayClockGlobal.__olOverlayClockBusy = false;
  }
}

function ensureTrafficClock() {
  if (overlayClockGlobal.__olOverlayClock != null) return;
  overlayClockGlobal.__olOverlayClock = setInterval(runOverlayClock, 200);
}

const globalStore = globalThis as typeof globalThis & {
  __olBroadcast?: Store;
};

function createStore(): Store {
  return {
    state: { ...DEFAULT_STATE, updatedAt: Date.now() },
    listeners: new Set(),
    timersStarted: false,
  };
}

function getStore(): Store {
  if (!globalStore.__olBroadcast) {
    globalStore.__olBroadcast = createStore();
  }
  const store = globalStore.__olBroadcast;
  if (!store.state.traffic) {
    store.state = {
      ...store.state,
      traffic: { ...DEFAULT_STATE.traffic },
    };
  }
  if (typeof store.state.lowerThird.holdSec !== "number") {
    store.state.lowerThird = withHoldSec(
      store.state.lowerThird,
      DEFAULT_STATE.lowerThird.holdSec,
    );
  }
  if (typeof store.state.guest.holdSec !== "number") {
    store.state.guest = withHoldSec(store.state.guest, DEFAULT_STATE.guest.holdSec);
  }
  if (typeof store.state.comingUp.holdSec !== "number") {
    store.state.comingUp = withHoldSec(
      store.state.comingUp,
      DEFAULT_STATE.comingUp.holdSec,
    );
  }
  if (typeof store.state.traffic.holdSec !== "number") {
    store.state.traffic = withHoldSec(
      store.state.traffic,
      DEFAULT_STATE.traffic.holdSec,
    );
  }
  if (typeof store.state.traffic.intervalSec !== "number") {
    store.state.traffic = {
      ...store.state.traffic,
      intervalSec: DEFAULT_STATE.traffic.intervalSec,
    };
  }
  if (typeof store.state.traffic.nextAt !== "number") {
    store.state.traffic = {
      ...store.state.traffic,
      nextAt: DEFAULT_STATE.traffic.nextAt,
    };
  }
  if (typeof store.state.traffic.hideAt !== "number") {
    store.state.traffic = {
      ...store.state.traffic,
      hideAt: DEFAULT_STATE.traffic.hideAt,
    };
  }
  if (!store.state.schedule) {
    store.state = {
      ...store.state,
      schedule: { ...DEFAULT_STATE.schedule },
    };
  }
  if (typeof store.state.schedule.holdSec !== "number") {
    store.state.schedule = {
      ...store.state.schedule,
      holdSec: DEFAULT_STATE.schedule.holdSec,
    };
  }
  if (typeof store.state.schedule.intervalSec !== "number") {
    store.state.schedule = {
      ...store.state.schedule,
      intervalSec: DEFAULT_STATE.schedule.intervalSec,
    };
  }
  if (typeof store.state.schedule.nextAt !== "number") {
    store.state.schedule = {
      ...store.state.schedule,
      nextAt: DEFAULT_STATE.schedule.nextAt,
    };
  }
  if (typeof store.state.schedule.hideAt !== "number") {
    store.state.schedule = {
      ...store.state.schedule,
      hideAt: DEFAULT_STATE.schedule.hideAt,
    };
  }
  if (typeof store.state.schedule.rotateSec !== "number") {
    store.state.schedule = {
      ...store.state.schedule,
      rotateSec: DEFAULT_STATE.schedule.rotateSec,
    };
  }
  if (
    store.state.schedule.slots.some(
      (slot) =>
        typeof slot.title !== "string" || typeof slot.date !== "string",
    )
  ) {
    store.state.schedule = {
      ...store.state.schedule,
      slots: normalizeSlots(store.state.schedule.slots),
    };
  }
  if ((store.state.nowPlaying.source as string) === "demo") {
    store.state = {
      ...DEFAULT_STATE,
      traffic: store.state.traffic ?? DEFAULT_STATE.traffic,
      updatedAt: Date.now(),
    };
  }
  if ((store.state.nowPlaying.source as string) === "icecast") {
    store.state.nowPlaying = {
      ...store.state.nowPlaying,
      source: "manual",
    };
  }
  if (typeof store.state.nowPlaying.titleId !== "string") {
    store.state.nowPlaying = {
      ...store.state.nowPlaying,
      titleId: DEFAULT_STATE.nowPlaying.titleId,
    };
  }
  if (typeof store.state.nowPlaying.macro !== "string") {
    store.state.nowPlaying = {
      ...store.state.nowPlaying,
      macro: DEFAULT_STATE.nowPlaying.macro,
    };
  }
  if (typeof store.state.nowPlaying.runtimeMs !== "number") {
    store.state.nowPlaying = {
      ...store.state.nowPlaying,
      runtimeMs: DEFAULT_STATE.nowPlaying.runtimeMs,
      positionMs: DEFAULT_STATE.nowPlaying.positionMs,
      endsAt: DEFAULT_STATE.nowPlaying.endsAt,
      titlesHeldOff: DEFAULT_STATE.nowPlaying.titlesHeldOff,
    };
  }
  if (typeof store.state.nowPlaying.titlesHeldOff !== "boolean") {
    store.state.nowPlaying = {
      ...store.state.nowPlaying,
      titlesHeldOff: DEFAULT_STATE.nowPlaying.titlesHeldOff,
    };
  }
  if (typeof store.state.omniplayerStatus !== "string") {
    store.state = {
      ...store.state,
      omniplayerStatus: DEFAULT_STATE.omniplayerStatus,
      omniplayerMessage: DEFAULT_STATE.omniplayerMessage,
    };
  }
  if (!Array.isArray(store.state.macroRules)) {
    store.state = {
      ...store.state,
      macroRules: loadMacroRulesSync() ?? DEFAULT_STATE.macroRules,
    };
  }
  return store;
}

function emit() {
  const store = getStore();
  for (const listener of store.listeners) {
    listener(store.state);
  }
}

export function getState(): OverlayState {
  return getStore().state;
}

export function subscribe(listener: Listener): () => void {
  const store = getStore();
  store.listeners.add(listener);
  return () => {
    store.listeners.delete(listener);
  };
}

function isSoftNowPlayingPatch(patch: Partial<OverlayState["nowPlaying"]>) {
  const keys = Object.keys(patch).filter(
    (key) => patch[key as keyof typeof patch] !== undefined,
  );
  return keys.length > 0 && keys.every((key) => SOFT_NP_KEYS.has(key));
}

export function patchState(patch: OverlayPatch): OverlayState {
  const store = getStore();
  const current = store.state;

  let nextNowPlaying = patch.nowPlaying
    ? {
        ...current.nowPlaying,
        ...patch.nowPlaying,
        changedAt: isSoftNowPlayingPatch(patch.nowPlaying)
          ? current.nowPlaying.changedAt
          : Date.now(),
      }
    : current.nowPlaying;

  // Panel/manual: geen OmniPlayer end-hide of runtime meenemen.
  if (patch.nowPlaying?.source === "manual") {
    rememberOmniKey("");
    nextNowPlaying = {
      ...nextNowPlaying,
      source: "manual",
      titleId: patch.nowPlaying.titleId ?? "",
      runtimeMs: 0,
      positionMs: 0,
      endsAt: 0,
      titlesHeldOff: false,
    };
  }

  store.state = {
    ...current,
    ...patch,
    nowPlaying: nextNowPlaying,
    lowerThird: patch.lowerThird
      ? { ...current.lowerThird, ...patch.lowerThird }
      : current.lowerThird,
    guest: patch.guest ? { ...current.guest, ...patch.guest } : current.guest,
    comingUp: patch.comingUp
      ? {
          ...current.comingUp,
          ...patch.comingUp,
          items: patch.comingUp.items ?? current.comingUp.items,
        }
      : current.comingUp,
    traffic: patch.traffic
      ? normalizeTraffic(current.traffic, patch.traffic)
      : current.traffic,
    schedule: patch.schedule
      ? normalizeSchedule(current.schedule, patch.schedule)
      : current.schedule,
    ticker: patch.ticker
      ? {
          ...current.ticker,
          ...patch.ticker,
          items: patch.ticker.items ?? current.ticker.items,
          speed: normalizeTickerSpeed(
            patch.ticker.speed ?? current.ticker.speed,
          ),
        }
      : current.ticker,
    macroRules: patch.macroRules
      ? normalizeMacroRules(patch.macroRules)
      : current.macroRules,
    updatedAt: Date.now(),
  };

  if (patch.macroRules) {
    void saveMacroRules(store.state.macroRules);
  }

  syncHoldTimers(current, store.state, patch);
  emit();
  ensureTrafficClock();
  runOverlayClock();
  return store.state;
}

/** Haalt Deezer-cover_medium erbij voordat now-playing de overlays in gaat. */
export async function patchStateWithCover(
  patch: OverlayPatch,
): Promise<OverlayState> {
  if (!patch.nowPlaying) return patchState(patch);
  if (isSoftNowPlayingPatch(patch.nowPlaying)) return patchState(patch);

  const current = getStore().state.nowPlaying;
  const title = patch.nowPlaying.title ?? current.title;
  const artist = patch.nowPlaying.artist ?? current.artist;
  const cover = await lookupDeezerCover(artist, title);

  return patchState({
    ...patch,
    nowPlaying: {
      ...patch.nowPlaying,
      coverUrl: cover?.coverUrl ?? "",
      coverUrlBig: cover?.coverUrlBig ?? "",
      album: cover?.album ?? "",
    },
  });
}

export function setOmniplayerStatus(
  status: OverlayState["omniplayerStatus"],
  message: string,
) {
  const store = getStore();
  store.state = {
    ...store.state,
    omniplayerStatus: status,
    omniplayerMessage: message,
    updatedAt: Date.now(),
  };
  emit();
}

export async function refreshTraffic(): Promise<OverlayState> {
  const result = await fetchAnwbJams();
  if (result.ok) {
    const stamp = formatAnwbStamp(result.dateTime);
    const jams = result.items.filter((item) => item.kind === "jam").length;
    const radars = result.items.filter((item) => item.kind === "radar").length;
    const parts: string[] = [];
    if (jams > 0) parts.push(`${jams} ${jams === 1 ? "file" : "files"}`);
    if (radars > 0) {
      parts.push(`${radars} ${radars === 1 ? "flitser" : "flitsers"}`);
    }
    return patchState({
      traffic: {
        items: result.items,
        status: "ok",
        message:
          parts.length === 0
            ? `Geen files of flitsers${stamp ? ` · ${stamp}` : ""}.`
            : `${parts.join(" · ")} · ANWB${stamp ? ` ${stamp}` : ""}.`,
      },
    });
  }

  return patchState({
    traffic: {
      status: "error",
      message: result.message,
    },
  });
}

/** Vult de ticker met koppen van winter3daagse.nl. */
export async function refreshTickerFromNieuws(): Promise<{
  state: OverlayState;
  ok: boolean;
  message: string;
}> {
  const result = await fetchNieuwsHeadlines();
  if (!result.ok) {
    return {
      state: getState(),
      ok: false,
      message: result.message,
    };
  }

  const state = patchState({
    ticker: {
      items: result.items,
      kicker: "winter3daagse.nl",
      visible: true,
    },
  });

  return {
    state,
    ok: true,
    message: `${result.items.length} koppen van ${result.source}.`,
  };
}

export async function applyNowPlaying(
  title: string,
  artist: string,
  source: OverlayState["nowPlaying"]["source"],
  extra?: string,
  fields?: {
    titleId?: string;
    macro?: string;
    runtimeMs?: number;
    positionMs?: number;
    endsAt?: number;
    titlesHeldOff?: boolean;
  },
) {
  const current = getStore().state.nowPlaying;
  const titleId = fields?.titleId ?? (source === "manual" ? "" : current.titleId);
  const macro = fields?.macro ?? (source === "manual" ? "" : current.macro);
  const runtimeMs =
    fields?.runtimeMs ?? (source === "manual" ? 0 : current.runtimeMs);
  const positionMs =
    fields?.positionMs ?? (source === "manual" ? 0 : current.positionMs);
  const endsAt = fields?.endsAt ?? (source === "manual" ? 0 : current.endsAt);
  const titlesHeldOff =
    fields?.titlesHeldOff ?? (source === "manual" ? false : current.titlesHeldOff);
  if (
    current.title === title &&
    current.artist === artist &&
    current.source === source &&
    current.titleId === titleId &&
    current.macro === macro &&
    current.coverUrl &&
    current.runtimeMs === runtimeMs &&
    current.positionMs === positionMs &&
    current.endsAt === endsAt &&
    current.titlesHeldOff === titlesHeldOff
  ) {
    return;
  }

  const cover = await lookupDeezerCover(artist, title);
  patchState({
    nowPlaying: {
      title,
      artist,
      source,
      extra: extra ?? current.extra,
      titleId,
      macro,
      runtimeMs,
      positionMs,
      endsAt,
      titlesHeldOff,
      coverUrl: cover?.coverUrl ?? "",
      coverUrlBig: cover?.coverUrlBig ?? "",
      album: cover?.album ?? "",
    },
  });
}

export type OmniPlayerApplyResult = {
  applied: boolean;
  duplicate: boolean;
  titleId: string;
  artist: string;
  title: string;
  macro: string;
  message: string;
};

function skipOmniResult(
  message: string,
  track?: { titleId: string; artist: string; title: string; macro: string },
): OmniPlayerApplyResult {
  const state = getState();
  const alreadyOn =
    state.nowPlaying.source === "omniplayer" && Boolean(state.nowPlaying.title);
  if (!alreadyOn) {
    setOmniplayerStatus("error", message);
  }
  return {
    applied: false,
    duplicate: alreadyOn,
    titleId: track?.titleId ?? "",
    artist: track?.artist ?? "",
    title: track?.title ?? "",
    macro: track?.macro ?? "",
    message: alreadyOn ? state.omniplayerMessage : getState().omniplayerMessage,
  };
}

function applyOmniplayerMacro(macro: string) {
  const patch = patchFromMacro(macro, getState().macroRules);
  if (isEmptyOverlayPatch(patch)) return;
  patchState(patch);
  if (patch.traffic?.visible === true) {
    void refreshTraffic();
  }
}

function clearOmniNowPlaying(message: string) {
  rememberOmniKey("");
  patchState({
    nowPlaying: {
      title: "",
      artist: "",
      titleId: "",
      macro: "",
      coverUrl: "",
      coverUrlBig: "",
      album: "",
      extra: "",
      source: "omniplayer",
      runtimeMs: 0,
      positionMs: 0,
      endsAt: 0,
      titlesHeldOff: false,
    },
  });
  setOmniplayerStatus("ok", message);
}

export async function applyOmniPlayerJson(
  json: unknown,
): Promise<OmniPlayerApplyResult> {
  const parsed = parseOmniPlayerTrack(json);
  const macro = parsed.ok ? parsed.track.macro : readOmniPlayerMacro(json);

  if (!parsed.ok) {
    // Alleen OmniPlayer-POST: lege MM1/MM2 triggert geen titel en wist Omni-now-playing.
    // Handmatig via panel blijft onaangeroerd.
    if (macro) {
      applyOmniplayerMacro(macro);
    }
    if (getState().nowPlaying.source === "omniplayer") {
      const hadTitle = Boolean(
        getState().nowPlaying.title.trim() ||
          getState().nowPlaying.artist.trim(),
      );
      if (hadTitle) {
        clearOmniNowPlaying(
          macro
            ? `MM1/MM2 leeg — now playing gewist · macro ${macro}`
            : parsed.reason === "empty"
              ? "MM1/MM2 leeg — now playing gewist."
              : "Geen current — now playing gewist.",
        );
        return {
          applied: true,
          duplicate: false,
          titleId: "",
          artist: "",
          title: "",
          macro,
          message: getState().omniplayerMessage,
        };
      }
    }
    if (macro) {
      setOmniplayerStatus("ok", `Macro ${macro} uitgevoerd (geen titel/artiest).`);
      return {
        applied: false,
        duplicate: false,
        titleId: "",
        artist: "",
        title: "",
        macro,
        message: getState().omniplayerMessage,
      };
    }
    return skipOmniResult(
      parsed.reason === "empty"
        ? "MM1/MM2 leeg — geen now playing."
        : "Geen current-item in OmniPlayer-JSON — overgeslagen.",
    );
  }

  const track = parsed.track;
  const timing = parseOmniPlayerMixTiming(json);

  const current = getState().nowPlaying;
  const incomingKey = omniplayerDedupKey(track);
  const currentKey =
    current.source === "omniplayer"
      ? omniplayerDedupKey({
          titleId: current.titleId,
          artist: current.artist,
          title: current.title,
          macro: current.macro,
        })
      : "";
  const lastKey = omniDedupGlobal.__olLastOmniKey ?? "";

  if (incomingKey && (incomingKey === lastKey || incomingKey === currentKey)) {
    // Zelfde TitleID: timing bijwerken, maar titels niet opnieuw tonen
    // als we al in de last-20s / einde-plaat zaten (geen "revival" na stop).
    if (timing) {
      const nearEnd =
        shouldHideTitlesNearEnd(timing.endsAt) ||
        shouldHideTitlesNearEnd(current.endsAt);
      const titlesHeldOff = current.titlesHeldOff || nearEnd;
      let endsAt = timing.endsAt;
      if (titlesHeldOff && current.endsAt > 0) {
        // Nooit endsAt verder de toekomst in duwen (bv. position=0 reset).
        endsAt = Math.min(endsAt, current.endsAt);
      }
      patchState({
        nowPlaying: {
          runtimeMs: timing.runtimeMs || timing.durationMs,
          positionMs: timing.positionMs,
          endsAt,
          titlesHeldOff,
        },
      });
    }
    setOmniplayerStatus(
      "skipped",
      `Dubbele TitleID ${track.titleId || "(geen)"} — now playing ongewijzigd.`,
    );
    return {
      applied: false,
      duplicate: true,
      titleId: track.titleId,
      artist: track.artist,
      title: track.title,
      macro: track.macro,
      message: getState().omniplayerMessage,
    };
  }

  rememberOmniKey(incomingKey);
  void applyNowPlaying(track.title, track.artist, "omniplayer", undefined, {
    titleId: track.titleId,
    macro: track.macro,
    runtimeMs: timing?.runtimeMs || timing?.durationMs || 0,
    positionMs: timing?.positionMs ?? 0,
    endsAt: timing?.endsAt ?? 0,
    titlesHeldOff: false,
  });
  if (track.macro) {
    applyOmniplayerMacro(track.macro);
  }
  const matched = getState().macroRules.filter((rule) =>
    ruleMatchesMacro(track.macro, rule.word),
  );
  setOmniplayerStatus(
    "ok",
    track.macro
      ? `${track.artist} — ${track.title} · TitleID ${track.titleId || "–"} · macro ${track.macro}${
          matched.length ? ` → ${matched.length} overlay${matched.length === 1 ? "" : "s"}` : ""
        }`
      : `${track.artist} — ${track.title} · TitleID ${track.titleId || "–"}`,
  );
  return {
    applied: true,
    duplicate: false,
    titleId: track.titleId,
    artist: track.artist,
    title: track.title,
    macro: track.macro,
    message: getState().omniplayerMessage,
  };
}

export async function ensureCurrentCover() {
  const np = getStore().state.nowPlaying;
  if (!np.title.trim() || !np.artist.trim()) return;
  if (np.coverUrl && np.coverUrlBig) return;
  const cover = await lookupDeezerCover(np.artist, np.title);
  const current = getStore().state.nowPlaying;
  if (current.title !== np.title || current.artist !== np.artist) return;
  if (!cover) return;
  patchState({
    nowPlaying: {
      coverUrl: cover.coverUrl,
      coverUrlBig: cover.coverUrlBig,
      album: cover.album,
    },
  });
}

export function startBackgroundJobs() {
  const store = getStore();
  if (store.timersStarted) return;
  store.timersStarted = true;

  void ensureCurrentCover();

  setInterval(() => {
    void refreshTraffic();
  }, 60_000);

  void refreshTraffic();
  ensureTrafficClock();
}
