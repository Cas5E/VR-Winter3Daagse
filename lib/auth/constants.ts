export const SESSION_COOKIE = "w3_session";
export const SESSION_DAYS = 14;

export const DEFAULT_ADMIN_USERNAME = "casebbers";
/** Alleen voor lege seed (lokaal). Op live staat users.json al; wijzig via /gebruikers. */
export const DEFAULT_ADMIN_PASSWORD =
  process.env.W3_SEED_ADMIN_PASSWORD?.trim() || "ChangeMeNow!";
