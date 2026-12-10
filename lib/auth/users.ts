import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";

import {
  DEFAULT_ADMIN_PASSWORD,
  DEFAULT_ADMIN_USERNAME,
} from "@/lib/auth/constants";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

export type StoredUser = {
  id: string;
  username: string;
  passwordHash: string;
  createdAt: string;
};

export type PublicUser = {
  id: string;
  username: string;
  createdAt: string;
};

function usersPath() {
  return path.join(process.cwd(), "data", "users.json");
}

function toPublic(user: StoredUser): PublicUser {
  return {
    id: user.id,
    username: user.username,
    createdAt: user.createdAt,
  };
}

function normalizeUsername(username: string) {
  return username.trim().toLowerCase();
}

function readUsers(): StoredUser[] {
  try {
    const raw = readFileSync(usersPath(), "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StoredUser =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as StoredUser).id === "string" &&
        typeof (item as StoredUser).username === "string" &&
        typeof (item as StoredUser).passwordHash === "string",
    );
  } catch {
    return [];
  }
}

function writeUsers(users: StoredUser[]) {
  const dir = path.join(process.cwd(), "data");
  mkdirSync(dir, { recursive: true });
  writeFileSync(usersPath(), `${JSON.stringify(users, null, 2)}\n`, "utf8");
}

export function ensureSeedUser(): PublicUser[] {
  const users = readUsers();
  if (users.length > 0) return users.map(toPublic);

  const admin: StoredUser = {
    id: randomUUID(),
    username: normalizeUsername(DEFAULT_ADMIN_USERNAME),
    passwordHash: hashPassword(DEFAULT_ADMIN_PASSWORD),
    createdAt: new Date().toISOString(),
  };
  writeUsers([admin]);
  return [toPublic(admin)];
}

export function listUsers(): PublicUser[] {
  return ensureSeedUser();
}

export function findUserByUsername(username: string): StoredUser | null {
  ensureSeedUser();
  const key = normalizeUsername(username);
  return readUsers().find((user) => user.username === key) ?? null;
}

export function findUserById(id: string): StoredUser | null {
  ensureSeedUser();
  return readUsers().find((user) => user.id === id) ?? null;
}

export function authenticateUser(
  username: string,
  password: string,
): PublicUser | null {
  const user = findUserByUsername(username);
  if (!user) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;
  return toPublic(user);
}

export function createUser(username: string, password: string): PublicUser {
  ensureSeedUser();
  const key = normalizeUsername(username);
  if (!key || key.length < 3) {
    throw new Error("Gebruikersnaam moet minstens 3 tekens zijn.");
  }
  if (!password || password.length < 8) {
    throw new Error("Wachtwoord moet minstens 8 tekens zijn.");
  }
  const users = readUsers();
  if (users.some((user) => user.username === key)) {
    throw new Error("Deze gebruikersnaam bestaat al.");
  }
  const next: StoredUser = {
    id: randomUUID(),
    username: key,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };
  writeUsers([...users, next]);
  return toPublic(next);
}

export function updateUserPassword(id: string, password: string): PublicUser {
  if (!password || password.length < 8) {
    throw new Error("Wachtwoord moet minstens 8 tekens zijn.");
  }
  const users = readUsers();
  const index = users.findIndex((user) => user.id === id);
  if (index < 0) throw new Error("Gebruiker niet gevonden.");
  users[index] = {
    ...users[index],
    passwordHash: hashPassword(password),
  };
  writeUsers(users);
  return toPublic(users[index]);
}

export function deleteUser(id: string, actorId: string): void {
  const users = readUsers();
  if (users.length <= 1) {
    throw new Error("Je kunt de laatste gebruiker niet verwijderen.");
  }
  if (id === actorId) {
    throw new Error("Je kunt jezelf niet verwijderen.");
  }
  const next = users.filter((user) => user.id !== id);
  if (next.length === users.length) {
    throw new Error("Gebruiker niet gevonden.");
  }
  writeUsers(next);
}
