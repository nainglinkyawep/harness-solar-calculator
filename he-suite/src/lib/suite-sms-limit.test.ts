import assert from "node:assert/strict";
import test from "node:test";
import { myanmarSmsNumber } from "./suite-sms.ts";
import { allowSuiteSms, resetSmsLimitsForTests } from "./suite-sms-limit.ts";

function smsRequest(cookie = "he_suite_page=1") {
  return new Request("https://provider.example/api/suite-sms", {
    method: "POST",
    headers: { cookie, "x-forwarded-for": "203.0.113.9" },
  });
}

test("SMS accepts only Myanmar numbers from a suite page visit", () => {
  resetSmsLimitsForTests();
  assert.equal(myanmarSmsNumber("09785338566"), "+959785338566");
  assert.equal(myanmarSmsNumber("+14155552671"), "");
  assert.equal(allowSuiteSms(smsRequest(""), "+959785338566", "hello").ok, false);
  assert.equal(allowSuiteSms(smsRequest(), "+959785338566", "hello").ok, true);
});

test("SMS send is limited per caller and destination", () => {
  resetSmsLimitsForTests();
  assert.equal(allowSuiteSms(smsRequest(), "+959785338566", "one").ok, true);
  assert.equal(allowSuiteSms(smsRequest(), "+959785338566", "two").ok, true);
  const blocked = allowSuiteSms(smsRequest(), "+959785338566", "three");
  assert.equal(blocked.ok, false);
  if (!blocked.ok) assert.equal(blocked.status, 429);
});
