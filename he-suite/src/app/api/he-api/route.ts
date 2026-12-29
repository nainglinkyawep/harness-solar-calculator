const LIVE_API = "https://training.harnessengineering.com/wp-content/he-api.php";
const LIVE_ORIGIN = "https://training.harnessengineering.com";
const LIVE_REFERER = "https://training.harnessengineering.com/he-solar-design-suite/";

const cookieJar = new Map<string, string>();

function cookieHeader() {
  return [...cookieJar.entries()].map(([name, value]) => `${name}=${value}`).join("; ");
}

function storeCookies(response: Response) {
  const raw = typeof response.headers.getSetCookie === "function" ? response.headers.getSetCookie() : [];
  for (const cookie of raw) {
    const pair = cookie.split(";")[0] || "";
    const eq = pair.indexOf("=");
    if (eq > 0) cookieJar.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
  }
}

async function proxy(request: Request) {
  const body = request.method === "GET" || request.method === "HEAD" ? undefined : await request.arrayBuffer();
  const headers = new Headers();
  headers.set("content-type", request.headers.get("content-type") || "application/json");
  headers.set("origin", LIVE_ORIGIN);
  headers.set("referer", LIVE_REFERER);
  headers.set("user-agent", request.headers.get("user-agent") || "Mozilla/5.0");
  const cookie = cookieHeader();
  if (cookie) headers.set("cookie", cookie);

  const upstream = await fetch(LIVE_API, {
    method: request.method,
    headers,
    body,
    redirect: "manual",
    cache: "no-store",
  });
  storeCookies(upstream);

  const out = new Headers();
  const contentType = upstream.headers.get("content-type");
  if (contentType) out.set("content-type", contentType);
  out.set("cache-control", "no-store");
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
