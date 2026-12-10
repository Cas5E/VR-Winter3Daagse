"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import {
  Field,
  HoldSecField,
  IntervalCountdown,
  IntervalSecField,
  SecField,
} from "@/components/desk/form-fields";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useBroadcastState } from "@/hooks/use-broadcast-state";
import { emptyScheduleSlot } from "@/lib/schedule";
import type { OverlayState, ScheduleSlot } from "@/lib/types";

function padGuests(slot: ScheduleSlot) {
  return [slot.guests[0] ?? "", slot.guests[1] ?? "", slot.guests[2] ?? ""];
}

function normalizeSchedule(
  value: OverlayState["schedule"] | null | undefined,
): OverlayState["schedule"] {
  return {
    visible: value?.visible ?? false,
    holdSec: value?.holdSec ?? 15,
    intervalSec: value?.intervalSec ?? 0,
    nextAt: value?.nextAt ?? 0,
    hideAt: value?.hideAt ?? 0,
    rotateSec: value?.rotateSec ?? 8,
    slots: (value?.slots ?? []).map((slot) => ({
      ...slot,
      date: slot.date ?? "",
      title: slot.title ?? "",
      guests: padGuests(slot),
    })),
  };
}

export function ScheduleConsole() {
  const { state, connected, error, patch } = useBroadcastState();
  const [draft, setDraft] = useState<OverlayState | null>(null);
  const [saving, setSaving] = useState(false);
  const view = draft ?? state;

  useEffect(() => {
    if (state && !draft) setDraft(state);
  }, [state, draft]);

  const schedule = useMemo(
    () => normalizeSchedule(view?.schedule),
    [view?.schedule],
  );

  async function apply(
    partial: Parameters<typeof patch>[0],
    silent = false,
  ) {
    setSaving(true);
    try {
      const next = await patch(partial);
      setDraft(next);
      if (!silent) toast.success("Schema bijgewerkt");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Opslaan mislukt");
    } finally {
      setSaving(false);
    }
  }

  if (!view) {
    return (
      <div className="rounded-[14px] border border-w3-lijn bg-white p-8">
        <p className="font-sans text-sm tracking-[0.2em] text-w3-donker uppercase">
          Schema
        </p>
        <p className="mt-2 font-kop text-3xl text-w3-nacht">Laden…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border border-w3-lijn bg-white p-4">
        <div>
          <p className="font-cta text-[11px] text-w3-donker">
            {connected ? "Live verbonden" : "Verbinden…"}
          </p>
          <p className="mt-1 font-sans text-sm text-w3-zacht">
            Blokken bewerken · bediening werkt ook vanaf de{" "}
            <Link href="/desk" className="text-w3-donker hover:underline">
              regietafel
            </Link>
            . OBS:{" "}
            <Link
              href="/overlay/on-air"
              className="font-mono text-xs text-w3-nacht hover:text-w3-donker"
            >
              /overlay/on-air
            </Link>
          </p>
        </div>
        <Link
          href="/desk"
          className="inline-flex h-8 items-center border border-border bg-background px-3 text-sm font-medium hover:bg-muted"
        >
          Terug naar regietafel
        </Link>
      </div>

      {error ? (
        <div className="border border-w3-rood bg-w3-ijs px-4 py-3 font-sans text-sm text-w3-donker">
          {error}
        </div>
      ) : null}

      <Card className="rounded-[14px] shadow-none">
        <CardHeader>
          <CardTitle className="font-kop text-2xl text-w3-rood">
            Programma-blokken
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {(schedule.slots ?? []).map((slot, index) => {
            const guests = padGuests(slot);
            const slots = schedule.slots;
            const updateSlot = (next: ScheduleSlot) => {
              const updated = slots.map((item, i) =>
                i === index ? next : item,
              );
              setDraft({
                ...view,
                schedule: { ...schedule, slots: updated },
              });
            };
            return (
              <div
                key={slot.id}
                className="space-y-3 border border-w3-lijn p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-cta text-[11px] text-w3-nacht">
                    Blok {index + 1}
                  </p>
                  {slots.length > 1 ? (
                    <Button
                      type="button"
                      variant="outline"
                      className="h-7 rounded-[14px] px-2 text-xs"
                      onClick={() => {
                        const nextSlots = slots.filter((_, i) => i !== index);
                        const next = { ...schedule, slots: nextSlots };
                        setDraft({ ...view, schedule: next });
                        void apply({ schedule: next }, true);
                      }}
                    >
                      Weg
                    </Button>
                  ) : null}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Datum">
                    <Input
                      type="date"
                      value={slot.date ?? ""}
                      onChange={(e) =>
                        updateSlot({ ...slot, date: e.target.value })
                      }
                      onBlur={() =>
                        void apply(
                          { schedule: { slots: schedule.slots } },
                          true,
                        )
                      }
                    />
                  </Field>
                  <Field label="Programma / show">
                    <Input
                      value={slot.title ?? ""}
                      placeholder="Bijv. Warming-up"
                      onChange={(e) =>
                        updateSlot({ ...slot, title: e.target.value })
                      }
                      onBlur={() =>
                        void apply(
                          { schedule: { slots: schedule.slots } },
                          true,
                        )
                      }
                    />
                  </Field>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Van">
                    <Input
                      type="time"
                      step={60}
                      value={slot.from}
                      onChange={(e) =>
                        updateSlot({ ...slot, from: e.target.value })
                      }
                      onBlur={() =>
                        void apply(
                          { schedule: { slots: schedule.slots } },
                          true,
                        )
                      }
                    />
                  </Field>
                  <Field label="Tot">
                    <Input
                      type="time"
                      step={60}
                      value={slot.to}
                      onChange={(e) =>
                        updateSlot({ ...slot, to: e.target.value })
                      }
                      onBlur={() =>
                        void apply(
                          { schedule: { slots: schedule.slots } },
                          true,
                        )
                      }
                    />
                  </Field>
                  <Field label="DJ I (hoofd)">
                    <Input
                      value={slot.dj}
                      placeholder="Hoofd-DJ"
                      onChange={(e) =>
                        updateSlot({ ...slot, dj: e.target.value })
                      }
                      onBlur={() =>
                        void apply(
                          { schedule: { slots: schedule.slots } },
                          true,
                        )
                      }
                    />
                  </Field>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {([0, 1, 2] as const).map((guestIndex) => (
                    <Field
                      key={guestIndex}
                      label={
                        guestIndex === 0
                          ? "DJ II"
                          : guestIndex === 1
                            ? "DJ III"
                            : "Gast 3"
                      }
                    >
                      <Input
                        value={guests[guestIndex]}
                        placeholder="Optioneel"
                        onChange={(e) => {
                          const nextGuests = [...guests];
                          nextGuests[guestIndex] = e.target.value;
                          updateSlot({ ...slot, guests: nextGuests });
                        }}
                        onBlur={() =>
                          void apply(
                            { schedule: { slots: schedule.slots } },
                            true,
                          )
                        }
                      />
                    </Field>
                  ))}
                </div>
              </div>
            );
          })}

          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              className="rounded-[14px]"
              disabled={saving}
              onClick={() => {
                const next = {
                  ...schedule,
                  slots: [...schedule.slots, emptyScheduleSlot()],
                };
                setDraft({ ...view, schedule: next });
                void apply({ schedule: next }, true);
              }}
            >
              Blok toevoegen
            </Button>
            <Button
              className="rounded-[14px]"
              disabled={saving}
              onClick={() => void apply({ schedule })}
            >
              Schema pushen
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-[14px] shadow-none">
        <CardHeader>
          <CardTitle className="font-kop text-2xl text-w3-rood">
            Bediening
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ScheduleControls
            schedule={schedule}
            liveVisible={Boolean(state?.schedule?.visible)}
            hideAt={state?.schedule?.hideAt ?? 0}
            nextAt={state?.schedule?.nextAt ?? 0}
            onDraft={(next) => setDraft({ ...view, schedule: next })}
            onApply={(partial, silent) => void apply(partial, silent)}
          />
        </CardContent>
      </Card>
    </div>
  );
}

/** Compacte bediening — ook op de regietafel. */
export function ScheduleControls({
  schedule,
  liveVisible,
  hideAt,
  nextAt,
  onDraft,
  onApply,
}: {
  schedule: OverlayState["schedule"];
  liveVisible: boolean;
  hideAt: number;
  nextAt: number;
  onDraft: (schedule: OverlayState["schedule"]) => void;
  onApply: (
    partial: { schedule: Partial<OverlayState["schedule"]> },
    silent?: boolean,
  ) => void;
}) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm">
          <Switch
            checked={liveVisible}
            onCheckedChange={(visible) => {
              const next = { ...schedule, visible };
              onDraft(next);
              onApply({ schedule: next }, true);
            }}
          />
          In beeld
          <span
            className={
              liveVisible
                ? "bg-w3-donker px-1.5 py-0.5 font-cta text-[10px] text-white"
                : "bg-w3-ijs px-1.5 py-0.5 font-cta text-[10px] text-w3-zacht"
            }
          >
            {liveVisible ? "Aan" : "Uit"}
          </span>
        </label>
        <HoldSecField
          value={schedule.holdSec ?? 15}
          onChange={(holdSec) => onDraft({ ...schedule, holdSec })}
          onCommit={() =>
            onApply({ schedule: { holdSec: schedule.holdSec ?? 15 } }, true)
          }
        />
        <IntervalSecField
          value={schedule.intervalSec ?? 0}
          onChange={(intervalSec) => onDraft({ ...schedule, intervalSec })}
          onCommit={() =>
            onApply(
              { schedule: { intervalSec: schedule.intervalSec ?? 0 } },
              true,
            )
          }
        />
        <SecField
          label="Wissel Nu/Straks"
          value={schedule.rotateSec ?? 0}
          max={120}
          onChange={(rotateSec) => onDraft({ ...schedule, rotateSec })}
          onCommit={() =>
            onApply(
              { schedule: { rotateSec: schedule.rotateSec ?? 0 } },
              true,
            )
          }
        />
      </div>
      <IntervalCountdown
        onAir={liveVisible}
        hideAt={hideAt}
        nextAt={nextAt}
        holdSec={schedule.holdSec ?? 15}
        intervalSec={schedule.intervalSec ?? 0}
      />
      <p className="font-sans text-xs text-w3-zacht">
        Timeout = hoe lang in beeld. Interval = hoe vaak (0 = handmatig).
        Wissel Nu/Straks = seconden per kaart (0 = geen afwisseling).
      </p>
    </>
  );
}
