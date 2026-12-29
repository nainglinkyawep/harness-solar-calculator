import {
  adminPassword,
  adminPasswordMatches,
  bodyHasSmsSecrets,
  resetLicenseKey,
  smsConfigReady,
  typedAdminPassword,
} from "@/lib/suite-sms";
import { allowSuiteWrite } from "@/lib/suite-write-origin";

export async function POST(request: Request) {
  if (!allowSuiteWrite(request)) return Response.json({ ok: false, message: "Forbidden" }, { status: 403 });
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, message: "Invalid JSON" }, { status: 400 });
  }
  if (bodyHasSmsSecrets(body)) {
    return Response.json({ ok: false, message: "Admin password and SMS settings stay on the server" }, { status: 400 });
  }
  if (!adminPassword()) {
    return Response.json({ ok: false, message: "Admin password မမှန်ပါ သို့မဟုတ် ဆာဗာမရောက်ပါ" }, { status: 503 });
  }
  if (!adminPasswordMatches(typedAdminPassword(body))) {
    return Response.json({ ok: false, message: "Admin password မမှန်ပါ သို့မဟုတ် ဆာဗာမရောက်ပါ" }, { status: 401 });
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
