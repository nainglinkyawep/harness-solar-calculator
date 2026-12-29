/** Screening calculations for the HE Solar Design Suite. Confirm against datasheets and the full IEC text before construction. */

export const CU_IZ: ReadonlyArray<readonly [number, number]> = [
  [1.5, 17.5], [2.5, 24], [4, 32], [6, 41], [10, 57],
  [16, 76], [25, 101], [35, 125], [50, 151], [70, 192],
  [95, 232], [120, 269], [150, 309], [185, 353], [240, 415],
];

export const IEC_60228 = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300];
export const BREAKERS = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630];
export const METHOD_K: Record<string, number> = { A1: 0.7, B1: 0.85, C: 0.95, D1: 0.8, E: 1 };

export function gammaOf(beta: number, gamma: number | null): number {
  if (gamma !== null && Number.isFinite(gamma) && gamma !== 0) return gamma;
  return Math.min(beta, -0.35);
}

export function coldVoc(voc: number, series: number, beta: number, coldC: number): number {
  return voc * series * (1 + (beta / 100) * (coldC - 25));
}

export function hotVmp(vmp: number, series: number, gamma: number, hotC: number): number {
  return vmp * series * (1 + (gamma / 100) * (hotC - 25));
}

export function nextSize(mm: number): number {
  for (const size of IEC_60228) if (size + 1e-9 >= mm) return size;
  return Math.ceil(mm);
}

/** IEC 60364-5-54 Table 54.2. S/2 is raised to the next IEC 60228 size. */
export function mainEarth(lineMm: number): number {
  if (!(lineMm > 0)) return 0;
  if (lineMm <= 16) return lineMm;
  if (lineMm <= 35) return 16;
  return nextSize(lineMm / 2);
}

export function izOf(mm: number): number {
  const row = CU_IZ.find(([size]) => Math.abs(size - mm) < 0.01);
  return row ? row[1] : 0;
}

export function breakerFor(ib: number, iz: number): number | null {
  if (!(ib > 0) || !(iz > 0) || ib > iz) return null;
  for (const size of BREAKERS) {
    if (size + 1e-9 >= ib && size <= iz + 1e-9) return size;
  }
  return null;
}

export type CablePick = {
  mm: number;
  iz: number;
  ib: number;
  ampMm: number;
  dropMm: number;
  dropPct: number;
  breaker: number | null;
  ok: boolean;
};

export function pickCable(opts: {
  ib: number;
  lengthM: number;
  voltage: number;
  dropLimit: number;
  cores: number;
  method?: string;
}): CablePick {
  const k = METHOD_K[opts.method ?? "E"] ?? 1;
  const ibAmp = k > 0 ? opts.ib / k : opts.ib;
  let ampMm = 240;
  for (const [size, iz] of CU_IZ) {
    if (iz + 1e-9 >= ibAmp) { ampMm = size; break; }
  }
  const area = opts.lengthM > 0 && opts.ib > 0 && opts.voltage > 0 && opts.dropLimit > 0
    ? (opts.cores * 0.0175 * opts.lengthM * opts.ib) / (opts.voltage * (opts.dropLimit / 100))
    : 0;
  let dropMm = 1.5;
  if (area > 0) {
    dropMm = 240;
    for (const [size] of CU_IZ) {
      if (size + 1e-9 >= area) { dropMm = size; break; }
    }
  }
  let mm = Math.max(ampMm, dropMm);
  let iz = izOf(mm);
  let breaker = breakerFor(opts.ib, iz);
  // Ib ≤ In ≤ Iz can need the next size when Iz sits between two breaker ratings.
  if (breaker === null && opts.ib > 0) {
    for (const [size, sizeIz] of CU_IZ) {
      if (size + 1e-9 < mm) continue;
      const fit = breakerFor(opts.ib, sizeIz);
      if (fit !== null) { mm = size; iz = sizeIz; breaker = fit; break; }
    }
  }
  const dropPct = mm > 0 && opts.voltage > 0
    ? ((opts.cores * 0.0175 * opts.lengthM * opts.ib) / mm / opts.voltage) * 100
    : 0;
  return {
    mm, iz, ib: opts.ib, ampMm, dropMm, dropPct, breaker,
    ok: opts.ib > 0 && opts.ib <= iz && breaker !== null && dropPct <= opts.dropLimit + 0.05,
  };
}

export function lossPr(losses: number[]): number {
  return losses.reduce((pr, loss) => pr * (1 - loss / 100), 1);
}

export function arrayKwp(dailyKwh: number, psh: number, pr: number): number {
  if (!(psh > 0) || !(pr > 0)) return 0;
  return dailyKwh / (psh * pr);
}

export function panelCount(kwp: number, watt: number): number {
  if (!(watt > 0)) return 0;
  return Math.ceil((kwp * 1000) / watt - 1e-9);
}

export type StringPlan = {
  series: number;
  strings: number;
  panels: number;
  kwp: number;
  vocCold: number;
  vmpHot: number;
  vocLimit: number;
  ok: boolean;
  reason: string;
};

export function planStrings(opts: {
  panels: number;
  watt: number;
  voc: number;
  vmp: number;
  beta: number;
  gamma: number | null;
  coldC: number;
  hotC: number;
  invMax: number;
  mpptMin: number;
  mpptMax: number;
  isc: number;
  maxInputA: number;
  mpptCount: number;
}): StringPlan {
  const gamma = gammaOf(opts.beta, opts.gamma);
  const vocLimit = Math.min(opts.invMax * 0.95, opts.mpptMax);
  let best: StringPlan | null = null;
  const maxSeries = Math.max(1, opts.panels);
  for (let series = 1; series <= maxSeries; series++) {
    const vocCold = coldVoc(opts.voc, series, opts.beta, opts.coldC);
    const vmpHot = hotVmp(opts.vmp, series, gamma, opts.hotC);
    const vmpStc = opts.vmp * series;
    if (vocCold > vocLimit + 1e-6) continue;
    if (vmpHot + 1e-6 < opts.mpptMin || vmpStc + 1e-6 < opts.mpptMin) continue;
    const strings = Math.ceil(opts.panels / series);
    const panels = series * strings;
    const perMppt = Math.ceil(strings / Math.max(1, opts.mpptCount));
    const inputA = opts.isc * perMppt;
    if (opts.maxInputA > 0 && inputA > opts.maxInputA + 1e-6) continue;
    const plan: StringPlan = {
      series, strings, panels,
      kwp: (panels * opts.watt) / 1000,
      vocCold, vmpHot, vocLimit, ok: true, reason: "",
    };
    if (!best || plan.panels < best.panels || (plan.panels === best.panels && plan.series > best.series)) best = plan;
  }
  if (best) return best;
  const series = 1;
  return {
    series,
    strings: opts.panels,
    panels: opts.panels,
    kwp: (opts.panels * opts.watt) / 1000,
    vocCold: coldVoc(opts.voc, series, opts.beta, opts.coldC),
    vmpHot: hotVmp(opts.vmp, series, gamma, opts.hotC),
    vocLimit,
    ok: false,
    reason: "No series length stays inside the cold Voc limit, the hot Vmp window, and the MPPT current.",
  };
}

export function inverterKva(loadKw: number, pf: number, kwp: number, dcac: number): number {
  const safePf = pf > 0 ? pf : 0.8;
  const loadBased = loadKw / safePf / 0.8;
  const pvBased = kwp > 0 && dcac > 0 ? kwp / dcac : 0;
  return Math.ceil(Math.max(loadBased, pvBased) * 2) / 2;
}

export function acCurrent(kva: number, phase: 1 | 3, pf: number): number {
  const safePf = pf > 0 && pf <= 1 ? pf : 0.8;
  if (phase === 3) return (kva * 1000) / (Math.sqrt(3) * 400 * safePf);
  return (kva * 1000) / (230 * safePf);
}

export function batteryPlan(nightKwh: number, dod: number, autonomy: number, moduleKwh: number) {
  const usableDod = dod > 0 ? dod : 0.8;
  const required = (nightKwh * Math.max(1, autonomy)) / usableDod;
  const qty = moduleKwh > 0 ? Math.max(1, Math.ceil(required / moduleKwh - 1e-9)) : 0;
  return { required, qty, installed: qty * moduleKwh };
}

export function yearlyTilt(lat: number): number {
  const a = Math.abs(lat);
  const tilt = 1.3793 + a * (1.2011 + a * (-0.014404 + a * 0.000080509));
  return Math.max(0, Math.round(tilt * 10) / 10);
}

export function rowPitch(opts: { lengthM: number; tilt: number; lat: number; clearance: number }) {
  const decl = -23.44;
  let beta = 90 - Math.abs(opts.lat - decl);
  if (beta < 5) beta = 5;
  const alpha = (opts.tilt * Math.PI) / 180;
  const proj = opts.lengthM * Math.cos(alpha);
  const height = opts.lengthM * Math.sin(alpha) + opts.clearance;
  const shadow = height / Math.tan((beta * Math.PI) / 180);
  const pitch = proj + shadow;
  return { beta, proj, height, shadow, pitch, gcr: pitch > 0 ? proj / pitch : 0 };
}

export function paybackYears(cost: number, annualKwh: number, rate: number, omPct: number, degPct: number, life: number): number | null {
  const om = cost * (omPct / 100);
  const deg = degPct / 100;
  if (!(cost > 0) || !(annualKwh > 0) || !(rate > 0)) return null;
  let cum = 0;
  for (let i = 0; i < life; i++) {
    const cash = annualKwh * Math.pow(1 - deg, i) * rate - om;
    if (!(cash > 0)) return null;
    if (cum + cash >= cost) return i + (cost - cum) / cash;
    cum += cash;
  }
  return null;
}

export function lcoe(cost: number, annualKwh: number, omPct: number, degPct: number, life: number, discPct: number): number {
  if (!(life > 0) || !(annualKwh > 0)) return 0;
  let gen = 0;
  for (let i = 0; i < life; i++) gen += annualKwh * Math.pow(1 - degPct / 100, i);
  const eAvg = gen / life;
  const disc = Math.max(0, discPct) / 100;
  const crf = disc > 0 ? (disc * Math.pow(1 + disc, life)) / (Math.pow(1 + disc, life) - 1) : 1 / life;
  return (cost * crf + cost * (omPct / 100)) / eAvg;
}
