import { bodyHasSecrets, sendSuiteSms } from "@/lib/suite-sms";
import { allowSuiteWrite } from "@/lib/suite-write-origin";

const MAX_BODY = 20_000;

export async function POST(request: Request) {
  if (!allowSuiteWrite(request)) return Response.json({ ok: false, error: "Forbidden" }, { status: 403 });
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
