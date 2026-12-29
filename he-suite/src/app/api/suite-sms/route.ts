import { bodyHasSecrets, sendSuiteSms } from "@/lib/suite-sms";

const MAX_BODY = 20_000;

function sameOrigin(request: Request) {
  const host = request.headers.get("host") || "";
  const origin = request.headers.get("origin") || "";
  const referer = request.headers.get("referer") || "";
  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  if (referer) {
    try {
      return new URL(referer).host === host;
    } catch {
      return false;
    }
  }
  return false;
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ ok: false, error: "Forbidden" }, { status: 403 });
  const raw = await request.text();
  if (raw.length > MAX_BODY) return Response.json({ ok: false, error: "Payload too large" }, { status: 413 });
  let body: Record<string, unknown> = {};
  try {
    body = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  if (bodyHasSecrets(body)) {
    return Response.json({ ok: false, error: "SMS secrets stay on the server" }, { status: 400 });
  }
  const to = String(body.to || body.phone || "");
  const message = String(body.message || body.text || "");
  const result = await sendSuiteSms(to, message);
  return Response.json(result, { status: result.ok ? 200 : 502 });
}
