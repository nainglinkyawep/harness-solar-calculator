import { createHash, timingSafeEqual } from "node:crypto";

const LIVE_LICENSE = "https://training.harnessengineering.com/wp-content/he-api.php";
const SMS_GATE = "https://api.sms-gate.app/3rdparty/v1/messages";

const SMS_SECRET_KEYS = ["sid", "token", "twilioSid", "twilioToken", "sms_sec", "sms_key"];
const SECRET_KEYS = ["admin", "pass", "password", ...SMS_SECRET_KEYS];

export type SmsConfig = {
  provider: string;
  gateUser: string;
  gatePass: string;
  twilioSid: string;
  twilioToken: string;
  twilioFrom: string;
  reply: string;
  leadEmail: string;
};

function env(name: string) {
  return (process.env[name] || "").trim();
}

export function readSmsConfig(): SmsConfig {
  return {
    provider: env("SMS_PROVIDER") || "android",
    gateUser: env("SMS_GATE_USERNAME"),
    gatePass: env("SMS_GATE_PASSWORD"),
    twilioSid: env("TWILIO_ACCOUNT_SID"),
    twilioToken: env("TWILIO_AUTH_TOKEN"),
    twilioFrom: env("TWILIO_FROM"),
    reply: env("SMS_REPLY") || "09785338566",
    leadEmail: env("LEAD_EMAIL"),
  };
}

export function adminPassword() {
  return env("ADMIN_PASSWORD");
}

function filled(value: unknown) {
  return typeof value === "string" ? value.trim().length > 0 : value != null && value !== "";
}

export function bodyHasSecrets(body: Record<string, unknown>) {
  return SECRET_KEYS.some((key) => filled(body[key]));
}

export function bodyHasSmsSecrets(body: Record<string, unknown>) {
  return SMS_SECRET_KEYS.some((key) => filled(body[key]));
}

export function typedAdminPassword(body: Record<string, unknown>) {
  const value = body.password;
  return typeof value === "string" ? value : "";
}

export function adminPasswordMatches(typed: string) {
  const expected = adminPassword();
  if (!expected || !typed) return false;
  const left = createHash("sha256").update(typed).digest();
  const right = createHash("sha256").update(expected).digest();
  return timingSafeEqual(left, right);
}

export function toE164(phone: string) {
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("+") && digits.length >= 10) return digits;
  const local = digits.replace(/^\+/, "");
  if (local.startsWith("95") && local.length >= 10) return `+${local}`;
  if (local.startsWith("0") && local.length >= 9) return `+95${local.slice(1)}`;
  if (local.length >= 8) return `+95${local}`;
  return "";
}

export function myanmarSmsNumber(phone: string) {
  const to = toE164(phone);
  return /^\+95\d{8,11}$/.test(to) ? to : "";
}

async function readJson(response: Response) {
  try {
    return (await response.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function okPayload(data: Record<string, unknown>) {
  const status = String(data.status || "");
  return data.ok === true || Boolean(data.sid || data.id) || ["queued", "sent", "pending", "accepted"].includes(status);
}

async function sendSmsGate(to: string, message: string, user: string, pass: string) {
  const response = await fetch(SMS_GATE, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Basic ${Buffer.from(`${user}:${pass}`).toString("base64")}`,
    },
    body: JSON.stringify({
      textMessage: { text: message },
      phoneNumbers: [to],
      simNumber: 1,
    }),
    cache: "no-store",
  });
  const data = await readJson(response);
  return { ok: response.ok && okPayload(data), data, error: String(data.error || data.message || "") };
}

async function sendTwilio(to: string, message: string, sid: string, token: string, from: string) {
  const body = new URLSearchParams({ To: to, Body: message });
  if (/^MG/i.test(from)) body.set("MessagingServiceSid", from);
  else body.set("From", from);
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
    },
    body,
    cache: "no-store",
  });
  const data = await readJson(response);
  return { ok: response.ok && okPayload(data), data, error: String(data.error || data.message || ""), via: "twilio" };
}

export async function sendSuiteSms(phone: string, message: string) {
  const to = toE164(phone);
  const text = message.trim();
  if (!to) return { ok: false, error: "phone" };
  if (!text) return { ok: false, error: "SMS မရ" };
  const config = readSmsConfig();

  if (config.provider === "twilio" && config.twilioSid && config.twilioToken && config.twilioFrom) {
    const twilio = await sendTwilio(to, text, config.twilioSid, config.twilioToken, config.twilioFrom);
    if (twilio.ok) return twilio;
  }

  if (config.gateUser && config.gatePass) {
    const gate = await sendSmsGate(to, text, config.gateUser, config.gatePass);
    if (gate.ok) return gate;
    return { ok: false, error: gate.error || "SMS Gate အသစ် တင်ပါ။ ရုံးဖုန်းမှာ START SERVICE ဖွင့်ထားပါ။" };
  }

  return { ok: false, error: "SMS Gate Username နှင့် ရုံးဖုန်း START SERVICE စစ်ပါ" };
}

export async function resetLicenseKey(key: string) {
  const pass = adminPassword();
  if (!pass) return { ok: false, message: "Admin password မမှန်ပါ သို့မဟုတ် ဆာဗာမရောက်ပါ" };
  const response = await fetch(LIVE_LICENSE, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://training.harnessengineering.com",
      referer: "https://training.harnessengineering.com/he-solar-design-suite/",
    },
    body: JSON.stringify({ action: "reset", key, pass }),
    cache: "no-store",
  });
  const data = await readJson(response);
  return {
    ok: data.ok === true,
    message: String(data.message || data.error || (data.ok === true ? `Reset OK: ${key}` : "Reset failed")),
  };
}

export function smsConfigReady() {
  const config = readSmsConfig();
  if (config.provider === "twilio") return Boolean(config.twilioSid && config.twilioToken && config.twilioFrom);
  return Boolean(config.gateUser && config.gatePass);
}
