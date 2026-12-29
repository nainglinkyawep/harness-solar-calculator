export type LoadPreset = { id: string; my: string; en: string; watt: number; hours: number[] };

const evening = [18, 19, 20, 21, 22];
const day = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
const allDay = Array.from({ length: 24 }, (_, h) => h);

export const LOAD_PRESETS: LoadPreset[] = [
  { id: "led", my: "LED မီး", en: "LED light", watt: 12, hours: evening },
  { id: "fan", my: "ပန်ကာ", en: "Ceiling fan", watt: 70, hours: [...day, ...evening] },
  { id: "fridge", my: "ရေခဲသေတ္တာ", en: "Refrigerator", watt: 150, hours: allDay },
  { id: "tv", my: "တီဗီ", en: "Television", watt: 80, hours: [18, 19, 20, 21, 22] },
  { id: "ac", my: "အဲကွန်း 1 HP", en: "Air conditioner 1 HP", watt: 900, hours: [12, 13, 14, 15, 20, 21, 22] },
  { id: "pump", my: "ရေစုပ်မော်တာ", en: "Water pump", watt: 750, hours: [7, 17] },
  { id: "iron", my: "မီးပူ", en: "Iron", watt: 1000, hours: [7] },
  { id: "rice", my: "ထမင်းပေါင်းအိုး", en: "Rice cooker", watt: 700, hours: [6, 17] },
  { id: "laptop", my: "ကွန်ပျူတာ", en: "Computer", watt: 90, hours: [9, 10, 11, 14, 15, 20, 21] },
  { id: "custom", my: "ကိုယ်တိုင်", en: "Custom", watt: 100, hours: day },
];

export type PanelPreset = {
  id: string;
  label: string;
  watt: number;
  voc: number;
  vmp: number;
  isc: number;
  beta: number;
  gamma: number;
  lengthMm: number;
  widthMm: number;
};

/** Starting datasheet values. Replace them with the module on the job. */
export const PANELS: PanelPreset[] = [
  { id: "p550", label: "550 W", watt: 550, voc: 49.8, vmp: 41.9, isc: 14.0, beta: -0.25, gamma: -0.29, lengthMm: 2278, widthMm: 1134 },
  { id: "p630", label: "630 W", watt: 630, voc: 49.6, vmp: 41.8, isc: 16.1, beta: -0.25, gamma: -0.29, lengthMm: 2382, widthMm: 1134 },
  { id: "p700", label: "700 W", watt: 700, voc: 48.5, vmp: 40.6, isc: 18.3, beta: -0.24, gamma: -0.28, lengthMm: 2384, widthMm: 1303 },
];

export type InverterPreset = {
  id: string;
  label: string;
  kw: number;
  kva: number;
  phase: 1 | 3;
  invMax: number;
  mpptMin: number;
  mpptMax: number;
  mpptCount: number;
  maxInputA: number;
};

/** Starting inverter limits. Confirm Voc, MPPT window, and input current on the datasheet. */
export const INVERTERS: InverterPreset[] = [
  { id: "h6", label: "6 kW hybrid, 1-phase", kw: 6, kva: 6, phase: 1, invMax: 550, mpptMin: 90, mpptMax: 500, mpptCount: 2, maxInputA: 20 },
  { id: "h8", label: "8 kW hybrid, 1-phase", kw: 8, kva: 8, phase: 1, invMax: 550, mpptMin: 90, mpptMax: 500, mpptCount: 2, maxInputA: 22 },
  { id: "h12", label: "12 kW hybrid, 3-phase", kw: 12, kva: 12, phase: 3, invMax: 800, mpptMin: 160, mpptMax: 750, mpptCount: 2, maxInputA: 26 },
  { id: "h20", label: "20 kW hybrid, 3-phase", kw: 20, kva: 20, phase: 3, invMax: 1000, mpptMin: 180, mpptMax: 850, mpptCount: 2, maxInputA: 30 },
  { id: "g50", label: "50 kW, 3-phase", kw: 50, kva: 50, phase: 3, invMax: 1100, mpptMin: 200, mpptMax: 1000, mpptCount: 4, maxInputA: 40 },
];

export type BatteryPreset = {
  id: string;
  label: string;
  kwh: number;
  volt: number;
  dischargeA: number;
};

export const BATTERIES: BatteryPreset[] = [
  { id: "b100", label: "51.2 V · 100 Ah · 5.12 kWh", kwh: 5.12, volt: 51.2, dischargeA: 100 },
  { id: "b200", label: "51.2 V · 200 Ah · 10.24 kWh", kwh: 10.24, volt: 51.2, dischargeA: 150 },
  { id: "b314", label: "51.2 V · 314 Ah · 16.08 kWh", kwh: 16.08, volt: 51.2, dischargeA: 160 },
];

export const DEFAULT_LOSSES = {
  iam: 2.5,
  soiling: 6,
  mismatch: 2.8,
  dcCable: 1.8,
  inverter: 3.5,
  downtime: 4,
};
