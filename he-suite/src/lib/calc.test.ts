import assert from "node:assert/strict";
import test from "node:test";
import {
  arrayKwp, batteryPlan, coldVoc, gammaOf, hotVmp, mainEarth, panelCount,
  paybackYears, pickCable, planStrings,
} from "./calc.ts";

test("10 kWh at Yangon PSH 4.88 and PR 75% needs about 2.73 kWp", () => {
  const kwp = arrayKwp(10, 4.88, 0.75);
  assert.ok(Math.abs(kwp - 2.732) < 0.01);
  assert.equal(panelCount(kwp, 630), 5);
});

test("blank gamma uses the more negative of beta and -0.35", () => {
  assert.equal(gammaOf(-0.25, null), -0.35);
  assert.equal(gammaOf(-0.40, null), -0.40);
  assert.equal(gammaOf(-0.25, -0.29), -0.29);
});

test("cold Voc rises and hot Vmp falls", () => {
  const voc = coldVoc(49.6, 10, -0.25, 10);
  assert.ok(voc > 496);
  const vmp = hotVmp(41.8, 10, -0.29, 70);
  assert.ok(vmp < 418);
});

test("Main Earth follows IEC 60364-5-54 Table 54.2", () => {
  assert.equal(mainEarth(10), 10);
  assert.equal(mainEarth(16), 16);
  assert.equal(mainEarth(25), 16);
  assert.equal(mainEarth(35), 16);
  assert.equal(mainEarth(50), 25);
  assert.equal(mainEarth(95), 50);
  assert.equal(mainEarth(120), 70);
});

test("DC cable uses 1.25 Isc and the larger of ampacity and voltage drop", () => {
  const cable = pickCable({ ib: 16.1 * 1.25, lengthM: 25, voltage: 400, dropLimit: 2, cores: 2, method: "E" });
  assert.ok(cable.mm >= 2.5);
  assert.ok(cable.ok);
  assert.ok(cable.dropPct <= 2.05);
});

test("string planner keeps cold Voc under 95% of inverter max", () => {
  const plan = planStrings({
    panels: 10, watt: 630, voc: 49.6, vmp: 41.8, beta: -0.25, gamma: -0.29,
    coldC: 10, hotC: 70, invMax: 550, mpptMin: 90, mpptMax: 500,
    isc: 16.1, maxInputA: 20, mpptCount: 2,
  });
  assert.equal(plan.ok, true);
  assert.ok(plan.vocCold <= plan.vocLimit);
  assert.ok(plan.vmpHot >= 90);
  assert.equal(plan.panels % plan.series, 0);
});

test("battery quantity covers night load at 80% DoD", () => {
  const plan = batteryPlan(8, 0.8, 1, 16.08);
  assert.ok(Math.abs(plan.required - 10) < 0.01);
  assert.equal(plan.qty, 1);
});

test("degraded payback is longer than year-1 cash payback", () => {
  const years = paybackYears(10_000_000, 5000, 400, 1, 0.5, 25);
  assert.ok(years !== null && years > 5);
  const simple = 10_000_000 / (5000 * 400 - 100_000);
  assert.ok(years! > simple);
});
