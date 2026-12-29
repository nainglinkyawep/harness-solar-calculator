import { adminPassword, bodyHasSecrets, resetLicenseKey, smsConfigReady } from "@/lib/suite-sms";

function sameOrigin(request: Request) {
  const host = request.headers.get("host") || "";
  const origin = request.headers.get("origin") || "";
  const referer = request.headers.get("referer") || "";
  const source = origin || referer;
  if (!source) return false;
  try {
    return new URL(source).host === host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ ok: false, message: "Forbidden" }, { status: 403 });
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, message: "Invalid JSON" }, { status: 400 });
  }
  if (bodyHasSecrets(body)) {
    return Response.json({ ok: false, message: "Admin password and SMS settings stay on the server" }, { status: 400 });
  }
  if (!adminPassword()) {
    return Response.json({ ok: false, message: "Admin password မမှန်ပါ သို့မဟုတ် ဆာဗာမရောက်ပါ" }, { status: 503 });
  }

  const action = String(body.action || "");
  if (action === "save_config") {
    return Response.json({
      ok: true,
      ready: smsConfigReady(),
      message: smsConfigReady() ? "Lead / SMS သိမ်းပြီး · ဖုန်းအပါအဝင် သုံးနိုင်" : "Lead / SMS သိမ်းပြီး",
    });
  }
  if (action === "reset") {
    const key = String(body.key || "").trim();
    if (!key) return Response.json({ ok: false, message: "Key to reset ထည့်ပါ" }, { status: 400 });
    const result = await resetLicenseKey(key);
    return Response.json(result, { status: result.ok ? 200 : 502 });
  }
  return Response.json({ ok: false, message: "Unknown admin action" }, { status: 400 });
}
