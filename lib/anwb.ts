import type { TrafficItem } from "@/lib/types";

const ANWB_INCIDENTS_URL =
  "https://api.anwb.nl/routing/v1/incidents/incidents-desktop";

const CLOSED_JAM_TYPES = new Set(["road-closed"]);

type AnwbIncident = {
  id?: number | string;
  road?: string;
  incidentType?: string;
  from?: string;
  to?: string;
  delay?: number;
  distance?: number;
  label?: string;
  HM?: number;
};

type AnwbSegment = {
  jams?: AnwbIncident[];
  radars?: AnwbIncident[];
};

type AnwbRoad = {
  road?: string;
  segments?: AnwbSegment[];
};

type AnwbResponse = {
  success?: boolean;
  dateTime?: string;
  roads?: AnwbRoad[];
};

export function formatTrafficRoute(item: TrafficItem) {
  const from = item.from.trim();
  const to = item.to.trim();
  const route = from && to && from !== to ? `${from} → ${to}` : from || to;
  if (!route) return "Locatie onbekend.";
  return route.endsWith(".") ? route : `${route}.`;
}

/** Vertraging als +6min, leeg als er geen filetijd is. */
export function formatTrafficDelay(item: TrafficItem) {
  if (item.kind !== "jam" || item.delayMin == null || item.delayMin <= 0) {
    return "";
  }
  return `+${item.delayMin}min`;
}

export function formatTrafficMeta(item: TrafficItem) {
  if (item.kind === "radar") {
    const parts = ["Flitser"];
    if (item.hectometer != null) {
      parts.push(
        `hm ${item.hectometer.toLocaleString("nl-NL", {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        })}`,
      );
    }
    return parts.join(" · ");
  }

  const parts: string[] = [];
  if (item.lengthKm != null && item.lengthKm > 0) {
    parts.push(
      `${item.lengthKm.toLocaleString("nl-NL", { maximumFractionDigits: 1 })} km`,
    );
  }
  return parts.join(" · ");
}

function isClosedJam(incident: AnwbIncident) {
  return (
    CLOSED_JAM_TYPES.has(incident.incidentType ?? "") ||
    incident.label === "closed"
  );
}

function toItem(
  road: string,
  incident: AnwbIncident,
  index: number,
  kind: TrafficItem["kind"],
): TrafficItem {
  const delayMin =
    typeof incident.delay === "number" && incident.delay > 0
      ? Math.ceil(incident.delay / 60)
      : null;
  const lengthKm =
    typeof incident.distance === "number" && incident.distance > 0
      ? Math.round(incident.distance / 100) / 10
      : null;
  const hectometer =
    typeof incident.HM === "number" && Number.isFinite(incident.HM)
      ? incident.HM
      : null;

  return {
    id: String(incident.id ?? `${kind}-${road}-${index}`),
    road: incident.road?.trim() || road.trim() || "—",
    from: incident.from?.trim() ?? "",
    to: incident.to?.trim() ?? "",
    delayMin,
    lengthKm,
    kind,
    hectometer,
  };
}

function pushUnique(
  items: TrafficItem[],
  seen: Set<string>,
  item: TrafficItem,
) {
  if (seen.has(item.id)) return;
  seen.add(item.id);
  items.push(item);
}

export async function fetchAnwbJams(): Promise<
  | { ok: true; items: TrafficItem[]; dateTime: string }
  | { ok: false; message: string }
> {
  try {
    const response = await fetch(ANWB_INCIDENTS_URL, {
      cache: "no-store",
      headers: {
        Accept: "application/json",
        Referer: "https://www.anwb.nl/verkeer/filelijst",
      },
      signal: AbortSignal.timeout(12_000),
    });

    if (!response.ok) {
      return {
        ok: false,
        message: `ANWB gaf HTTP ${response.status}. Probeer het zo opnieuw.`,
      };
    }

    const data = (await response.json()) as AnwbResponse;
    const items: TrafficItem[] = [];
    const seen = new Set<string>();

    for (const road of data.roads ?? []) {
      const roadName = road.road?.trim() || "—";
      for (const segment of road.segments ?? []) {
        for (const [index, jam] of (segment.jams ?? []).entries()) {
          if (isClosedJam(jam)) continue;
          pushUnique(items, seen, toItem(roadName, jam, index, "jam"));
        }
        for (const [index, radar] of (segment.radars ?? []).entries()) {
          pushUnique(items, seen, toItem(roadName, radar, index, "radar"));
        }
      }
    }

    items.sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === "jam" ? -1 : 1;
      if (a.kind === "jam") {
        const delay = (b.delayMin ?? -1) - (a.delayMin ?? -1);
        if (delay !== 0) return delay;
        const length = (b.lengthKm ?? -1) - (a.lengthKm ?? -1);
        if (length !== 0) return length;
      }
      const road = a.road.localeCompare(b.road, "nl");
      if (road !== 0) return road;
      return (a.hectometer ?? 0) - (b.hectometer ?? 0);
    });

    return {
      ok: true,
      items,
      dateTime: data.dateTime ?? new Date().toISOString(),
    };
  } catch {
    return {
      ok: false,
      message: "ANWB-filelijst kon niet worden geladen.",
    };
  }
}

export function formatAnwbStamp(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("nl-NL", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Amsterdam",
  }).format(date);
}
