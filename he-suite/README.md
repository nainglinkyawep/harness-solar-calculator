# HE Solar Design Suite

Local preview of the live Harness Engineering suite from `https://training.harnessengineering.com/he-solar-design-suite/`.

The live workspace hub, installer tabs, inputs, and calculation methods stay the same. This copy only polishes spacing, alignment, type, contrast, and phone tap targets. The live WordPress site is unchanged.

## Run

```bash
cd he-suite
npm install
npm test
npm run dev -- -H 127.0.0.1 -p 43127
```

Open `http://localhost:43127`.

Calc buttons still use the live suite methods. The local `/he-api.php` route forwards those requests to the live calc API so results stay the same.

## Prepare a fresh live capture

```bash
python3 scripts/prepare-live-suite.py /path/to/live-suite.html live/suite.html --css live/polish.css
```
