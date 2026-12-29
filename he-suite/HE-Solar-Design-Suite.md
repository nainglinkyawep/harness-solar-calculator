# HE Solar Design Suite — နောက်ဆုံးပြင်ဆင်ချက်

**ရက်စွဲ:** ၂၀၂၆-၁၂-၂၉ (Asia/Rangoon)  
**ပရော့ဂျက်:** `he-suite/`  
**အခြေအနေ:** ပရော့ဂျက်အသစ်။ `training.harnessengineering.com` ပေါ်က live suite ကို မပြောင်းထားပါ။

ဒီစာရွက်က နောက်ဆုံးပြင်ထားတဲ့ Suite ကို ဘာလုပ်သလဲ၊ ဘယ်လိုတွက်သလဲ၊ ဘယ်ဖိုင်မှာ ရှိသလဲ ဆိုတာကို ဖော်ပြပါတယ်။

---

## ၁) ဘာလဲ

Harness Engineering အတွက် တပ်ဆင်ရေး ဒီဇိုင်းစခရင် ဖြစ်ပါတယ်။ မြန်မာဆိုက်တစ်ခုကို ဝန်စာရင်းကနေ စပြီး တွက်ပြီး အောက်ပါအချက်တွေကို စစ်ပါတယ်။

- တစ်နေ့ဝန် နှင့် ညဝန်
- Array kWp နှင့် ပြားအရေအတွက်
- String အရှည်၊ အေးသောနေ့ Voc၊ ပူသောနေ့ Vmp
- DC/AC နှင့် အင်ဗာတာ kVA
- DC၊ AC၊ ဘက်ထရီကြိုး နှင့် Ib ≤ In ≤ Iz
- Main Earth
- တစ်နှစ်ထုတ်အား၊ CO₂၊ ယိုယွင်းမှုပါသော ပြန်ရချိန်

ဘာသာစကား နှစ်မျိုး ရှိပါတယ်။ မြန်မာ နှင့် English။ ဒီဇိုင်းစစ်ချက်က ညာဘက်မှာ အမြဲပေါ်ပါတယ်။

ဒီရလဒ်သည် **design aid** ဖြစ်ပါတယ်။ Stamped design မဟုတ်ပါ။ ဆောက်လုပ်မီ datasheet၊ ဆိုက်တိုင်းတာချက် နှင့် IEC စာအုပ်အပြည့်ဖြင့် အတည်ပြုရပါမယ်။

---

## ၂) အသုံးပြုပုံ

1. **ဆိုက်** — မြို့၊ PSH၊ စနစ် (On-grid / Hybrid / Off-grid)၊ phase၊ အေးဆုံး နှင့် ပူဆုံး cell အပူချိန်။
2. **ဝန်** — ပစ္စည်းအမည်၊ watt၊ အရေအတွက်၊ ၂၄ နာရီ ဇယား။
3. **ပစ္စည်း** — ပြား၊ အင်ဗာတာ၊ ဘက်ထရီ။ တန်ဖိုးများကို datasheet နှင့် ပြန်ပြင်ပါ။
4. **Array** — လိုအပ် kWp၊ string၊ cold Voc၊ hot Vmp၊ DC/AC။
5. **ကြိုး** — DC / AC / ဘက်ထရီကြိုး၊ breaker၊ Main Earth။
6. **Layout** — tilt၊ row pitch၊ GCR။
7. **ထုတ်အား** — တစ်နှစ် kWh၊ CO₂။ နှုန်း နှင့် ကိုယ့်ခန့်မှန်းကုန်ကျ ထည့်မှ ပြန်ရချိန် တွက်ပါတယ်။
8. **အစီရင်ခံစာ** — ပုံနှိပ်နိုင်သော အနှစ်ချုပ်။

နမူနာအိမ်ကို **နမူနာ** ခလုတ်ဖြင့် ပြန်ဖွင့်နိုင်ပါတယ်။ ထည့်ထားသော တန်ဖိုးများသည် ဤ browser ထဲတွင်သာ ကျန်ပါတယ်။ Server သို့ မပို့ပါ။

---

## ၃) တွက်နည်း

### ဝန်

```text
တစ်နေ့ kWh = Σ (watt × qty × ဖွင့်ထားသော နာရီ) / 1000
ညဝန် = ၁၈:၀၀ မှ ၀၆:၀၀ အတွင်း သုံးသော kWh
peak kW = တစ်နာရီအတွင်း အများဆုံး ဝန်
```

### Array

```text
PR = Π (1 − loss/100)
လိုအပ် kWp = တစ်နေ့ kWh / (PSH × PR)
ပြားအရေအတွက် = ceil(kWp × 1000 / panel watt)
```

Loss tree default:

| Loss | % |
|------|---|
| IAM | 2.5 |
| Soiling | 6 |
| LID + mismatch | 2.8 |
| DC cable | 1.8 |
| Inverter | 3.5 |
| Downtime | 4 |

PR ≈ 81.0%။

PSH သည် NASA POWER climatology `ALLSKY_SFC_SW_DWN`၊ ဇန်နဝါရီ ၂၀၀၁ – ဒီဇင်ဘာ ၂၀၂၅၊ kWh/m²/day ဖြစ်ပါတယ်။ မြို့ ၁၀၃ မြို့ ပါပါတယ်။ ဥပမာ ရန်ကုန် 4.88၊ မန္တလေး 5.05၊ နေပြည်တော် 5.09။ ဂဏန်းကို ပြင်လို့ရပါတယ်။

### String၊ Voc၊ Vmp

```text
Cold Voc = Voc × series × (1 + (β/100) × (Tcold − 25))
Hot Vmp  = Vmp × series × (1 + (γ/100) × (Thot − 25))
Voc limit = min(0.95 × inverter max DC, MPPT max)
```

- Cold Voc ≤ Voc limit
- Hot Vmp ≥ MPPT min
- STC Vmp ≥ MPPT min
- တစ် MPPT ပေါ် Isc × strings ≤ inverter max input A

γ ကို datasheet မှ ဖြည့်ပါ။ γ မဖြည့်ရင် သို့မဟုတ် 0 ဖြစ်ရင် β နှင့် −0.35 %/°C ထဲက **ပိုအနုတ်** ကို သုံးပါတယ်။

နမူနာစစ်ချက်: ၆၃၀ W၊ Voc 49.6 V၊ β −0.25၊ အေး 15 °C၊ string ၃ ချပ် ဆိုရင် cold Voc ≈ 152.5 V။

### အင်ဗာတာ

```text
load kVA = peak kW / 0.8 / 0.8
PV kVA   = array kWp / 1.2
လိုအပ် kVA = 0.5 အဆင့်ဖြင့် အပေါ်သို့ ယူသော max(load kVA, PV kVA)
```

1-phase 230 V၊ 3-phase 400 V (IEC 60038)။ PF 0.8 ဖြင့် AC current တွက်ပါတယ်။

### ကြိုး

```text
DC Ib = 1.25 × Isc
ΔU အတွက် S = (cores × 0.0175 × L × Ib) / (V × drop/100)
```

ကြိုးအရွယ်သည် ampacity နှင့် voltage drop ထဲက ပိုကြီးသော IEC 60228 အရွယ် ဖြစ်ပါတယ်။ ထို့နောက် Ib ≤ In ≤ Iz မကိုက်ရင် နောက်အရွယ်သို့ တက်ပါတယ်။

| ကြိုး | Drop limit | Method default |
|------|------------|----------------|
| DC | 2% | E |
| AC | 3% | E |
| Battery | 1% | C |

Iz ဇယားသည် copper screening ဖြစ်ပါတယ်။ IEC 60364-5-52 အပြည့် နှင့် ဆိုက်အပူချိန်ဖြင့် ပြန်စစ်ရပါမယ်။

Installation method factor: A1 0.70၊ B1 0.85၊ C 0.95၊ D1 0.80၊ E 1.00။

### Main Earth

IEC 60364-5-54 Table 54.2။ S သည် အကြီးဆုံး AC line conductor ဖြစ်ပါတယ်။

| Line S | PE |
|--------|----|
| S ≤ 16 mm² | PE = S |
| 16 < S ≤ 35 mm² | PE = 16 mm² |
| S > 35 mm² | PE = S/2 ကို နောက် IEC 60228 အရွယ်သို့ တင် |

ဥပမာ: 95 mm² → 50 mm²၊ 50 mm² → 25 mm²၊ 25 mm² → 16 mm²။

### ဘက်ထရီ

On-grid မဟုတ်မှ တွက်ပါတယ်။

```text
လိုအပ် kWh = ညဝန် × autonomy / DoD
```

DoD default 80%။ LiFePO4 51.2 V pack: 5.12 / 10.24 / 16.08 kWh။

### Layout

နှစ်စဉ် tilt သည် Jacobson & Jadhav (2018) cubic fit ဖြစ်ပါတယ်။

```text
tilt = 1.3793 + lat×(1.2011 + lat×(−0.014404 + lat×0.000080509))
```

Row pitch သည် ဆောင်းရာသီ နေအမြင့် (declination −23.44°) ဖြင့် အရိပ်အရှည်ကို တွက်ပါတယ်။

### ထုတ်အား နှင့် ငွေ

```text
တစ်နေ့ yield = kWp × PSH × PR
တစ်နှစ် yield = တစ်နေ့ yield × 365
CO₂ တန် = တစ်နှစ် kWh × 0.518 / 1000
```

CO₂ factor 0.518 kg/kWh သည် IFI/UNFCCC Myanmar intermittent ဖြစ်ပါတယ်။

ပြန်ရချိန်သည် နှစ်စဉ် ယိုယွင်းသော ထုတ်အားဖြင့် တွက်ပါတယ်။ Year-1 cash တစ်ခုတည်း မသုံးပါ။ LCOE သည် capital-recovery factor ဖြင့် တွက်ပါတယ်။

**စနစ်ဈေးကို Suite က မခန့်မှန်းပါ။** ဆိုက်ဈေးကို 09785338566 သို့ မေးပါ။

---

## ၄) စတင်တန်ဖိုး

ပြား၊ အင်ဗာတာ၊ ဘက်ထရီ ဂဏန်းများသည် အလုပ်စရန် ထည့်ထားသော တန်ဖိုးများ ဖြစ်ပါတယ်။ Datasheet revision မဟုတ်ပါ။

| ပစ္စည်း | စတင်တန်ဖိုး |
|--------|-------------|
| ပြား | 550 W၊ 630 W၊ 700 W |
| အင်ဗာတာ | 6 kW နှင့် 8 kW 1-phase၊ 12 kW နှင့် 20 kW 3-phase၊ 50 kW 3-phase |
| ဘက်ထရီ | 51.2 V · 100 Ah၊ 200 Ah၊ 314 Ah |

နမူနာဆိုက်: ရန်ကုန်၊ Hybrid၊ 1-phase၊ LED ၈၊ ပန်ကာ ၃၊ ရေခဲသေတ္တာ ၁၊ တီဗီ ၁။ တစ်နေ့ ဝန် ≈ 7.21 kWh၊ ၆၃၀ W ပြား ၃ ချပ်၊ string 1 × 3။

---

## ၅) ဖိုင်စာရင်း

| ဖိုင် | အလုပ် |
|------|------|
| `src/components/suite.tsx` | မျက်နှာပြင်၊ မြန်မာ/English၊ အဆင့် ၈ ဆင့် |
| `src/lib/design.ts` | ပရော့ဂျက်တစ်ခုလုံးကို တွက်ပြီး စစ်ချက်ထုတ် |
| `src/lib/calc.ts` | Voc၊ Vmp၊ ကြိုး၊ Main Earth၊ payback ဖော်မြူလာ |
| `src/lib/calc.test.ts` | တွက်ချက်မှု စမ်းသပ်ချက် ၈ ခု |
| `src/lib/catalog.ts` | ဝန်၊ ပြား၊ အင်ဗာတာ၊ ဘက်ထရီ စတင်တန်ဖိုး |
| `src/lib/cities.ts` | မြို့ ၁၀၃ မြို့ PSH |
| `src/app/page.tsx` | ပင်မစာမျက်နှာ |
| `src/app/layout.tsx` | မြန်မာဖောင့် နှင့် ခေါင်းစဉ် |
| `README.md` | run ပုံ အတို |
| `HE-Solar-Design-Suite.md` | ဒီစာရွက် |

---

## ၆) Run ပုံ

```bash
cd he-suite
npm install
npm test
npm run dev
```

စမ်းသပ်ချက် ၈ ခု အောင်ရပါမယ်။

- 10 kWh ကို ရန်ကုန် PSH နှင့် PR ဖြင့် တွက်ခြင်း
- γ အလွတ်ကို β နှင့် −0.35 ထဲက ပိုအနုတ်ယူခြင်း
- Cold Voc တက်ခြင်း နှင့် hot Vmp ကျခြင်း
- Main Earth Table 54.2
- DC ကြိုး 1.25 × Isc
- String planner က cold Voc ကို 95% အောက်ထားခြင်း
- ဘက်ထရီ DoD 80%
- ယိုယွင်းမှုပါသော ပြန်ရချိန်သည် year-1 ထက် ရှည်ခြင်း

---

## ၇) Live suite နှင့် ကွာခြားချက်

| | Live suite | ပရော့ဂျက်အသစ် |
|--|------------|----------------|
| နေရာ | training.harnessengineering.com/he-solar-design-suite/ | `he-suite/` |
| ပုံစံ | WordPress vault + patch ဖိုင်များ | သီးသန့် Next.js app |
| အခြေအနေ | လက်ရှိအတိုင်း ထားသည် | ဒီစာရွက်ပါ ပြင်ဆင်ချက် |

Live suite ကို ပြန်တင်ရန် မလုပ်ရသေးပါ။ ပရော့ဂျက်အသစ်ကို စမ်းပြီးမှ ဆက်လုပ်ရန် ဖြစ်ပါတယ်။

---

## ၈) ကန့်သတ်ချက်

- Iz ဇယားသည် screening ဖြစ်သည်။ Installation method အပြည့် မဟုတ်ပါ။
- ပြား၊ အင်ဗာတာ၊ ဘက်ထရီသည် datasheet အစား မဟုတ်ပါ။
- TMY နာရီစဉ် yield မတွက်သေးပါ။ PSH × PR screening ဖြစ်ပါတယ်။
- Layout သည် row pitch ဖြစ်ပြီး မြေပုံပေါ် panel နေရာချ မပါသေးပါ။
- BOQ ဈေးစာရင်း မပါပါ။ စနစ်ဈေး မခန့်မှန်းပါ။
- ဆောက်လုပ်မီ အင်ဂျင်နီယာ အတည်ပြုချက် လိုပါတယ်။
