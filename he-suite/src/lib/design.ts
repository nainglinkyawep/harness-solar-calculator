import {
  acCurrent, arrayKwp, batteryPlan, gammaOf, inverterKva, lcoe, lossPr, mainEarth,
  panelCount, paybackYears, pickCable, planStrings, rowPitch, yearlyTilt, type CablePick, type StringPlan,
} from "./calc";
import { BATTERIES, DEFAULT_LOSSES, INVERTERS, PANELS, type BatteryPreset, type InverterPreset, type PanelPreset } from "./catalog";
import { CITIES } from "./cities";

export type LoadRow = { id: string; name: string; watt: number; qty: number; hours: boolean[] };

export type Project = {
  site: string;
  city: string;
  psh: number;
  lat: number;
  mode: "ongrid" | "hybrid" | "offgrid";
  phase: 1 | 3;
  coldC: number;
  hotC: number;
  loads: LoadRow[];
  panel: PanelPreset;
  inverter: InverterPreset;
  battery: BatteryPreset;
  autonomy: number;
  dod: number;
  dcLength: number;
  acLength: number;
  battLength: number;
  method: string;
  tilt: number | null;
  clearance: number;
  tariff: number;
  cost: number;
  om: number;
  deg: number;
  life: number;
  discount: number;
};

export type Check = { id: string; ok: boolean | null; my: string; en: string };

export type Design = {
  dailyKwh: number;
  nightKwh: number;
  peakKw: number;
  pr: number;
  needKwp: number;
  needPanels: number;
  plan: StringPlan;
  gamma: number;
  dcac: number;
  needKva: number;
  acA: number;
  battery: ReturnType<typeof batteryPlan> | null;
  battA: number;
  dcCable: CablePick;
  acCable: CablePick;
  battCable: CablePick | null;
  earthMm: number;
  tilt: number;
  pitch: ReturnType<typeof rowPitch>;
  dailyYield: number;
  annualKwh: number;
  co2: number;
  payback: number | null;
  lcoe: number;
  checks: Check[];
};

export function emptyHours(): boolean[] {
  return Array.from({ length: 24 }, () => false);
}

export function sampleProject(): Project {
  const city = CITIES.find((c) => c.name === "Yangon") ?? CITIES[0];
  const hours = (list: number[]) => Array.from({ length: 24 }, (_, h) => list.includes(h));
  return {
    site: "",
    city: city.name,
    psh: city.psh,
    lat: city.lat,
    mode: "hybrid",
    phase: 1,
    coldC: 15,
    hotC: 70,
    loads: [
      { id: "l1", name: "LED", watt: 12, qty: 8, hours: hours([18, 19, 20, 21, 22]) },
      { id: "l2", name: "Fan", watt: 70, qty: 3, hours: hours([9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]) },
      { id: "l3", name: "Fridge", watt: 150, qty: 1, hours: hours(Array.from({ length: 24 }, (_, h) => h)) },
      { id: "l4", name: "TV", watt: 80, qty: 1, hours: hours([18, 19, 20, 21, 22]) },
    ],
    panel: { ...PANELS[1] },
    inverter: { ...INVERTERS[0] },
    battery: { ...BATTERIES[2] },
    autonomy: 1,
    dod: 80,
    dcLength: 25,
    acLength: 15,
    battLength: 3,
    method: "E",
    tilt: null,
    clearance: 0.3,
    tariff: 0,
    cost: 0,
    om: 1,
    deg: 0.5,
    life: 25,
    discount: 8,
  };
}

function loadEnergy(loads: LoadRow[]) {
  let daily = 0;
  let night = 0;
  const peak = Array.from({ length: 24 }, () => 0);
  for (const load of loads) {
    const kw = (load.watt * load.qty) / 1000;
    load.hours.forEach((on, hour) => {
      if (!on) return;
      daily += kw;
      peak[hour] += kw;
      if (hour >= 18 || hour < 6) night += kw;
    });
  }
  return { daily, night, peakKw: Math.max(0, ...peak) };
}

export function evaluate(project: Project): Design {
  const { daily, night, peakKw } = loadEnergy(project.loads);
  const pr = lossPr(Object.values(DEFAULT_LOSSES));
  const needKwp = arrayKwp(daily, project.psh, pr);
  const needPanels = Math.max(project.panel.watt > 0 ? 1 : 0, panelCount(needKwp, project.panel.watt));
  const gamma = gammaOf(project.panel.beta, project.panel.gamma);
  const plan = planStrings({
    panels: Math.max(1, needPanels),
    watt: project.panel.watt,
    voc: project.panel.voc,
    vmp: project.panel.vmp,
    beta: project.panel.beta,
    gamma: project.panel.gamma,
    coldC: project.coldC,
    hotC: project.hotC,
    invMax: project.inverter.invMax,
    mpptMin: project.inverter.mpptMin,
    mpptMax: project.inverter.mpptMax,
    isc: project.panel.isc,
    maxInputA: project.inverter.maxInputA,
    mpptCount: project.inverter.mpptCount,
  });
  const dcac = project.inverter.kw > 0 ? plan.kwp / project.inverter.kw : 0;
  const needKva = inverterKva(peakKw, 0.8, plan.kwp, 1.2);
  const acA = acCurrent(project.inverter.kva, project.phase, 0.8);
  const wantsBattery = project.mode !== "ongrid";
  const battery = wantsBattery ? batteryPlan(night, project.dod / 100, project.autonomy, project.battery.kwh) : null;
  const battA = battery && project.battery.volt > 0 ? ((night / Math.max(1, 12)) * 1000) / project.battery.volt : 0;
  const stringV = project.panel.vmp * plan.series;
  const dcCable = pickCable({
    ib: project.panel.isc * 1.25,
    lengthM: project.dcLength,
    voltage: Math.max(1, stringV),
    dropLimit: 2,
    cores: 2,
    method: project.method,
  });
  const acCable = pickCable({
    ib: acA,
    lengthM: project.acLength,
    voltage: project.phase === 3 ? 400 : 230,
    dropLimit: 3,
    cores: project.phase === 3 ? Math.sqrt(3) : 2,
    method: project.method,
  });
  const battCable = battery
    ? pickCable({
        ib: Math.max(battA, project.battery.dischargeA) * 1.25,
        lengthM: project.battLength,
        voltage: project.battery.volt,
        dropLimit: 1,
        cores: 2,
        method: "C",
      })
    : null;
  const earthMm = mainEarth(acCable.mm);
  const tilt = project.tilt ?? yearlyTilt(project.lat);
  const pitch = rowPitch({
    lengthM: project.panel.lengthMm / 1000,
    tilt,
    lat: project.lat,
    clearance: project.clearance,
  });
  const dailyYield = plan.kwp * project.psh * pr;
  const annualKwh = dailyYield * 365;
  const co2 = (annualKwh * 0.518) / 1000;
  const payback = paybackYears(project.cost, annualKwh, project.tariff, project.om, project.deg, project.life);
  const lcoeValue = project.cost > 0 ? lcoe(project.cost, annualKwh, project.om, project.deg, project.life, project.discount) : 0;

  const checks: Check[] = [
    {
      id: "load",
      ok: daily > 0,
      my: daily > 0 ? `တစ်နေ့ ဝန် ${daily.toFixed(2)} kWh` : "ဝန်စာရင်း ထည့်ပါ",
      en: daily > 0 ? `Daily load ${daily.toFixed(2)} kWh` : "Add the load schedule",
    },
    {
      id: "voc",
      ok: plan.ok && plan.vocCold <= plan.vocLimit,
      my: `အေး Voc ${plan.vocCold.toFixed(1)} V ≤ ${plan.vocLimit.toFixed(1)} V (အင်ဗာတာ max ၏ 95% နှင့် MPPT max)`,
      en: `Cold Voc ${plan.vocCold.toFixed(1)} V ≤ ${plan.vocLimit.toFixed(1)} V (95% of inverter max and MPPT max)`,
    },
    {
      id: "vmp",
      ok: plan.ok && plan.vmpHot >= project.inverter.mpptMin,
      my: `ပူ Vmp ${plan.vmpHot.toFixed(1)} V ≥ MPPT min ${project.inverter.mpptMin} V · γ ${gamma.toFixed(2)} %/°C`,
      en: `Hot Vmp ${plan.vmpHot.toFixed(1)} V ≥ MPPT min ${project.inverter.mpptMin} V · γ ${gamma.toFixed(2)} %/°C`,
    },
    {
      id: "dcac",
      ok: dcac > 0 && dcac <= 1.35,
      my: `DC/AC ${dcac.toFixed(2)} · array ${plan.kwp.toFixed(2)} kWp / အင်ဗာတာ ${project.inverter.kw} kW`,
      en: `DC/AC ${dcac.toFixed(2)} · array ${plan.kwp.toFixed(2)} kWp / inverter ${project.inverter.kw} kW`,
    },
    {
      id: "inv",
      ok: project.inverter.kva + 1e-9 >= needKva,
      my: `လိုအပ် ${needKva.toFixed(1)} kVA · ရွေးထား ${project.inverter.kva} kVA · peak ${peakKw.toFixed(2)} kW`,
      en: `Need ${needKva.toFixed(1)} kVA · selected ${project.inverter.kva} kVA · peak ${peakKw.toFixed(2)} kW`,
    },
    {
      id: "dc",
      ok: dcCable.ok,
      my: `DC ကြိုး ${dcCable.mm} mm² · Ib ${dcCable.ib.toFixed(1)} A · In ${dcCable.breaker ?? "—"} A · Iz ${dcCable.iz} A · drop ${dcCable.dropPct.toFixed(2)}%`,
      en: `DC cable ${dcCable.mm} mm² · Ib ${dcCable.ib.toFixed(1)} A · In ${dcCable.breaker ?? "—"} A · Iz ${dcCable.iz} A · drop ${dcCable.dropPct.toFixed(2)}%`,
    },
    {
      id: "ac",
      ok: acCable.ok,
      my: `AC ကြိုး ${acCable.mm} mm² · ${acA.toFixed(1)} A · Main Earth ${earthMm} mm²`,
      en: `AC cable ${acCable.mm} mm² · ${acA.toFixed(1)} A · Main Earth ${earthMm} mm²`,
    },
  ];
  if (battery) {
    const packA = battery.qty * project.battery.dischargeA;
    checks.push({
      id: "batt",
      ok: battery.installed + 1e-9 >= battery.required && (packA <= 0 || battA <= packA * 0.9),
      my: `ဘက်ထရီ ${battery.qty} × ${project.battery.kwh} kWh · လို ${battery.required.toFixed(2)} kWh · ညဝန် ${night.toFixed(2)} kWh`,
      en: `Battery ${battery.qty} × ${project.battery.kwh} kWh · need ${battery.required.toFixed(2)} kWh · night load ${night.toFixed(2)} kWh`,
    });
  }
  if (!plan.ok) {
    checks.push({ id: "string", ok: false, my: plan.reason, en: plan.reason });
  }

  return {
    dailyKwh: daily, nightKwh: night, peakKw, pr, needKwp, needPanels, plan, gamma, dcac, needKva, acA,
    battery, battA, dcCable, acCable, battCable, earthMm, tilt, pitch, dailyYield, annualKwh, co2,
    payback, lcoe: lcoeValue, checks,
  };
}
