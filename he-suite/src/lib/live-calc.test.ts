import assert from "node:assert/strict";
import test from "node:test";
import { ecoPv, loadTotals, mainEarth, standardPv, usableBatteryKwh } from "./live-calc.ts";

const hours = (list: number[]) => Array.from({ length: 24 }, (_, h) => list.includes(h));

test("live load uses 10:00-15:00 as day and other selected hours as night", () => {
  const totals = loadTotals([{ watt: 100, qty: 2, hours: hours([10, 11, 12, 18, 19]) }]);
  assert.equal(totals.day.toFixed(2), "0.60");
  assert.equal(totals.night.toFixed(2), "0.40");
  assert.equal(totals.total.toFixed(2), "1.00");
  assert.equal(totals.kw.toFixed(2), "0.20");
  assert.equal(totals.largest, 100);
});

test("live eco PV screen is daily kWh divided by PSH", () => {
  const pv = ecoPv(10, 4.88, 630);
  assert.equal(pv.required.toFixed(2), "2.05");
  assert.equal(pv.qty, 4);
});

test("live standard PV default is one module of the selected wattage", () => {
  const pv = standardPv(630, 1, 1, 1);
  assert.equal(pv.qty, 1);
  assert.equal(pv.required.toFixed(2), "0.63");
});

test("live battery usable energy divides night load by DoD", () => {
  assert.equal(usableBatteryKwh(8, 80).toFixed(2), "10.00");
  assert.equal(usableBatteryKwh(0.4, 80).toFixed(2), "0.50");
});

test("live Main Earth follows Table 54.2", () => {
  assert.equal(mainEarth(16), 16);
  assert.equal(mainEarth(25), 16);
  assert.equal(mainEarth(95), 50);
});
