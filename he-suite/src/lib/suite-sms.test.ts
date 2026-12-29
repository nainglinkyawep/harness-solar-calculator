import assert from "node:assert/strict";
import test from "node:test";
import { bodyHasSecrets, toE164 } from "./suite-sms.ts";

test("Myanmar phone numbers become E.164", () => {
  assert.equal(toE164("09785338566"), "+959785338566");
  assert.equal(toE164("+959785338566"), "+959785338566");
});

test("browser posts that include SMS or admin secrets are rejected", () => {
  assert.equal(bodyHasSecrets({ to: "+9597", message: "hello" }), false);
  assert.equal(bodyHasSecrets({ action: "reset", key: "HE-PRO-1" }), false);
  assert.equal(bodyHasSecrets({ admin: "secret" }), true);
  assert.equal(bodyHasSecrets({ twilioToken: "secret" }), true);
  assert.equal(bodyHasSecrets({ token: "secret" }), true);
});
