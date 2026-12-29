const LIVE_API = "https://training.harnessengineering.com/wp-content/he-api.php";
const LIVE_ORIGIN = "https://training.harnessengineering.com";
const LIVE_REFERER = "https://training.harnessengineering.com/he-solar-design-suite/";
const MAX_BODY_BYTES = 1_000_000;
const SESSION_COOKIE = "he_proxy_sid";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_SESSIONS = 200;

type Session = { cookies: Map<string, string>; touched: number };

const sessions = new Map<string, Session>();

function readCookie(request: Request, name: string) {
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return "";
}

function sessionFor(request: Request) {
  const now = Date.now();
  for (const [id, session] of sessions) {
    if (now - session.touched > SESSION_TTL_MS) sessions.delete(id);
  }
  const existing = readCookie(request, SESSION_COOKIE);
  if (existing && sessions.has(existing)) {
    const session = sessions.get(existing)!;
    session.touched = now;
    return { id: existing, session, created: false };
  }
  if (sessions.size >= MAX_SESSIONS) {
    let oldestId = "";
    let oldest = now;
    for (const [id, session] of sessions) {
      if (session.touched <= oldest) {
        oldest = session.touched;
        oldestId = id;
      }
    }
    if (oldestId) sessions.delete(oldestId);
  }
  const id = crypto.randomUUID();
  const session = { cookies: new Map<string, string>(), touched: now };
  sessions.set(id, session);
  return { id, session, created: true };
}

function cookieHeader(session: Session) {
  return [...session.cookies.entries()].map(([name, value]) => `${name}=${value}`).join("; ");
}

function storeUpstreamCookies(session: Session, response: Response) {
  const raw = typeof response.headers.getSetCookie === "function" ? response.headers.getSetCookie() : [];
  for (const cookie of raw) {
    const pair = cookie.split(";")[0] || "";
    const eq = pair.indexOf("=");
    if (eq > 0) session.cookies.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
  }
}

async function readBody(request: Request) {
  if (request.method === "GET" || request.method === "HEAD") return undefined;
  const declared = Number(request.headers.get("content-length") || "0");
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return null;
  const body = await request.arrayBuffer();
  if (body.byteLength > MAX_BODY_BYTES) return null;
  return body;
}

async function proxy(request: Request) {
  const body = await readBody(request);
  if (body === null) return new Response("Payload too large", { status: 413 });

  const { id, session, created } = sessionFor(request);
  const headers = new Headers();
  headers.set("content-type", request.headers.get("content-type") || "application/json");
  headers.set("origin", LIVE_ORIGIN);
  headers.set("referer", LIVE_REFERER);
  headers.set("user-agent", request.headers.get("user-agent") || "Mozilla/5.0");
  const cookie = cookieHeader(session);
  if (cookie) headers.set("cookie", cookie);

  const upstream = await fetch(LIVE_API, {
    method: request.method,
    headers,
    body,
    redirect: "manual",
    cache: "no-store",
  });
  storeUpstreamCookies(session, upstream);

  const out = new Headers();
  const contentType = upstream.headers.get("content-type");
  if (contentType) out.set("content-type", contentType);
  out.set("cache-control", "no-store");
  if (created) {
    const secure = new URL(request.url).protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
    out.append("set-cookie", `${SESSION_COOKIE}=${id}; Path=/; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`);
  }
  return new Response(upstream.body, { status: upstream.status, headers: out });
}

export async function GET(request: Request) {
  return proxy(request);
}

export async function POST(request: Request) {
  return proxy(request);
}

export async function OPTIONS() {
  return new Response(null, { status: 204 });
}
