import { allowSuiteWrite } from "@/lib/suite-write-origin";

const LIVE_SMS = "https://training.harnessengineering.com/wp-content/he-sms.php";
const LIVE_ORIGIN = "https://training.harnessengineering.com";
const LIVE_REFERER = "https://training.harnessengineering.com/he-solar-design-suite/";
const MAX_BODY_BYTES = 1_000_000;

async function readBody(request: Request) {
  const declared = Number(request.headers.get("content-length") || "0");
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return null;
  const body = await request.arrayBuffer();
  if (body.byteLength > MAX_BODY_BYTES) return null;
  return body;
}

async function proxy(request: Request) {
  if (!allowSuiteWrite(request)) return Response.json({ ok: false, error: "Forbidden" }, { status: 403 });
  const body = await readBody(request);
  if (body === null) return new Response("Payload too large", { status: 413 });

  const headers = new Headers();
  headers.set("content-type", request.headers.get("content-type") || "application/json");
  headers.set("origin", LIVE_ORIGIN);
  headers.set("referer", LIVE_REFERER);
  headers.set("user-agent", request.headers.get("user-agent") || "Mozilla/5.0");

  const upstream = await fetch(LIVE_SMS, {
    method: "POST",
    headers,
    body,
    redirect: "manual",
    cache: "no-store",
  });

  const out = new Headers();
  const contentType = upstream.headers.get("content-type");
  if (contentType) out.set("content-type", contentType);
  out.set("cache-control", "no-store");
  return new Response(upstream.body, { status: upstream.status, headers: out });
}

export async function POST(request: Request) {
  return proxy(request);
}

export async function OPTIONS() {
  return new Response(null, { status: 204 });
}
