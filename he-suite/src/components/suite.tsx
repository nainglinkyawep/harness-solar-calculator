"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { BATTERIES, INVERTERS, LOAD_PRESETS, PANELS } from "@/lib/catalog";
import { CITIES, PSH_SOURCE } from "@/lib/cities";
import { emptyHours, evaluate, sampleProject, type LoadRow, type Project } from "@/lib/design";

const STORE = "he-suite-project-v1";
const STEPS = [
  { id: "site", my: "ဆိုက်", en: "Site" },
  { id: "load", my: "ဝန်", en: "Loads" },
  { id: "gear", my: "ပစ္စည်း", en: "Equipment" },
  { id: "array", my: "Array", en: "Array" },
  { id: "cable", my: "ကြိုး", en: "Cables" },
  { id: "layout", my: "Layout", en: "Layout" },
  { id: "money", my: "ထုတ်အား", en: "Yield" },
  { id: "report", my: "အစီရင်ခံစာ", en: "Report" },
] as const;

function ascii(value: string) {
  return value.replace(/[၀-၉]/g, (ch) => String(ch.charCodeAt(0) - 0x1040));
}

function num(value: string) {
  const n = parseFloat(ascii(value));
  return Number.isFinite(n) ? n : 0;
}

export function Suite() {
  const [lang, setLang] = useState<"my" | "en">("my");
  const [step, setStep] = useState<(typeof STEPS)[number]["id"]>("site");
  const [project, setProject] = useState<Project>(sampleProject);
  const [ready, setReady] = useState(false);
  const my = lang === "my";
  const t = (a: string, b: string) => (my ? a : b);
  const design = useMemo(() => evaluate(project), [project]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = localStorage.getItem(STORE);
        if (raw) setProject(JSON.parse(raw) as Project);
      } catch { /* keep the sample */ }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORE, JSON.stringify(project));
  }, [project, ready]);

  function patch(next: Partial<Project>) {
    setProject((prev) => ({ ...prev, ...next }));
  }

  function setLoad(id: string, next: Partial<LoadRow>) {
    setProject((prev) => ({ ...prev, loads: prev.loads.map((row) => (row.id === id ? { ...row, ...next } : row)) }));
  }

  const failed = design.checks.filter((c) => c.ok === false).length;

  return (
    <div className="min-h-screen bg-[#f4f1ea] text-[#1c1915]">
      <header className="border-b border-[#e4ddd0] bg-[#16382c] text-white print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div className="min-w-0">
            <p className="text-xs tracking-[0.18em] text-[#e4d4ae]">HARNESS ENGINEERING</p>
            <h1 className="text-xl font-semibold leading-snug">HE Solar Design Suite</h1>
            <p className="text-sm leading-7 text-[#e4efe8]">{t("တပ်ဆင်ရေး ဒီဇိုင်း · screening", "Installer design · screening")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setLang(my ? "en" : "my")}>{my ? "English" : "မြန်မာ"}</Button>
            <Button variant="secondary" onClick={() => window.print()}>{t("ပုံနှိပ်", "Print")}</Button>
            <Button variant="secondary" onClick={() => { setProject(sampleProject()); setStep("site"); }}>{t("နမူနာ", "Sample")}</Button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-4 px-4 py-4 lg:grid-cols-[180px_minmax(0,1fr)_280px]">
        <nav className="flex gap-2 overflow-x-auto print:hidden lg:flex-col">
          {STEPS.map((item, index) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStep(item.id)}
              className={`min-h-10 shrink-0 rounded-xl px-3 py-2 text-left text-sm ${step === item.id ? "bg-[#16382c] text-white" : "bg-white text-[#1c1915]"}`}
            >
              <span className="mr-2 text-xs opacity-70">{String(index + 1).padStart(2, "0")}</span>
              {my ? item.my : item.en}
            </button>
          ))}
        </nav>

        <main className="min-w-0 rounded-2xl bg-white p-4 shadow-sm sm:p-5">
          {step === "site" && (
            <section className="grid gap-3 sm:grid-cols-2">
              <h2 className="sm:col-span-2 text-lg font-semibold">{t("ဆိုက်နှင့် စနစ်", "Site and system")}</h2>
              <Field label={t("ဆိုက်အမည်", "Site name")}><Input value={project.site} onChange={(e) => patch({ site: e.target.value })} /></Field>
              <Field label={t("မြို့", "City")}>
                <select className="suite-select" value={project.city} onChange={(e) => {
                  const city = CITIES.find((c) => c.name === e.target.value);
                  if (city) patch({ city: city.name, psh: city.psh, lat: city.lat });
                }}>
                  {CITIES.map((city) => <option key={city.name}>{city.name}</option>)}
                </select>
              </Field>
              <Field label="PSH"><Input value={String(project.psh)} onChange={(e) => patch({ psh: num(e.target.value) })} /></Field>
              <Field label={t("လတ္တီကျု", "Latitude")}><Input value={String(project.lat)} onChange={(e) => patch({ lat: num(e.target.value) })} /></Field>
              <Field label={t("စနစ်", "System")}>
                <select className="suite-select" value={project.mode} onChange={(e) => patch({ mode: e.target.value as Project["mode"] })}>
                  <option value="ongrid">On-grid</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="offgrid">Off-grid</option>
                </select>
              </Field>
              <Field label="Phase">
                <select className="suite-select" value={project.phase} onChange={(e) => patch({ phase: Number(e.target.value) as 1 | 3 })}>
                  <option value={1}>1-phase 230 V</option>
                  <option value={3}>3-phase 400 V</option>
                </select>
              </Field>
              <Field label={t("အေးဆုံး cell °C", "Coldest cell °C")}><Input value={String(project.coldC)} onChange={(e) => patch({ coldC: num(e.target.value) })} /></Field>
              <Field label={t("ပူဆုံး cell °C", "Hottest cell °C")}><Input value={String(project.hotC)} onChange={(e) => patch({ hotC: num(e.target.value) })} /></Field>
              <p className="sm:col-span-2 text-sm leading-6 text-[#4f4a42]">
                PSH: NASA POWER {PSH_SOURCE.parameter}, {PSH_SOURCE.range}. {t("ဂဏန်းကို ပြင်လို့ရပါတယ်။", "You can edit the figure.")}
              </p>
            </section>
          )}

          {step === "load" && (
            <section className="grid gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">{t("လျှပ်စစ်သုံးစွဲမှု", "Load schedule")}</h2>
                <Button onClick={() => {
                  const preset = LOAD_PRESETS[0];
                  patch({ loads: [...project.loads, { id: `l${Date.now()}`, name: my ? preset.my : preset.en, watt: preset.watt, qty: 1, hours: emptyHours().map((_, h) => preset.hours.includes(h)) }] });
                }}>{t("ဝန်ထည့်", "Add load")}</Button>
              </div>
              {project.loads.length === 0 && <p className="text-sm leading-6 text-[#4f4a42]">{t("ဝန် မရှိသေးပါ။ ဝန်ထည့် ကို နှိပ်ပါ။", "No loads yet. Add a load.")}</p>}
              {project.loads.map((load) => (
                <div key={load.id} className="rounded-xl border border-[#ece6da] p-3">
                  <div className="grid gap-2 sm:grid-cols-4">
                    <Input value={load.name} onChange={(e) => setLoad(load.id, { name: e.target.value })} />
                    <Input value={String(load.watt)} onChange={(e) => setLoad(load.id, { watt: num(e.target.value) })} aria-label="W" />
                    <Input value={String(load.qty)} onChange={(e) => setLoad(load.id, { qty: num(e.target.value) })} aria-label="Qty" />
                    <Button variant="outline" className="w-full sm:w-auto" onClick={() => patch({ loads: project.loads.filter((row) => row.id !== load.id) })}>{t("ဖျက်", "Remove")}</Button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {load.hours.map((on, hour) => (
                      <button key={hour} type="button" onClick={() => setLoad(load.id, { hours: load.hours.map((v, i) => (i === hour ? !v : v)) })}
                        className={`h-10 w-10 rounded text-sm sm:h-8 sm:w-8 sm:text-xs ${on ? "bg-[#1f6b4a] text-white" : "bg-[#f4f1ea] text-[#1c1915]"}`}>{hour}</button>
                    ))}
                  </div>
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setLoad(load.id, { hours: load.hours.map((_, h) => h >= 9 && h <= 16) })}>{t("နေ့", "Day")}</Button>
                    <Button size="sm" variant="outline" onClick={() => setLoad(load.id, { hours: load.hours.map(() => true) })}>24h</Button>
                    <Button size="sm" variant="outline" onClick={() => setLoad(load.id, { hours: emptyHours() })}>{t("ရှင်း", "Clear")}</Button>
                  </div>
                </div>
              ))}
              <p className="text-sm leading-6">{t("တစ်နေ့", "Daily")} {design.dailyKwh.toFixed(2)} kWh · {t("ည", "Night")} {design.nightKwh.toFixed(2)} kWh · peak {design.peakKw.toFixed(2)} kW</p>
            </section>
          )}

          {step === "gear" && (
            <section className="grid gap-4">
              <h2 className="text-lg font-semibold">{t("ပြား၊ အင်ဗာတာ၊ ဘက်ထရီ", "Panel, inverter, battery")}</h2>
              <p className="text-sm leading-6 text-[#4f4a42]">{t("အောက်က တန်ဖိုးတွေက စတင်တန်ဖိုးပါ။ အလုပ်ခွင် datasheet နဲ့ ပြန်စစ်ပါ။", "These are starting values. Replace them with the datasheet on the job.")}</p>
              <Field label={t("ပြား", "Panel")}>
                <select className="suite-select" value={project.panel.id} onChange={(e) => {
                  const panel = PANELS.find((p) => p.id === e.target.value);
                  if (panel) patch({ panel: { ...panel } });
                }}>{PANELS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select>
              </Field>
              <div className="grid gap-2 sm:grid-cols-3">
                <Num label="Wp" value={project.panel.watt} onChange={(watt) => patch({ panel: { ...project.panel, watt } })} />
                <Num label="Voc" value={project.panel.voc} onChange={(voc) => patch({ panel: { ...project.panel, voc } })} />
                <Num label="Vmp" value={project.panel.vmp} onChange={(vmp) => patch({ panel: { ...project.panel, vmp } })} />
                <Num label="Isc" value={project.panel.isc} onChange={(isc) => patch({ panel: { ...project.panel, isc } })} />
                <Num label="β %/°C" value={project.panel.beta} onChange={(beta) => patch({ panel: { ...project.panel, beta } })} />
                <Num label="γ %/°C" value={project.panel.gamma} onChange={(gamma) => patch({ panel: { ...project.panel, gamma } })} />
              </div>
              <Field label={t("အင်ဗာတာ", "Inverter")}>
                <select className="suite-select" value={project.inverter.id} onChange={(e) => {
                  const inverter = INVERTERS.find((p) => p.id === e.target.value);
                  if (inverter) patch({ inverter: { ...inverter }, phase: inverter.phase });
                }}>{INVERTERS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select>
              </Field>
              <div className="grid gap-2 sm:grid-cols-3">
                <Num label="kW" value={project.inverter.kw} onChange={(kw) => patch({ inverter: { ...project.inverter, kw } })} />
                <Num label="Max DC V" value={project.inverter.invMax} onChange={(invMax) => patch({ inverter: { ...project.inverter, invMax } })} />
                <Num label="MPPT min" value={project.inverter.mpptMin} onChange={(mpptMin) => patch({ inverter: { ...project.inverter, mpptMin } })} />
                <Num label="MPPT max" value={project.inverter.mpptMax} onChange={(mpptMax) => patch({ inverter: { ...project.inverter, mpptMax } })} />
                <Num label="MPPT" value={project.inverter.mpptCount} onChange={(mpptCount) => patch({ inverter: { ...project.inverter, mpptCount } })} />
                <Num label="Max input A" value={project.inverter.maxInputA} onChange={(maxInputA) => patch({ inverter: { ...project.inverter, maxInputA } })} />
              </div>
              {project.mode !== "ongrid" && (
                <>
                  <Field label={t("ဘက်ထရီ", "Battery")}>
                    <select className="suite-select" value={project.battery.id} onChange={(e) => {
                      const battery = BATTERIES.find((p) => p.id === e.target.value);
                      if (battery) patch({ battery: { ...battery } });
                    }}>{BATTERIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select>
                  </Field>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <Num label="DoD %" value={project.dod} onChange={(dod) => patch({ dod })} />
                    <Num label={t("ကိုယ်ပိုင်ရက်", "Autonomy days")} value={project.autonomy} onChange={(autonomy) => patch({ autonomy })} />
                    <Num label="Discharge A" value={project.battery.dischargeA} onChange={(dischargeA) => patch({ battery: { ...project.battery, dischargeA } })} />
                  </div>
                </>
              )}
            </section>
          )}

          {step === "array" && (
            <section className="grid gap-2">
              <h2 className="text-lg font-semibold">{t("Array နှင့် Voc", "Array and Voc")}</h2>
              <Stat label={t("လိုအပ်", "Needed")} value={`${design.needKwp.toFixed(2)} kWp · ${design.needPanels} × ${project.panel.watt} W`} />
              <Stat label="String" value={`${design.plan.strings} × ${design.plan.series} · ${design.plan.panels} panels · ${design.plan.kwp.toFixed(2)} kWp`} />
              <Stat label="Cold Voc" value={`${design.plan.vocCold.toFixed(1)} V / ${design.plan.vocLimit.toFixed(1)} V`} />
              <Stat label="Hot Vmp" value={`${design.plan.vmpHot.toFixed(1)} V · γ ${design.gamma.toFixed(2)} %/°C`} />
              <Stat label="DC/AC" value={design.dcac.toFixed(2)} />
              <p className="text-sm leading-6 text-[#4f4a42]">{t("PR သည် loss tree မှ", "PR from the loss tree")} {(design.pr * 100).toFixed(1)}%.</p>
            </section>
          )}

          {step === "cable" && (
            <section className="grid gap-3">
              <h2 className="text-lg font-semibold">{t("ကြိုးနှင့် ကာကွယ်မှု", "Cables and protection")}</h2>
              <div className="grid gap-2 sm:grid-cols-3">
                <Num label={t("DC အရှည် m", "DC length m")} value={project.dcLength} onChange={(dcLength) => patch({ dcLength })} />
                <Num label={t("AC အရှည် m", "AC length m")} value={project.acLength} onChange={(acLength) => patch({ acLength })} />
                <Num label={t("ဘက်ထရီကြိုး m", "Battery cable m")} value={project.battLength} onChange={(battLength) => patch({ battLength })} />
              </div>
              <Field label={t("တပ်ဆင်နည်း", "Installation method")}>
                <select className="suite-select" value={project.method} onChange={(e) => patch({ method: e.target.value })}>
                  {["A1", "B1", "C", "D1", "E"].map((m) => <option key={m}>{m}</option>)}
                </select>
              </Field>
              <Stat label="DC" value={`${design.dcCable.mm} mm² · Ib ${design.dcCable.ib.toFixed(1)} A · In ${design.dcCable.breaker ?? "—"} A · Iz ${design.dcCable.iz} A`} />
              <Stat label="AC" value={`${design.acCable.mm} mm² · ${design.acA.toFixed(1)} A · In ${design.acCable.breaker ?? "—"} A`} />
              {design.battCable && <Stat label={t("ဘက်ထရီ", "Battery")} value={`${design.battCable.mm} mm² · In ${design.battCable.breaker ?? "—"} A`} />}
              <Stat label="Main Earth" value={`${design.earthMm} mm² · IEC 60364-5-54 Table 54.2`} />
              <p className="text-sm leading-6 text-[#4f4a42]">{t("Iz ဇယားသည် screening ဖြစ်သည်။ IEC 60364-5-52 အပြည့်နှင့် ဆိုက်အပူချိန်ဖြင့် ပြန်စစ်ပါ။", "The Iz list is a screen. Recheck with the full IEC 60364-5-52 tables and site temperature.")}</p>
            </section>
          )}

          {step === "layout" && (
            <section className="grid gap-3">
              <h2 className="text-lg font-semibold">Layout</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                <Num label="Tilt °" value={design.tilt} onChange={(tilt) => patch({ tilt })} />
                <Num label={t("အောက်ခြေရှင်း m", "Clearance m")} value={project.clearance} onChange={(clearance) => patch({ clearance })} />
              </div>
              <Stat label={t("ဆောင်းရာသီ နေအမြင့်", "Winter sun altitude")} value={`${design.pitch.beta.toFixed(1)}°`} />
              <Stat label="Row pitch" value={`${design.pitch.pitch.toFixed(2)} m · GCR ${design.pitch.gcr.toFixed(2)}`} />
              <p className="text-sm leading-6 text-[#4f4a42]">{t("Tilt အလွတ်ထားရင် Jacobson & Jadhav 2018 နှစ်စဉ် tilt ကို သုံးသည်။", "A blank tilt uses the Jacobson & Jadhav 2018 yearly tilt.")}</p>
            </section>
          )}

          {step === "money" && (
            <section className="grid gap-3">
              <h2 className="text-lg font-semibold">{t("ထုတ်အားနှင့် ပြန်ရချိန်", "Yield and payback")}</h2>
              <Stat label={t("တစ်နေ့", "Daily")} value={`${design.dailyYield.toFixed(2)} kWh`} />
              <Stat label={t("တစ်နှစ်", "Annual")} value={`${design.annualKwh.toFixed(0)} kWh`} />
              <Stat label="CO₂" value={`${design.co2.toFixed(2)} t · 0.518 kg/kWh`} />
              <div className="grid gap-2 sm:grid-cols-2">
                <Num label={t("နှုန်း / kWh", "Tariff / kWh")} value={project.tariff} onChange={(tariff) => patch({ tariff })} />
                <Num label={t("ကိုယ့်ခန့်မှန်းကုန်ကျ", "Your cost estimate")} value={project.cost} onChange={(cost) => patch({ cost })} />
                <Num label="O&M %" value={project.om} onChange={(om) => patch({ om })} />
                <Num label={t("ယိုယွင်း %/နှစ်", "Degradation %/yr")} value={project.deg} onChange={(deg) => patch({ deg })} />
              </div>
              <Stat label="Payback" value={design.payback === null ? t("နှုန်းနှင့် ကုန်ကျ ထည့်မှ တွက်မည်", "Enter tariff and cost") : `${design.payback.toFixed(1)} ${t("နှစ်", "years")}`} />
              {design.lcoe > 0 && <Stat label="LCOE" value={design.lcoe.toFixed(1)} />}
              <p className="text-sm leading-6 text-[#4f4a42]">{t("စနစ်ဈေးကို ဒီနေရာမှာ မခန့်မှန်းပါ။ ဆိုက်ဈေးကို 09785338566 သို့ မေးပါ။ ပြန်ရချိန်သည် နှစ်စဉ် ယိုယွင်းမှုကို ထည့်တွက်သည်။", "This screen does not estimate a system price. Ask 09785338566 for a site price. Payback follows yearly degradation.")}</p>
            </section>
          )}

          {step === "report" && (
            <section className="grid gap-2 text-sm leading-6">
              <h2 className="text-lg font-semibold">{project.site || t("ဆိုက်ဒီဇိုင်း", "Site design")}</h2>
              <p>{project.city} · {project.mode} · {project.phase}-phase · PSH {project.psh}</p>
              <p>{t("ဝန်", "Load")} {design.dailyKwh.toFixed(2)} kWh/day · {design.plan.panels} × {project.panel.watt} W · {design.plan.kwp.toFixed(2)} kWp</p>
              <p>{design.plan.strings} strings × {design.plan.series} · {project.inverter.label}</p>
              {design.battery && <p>{t("ဘက်ထရီ", "Battery")} {design.battery.qty} × {project.battery.label}</p>}
              <p>DC {design.dcCable.mm} mm² · AC {design.acCable.mm} mm² · PE {design.earthMm} mm²</p>
              <p>{t("တစ်နှစ်", "Annual")} {design.annualKwh.toFixed(0)} kWh · CO₂ {design.co2.toFixed(2)} t</p>
              <ul className="mt-2 grid gap-1">
                {design.checks.map((check) => (
                  <li key={check.id}>{check.ok ? "✓" : "✕"} {my ? check.my : check.en}</li>
                ))}
              </ul>
              <p className="mt-3 leading-6 text-[#4f4a42]">{t("ဒီအစီရင်ခံစာသည် design aid ဖြစ်သည်။ ဆောက်လုပ်မီ datasheet၊ ဆိုက်တိုင်းတာချက်နှင့် IEC စာအုပ်အပြည့်ဖြင့် အတည်ပြုပါ။ ဈေးအတိအကျကို 09785338566 သို့ မေးပါ။", "This report is a design aid. Confirm datasheets, site measurements, and the full IEC text before construction. Ask 09785338566 for a firm price.")}</p>
            </section>
          )}
        </main>

        <aside className="h-fit min-w-0 rounded-2xl bg-white p-4 shadow-sm print:hidden">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="font-semibold">{t("ဒီဇိုင်းစစ်ချက်", "Design check")}</h2>
            <Badge variant={failed ? "destructive" : "secondary"}>{failed ? `${failed} ${t("မအောင်", "fail")}` : t("အောင်", "Pass")}</Badge>
          </div>
          <ul className="grid gap-3 text-sm leading-7">
            {design.checks.map((check) => (
              <li key={check.id} className={check.ok ? "text-[#1f6b4a]" : "text-[#9f2d2d]"}>
                {check.ok ? "✓" : "✕"} {my ? check.my : check.en}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="grid min-w-0 gap-1.5 text-sm"><Label>{label}</Label>{children}</label>;
}

function Num({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return <Field label={label}><Input value={String(value)} onChange={(e) => onChange(num(e.target.value))} /></Field>;
}

function Stat({ label, value }: { label: string; value: string }) {
  return <div className="flex flex-col gap-1 border-b border-[#e8e0d2] py-2.5 text-sm sm:flex-row sm:items-baseline sm:justify-between sm:gap-3"><span className="text-[#4f4a42]">{label}</span><strong className="break-words sm:text-right">{value}</strong></div>;
}
