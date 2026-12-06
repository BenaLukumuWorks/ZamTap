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
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
};

// Original flat illustrations for the home tiles.
export const ART = {
  minibus: `<svg viewBox="0 0 220 120" aria-hidden="true">
    <rect x="18" y="26" width="178" height="66" rx="18" fill="#fff"/>
    <rect x="18" y="62" width="178" height="12" fill="#FFB72B"/>
    <path d="M168 26h10a18 18 0 0 1 18 18v18h-28Z" fill="#DCE6FF"/>
    <rect x="34" y="36" width="28" height="20" rx="5" fill="#DCE6FF"/>
    <rect x="70" y="36" width="28" height="20" rx="5" fill="#DCE6FF"/>
    <rect x="106" y="36" width="28" height="20" rx="5" fill="#DCE6FF"/>
    <rect x="142" y="36" width="20" height="44" rx="4" fill="#C7D5FF"/>
    <circle cx="58" cy="94" r="15" fill="#0C1638"/><circle cx="58" cy="94" r="6" fill="#C7D5FF"/>
    <circle cx="160" cy="94" r="15" fill="#0C1638"/><circle cx="160" cy="94" r="6" fill="#C7D5FF"/>
    <rect x="190" y="70" width="8" height="8" rx="2" fill="#FFB72B"/>
  </svg>`,
  coach: `<svg viewBox="0 0 240 120" aria-hidden="true">
    <rect x="8" y="20" width="218" height="72" rx="14" fill="#1D46D1"/>
    <path d="M200 20h10a16 16 0 0 1 16 16v26h-26Z" fill="#9FB6FF"/>
    <rect x="18" y="30" width="176" height="26" rx="6" fill="#9FB6FF"/>
    <path d="M18 43h176" stroke="#1D46D1" stroke-width="3"/>
    <path d="M60 30v26M102 30v26M144 30v26" stroke="#1D46D1" stroke-width="3"/>
    <rect x="8" y="66" width="218" height="8" fill="#fff" opacity=".9"/>
    <circle cx="52" cy="94" r="14" fill="#0C1638"/><circle cx="52" cy="94" r="5.5" fill="#FFE3A8"/>
    <circle cx="176" cy="94" r="14" fill="#0C1638"/><circle cx="176" cy="94" r="5.5" fill="#FFE3A8"/>
    <rect x="218" y="70" width="8" height="10" rx="2" fill="#fff"/>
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

// A bottom sheet with a form. onSubmit returns false to keep it open.
export function sheet(html, onSubmit) {
  const dlg = $('#sheet');
  dlg.innerHTML = `<form method="dialog" class="sheet-body">${html}</form>`;
  dlg.showModal();
  const form = $('form', dlg);
  form.addEventListener('submit', (e) => {
    if (e.submitter?.value === 'cancel') return;
    e.preventDefault();
    if (onSubmit(new FormData(form), form) !== false) dlg.close();
  });
}
