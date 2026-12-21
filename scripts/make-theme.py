"""Build src/styles/site-knull.css (red/black) from public/assets/site.css (original design system)."""
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
css = (root / "public/assets/site.css").read_text(encoding="utf-8")
new_root = """:root{
  --ink:#0A0A0A;--ink-2:#141414;--ink-3:#1C1C1C;--ink-line:rgba(244,241,234,.09);
  --paper:#0E0E0E;--paper-2:#161616;--card:#151515;--rule:#2C2C2C;--rule-2:#232323;
  --text:#F4F1EA;--body:#D4D4D4;--muted:#A3A3A3;
  --green:#DC2626;--green-d:#F87171;--green-l:#2A0A0A;--green-ink:#FFFFFF;
  --amber:#E8A317;--amber-l:#2A1F06;--red:#EF4444;--red-d:#F87171;--red-l:#2A0A0A;--blue:#3D7BFF;
  --f-head:"Inter Tight",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  --f-body:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",sans-serif;
  --f-mono:"JetBrains Mono",ui-monospace,"Cascadia Code",Consolas,monospace;
  --settle:cubic-bezier(.22,1,.36,1);--tick:cubic-bezier(.34,1.56,.64,1);
  --wrap:1200px;--read:740px;--r:10px;
  --sh-1:0 1px 0 rgba(0,0,0,.3),0 1px 3px rgba(0,0,0,.4);
  --sh-2:0 1px 0 rgba(0,0,0,.3),0 14px 34px -14px rgba(0,0,0,.7);
}"""
css = re.sub(r":root\{.*?\}", new_root, css, count=1, flags=re.S)
lit = {"#0A1220": "#0A0A0A", "#111B2E": "#141414", "#1A2640": "#1C1C1C", "#7C3AED": "#DC2626",
       "#6D28D9": "#B91C1C", "#A78BFA": "#F87171", "#C4B5FD": "#FCA5A5", "#EDE9FE": "#FEE2E2",
       "#AEB8C7": "#B5B5B5", "#C9D1DC": "#D4D4D4", "#97A2B3": "#A3A3A3", "#7D8899": "#8A8A8A",
       "#B9C2D0": "#C4C4C4", "%230A1220": "%23F4F1EA", "rgba(10,18,32": "rgba(10,10,10"}
for a, b in lit.items():
    css = re.sub(re.escape(a), b, css, flags=re.I)

# Generic pass: purples -> reds (same lightness/saturation), navy/blue-greys -> neutral greys.
import colorsys
KEEP = {"#2B579A", "#012456", "#3D7BFF"}  # Word / PowerShell brand blues, --blue
def _shift(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    if s > 0.12 and 0.68 <= h <= 0.86:      # violet/purple
        h = 0.0
    elif 0.52 <= h < 0.68:                   # blue / navy / slate
        s = 0.0
    else:
        return None
    r2, g2, b2 = colorsys.hls_to_rgb(h, l, s)
    return round(r2 * 255), round(g2 * 255), round(b2 * 255)
def _hex(m):
    t = m.group(0)
    if t.upper() in KEEP: return t
    h = t[1:]
    if len(h) == 3: h = "".join(c * 2 for c in h)
    out = _shift(*(int(h[i:i + 2], 16) for i in (0, 2, 4)))
    return t if out is None else "#%02X%02X%02X" % out
def _rgba(m):
    fn, a, b, c, rest = m.groups()
    out = _shift(int(a), int(b), int(c))
    return m.group(0) if out is None else "%s(%d,%d,%d%s)" % (fn, *out, rest)
css = re.sub(r"#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b", _hex, css)
css = re.sub(r"(rgba?)\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*((?:,[^)]*)?)\)", _rgba, css)
css += (root / "src/styles/overrides.css").read_text(encoding="utf-8")
(root / "src/styles/site-knull.css").write_text(css, encoding="utf-8")
print("site-knull.css", len(css))
