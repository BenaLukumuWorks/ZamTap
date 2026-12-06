// Shared helpers for all screens.

export const $ = (sel, el = document) => el.querySelector(sel);
export const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
export const DAY = 86400000;

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const money = (n) =>
  `K${Number(n).toLocaleString('en-ZM', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
export const km = (n) => `${Number(n).toFixed(1)} km`;
export const hhmm = (t) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export function dayName(t, now = Date.now()) {
  const d = new Date(t);
  const today = new Date(now);
  const tomorrow = new Date(now + DAY);
  const yest = new Date(now - DAY);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
  if (d.toDateString() === yest.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}
export const when = (t) => `${dayName(t)}, ${hhmm(t)}`;
export const ts = (t) => `<time class="ts" datetime="${new Date(t).toISOString()}">${esc(when(t))}</time>`;

export function duration(hours) {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function greeting(now = new Date()) {
  const h = now.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

// Line icons (24px grid, drawn with currentColor).
export const ICONS = {
  home: '<svg viewBox="0 0 24 24"><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1Z"/></svg>',
  city: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="11" rx="3"/><path d="M3 11h18M7 17v2M17 17v2M8 6V4h8v2"/></svg>',
  coach: '<svg viewBox="0 0 24 24"><path d="M3 16V8a3 3 0 0 1 3-3h11l4 5v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z"/><path d="M3 11h18M7 17.5a1.5 1.5 0 1 0 0 .01M17 17.5a1.5 1.5 0 1 0 0 .01"/></svg>',
  wallet: '<svg viewBox="0 0 24 24"><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3"/><rect x="4" y="8" width="16" height="11" rx="2.5"/><path d="M16 13.5h.01"/></svg>',
  tap: '<svg viewBox="0 0 24 24"><path d="M8.5 9.5a5 5 0 0 1 0 5M12 7a8.5 8.5 0 0 1 0 10M15.5 4.5a12 12 0 0 1 0 15"/><circle cx="5" cy="12" r="1.2"/></svg>',
  arrow: '<svg viewBox="0 0 24 24"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
  swap: '<svg viewBox="0 0 24 24"><path d="M7 4 4 7l3 3M4 7h13M17 20l3-3-3-3M20 17H7"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  seat: '<svg viewBox="0 0 24 24"><path d="M7 13V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v7M5 13h14v4H5zM7 17v3M17 17v3"/></svg>',
  owner: '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  pass: '<svg viewBox="0 0 24 24"><path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2.5a2.5 2.5 0 0 0 0 5V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2.5a2.5 2.5 0 0 0 0-5Z"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
};

// Original illustrations for the home tiles (side views, no real branding).
export const ART = {
  minibus: `<svg viewBox="0 0 320 150" aria-hidden="true">
    <defs>
      <linearGradient id="mb-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e4e9f1"/></linearGradient>
      <linearGradient id="mb-low" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a68d6"/><stop offset="1" stop-color="#1f45a8"/></linearGradient>
      <linearGradient id="mb-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3d5470"/><stop offset=".6" stop-color="#1b2738"/><stop offset="1" stop-color="#2c3f57"/></linearGradient>
      <radialGradient id="mb-rim" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#f4f6fa"/><stop offset=".55" stop-color="#aab3c2"/><stop offset="1" stop-color="#6b7486"/></radialGradient>
      <radialGradient id="mb-tyre" cx=".5" cy=".5" r=".5"><stop offset=".6" stop-color="#2a303b"/><stop offset="1" stop-color="#11151c"/></radialGradient>
      <filter id="mb-blur" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="4"/></filter>
      <clipPath id="mb-body"><path d="M30 112 Q18 112 18 100 L18 40 Q18 24 34 22 L232 20 Q248 20 256 31 L290 70 Q302 76 302 90 L302 104 Q302 112 294 112 Z"/></clipPath>
    </defs>
    <ellipse cx="162" cy="134" rx="146" ry="6" fill="#0c1424" opacity=".28" filter="url(#mb-blur)"/>
    <g clip-path="url(#mb-body)">
      <rect x="0" y="0" width="320" height="150" fill="url(#mb-top)"/>
      <rect x="0" y="76" width="320" height="40" fill="url(#mb-low)"/>
      <rect x="0" y="72" width="320" height="4" fill="#ffffff"/>
      <rect x="0" y="22" width="320" height="3" fill="#ffffff" opacity=".9"/>
      <rect x="0" y="104" width="320" height="10" fill="#17336f" opacity=".55"/>
    </g>
    <path d="M30 112 Q18 112 18 100 L18 40 Q18 24 34 22 L232 20 Q248 20 256 31 L290 70 Q302 76 302 90 L302 104 Q302 112 294 112 Z" fill="none" stroke="#0f1a30" stroke-opacity=".18"/>
    <rect x="28" y="33" width="56" height="31" rx="5" fill="url(#mb-glass)"/>
    <rect x="92" y="33" width="66" height="31" rx="5" fill="url(#mb-glass)"/>
    <rect x="168" y="33" width="46" height="31" rx="5" fill="url(#mb-glass)"/>
    <path d="M222 33 L250 33 Q254 33 257 37 L277 62 Q278 64 275 64 L222 64 Z" fill="url(#mb-glass)"/>
    <path d="M36 33 L52 33 L40 64 L28 64 L28 44 Z M104 33 L124 33 L108 64 L94 64 Z M176 33 L190 33 L178 64 L168 64 L168 46 Z M232 33 L246 33 L234 64 L224 64 Z" fill="#ffffff" opacity=".16"/>
    <path d="M164 26 L164 110 M218 26 L218 110" stroke="#0f1a30" stroke-opacity=".22" stroke-width="1.4"/>
    <rect x="172" y="80" width="12" height="3" rx="1.5" fill="#0f1a30" opacity=".5"/>
    <path d="M272 50 l9 -3 l2 9 l-8 2 z" fill="#1b2738"/>
    <path d="M288 80 Q300 80 301 90 L292 90 Q287 86 288 80 Z" fill="#fff8d6" stroke="#c9b25a" stroke-width=".8"/>
    <rect x="293" y="92" width="7" height="3" rx="1.5" fill="#ffb12b"/>
    <rect x="18" y="80" width="5" height="16" rx="2" fill="#e0453c"/>
    <rect x="276" y="104" width="27" height="9" rx="3" fill="#2a303b"/>
    <rect x="15" y="104" width="22" height="9" rx="3" fill="#2a303b"/>
    <path d="M52 112 A28 28 0 0 1 108 112 Z M216 112 A28 28 0 0 1 272 112 Z" fill="#141a26"/>
    <g transform="translate(80 114)"><circle r="21" fill="url(#mb-tyre)"/><circle r="12.5" fill="url(#mb-rim)"/><circle r="4" fill="#3d4555"/><g fill="#5b6475"><circle cx="0" cy="-8" r="1.6"/><circle cx="7.6" cy="-2.5" r="1.6"/><circle cx="4.7" cy="6.5" r="1.6"/><circle cx="-4.7" cy="6.5" r="1.6"/><circle cx="-7.6" cy="-2.5" r="1.6"/></g></g>
    <g transform="translate(244 114)"><circle r="21" fill="url(#mb-tyre)"/><circle r="12.5" fill="url(#mb-rim)"/><circle r="4" fill="#3d4555"/><g fill="#5b6475"><circle cx="0" cy="-8" r="1.6"/><circle cx="7.6" cy="-2.5" r="1.6"/><circle cx="4.7" cy="6.5" r="1.6"/><circle cx="-4.7" cy="6.5" r="1.6"/><circle cx="-7.6" cy="-2.5" r="1.6"/></g></g>
  </svg>`,
  coach: `<svg viewBox="0 0 440 150" aria-hidden="true">
    <defs>
      <linearGradient id="co-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#eef1f6"/><stop offset="1" stop-color="#d7dde7"/></linearGradient>
      <linearGradient id="co-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#40576f"/><stop offset=".55" stop-color="#18222f"/><stop offset="1" stop-color="#2b3d52"/></linearGradient>
      <linearGradient id="co-sweep" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c27a12"/><stop offset="1" stop-color="#f0a531"/></linearGradient>
      <radialGradient id="co-rim" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#f4f6fa"/><stop offset=".55" stop-color="#aab3c2"/><stop offset="1" stop-color="#6b7486"/></radialGradient>
      <radialGradient id="co-tyre" cx=".5" cy=".5" r=".5"><stop offset=".6" stop-color="#2a303b"/><stop offset="1" stop-color="#11151c"/></radialGradient>
      <filter id="co-blur" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="4"/></filter>
      <clipPath id="co-clip"><path d="M26 116 Q14 116 14 104 L14 34 Q14 16 32 16 L396 16 Q418 16 422 38 L428 102 Q428 116 414 116 Z"/></clipPath>
    </defs>
    <ellipse cx="220" cy="137" rx="206" ry="6" fill="#0c1424" opacity=".28" filter="url(#co-blur)"/>
    <g clip-path="url(#co-clip)">
      <rect width="440" height="150" fill="url(#co-body)"/>
      <path d="M0 98 C120 98 220 70 440 58 L440 76 C250 86 140 112 0 112 Z" fill="url(#co-sweep)"/>
      <path d="M0 104 C130 104 230 84 440 72 L440 78 C240 90 140 110 0 110 Z" fill="#ffffff" opacity=".7"/>
      <rect y="108" width="440" height="10" fill="#9aa4b5" opacity=".5"/>
    </g>
    <path d="M26 116 Q14 116 14 104 L14 34 Q14 16 32 16 L396 16 Q418 16 422 38 L428 102 Q428 116 414 116 Z" fill="none" stroke="#0f1a30" stroke-opacity=".18"/>
    <rect x="24" y="26" width="288" height="40" rx="6" fill="url(#co-glass)"/>
    <rect x="352" y="26" width="28" height="40" rx="5" fill="url(#co-glass)"/>
    <g stroke="#e9edf3" stroke-width="3"><path d="M78 26v40M132 26v40M186 26v40M240 26v40M294 26v40"/></g>
    <path d="M40 26 L62 26 L44 66 L24 66 Z M150 26 L168 26 L152 66 L136 66 Z M258 26 L276 26 L260 66 L244 66 Z" fill="#fff" opacity=".13"/>
    <rect x="318" y="26" width="28" height="80" rx="4" fill="url(#co-glass)"/>
    <path d="M332 30 V102" stroke="#e9edf3" stroke-width="2"/>
    <path d="M386 24 L404 24 Q416 24 419 40 L423 78 L386 78 Z" fill="url(#co-glass)"/>
    <path d="M392 24 L404 24 L394 78 L388 78 Z" fill="#fff" opacity=".15"/>
    <path d="M420 30 Q440 30 437 52" fill="none" stroke="#1b2738" stroke-width="3" stroke-linecap="round"/>
    <rect x="432" y="50" width="6" height="12" rx="2" fill="#1b2738"/>
    <g fill="none" stroke="#0f1a30" stroke-opacity=".2" stroke-width="1.3"><rect x="178" y="82" width="58" height="26" rx="3"/><rect x="242" y="82" width="58" height="26" rx="3"/></g>
    <path d="M412 88 L427 86 L428 96 L414 98 Z" fill="#fff8d6" stroke="#c9b25a" stroke-width=".8"/>
    <rect x="14" y="78" width="5" height="20" rx="2" fill="#e0453c"/>
    <path d="M60 117 A28 28 0 0 1 116 117 Z M112 117 A28 28 0 0 1 168 117 Z M345 117 A28 28 0 0 1 401 117 Z" fill="#141a26"/>
    <g transform="translate(88 117)"><circle r="21" fill="url(#co-tyre)"/><circle r="12.5" fill="url(#co-rim)"/><circle r="4.5" fill="#3d4555"/></g>
    <g transform="translate(140 117)"><circle r="21" fill="url(#co-tyre)"/><circle r="12.5" fill="url(#co-rim)"/><circle r="4.5" fill="#3d4555"/></g>
    <g transform="translate(373 117)"><circle r="21" fill="url(#co-tyre)"/><circle r="12.5" fill="url(#co-rim)"/><circle r="4.5" fill="#3d4555"/></g>
  </svg>`,
};

let toastTimer;
export function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

export function buzz() {
  try {
    navigator.vibrate?.(35);
  } catch {
    /* not supported */
  }
}

// Reader sounds, made in the browser (no audio files needed).
// in: a pop and a bright rising beep. out: a pop and two falling notes. error: a low buzz.
let audio;
function ctx() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  audio = audio || new AC();
  if (audio.state === 'suspended') audio.resume();
  return audio;
}
function tone(ac, { f0, f1 = f0, start = 0, dur = 0.12, type = 'sine', vol = 0.28 }) {
  const t = ac.currentTime + start;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}
export function sound(kind) {
  try {
    const ac = ctx();
    if (!ac) return;
    if (kind === 'error') {
      tone(ac, { f0: 190, dur: 0.16, type: 'square', vol: 0.12 });
      tone(ac, { f0: 170, start: 0.2, dur: 0.22, type: 'square', vol: 0.12 });
      return;
    }
    tone(ac, { f0: 620, f1: 180, dur: 0.07, vol: 0.4 }); // the pop
    if (kind === 'in') {
      tone(ac, { f0: 1320, start: 0.07, dur: 0.09, type: 'triangle', vol: 0.22 });
      tone(ac, { f0: 1760, start: 0.15, dur: 0.16, type: 'triangle', vol: 0.22 });
    } else {
      tone(ac, { f0: 1320, start: 0.07, dur: 0.1, type: 'triangle', vol: 0.22 });
      tone(ac, { f0: 990, start: 0.17, dur: 0.18, type: 'triangle', vol: 0.22 });
    }
  } catch {
    /* sound is optional */
  }
}

// A bottom sheet with a form. onSubmit returns false to keep it open.
export function sheet(html, onSubmit) {
  const dlg = $('#sheet');
  dlg.innerHTML = `<form method="dialog" class="sheet-body"><button type="button" class="sheet-x" aria-label="Close">${ICONS.close}</button>${html}</form>`;
  dlg.showModal();
  const form = $('form', dlg);
  const close = () => dlg.close();
  // Leaving never needs the form to be filled in.
  $$('button[value="cancel"]', form).forEach((b) => {
    b.type = 'button';
    b.addEventListener('click', close);
  });
  $('.sheet-x', form).addEventListener('click', close);
  // A tap outside the sheet closes it too.
  dlg.onclick = (e) => {
    if (e.target === dlg) close();
  };
  form.addEventListener('submit', (e) => {
    if (e.submitter?.value === 'cancel') return;
    e.preventDefault();
    if (onSubmit(new FormData(form), form) !== false) dlg.close();
  });
}
