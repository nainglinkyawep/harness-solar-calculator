# HE Solar Design Suite

Installer design screen for Harness Engineering. It sizes a Myanmar site from the load schedule, then checks cold Voc, hot Vmp, DC/AC, cables, Main Earth, yield, and degraded payback.

This is a new project. The live suite on training.harnessengineering.com is unchanged.

## Run

```bash
cd he-suite
npm install
npm test
npm run dev -- -H 127.0.0.1 -p 43127
```

Open `http://127.0.0.1:43127`.

The screen works on a phone and a desktop. Myanmar and English stay available, and the eight design steps are unchanged.

## What it checks

- Daily and night energy from the 24-hour load schedule.
- Array size from city PSH (NASA POWER climatology, January 2001–December 2025) and a loss-tree PR.
- String length so cold Voc stays at or under 95% of inverter max DC and under MPPT max, and hot Vmp stays at or above MPPT min. γ comes from the module field; if it is blank the check uses the more negative of β and −0.35 %/°C.
- DC cable design current 1.25 × Isc, AC and battery cables, Ib ≤ In ≤ Iz, and Main Earth from IEC 60364-5-54 Table 54.2.
- Payback from yearly degraded generation. The screen does not quote a system price. A firm site price is confirmed on 09785338566.

Panel, inverter, and battery figures are starting values. Replace them with the datasheet on the job. The result is a design aid, not a stamped design.

The project stays in this browser. Nothing is sent to a server.

Full notes, formulas, and the file list are in `HE-Solar-Design-Suite.md`.
