/** Calculation methods observed on the live HE Solar Design Suite. Do not substitute the rewrite formulas. */

export const DAY_START = 10;
export const DAY_END = 15; // [10, 15) = 10:00–15:00

export function isDayHour(hour: number): boolean {
  return hour >= DAY_START && hour < DAY_END;
}

export type LiveLoad = {
  watt: number;
  qty: number;
  hours: boolean[];
};

export function scheduleHours(hours: boolean[]): { day: number; night: number } {
  let day = 0;
  let night = 0;
  hours.forEach((on, hour) => {
    if (!on) return;
    if (isDayHour(hour)) day += 1;
    else night += 1;
  });
  return { day, night };
}

export function loadEnergy(load: LiveLoad): { day: number; night: number; total: number } {
  const { day, night } = scheduleHours(load.hours);
  const dayKwh = (load.watt / 1000) * load.qty * day;
  const nightKwh = (load.watt / 1000) * load.qty * night;
  return { day: dayKwh, night: nightKwh, total: dayKwh + nightKwh };
}

export function loadTotals(loads: LiveLoad[]) {
  let day = 0;
  let night = 0;
  let kw = 0;
  let largest = 0;
  for (const load of loads) {
    const energy = loadEnergy(load);
    day += energy.day;
    night += energy.night;
    kw += (load.watt * load.qty) / 1000;
    if (load.watt > largest) largest = load.watt;
  }
  return { day, night, total: day + night, kw, largest };
}

/** Eco Type: required kWp = daily kWh / PSH. Panel qty = ceil(kWp × 1000 / watt). */
export function ecoPv(energyKwh: number, psh: number, watt: number) {
  const required = psh > 0 ? energyKwh / psh : 0;
  const qty = watt > 0 ? Math.ceil((required * 1000) / watt - 1e-12) : 0;
  return { required, qty, installed: (qty * watt) / 1000 };
}

/** Standard Type default: one string of max PV modules. Live default produced 1 × selected watt. */
export function standardPv(watt: number, maxPerString: number, strings: number, invQty: number) {
  const per = maxPerString > 0 ? maxPerString : 1;
  const qty = Math.max(0, Math.round(per * Math.max(1, strings) * Math.max(1, invQty)));
  return { qty, required: (qty * watt) / 1000 };
}

export function gammaOf(beta: number, gamma: number | null): number {
  if (gamma !== null && Number.isFinite(gamma) && gamma !== 0) return gamma;
  const b = Number.isFinite(beta) ? beta : -0.28;
  return Math.min(b, -0.35);
}

export function coldVoc(voc: number, series: number, beta: number, coldC: number): number {
  return voc * series * (1 + (beta / 100) * (coldC - 25));
}

export function hotVmp(vmp: number, series: number, gamma: number, hotC: number): number {
  return vmp * series * (1 + (gamma / 100) * (hotC - 25));
}

export function usableBatteryKwh(nightKwh: number, dodPct: number): number {
  const dod = dodPct > 0 ? dodPct / 100 : 0.8;
  return nightKwh / dod;
}

const EARTH_STD = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300];

export function mainEarth(lineMm: number): number {
  if (!(lineMm > 0)) return 0;
  if (lineMm <= 16) return lineMm;
  if (lineMm <= 35) return 16;
  const half = lineMm / 2;
  for (const size of EARTH_STD) if (size + 1e-9 >= half) return size;
  return Math.ceil(half);
}

export function yieldScreen(kwp: number, psh: number, prPct: number) {
  const pr = prPct > 1.5 ? prPct / 100 : prPct;
  const daily = kwp * psh * pr;
  const annual = daily * 365;
  return { daily, annual, co2: (annual * 0.518) / 1000 };
}

export function degradedPayback(cost: number, yearlyKwh: number, rate: number, omPct: number, degPct: number, life: number) {
  const om = omPct / 100;
  const deg = degPct / 100;
  const net1 = yearlyKwh * rate - cost * om;
  if (!(cost > 0) || !(net1 > 0)) return null;
  let cum = 0;
  for (let i = 0; i < life; i++) {
    const cash = yearlyKwh * Math.pow(1 - deg, i) * rate - cost * om;
    if (!(cash > 0)) return null;
    if (cum + cash >= cost) return i + (cost - cum) / cash;
    cum += cash;
  }
  return null;
}
