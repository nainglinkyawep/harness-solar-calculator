#!/usr/bin/env python3
"""Prepare a captured live HE Solar Design Suite HTML for local preview.

Keeps the live structure, inputs, and calculation scripts. Only:
- drops copy-protection boot that blanks non-training hosts
- restores 24h schedule widgets so the live schedule script can bind them
- points calc API calls at the local /he-api.php proxy
- injects visual polish CSS
"""

from __future__ import annotations

import argparse
import os
import re
from pathlib import Path

LIVE_API = "https://training.harnessengineering.com/wp-content/he-api.php"
HOST_WIPES = [
    (
        "if(_0x4ea2ca[_0x26aeaf(0x4d7)](_0x26aeaf(0xf24))<0x0){document[_0x26aeaf(0xe98)]['innerHTML']='';return;}",
        "if(false){document[_0x26aeaf(0xe98)]['innerHTML']='';return;}",
    ),
    (
        "if(_0x27a2a8['indexOf'](_0x4d892e(0xf24))<0x0){document['documentElement']['innerHTML']='';return;}",
        "if(false){document['documentElement']['innerHTML']='';return;}",
    ),
]


def strip_load_sched(html: str) -> str:
    needle = '<div class="load-sched">'
    out: list[str] = []
    i = 0
    while True:
        j = html.find(needle, i)
        if j < 0:
            out.append(html[i:])
            break
        out.append(html[i:j])
        k = j
        depth = 0
        while k < len(html):
            if html.startswith("<div", k):
                depth += 1
                gt = html.find(">", k)
                k = len(html) if gt < 0 else gt + 1
                continue
            if html.startswith("</div>", k):
                depth -= 1
                k += 6
                if depth == 0:
                    break
                continue
            k += 1
        i = k
    return "".join(out)


def strip_lock(html: str) -> str:
    start = html.find('<script id="he-lock">')
    if start < 0:
        return html
    end = html.find("</script>", start)
    if end < 0:
        raise SystemExit("he-lock script is not closed")
    return html[:start] + html[end + 9 :]


def prepare(src: str, polish_css: str) -> str:
    html = strip_lock(src)
    html = strip_load_sched(html)
    for old, new in HOST_WIPES:
        if old not in html:
            raise SystemExit(f"expected host wipe snippet missing: {old[:48]}")
        html = html.replace(old, new)
    html = html.replace(LIVE_API, "/he-api.php")
    lead_email = ""
    lead_match = re.search(
        r'<input id="mm-lead-email" class="he-input" type="email" value="([^"]*)"',
        html,
    )
    if lead_match:
        lead_email = lead_match.group(1)
    for key in ("DEYE_EMAIL", "wordpressemail"):
        secret = os.environ.get(key)
        if secret and secret != lead_email:
            html = html.replace(secret, "")
    secure_path = Path(__file__).resolve().parents[1] / "live" / "secure-boot.js"
    secure_boot = secure_path.read_text(encoding="utf-8")
    inject = (
        '<style id="he-visual-polish">\n'
        + polish_css
        + "\n</style>\n"
        + POLISH_BOOT
        + '<script id="he-secure-boot">\n'
        + secure_boot
        + "\n</script>\n"
    )
    idx = html.rfind("</body>")
    if idx < 0:
        raise SystemExit("captured HTML has no </body>")
    html = html[:idx] + inject + html[idx:]
    return html


POLISH_BOOT = """<script id="he-visual-polish-boot">
(function () {
  function ready(fn) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }
  ready(function () {
    if (window.top === window) {
      var bar = document.getElementById("he-direct-bar");
      if (bar) bar.style.display = "none";
    }
    try {
      if (window.matchMedia("(max-width: 860px)").matches && localStorage.getItem("he-ws-bar") !== "1") {
        var root = document.getElementById("HE-Solar-Calculator");
        if (root) root.classList.add("he-ws-collapsed");
      }
    } catch (e) {}
    try {
      if (window.matchMedia("(max-width: 860px)").matches) {
        var host = document.getElementById("HE-Solar-Calculator") || document.body;
        var fab = document.getElementById("he-legal-fab");
        var mode = document.getElementById("he-mode-float");
        if (fab) host.appendChild(fab);
        if (mode) host.appendChild(mode);
      }
    } catch (e) {}
  });
})();
</script>
"""


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("source")
    parser.add_argument("dest")
    parser.add_argument("--css", required=True)
    args = parser.parse_args()
    src = Path(args.source).read_text(encoding="utf-8", errors="replace")
    css = Path(args.css).read_text(encoding="utf-8")
    Path(args.dest).write_text(prepare(src, css), encoding="utf-8")
    print("wrote", args.dest, "bytes", Path(args.dest).stat().st_size)


if __name__ == "__main__":
    main()
