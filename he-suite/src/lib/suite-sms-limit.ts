const PAGE_COOKIE = "he_suite_page";
const MAX_MESSAGE = 1200;
const IP_WINDOW_MS = 10 * 60 * 1000;
const IP_WINDOW_MAX = 4;
const IP_DAY_MS = 24 * 60 * 60 * 1000;
const IP_DAY_MAX = 12;
const PHONE_WINDOW_MS = 30 * 60 * 1000;
const PHONE_WINDOW_MAX = 2;
const PHONE_DAY_MAX = 4;

type Stamp = number[];

const ipHits = new Map<string, Stamp>();
const phoneHits = new Map<string, Stamp>();

function readCookie(request: Request, name: string) {
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return "";
}

function clientIp(request: Request) {
  const forwarded = (request.headers.get("x-forwarded-for") || "").split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}

function prune(stamps: Stamp, now: number, windowMs: number) {
  return stamps.filter((stamp) => now - stamp <= windowMs);
}

function tooMany(map: Map<string, Stamp>, key: string, now: number, windowMs: number, max: number) {
  const next = prune(map.get(key) || [], now, windowMs);
  map.set(key, next);
  return next.length >= max;
}

function record(map: Map<string, Stamp>, key: string, now: number) {
  const next = map.get(key) || [];
  next.push(now);
  map.set(key, next);
}

export function suitePageCookieName() {
  return PAGE_COOKIE;
}

export function resetSmsLimitsForTests() {
  ipHits.clear();
  phoneHits.clear();
}

export function allowSuiteSms(request: Request, to: string, message: string) {
  if (!readCookie(request, PAGE_COOKIE)) {
    return { ok: false as const, status: 403, error: "Forbidden" };
  }
  if (!/^\+95\d{8,11}$/.test(to)) return { ok: false as const, status: 400, error: "phone" };
  const text = message.trim();
  if (!text) return { ok: false as const, status: 400, error: "SMS မရ" };
  if (text.length > MAX_MESSAGE) return { ok: false as const, status: 413, error: "Payload too large" };

  const now = Date.now();
  const ip = clientIp(request);
  if (
    tooMany(ipHits, ip, now, IP_WINDOW_MS, IP_WINDOW_MAX) ||
    tooMany(ipHits, `${ip}:day`, now, IP_DAY_MS, IP_DAY_MAX) ||
    tooMany(phoneHits, to, now, PHONE_WINDOW_MS, PHONE_WINDOW_MAX) ||
    tooMany(phoneHits, `${to}:day`, now, IP_DAY_MS, PHONE_DAY_MAX)
  ) {
    return { ok: false as const, status: 429, error: "SMS limit" };
  }
  record(ipHits, ip, now);
  record(ipHits, `${ip}:day`, now);
  record(phoneHits, to, now);
  record(phoneHits, `${to}:day`, now);
  return { ok: true as const, to, text };
}
