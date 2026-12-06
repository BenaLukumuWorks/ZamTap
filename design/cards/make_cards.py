"""ZamTap physical card artwork: three card types, front and back.

Card size is ISO/IEC 7810 ID-1 (85.6 x 53.98 mm), the size of a bank card.
Print files add 3 mm bleed on every side and are rendered at 300 dpi.
"""
import sys
from pathlib import Path
import segno
from playwright.sync_api import sync_playwright

OUT = Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)
import base64
FONT = 'data:font/woff2;base64,' + base64.b64encode(open('/home/claude/ZamTap/fonts/archivo-latin-wdth-normal.woff2', 'rb').read()).decode()
APP_URL = 'https://benalukumuworks.github.io/ZamTap/#/wallet'

TYPES = {
    'standard': {
        'label': 'Standard', 'g1': '#3566d6', 'g2': '#2b59c3', 'g3': '#1e4296', 'ink': '#1e4296', 'soft': '#eaf0fc',
        'no': 'ZT 4821 0093', 'tag': 'City rides and intercity',
    },
    'student': {
        'label': 'Student', 'g1': '#22a889', 'g2': '#16917a', 'g3': '#0d6b5c', 'ink': '#0d6b5c', 'soft': '#e3f5f0',
        'no': 'ZT 6107 2284', 'tag': 'Pupils and students',
        'name': 'Student Name', 'org': 'University of Zambia', 'valid': '12 / 2027',
    },
    'senior': {
        'label': 'Senior 60+', 'g1': '#8a3a7a', 'g2': '#6e2a63', 'g3': '#4b1c47', 'ink': '#5a2153', 'soft': '#f6e9f3',
        'no': 'ZT 9350 4418', 'tag': 'For passengers aged 60 and over',
        'name': 'Holder Name', 'org': 'Age verified with NRC', 'valid': '12 / 2031',
    },
}

TAP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8.5 9.5a5 5 0 0 1 0 5M12 7a8.5 8.5 0 0 1 0 10M15.5 4.5a12 12 0 0 1 0 15"/><circle cx="5" cy="12" r="1.2" fill="currentColor"/></svg>'
LOGO = '<svg viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="#fff"/><g fill="none" stroke="{c}" stroke-width="4.6" stroke-linecap="round"><path d="M24 24.5a10.5 10.5 0 0 1 0 15"/><path d="M31 19a18 18 0 0 1 0 26"/><path d="M38 13.5a25.5 25.5 0 0 1 0 37"/></g><circle cx="17.5" cy="32" r="4" fill="#FFB72B"/></svg>'
PERSON = '<svg viewBox="0 0 60 72"><rect width="60" height="72" fill="#dfe5ee"/><circle cx="30" cy="27" r="12" fill="#aab4c4"/><path d="M8 72c2-15 11-22 22-22s20 7 22 22Z" fill="#aab4c4"/></svg>'


def qr_svg(data, color):
    q = segno.make(data, error='m')
    size = q.symbol_size(border=0)[0]
    path = []
    for r, row in enumerate(q.matrix):
        for c, v in enumerate(row):
            if v:
                path.append(f'M{c} {r}h1v1h-1z')
    return f'<svg viewBox="0 0 {size} {size}" shape-rendering="crispEdges"><path d="{"".join(path)}" fill="{color}"/></svg>'


CSS = f"""
@font-face {{ font-family: Archivo; src: url({FONT}) format('woff2-variations'); font-weight: 100 900; font-stretch: 62% 125%; }}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
body {{ font-family: Archivo, sans-serif; -webkit-font-smoothing: antialiased; background: transparent; }}
.bleed {{ width: 91.6mm; height: 59.98mm; position: relative; overflow: hidden; }}
.card {{ position: absolute; inset: 0; }}
.safe {{ position: absolute; left: 3mm; top: 3mm; width: 85.6mm; height: 53.98mm; }}
.trimmed .bleed {{ width: 85.6mm; height: 53.98mm; border-radius: 3.18mm; }}
.trimmed .safe {{ left: 0; top: 0; }}

/* front */
.front {{ background: linear-gradient(145deg, var(--g1) 0%, var(--g2) 45%, var(--g3) 100%); color: #fff; }}
.front .rings {{ position: absolute; right: -16mm; bottom: -24mm; width: 62mm; height: 62mm; border-radius: 50%; border: 7mm solid rgba(255,255,255,.07); }}
.front .rings::after {{ content: ''; position: absolute; inset: 9mm; border-radius: 50%; border: 3mm solid rgba(255,255,255,.06); }}
.front .glow {{ position: absolute; left: -20mm; top: -30mm; width: 70mm; height: 60mm; background: radial-gradient(closest-side, rgba(255,255,255,.14), transparent); }}
.brand {{ position: absolute; left: 6mm; top: 5.5mm; display: flex; align-items: center; gap: 2.2mm; }}
.brand svg {{ width: 7mm; height: 7mm; }}
.brand b {{ font-size: 5.4mm; font-weight: 850; font-stretch: 118%; letter-spacing: -0.03em; }}
.tap {{ position: absolute; right: 6mm; top: 5.6mm; width: 7.5mm; height: 7.5mm; color: #fff; opacity: .95; }}
.kind {{ position: absolute; right: 6mm; bottom: 5.4mm; text-align: right; }}
.kind b {{ display: block; font-size: 4.2mm; font-weight: 800; font-stretch: 112%; letter-spacing: -0.01em; }}
.kind span {{ font-size: 2.3mm; opacity: .85; }}
.no {{ position: absolute; left: 6mm; bottom: 5.6mm; font-size: 3.2mm; font-weight: 650; letter-spacing: .12em; font-variant-numeric: tabular-nums; opacity: .92; }}
.slogan {{ position: absolute; left: 6mm; top: 19mm; font-size: 6.2mm; line-height: 1.02; font-weight: 850; font-stretch: 120%; letter-spacing: -0.03em; }}
.slogan em {{ display: block; font-style: normal; font-size: 2.7mm; font-weight: 500; font-stretch: 100%; letter-spacing: 0; margin-top: 2mm; opacity: .85; }}

/* personalised front */
.photo {{ position: absolute; left: 6mm; top: 16mm; width: 17mm; height: 20.5mm; border-radius: 1.6mm; overflow: hidden; border: .6mm solid rgba(255,255,255,.9); }}
.photo svg {{ width: 100%; height: 100%; display: block; }}
.holder {{ position: absolute; left: 26.5mm; top: 16.5mm; right: 6mm; }}
.holder .nm {{ font-size: 4.1mm; font-weight: 800; font-stretch: 108%; line-height: 1.1; }}
.holder .org {{ font-size: 2.55mm; opacity: .9; margin-top: .9mm; }}
.holder .valid {{ font-size: 2.3mm; margin-top: 2mm; opacity: .85; }}
.holder .valid b {{ font-weight: 750; opacity: 1; font-variant-numeric: tabular-nums; }}
.senior .holder .nm {{ font-size: 4.8mm; }}
.senior .kind b {{ font-size: 5.2mm; }}
.badge {{ display: inline-block; margin-top: 1.6mm; background: #fff; color: var(--ink); font-size: 2.3mm; font-weight: 800; padding: .55mm 2mm; border-radius: 5mm; }}

/* back */
.back {{ background: #fff; color: #172033; }}
.band {{ position: absolute; left: -3mm; right: -3mm; top: -3mm; height: 11mm; background: linear-gradient(90deg, var(--g2), var(--g3)); }}
.band span {{ position: absolute; left: 9mm; top: 6.2mm; color: #fff; font-size: 2.6mm; font-weight: 700; }}
.band em {{ position: absolute; right: 9mm; top: 6.1mm; color: #fff; font-style: normal; font-size: 2.6mm; font-weight: 800; letter-spacing: .1em; font-variant-numeric: tabular-nums; }}
.steps {{ position: absolute; left: 6mm; top: 12.6mm; width: 50mm; list-style: none; display: flex; flex-direction: column; gap: 1.3mm; }}
.steps li {{ display: grid; grid-template-columns: 4.4mm 1fr; gap: 1.8mm; align-items: center; font-size: 2.55mm; line-height: 1.2; }}
.steps i {{ width: 4.4mm; height: 4.4mm; border-radius: 50%; background: var(--soft); color: var(--ink); font-style: normal; font-weight: 800; font-size: 2.4mm; display: grid; place-items: center; }}
.steps b {{ font-weight: 750; }}
.qr {{ position: absolute; right: 6mm; top: 13mm; width: 19mm; text-align: center; }}
.qr svg {{ width: 19mm; height: 19mm; display: block; }}
.qr span {{ display: block; font-size: 2mm; color: #4a5468; margin-top: 1mm; line-height: 1.15; }}
.sig {{ position: absolute; left: 6mm; top: 34.4mm; width: 50mm; height: 5mm; border-radius: 1mm; background: repeating-linear-gradient(135deg, var(--soft) 0 1.2mm, #fff 1.2mm 2.4mm); border: .2mm solid #d5dbe4; }}
.sig span {{ position: absolute; left: 1.5mm; top: 1.2mm; font-size: 1.9mm; color: #7b8496; }}
.small {{ position: absolute; left: 6mm; right: 6mm; bottom: 4.6mm; font-size: 1.95mm; line-height: 1.3; color: #4a5468; }}
.small b {{ color: #172033; }}
.chiptag {{ position: absolute; right: 6mm; bottom: 4.6mm; font-size: 1.8mm; color: #7b8496; }}
"""


def front(t, d):
    common = f'<div class="glow"></div><div class="rings"></div><div class="brand">{LOGO.format(c=d["g2"])}<b>ZamTap</b></div><div class="tap">{TAP}</div>'
    if t == 'standard':
        body = f'''<div class="slogan">Tap in.<br>Ride.<br>Tap out.<em>{d["tag"]}</em></div>
        <div class="no">{d["no"]}</div><div class="kind"><b>{d["label"]}</b><span>Pay for the distance you ride</span></div>'''
    else:
        body = f'''<div class="photo">{PERSON}</div>
        <div class="holder"><div class="nm">{d["name"]}</div><div class="org">{d["org"]}</div>
          <div class="valid">Valid to <b>{d["valid"]}</b></div><span class="badge">{"Discounted fares" if t == "student" else "Discounted fares, priority seat"}</span></div>
        <div class="no">{d["no"]}</div><div class="kind"><b>{d["label"]}</b></div>'''
    return f'<div class="card front {t}"><div class="safe">{common}{body}</div></div>'


def back(t, d):
    qr = qr_svg(APP_URL, d['ink'])
    steps = '''<li><i>1</i><span><b>Tap in</b> on the reader when you board.</span></li>
      <li><i>2</i><span><b>Tap out</b> when you get off. You pay only for the distance.</span></li>
      <li><i>3</i><span><b>Top up</b> with mobile money in the ZamTap app or at an agent.</span></li>'''
    if t == 'standard':
        extra = ''
        small = '<b>Lost card?</b> Block it in the app and your balance moves to a new card. If found, please hand it to any ZamTap conductor.'
    else:
        extra = '<div class="sig"><span>Holder’s signature</span></div>'
        who = 'a pupil or student with a valid school or student ID' if t == 'student' else 'a passenger aged 60 or over'
        small = f'<b>Concession card.</b> Only for {who}. Not transferable: show your ID if a conductor asks. Lost card? Block it in the app; your balance moves to a new card.'
    return f'''<div class="card back {t}"><div class="safe">
      <div class="band"><span>ZamTap {d["label"]} card</span><em>{d["no"]}</em></div>
      <ul class="steps">{steps}</ul>
      <div class="qr">{qr}<span>Scan to check your balance and top up</span></div>
      {extra}
      <div class="small">{small}</div>
    </div></div>'''


def page(inner, d, trimmed):
    v = ';'.join(f'--{k}:{d[k]}' for k in ('g1', 'g2', 'g3', 'ink', 'soft'))
    return f'<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body class="{"trimmed" if trimmed else ""}"><div class="bleed" style="{v}">{inner}</div></body></html>'


with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg = b.new_page(device_scale_factor=300 / 96, viewport={'width': 400, 'height': 260})
    for t, d in TYPES.items():
        for side, fn in (('front', front), ('back', back)):
            # print file with bleed
            pg.set_content(page(fn(t, d), d, False))
            pg.wait_for_timeout(250)
            pg.locator('.bleed').screenshot(path=str(OUT / f'print_{t}_{side}.png'))
            # trimmed preview with rounded corners
            pg.set_content(page(fn(t, d), d, True))
            pg.wait_for_timeout(250)
            pg.locator('.bleed').screenshot(path=str(OUT / f'card_{t}_{side}.png'), omit_background=True)
    b.close()
print('done')
