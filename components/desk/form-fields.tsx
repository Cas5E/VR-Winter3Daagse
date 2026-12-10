"use client";

import { useEffect, useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="font-sans text-xs tracking-[0.16em] text-w3-nacht uppercase">
        {label}
      </Label>
      {children}
    </div>
  );
}

export function SecField({
  label,
  value,
  max,
  onChange,
  onCommit,
}: {
  label: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
  onCommit: () => void;
}) {
  return (
    <label className="flex items-center gap-1.5 text-sm">
      <span className="text-w3-zacht">{label}</span>
      <Input
        type="number"
        min={0}
        max={max}
        step={1}
        className="h-8 w-[4.5rem]"
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => {
          const n = Number(e.target.value);
          onChange(
            Number.isFinite(n) ? Math.max(0, Math.min(max, Math.round(n))) : 0,
          );
        }}
        onBlur={onCommit}
      />
      <span className="text-w3-zacht">sec</span>
    </label>
  );
}

export function HoldSecField({
  value,
  onChange,
  onCommit,
}: {
  value: number;
  onChange: (value: number) => void;
  onCommit: () => void;
}) {
  return (
    <SecField
      label="Timeout"
      value={value}
      max={180}
      onChange={onChange}
      onCommit={onCommit}
    />
  );
}

export function IntervalSecField({
  value,
  onChange,
  onCommit,
}: {
  value: number;
  onChange: (value: number) => void;
  onCommit: () => void;
}) {
  return (
    <SecField
      label="Interval"
      value={value}
      max={3600}
      onChange={onChange}
      onCommit={onCommit}
    />
  );
}

function formatRemain(ms: number) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(sec / 60);
  const seconds = sec % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function IntervalCountdown({
  onAir,
  hideAt,
  nextAt,
  holdSec,
  intervalSec,
}: {
  onAir: boolean;
  hideAt: number;
  nextAt: number;
  holdSec: number;
  intervalSec: number;
}) {
  const [now, setNow] = useState(() => Date.now());
  const untilAt = onAir ? hideAt : nextAt;
  const ticking = untilAt > 0 || onAir || intervalSec > 0;

  useEffect(() => {
    if (!ticking) return;
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [ticking, untilAt]);

  if (!onAir && intervalSec <= 0 && hideAt <= 0) return null;

  const remaining = Math.max(0, untilAt - now);
  const clock = formatRemain(remaining);
  const holdMs = Math.max(holdSec, 1) * 1000;
  const waitMs = Math.max(intervalSec - Math.max(holdSec, 0), 1) * 1000;

  let label: string;
  let progress = 0;
  let depleting = false;

  if (onAir) {
    if (hideAt > now) {
      label = `In beeld · nog ${clock}`;
      progress = remaining / holdMs;
      depleting = true;
    } else if (holdSec <= 0) {
      label =
        intervalSec > 0 && nextAt > now
          ? `In beeld · blijft staan · volgende cue ${formatRemain(nextAt - now)}`
          : "In beeld · blijft staan";
      progress = 1;
    } else {
      label = "In beeld · gaat uit…";
      progress = 0;
    }
  } else if (intervalSec > 0 && nextAt > now) {
    label = `Uit beeld · weer over ${clock}`;
    progress = 1 - remaining / waitMs;
  } else if (intervalSec > 0) {
    label = "Uit beeld · komt in beeld…";
    progress = 1;
  } else {
    label = "Uit beeld";
    progress = 0;
  }

  const width = Math.round(Math.min(1, Math.max(0, progress)) * 100);

  return (
    <div className="border-l-4 border-w3-rood bg-w3-ijs px-3 py-2">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-sans text-sm text-w3-nacht">{label}</p>
        {remaining > 0 && untilAt > 0 ? (
          <p className="font-cta text-[15px] tabular-nums text-w3-nacht">
            {clock}
          </p>
        ) : null}
      </div>
      <div className="mt-2 h-1.5 overflow-hidden bg-w3-ijs">
        <div
          className={depleting ? "h-full bg-w3-donker" : "h-full bg-w3-donker"}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

export function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between border border-w3-lijn px-3 py-2 text-sm">
      {label}
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}
