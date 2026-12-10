"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type UserRow = {
  id: string;
  username: string;
  createdAt: string;
};

export function UsersConsole() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [meId, setMeId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    const [meRes, usersRes] = await Promise.all([
      fetch("/api/auth/me", { cache: "no-store" }),
      fetch("/api/users", { cache: "no-store" }),
    ]);
    if (!meRes.ok || !usersRes.ok) {
      setError("Kon gebruikers niet laden.");
      return;
    }
    const meData = (await meRes.json()) as { user: UserRow };
    const usersData = (await usersRes.json()) as { users: UserRow[] };
    setMeId(meData.user.id);
    setUsers(usersData.users);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Aanmaken mislukt.");
      setUsername("");
      setPassword("");
      setMessage("Gebruiker aangemaakt.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Aanmaken mislukt.");
    } finally {
      setBusy(false);
    }
  }

  async function onResetPassword(user: UserRow) {
    const next = window.prompt(`Nieuw wachtwoord voor ${user.username}:`);
    if (!next) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(`/api/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: next }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Wachtwoord wijzigen mislukt.");
      setMessage(`Wachtwoord van ${user.username} bijgewerkt.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Wachtwoord wijzigen mislukt.");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete(user: UserRow) {
    if (!window.confirm(`Gebruiker ${user.username} verwijderen?`)) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(`/api/users/${user.id}`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Verwijderen mislukt.");
      setMessage(`${user.username} verwijderd.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verwijderen mislukt.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <Card className="rounded-[14px] shadow-none">
        <CardHeader>
          <CardTitle className="font-kop text-2xl text-w3-rood">
            Gebruikers
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {users.map((user) => (
            <div
              key={user.id}
              className="flex flex-wrap items-center justify-between gap-3 border border-white/10 bg-black/20 px-4 py-3"
            >
              <div>
                <p className="font-cta text-sm text-w3-nacht">
                  {user.username}
                  {user.id === meId ? (
                    <span className="ml-2 text-w3-donker">(jij)</span>
                  ) : null}
                </p>
                <p className="font-sans text-xs text-w3-zacht">
                  sinds {new Date(user.createdAt).toLocaleString("nl-NL")}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void onResetPassword(user)}
                  className="rounded-[14px] border-w3-lijn bg-transparent text-w3-nacht"
                >
                  Wachtwoord
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={busy || user.id === meId}
                  onClick={() => void onDelete(user)}
                  className="rounded-[14px]"
                >
                  Verwijder
                </Button>
              </div>
            </div>
          ))}
          {users.length === 0 ? (
            <p className="font-sans text-sm text-w3-zacht">Nog geen gebruikers.</p>
          ) : null}
        </CardContent>
      </Card>

      <Card className="rounded-[14px] shadow-none">
        <CardHeader>
          <CardTitle className="font-kop text-2xl text-w3-rood">
            Nieuwe gebruiker
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-w3-nacht">Gebruikersnaam</Label>
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="rounded-[14px] border-w3-lijn bg-w3-sneeuw text-w3-nacht"
                minLength={3}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-w3-nacht">Wachtwoord</Label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="rounded-[14px] border-w3-lijn bg-w3-sneeuw text-w3-nacht"
                minLength={8}
                required
              />
            </div>
            {error ? <p className="text-sm text-w3-donker">{error}</p> : null}
            {message ? <p className="text-sm text-w3-nacht">{message}</p> : null}
            <Button
              type="submit"
              disabled={busy}
              className="w-full rounded-full bg-w3-donker font-cta text-[12px] text-white hover:bg-w3-nacht"
            >
              Gebruiker toevoegen
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
