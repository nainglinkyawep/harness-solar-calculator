import assert from "node:assert/strict";
import test from "node:test";
import { adminPasswordMatches, bodyHasSecrets, bodyHasSmsSecrets, toE164 } from "./suite-sms.ts";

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

test("admin save and reset may send the typed password but not SMS secrets", () => {
  assert.equal(bodyHasSmsSecrets({ action: "save_config", password: "typed" }), false);
  assert.equal(bodyHasSmsSecrets({ action: "reset", key: "HE-PRO-1", password: "typed" }), false);
  assert.equal(bodyHasSmsSecrets({ twilioToken: "secret" }), true);
  assert.equal(bodyHasSecrets({ action: "save_config", password: "typed" }), true);
});

test("admin password must match ADMIN_PASSWORD", () => {
  const previous = process.env.ADMIN_PASSWORD;
  process.env.ADMIN_PASSWORD = "correct-horse";
  try {
    assert.equal(adminPasswordMatches("correct-horse"), true);
    assert.equal(adminPasswordMatches("wrong"), false);
    assert.equal(adminPasswordMatches(""), false);
  } finally {
    if (previous == null) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = previous;
  }
});
