import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

const html = readFileSync(path.join(process.cwd(), "live/suite.html"), "utf8");

test("prepared suite keeps the live workspace hub and installer tabs", () => {
  assert.match(html, /For End User/);
  assert.match(html, /For Installer/);
  assert.match(html, /For Solar Professional/);
  assert.match(html, /Residential Installer/);
  assert.match(html, /BOQ &amp; Report|BOQ & Report/);
  assert.match(html, /id="he-ws-dock"/);
});

test("prepared suite keeps live load, PV, and schedule methods", () => {
  assert.match(html, /function HE_CalcLoads/);
  assert.match(html, /function HE_PV/);
  assert.match(html, /dayStart:10, dayEnd:15/);
  assert.match(html, /id="load-day-kwh"/);
  assert.match(html, /id="pv-eco"/);
  assert.match(html, /id="he-psh"/);
});

test("prepared suite uses the local calc proxy and visual polish only", () => {
  assert.equal(html.includes("https://training.harnessengineering.com/wp-content/he-api.php"), false);
  assert.match(html, /\/he-api\.php/);
  assert.match(html, /id="he-visual-polish"/);
  assert.equal(html.includes('id="he-lock"'), false);
});

test("prepared suite keeps SMS and admin secrets off the browser", () => {
  assert.match(html, /id="he-secure-boot"/);
  assert.match(html, /\/api\/suite-sms/);
  assert.match(html, /\/api\/suite-admin/);
  assert.match(html, /localStorage\.removeItem\(key\)/);
  assert.equal(html.includes('localStorage.setItem("HE_SMS_SEC"'), false);
  const boot = html.slice(html.indexOf('id="he-secure-boot"'));
  assert.equal(boot.includes("api.twilio.com"), false);
  assert.match(boot, /\/api\/suite-sms/);
  assert.match(boot, /action: "save_config", password: typed/);
  assert.match(boot, /action: "reset", key: key, password: typed/);
  assert.equal(boot.includes('localStorage.setItem("he-admin-pass"'), false);
});

test("End User keeps the live company lead email and original send path", () => {
  const lead = html.match(/id="mm-lead-email" class="he-input" type="email" value="([^"]+)" placeholder="([^"]+)"/);
  assert.ok(lead);
  assert.equal(lead[1], lead[2]);
  assert.match(lead[1], /@/);
  assert.equal(html.includes(`_0xd895fb='${lead[1]}'`), true);
  assert.equal(html.includes(`window['HE_ADMIN_EMAIL']='${lead[1]}'`), true);
  assert.equal(html.includes(`window['HE_ADMIN_EMAIL']||'${lead[1]}'`), true);
  assert.match(html, /https:\/\/training\.harnessengineering\.com\/wp-content\/he-sms\.php/);
  assert.match(html, /https:\/\/formsubmit\.co\/ajax\//);
  const boot = html.slice(html.indexOf('id="he-secure-boot"'));
  assert.match(boot, /originalEuLeadSend/);
  assert.match(boot, /originalMmSendSms/);
  assert.match(boot, /originalMmSmsCfg/);
  assert.match(boot, /\/api\/he-sms/);
  assert.equal(boot.includes("}, 50);"), false);
  assert.match(boot, /if \(window\.__heEuLeadActive\)/);
  const proxy = readFileSync(path.join(process.cwd(), "src/app/api/he-sms/route.ts"), "utf8");
  assert.match(proxy, /training\.harnessengineering\.com\/wp-content\/he-sms\.php/);
  const prepare = readFileSync(path.join(process.cwd(), "scripts/prepare-live-suite.py"), "utf8");
  assert.equal(prepare.includes('r"\\1\\2\\3"'), false);
  assert.equal(prepare.includes("lead_email"), true);
});

test("server SMS stays on SMS Gate or Twilio", () => {
  const source = readFileSync(path.join(process.cwd(), "src/lib/suite-sms.ts"), "utf8");
  assert.equal(source.includes("he-sms.php"), false);
  assert.equal(source.includes("training.harnessengineering.com/wp-content/he-sms.php"), false);
  assert.match(source, /api\.sms-gate\.app/);
  assert.match(source, /api\.twilio\.com/);
});
