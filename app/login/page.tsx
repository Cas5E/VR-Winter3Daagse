"use client";

import { FormEvent, Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { WinterLogo } from "@/components/brand/winter-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function LoginForm() {
  const router = useRouter();
  const search = useSearchParams();
  const nextPath = useMemo(() => {
    const raw = search.get("next") || "/";
    return raw.startsWith("/") ? raw : "/";
  }, [search]);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error || "Inloggen mislukt.");
      }
      router.replace(nextPath);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Inloggen mislukt.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="mt-6 space-y-4 rounded-[14px] border border-w3-lijn bg-white p-6"
    >
      <div className="space-y-1.5">
        <Label htmlFor="username" className="text-w3-nacht">
          Gebruikersnaam
        </Label>
        <Input
          id="username"
          autoComplete="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="rounded-[14px] border-w3-lijn bg-w3-sneeuw text-w3-nacht"
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password" className="text-w3-nacht">
          Wachtwoord
        </Label>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="rounded-[14px] border-w3-lijn bg-w3-sneeuw text-w3-nacht"
          required
        />
      </div>
      {error ? <p className="font-sans text-sm text-w3-donker">{error}</p> : null}
      <Button
        type="submit"
        disabled={busy}
        className="h-11 w-full rounded-full bg-w3-donker font-sans text-[15px] font-bold text-white hover:bg-w3-nacht"
      >
        {busy ? "Bezig…" : "Inloggen"}
      </Button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="studio-shell flex min-h-screen items-center justify-center px-6 py-16">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <WinterLogo className="w-[240px]" />
        </div>
        <p className="font-cta text-[13px] text-w3-rood">Regietafel</p>
        <h1 className="font-kop text-4xl text-w3-nacht">Inloggen</h1>
        <p className="mt-3 font-sans text-sm text-w3-zacht">
          Regietafel en beheer zijn afgeschermd. OmniPlayer-push en OBS-overlays
          blijven open.
        </p>
        <Suspense fallback={<p className="mt-6 text-w3-zacht">Laden…</p>}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
