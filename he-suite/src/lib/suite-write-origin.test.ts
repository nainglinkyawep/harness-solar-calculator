import assert from "node:assert/strict";
import test from "node:test";
import { allowSuiteWrite } from "./suite-write-origin.ts";

function requestWith(headers: Record<string, string>) {
  return new Request("https://provider.example/api/suite-sms", { method: "POST", headers });
}

test("suite writes allow Sec-Fetch-Site same-origin or none", () => {
  assert.equal(allowSuiteWrite(requestWith({ "sec-fetch-site": "same-origin" })), true);
  assert.equal(allowSuiteWrite(requestWith({ "sec-fetch-site": "none" })), true);
  assert.equal(allowSuiteWrite(requestWith({ "sec-fetch-site": "cross-site", origin: "https://evil.example" })), false);
  assert.equal(allowSuiteWrite(requestWith({ "sec-fetch-site": "same-site", origin: "https://suite.example" })), false);
});

test("suite writes without Sec-Fetch-Site refuse only missing or null Origin", () => {
  assert.equal(
    allowSuiteWrite(
      requestWith({
        origin: "https://suite.example",
        host: "provider.internal",
        "x-forwarded-host": "other.example",
      }),
    ),
    true,
  );
  assert.equal(allowSuiteWrite(requestWith({ host: "provider.internal" })), false);
  assert.equal(allowSuiteWrite(requestWith({ origin: "null", host: "provider.internal" })), false);
});
