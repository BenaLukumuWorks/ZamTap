import * as store from './store.js';
import { BUSES } from './store.js';
import { tapIn, tapOut, closeUnfinished, reconcile, bandFor, bandLabel, passActive, passSaving, commission } from './fare.js';
import { ROUTES, routeById, simulateRide } from './sim.js';

const $ = (sel, el = document) => el.querySelector(sel);
const view = $('#view');
const DAY = 86400000;

// ---------- formatting ----------
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const money = (n) => `K${Number(n).toLocaleString('en-ZM', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
const km = (n) => `${Number(n).toFixed(1)} km`;
const fmtTime = (t) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const fmtDate = (t) => {
  const d = new Date(t);
  const today = new Date();
  const yest = new Date(Date.now() - DAY);
  if (d.toDateString() === today.toDateString()) return `Today, ${fmtTime(t)}`;
  if (d.toDateString() === yest.toDateString()) return `Yesterday, ${fmtTime(t)}`;
  return `${d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}, ${fmtTime(t)}`;
};
const ts = (t) => `<time class="ts" datetime="${new Date(t).toISOString()}">${esc(fmtDate(t))}</time>`;

const ICONS = {
  card: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 10h18M7 15h4"/></svg>',
  ride: '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="14" rx="3"/><path d="M4 11h16M8 21l1.5-4M16 21l-1.5-4"/><circle cx="8" cy="14" r=".6"/><circle cx="16" cy="14" r=".6"/></svg>',
  pass: '<svg viewBox="0 0 24 24"><path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2.5a2.5 2.5 0 0 0 0 5V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2.5a2.5 2.5 0 0 0 0-5Z"/><path d="M14 5v14" stroke-dasharray="2 2"/></svg>',
  owner: '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  tap: '<svg viewBox="0 0 24 24"><path d="M9 11V6.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V12m0-1a1.5 1.5 0 0 1 3 0v4a6 6 0 0 1-6 6h-.5a6 6 0 0 1-4.9-2.6L4.3 14.6a1.5 1.5 0 0 1 2.4-1.8L9 15"/><path d="M5 5.5a6 6 0 0 1 11 0" /></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
};

// ---------- routing ----------
const TABS = [
  { id: 'card', label: 'Card', icon: ICONS.card },
  { id: 'ride', label: 'Ride', icon: ICONS.ride },
  { id: 'passes', label: 'Passes', icon: ICONS.pass },
  { id: 'owner', label: 'Owner', icon: ICONS.owner },
];

function current() {
  const id = location.hash.replace('#/', '') || 'card';
  return TABS.some((t) => t.id === id) ? id : 'card';
}

function renderNav() {
  const id = current();
  $('#nav').innerHTML = TABS.map(
    (t) => `<a href="#/${t.id}" class="tab${t.id === id ? ' on' : ''}" ${t.id === id ? 'aria-current="page"' : ''}>${t.icon}<span>${t.label}</span></a>`,
  ).join('');
}

function render() {
  renderNav();
  const s = store.get();
  const id = current();
  view.innerHTML = { card: cardView, ride: rideView, passes: passesView, owner: ownerView }[id](s);
  document.body.dataset.view = id;
  bind[id]?.(s);
}

// ---------- shared pieces ----------
function tripRow(t) {
  const flags = [];
  if (t.method === 'estimated') flags.push('Estimated, GPS check pending');
  if (t.method === 'no-tap-out') flags.push('No tap-out: full route charged');
  if (t.detourCapped) flags.push('Detour protection applied');
  if (t.note === 'pass') flags.push('Pass ride');
  if (t.note === 'daily-cap') flags.push('Daily cap reached');
  if (t.reconciled) flags.push(`GPS checked, ${money(t.reconciled)} refunded`);
  return `<li class="trip">
    <div class="trip-main">
      <div class="trip-route">${esc(t.fromName)} <span aria-hidden="true">→</span> ${esc(t.toName)}</div>
      <div class="muted">${esc(t.routeName)} · ${esc(t.bus)} · ${km(t.km)}</div>
      ${ts(t.tIn)}
      ${flags.length ? `<div class="flags">${flags.map((f) => `<span class="flag">${esc(f)}</span>`).join('')}</div>` : ''}
    </div>
    <div class="trip-fare">${money(t.fare)}${t.refund > 0 ? `<div class="muted small">${money(t.refund)} back</div>` : ''}</div>
  </li>`;
}

function capMeter(s) {
  const spent = store.spentToday(s);
  const cap = s.tariff.dailyCap;
  const pct = Math.min(100, (spent / cap) * 100);
  const done = spent >= cap;
  return `<div class="meter-wrap">
    <div class="row-between"><span>Spent today</span><strong>${money(spent)} <span class="muted">of ${money(cap)} cap</span></strong></div>
    <div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="${cap}" aria-valuenow="${spent}"><i style="width:${pct}%"></i></div>
    <p class="muted small">${done ? 'Cap reached. The rest of today’s rides are free.' : `After ${money(cap)} in a day, every other ride that day is free.`}</p>
  </div>`;
}

// ---------- Card ----------
function cardView(s) {
  const c = s.card;
  const pass = passActive(s.pass, Date.now()) ? s.pass : null;
  const open = s.openTrip;
  return `
  <section class="stack">
    <div class="paycard${c.status === 'lost' ? ' blocked' : ''}">
      <div class="row-between"><span class="brand">ZamTap</span><span class="chip-ic" aria-hidden="true">${ICONS.tap}</span></div>
      <div class="balance-label">Balance</div>
      <div class="balance">${money(c.balance)}</div>
      <div class="row-between card-foot"><span>${esc(c.no)}</span><span>${c.status === 'lost' ? 'BLOCKED' : esc(c.name)}</span></div>
    </div>
    ${c.status === 'lost' ? `<div class="notice"><strong>This card is blocked.</strong> Readers refuse it on every bus. Your ${money(c.balance)} moves to your replacement card.</div>` : ''}
    ${open ? `<a class="notice link" href="#/ride"><strong>On a bus now.</strong> Tapped in at ${esc(routeById(open.routeId).stops[open.from].name)}, ${ts(open.t)}. Tap out when you get off.</a>` : ''}
    ${pass ? `<div class="notice"><strong>${esc(s.tariff.passes[pass.kind].label)} active.</strong> Ride any ZamTap bus until ${ts(pass.until)}.</div>` : ''}
    <div class="actions">
      <button class="btn primary" data-act="topup">Top up</button>
      <a class="btn" href="#/passes">Buy a pass</a>
      <button class="btn" data-act="lost" ${c.status === 'lost' ? 'disabled' : ''}>Lost card</button>
    </div>
    <div class="panel">${capMeter(s)}</div>
    <div class="panel">
      <h2>Recent trips</h2>
      ${s.trips.length ? `<ul class="trips">${s.trips.slice(0, 12).map(tripRow).join('')}</ul>` : '<p class="muted">No trips yet.</p>'}
    </div>
    ${s.topups.length ? `<div class="panel"><h2>Top-ups</h2><ul class="list">${s.topups.slice(0, 6).map((t) => `<li class="row-between"><span><strong>${money(t.amount)}</strong> <span class="muted">via ${esc(t.provider)}</span></span>${ts(t.t)}</li>`).join('')}</ul></div>` : ''}
  </section>`;
}

const bind = {};
bind.card = (s) => {
  view.addEventListener('click', onCardClick);
};
function onCardClick(e) {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'topup') openTopup();
  if (act === 'lost') openLost();
}

function sheet(html, onSubmit) {
  const dlg = $('#sheet');
  dlg.innerHTML = `<form method="dialog" class="sheet-body">${html}</form>`;
  dlg.showModal();
  const form = $('form', dlg);
  form.addEventListener('submit', (e) => {
    const btn = e.submitter;
    if (btn?.value === 'cancel') return;
    e.preventDefault();
    if (onSubmit(new FormData(form)) !== false) dlg.close();
  });
}

function openTopup() {
  sheet(
    `<h2>Top up</h2>
     <fieldset class="amounts"><legend>Amount</legend>
       ${[20, 50, 100, 200].map((a, i) => `<label class="pill"><input type="radio" name="amount" value="${a}" ${i === 1 ? 'checked' : ''}><span>${money(a)}</span></label>`).join('')}
     </fieldset>
     <label class="field"><span>Pay with</span>
       <select name="provider"><option>Zamtel Kwacha</option><option>Airtel Money</option><option>MTN MoMo</option></select></label>
     <label class="field"><span>Mobile number</span><input name="phone" inputmode="tel" autocomplete="tel" placeholder="097 000 0000" required></label>
     <p class="muted small">Demo: no real money moves. Live payments need a mobile-money partner.</p>
     <div class="actions"><button class="btn" value="cancel">Cancel</button><button class="btn primary" value="ok">Top up</button></div>`,
    (fd) => {
      const amount = Number(fd.get('amount'));
      store.update((s) => {
        s.card.balance += amount;
        s.topups.unshift({ t: Date.now(), amount, provider: fd.get('provider') });
      });
      toast(`${money(amount)} added to your card`);
    },
  );
}

function openLost() {
  sheet(
    `<h2>Report lost card</h2>
     <p>The card is blocked on every bus as soon as each reader next syncs. Your balance is kept and moves to a new card.</p>
     <div class="actions"><button class="btn" value="cancel">Cancel</button><button class="btn primary" value="ok">Block my card</button></div>`,
    () => {
      store.update((s) => {
        s.card.status = 'lost';
      });
      toast('Card blocked');
    },
  );
}

// ---------- Ride ----------
let rideOpts = { detour: false, gap: false, noExitFix: false };

function rideView(s) {
  const open = s.openTrip;
  const res = s.lastResult;
  if (s.card.status === 'lost') {
    return `<section class="stack"><h1>Ride</h1><div class="notice"><strong>Card blocked.</strong> Readers refuse a reported card. Get a replacement to ride.</div></section>`;
  }
  if (!open) {
    return `<section class="stack">
      <h1>Ride</h1>
      <p class="muted">Tap in when you board. You pay for the distance you ride.</p>
      ${res ? receipt(res, s) : ''}
      <div class="panel">
        <label class="field"><span>Bus</span>
          <select id="bus">${BUSES.map((b) => `<option value="${b.plate}">${esc(b.plate)} · ${esc(routeById(b.routeId).name)}</option>`).join('')}</select></label>
        <label class="field"><span>Boarding at</span><select id="from"></select></label>
        <button class="tapbtn" id="tapin" aria-label="Tap in">${ICONS.tap}<span>Tap in</span></button>
        <p class="muted small center" id="holdinfo"></p>
      </div>
      ${fareTable(s)}
    </section>`;
  }
  const route = routeById(open.routeId);
  return `<section class="stack">
    <h1>On the bus</h1>
    <div class="panel">
      <div class="row-between"><span class="muted">${esc(open.bus)} · ${esc(route.name)}</span>${ts(open.t)}</div>
      <p>Tapped in at <strong>${esc(route.stops[open.from].name)}</strong>. Held ${money(open.held)}${open.held < open.fullFare ? '' : ' (full route)'}.</p>
      ${routeStrip(route, open.from)}
      <label class="field"><span>Getting off at</span>
        <select id="to">${route.stops.map((st, i) => (i === open.from ? '' : `<option value="${i}" ${i === route.stops.length - 1 && open.from !== route.stops.length - 1 ? 'selected' : ''}>${esc(st.name)}</option>`)).join('')}</select></label>
      <fieldset class="toggles"><legend>Test what can go wrong</legend>
        <label class="switch"><input type="checkbox" id="o-detour" ${rideOpts.detour ? 'checked' : ''}><span>Driver detours 2 km around a closed road</span></label>
        <label class="switch"><input type="checkbox" id="o-gap" ${rideOpts.gap ? 'checked' : ''}><span>GPS lost for part of the trip</span></label>
        <label class="switch"><input type="checkbox" id="o-exit" ${rideOpts.noExitFix ? 'checked' : ''}><span>No GPS at my stop</span></label>
      </fieldset>
      <button class="tapbtn" id="tapout" aria-label="Tap out">${ICONS.tap}<span>Tap out</span></button>
      <button class="linkbtn" id="walkoff">Get off without tapping out</button>
    </div>
  </section>`;
}

function routeStrip(route, from, to = null) {
  return `<ol class="strip">${route.stops
    .map((st, i) => {
      const cls = i === from ? 'from' : i === to ? 'to' : '';
      return `<li class="${cls}"><i></i><span>${esc(st.name)}</span><em>${km(st.km)}</em></li>`;
    })
    .join('')}</ol>`;
}

function receipt(r, s) {
  const est = r.method === 'estimated';
  const rows = [
    est ? ['Ride time', `${Math.max(1, Math.round(r.rideMin || 0))} min`] : ['Distance the bus drove', km(r.drivenKm)],
    !est && r.straightKm != null ? ['Straight line, boarding to stop', km(r.straightKm)] : null,
    r.detourCapped ? ['Detour limit', `${s.tariff.detourFactor} × straight line`] : null,
    [est ? 'Estimated distance' : 'Distance charged', km(r.km)],
    ['Fare band', bandLabel(r.band, s.tariff)],
    ['Held at tap-in', money(r.held)],
    ['Fare', money(r.fare)],
    ['Refunded to card', money(r.refund)],
  ].filter(Boolean);
  const lead = {
    gps: r.detourCapped ? 'The bus took a longer road. You paid only for a fair distance.' : 'Fare worked out from the bus’s GPS.',
    estimated: 'No GPS at your stop, so this fare is estimated from ride time. It will be checked against the bus’s GPS log when it syncs. A check can only give you money back.',
    'no-tap-out': 'You did not tap out, so the full-route fare was kept.',
  }[r.method];
  return `<div class="panel receipt">
    <div class="row-between"><h2>${esc(r.fromName)} → ${esc(r.toName)}</h2>${ts(r.tOut)}</div>
    <p class="muted">${lead}</p>
    <dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    ${r.method === 'estimated' && r.reconciled == null ? '<button class="btn" id="sync">Bus GPS log synced: check fare</button>' : ''}
    ${r.reconciled != null ? `<p class="small"><strong>Checked against the GPS log.</strong> ${r.reconciled > 0 ? `${money(r.reconciled)} refunded.` : 'The estimate was fair; nothing to change.'}</p>` : ''}
    ${r.note === 'pass' ? '<p class="small"><strong>Pass ride.</strong> Free for you; the bus is paid from the pass pool.</p>' : ''}
    ${r.note === 'daily-cap' ? '<p class="small"><strong>Daily cap reached.</strong> The rest of today is free.</p>' : ''}
  </div>`;
}

function fareTable(s) {
  return `<div class="panel"><h2>Fares</h2>
    <table class="table"><thead><tr><th>Distance</th><th class="num">Fare</th></tr></thead>
    <tbody>${s.tariff.bands.map((b, i) => `<tr><td>${bandLabel(i, s.tariff)}</td><td class="num">${money(b.fare)}</td></tr>`).join('')}</tbody></table>
    <p class="muted small">Tap in: the full-route fare is held. Tap out: you pay your band and get the rest back. No tap-out: the hold is kept.</p></div>`;
}

bind.ride = (s) => {
  if (s.card.status === 'lost') return;
  if (!s.openTrip) {
    const busSel = $('#bus');
    const fromSel = $('#from');
    const fill = () => {
      const r = routeById(BUSES.find((b) => b.plate === busSel.value).routeId);
      fromSel.innerHTML = r.stops.map((st, i) => `<option value="${i}">${esc(st.name)}</option>`).join('');
      const now = Date.now();
      const st = store.get();
      const h = tapIn({ balance: st.card.balance, routeKm: r.km, spentToday: store.spentToday(st), pass: st.pass, now, tariff: st.tariff });
      $('#holdinfo').textContent = h.reason === 'pass' ? 'Pass active: nothing is held.' : `${money(h.hold)} will be held and the unused part refunded when you tap out.`;
    };
    busSel.addEventListener('change', fill);
    fill();
    $('#tapin').addEventListener('click', () => {
      const bus = BUSES.find((b) => b.plate === busSel.value);
      const route = routeById(bus.routeId);
      const now = Date.now();
      const st = store.get();
      const h = tapIn({ balance: st.card.balance, routeKm: route.km, spentToday: store.spentToday(st), pass: st.pass, now, tariff: st.tariff });
      if (!h.ok) {
        toast(`Not enough balance. ${money(h.hold)} is needed. Top up first.`);
        return;
      }
      buzz();
      store.update((x) => {
        x.card.balance -= h.hold;
        x.openTrip = { routeId: route.id, bus: bus.plate, from: Number(fromSel.value), held: h.hold, fullFare: h.fullFare, t: now };
        x.lastResult = null;
      });
      toast(h.hold ? `Tapped in. ${money(h.hold)} held.` : 'Tapped in.');
    });
    $('#sync')?.addEventListener('click', syncEstimated);
    return;
  }
  ['detour', 'gap', 'exit'].forEach((k) =>
    $(`#o-${k}`).addEventListener('change', (e) => {
      rideOpts[k === 'exit' ? 'noExitFix' : k] = e.target.checked;
    }),
  );
  $('#tapout').addEventListener('click', () => finishRide(Number($('#to').value)));
  $('#walkoff').addEventListener('click', () => finishRide(Number($('#to').value), true));
};

function finishRide(to, walkedOff = false) {
  const s = store.get();
  const open = s.openTrip;
  const route = routeById(open.routeId);
  const [a, b] = [open.from, to];
  const sim = simulateRide(route, Math.min(a, b), Math.max(a, b), {
    detourKm: rideOpts.detour ? 2 : 0,
    gpsGap: rideOpts.gap,
    noFixAtExit: rideOpts.noExitFix,
  });
  const now = Date.now();
  const outcome = walkedOff
    ? { ...closeUnfinished({ held: open.held, routeKm: route.km, tariff: s.tariff }), drivenKm: sim.drivenKm, straightKm: null, detourCapped: false }
    : tapOut({
        held: open.held,
        routeKm: route.km,
        drivenKm: sim.drivenKm,
        straightKm: sim.straightKm,
        gpsOk: sim.gpsOk,
        elapsedMin: sim.elapsedMin,
        spentToday: store.spentToday(s),
        pass: s.pass,
        now,
        tariff: s.tariff,
      });
  const trip = {
    id: `${now}`,
    routeId: route.id,
    routeName: route.name,
    fromName: route.stops[a].name,
    toName: walkedOff ? 'no tap-out' : route.stops[b].name,
    tIn: open.t,
    tOut: now,
    bus: open.bus,
    held: open.held,
    rideMin: sim.elapsedMin,
    ...outcome,
    sim: { fullDrivenKm: simulateRide(route, Math.min(a, b), Math.max(a, b), { detourKm: rideOpts.detour ? 2 : 0 }).drivenKm, straightKm: simulateRide(route, Math.min(a, b), Math.max(a, b)).straightKm },
  };
  if (walkedOff) trip.km = route.km;
  buzz();
  store.update((x) => {
    x.card.balance += trip.refund;
    x.openTrip = null;
    x.trips.unshift(trip);
    x.lastResult = trip;
    x.owner.ledger.push({ t: now, bus: trip.bus, km: trip.km, fareValue: trip.fareValue, fare: trip.fare, method: trip.method, note: trip.note });
  });
  toast(walkedOff ? 'Full-route fare kept' : trip.refund > 0 ? `${money(trip.refund)} refunded` : 'Tapped out');
}

function syncEstimated() {
  store.update((s) => {
    const r = s.lastResult;
    if (!r || r.method !== 'estimated') return;
    const { refund } = reconcile({ charged: r.fare, drivenKm: r.sim.fullDrivenKm, straightKm: r.sim.straightKm, tariff: s.tariff });
    r.reconciled = refund;
    r.fare -= refund;
    r.refund += refund;
    s.card.balance += refund;
    const t = s.trips.find((x) => x.id === r.id);
    if (t) Object.assign(t, { reconciled: refund, fare: r.fare, refund: r.refund });
    const e = s.owner.ledger.find((x) => x.t === r.tOut && x.bus === r.bus);
    if (e) Object.assign(e, { fare: r.fare, method: 'gps' });
  });
}

// ---------- Passes ----------
function passesView(s) {
  const now = Date.now();
  const active = passActive(s.pass, now) ? s.pass : null;
  const card = (key) => {
    const p = s.tariff.passes[key];
    const sv = passSaving(key, s.tariff);
    return `<div class="panel pass">
      <div class="row-between"><h2>${esc(p.label)}</h2><strong class="price">${money(p.price)}</strong></div>
      <p>Ride any ZamTap bus as often as you like for ${p.days === 1 ? '24 hours' : `${p.days} days`}.</p>
      <p class="muted small">Paying as you go at the daily cap would be ${money(sv.payg)}. You save ${money(sv.saving)} (${sv.pct}%).</p>
      <button class="btn primary" data-buy="${key}" ${active || s.card.status === 'lost' ? 'disabled' : ''}>Buy ${esc(p.label.toLowerCase())}</button>
    </div>`;
  };
  return `<section class="stack">
    <h1>Passes</h1>
    ${active ? `<div class="notice"><strong>${esc(s.tariff.passes[active.kind].label)} active</strong> from ${ts(active.from)} until ${ts(active.until)}.</div>` : ''}
    <div class="panel"><h2>Pay as you go</h2><p>Pay for each ride by distance. Never more than ${money(s.tariff.dailyCap)} in a day.</p>${capMeter(s)}</div>
    ${card('day')}
    ${card('week')}
    <p class="muted small">Passes are paid from your card balance (${money(s.card.balance)}). Bus owners are paid for every pass ride from the pass pool, by the distance their buses carried pass holders.</p>
  </section>`;
}

bind.passes = () => {
  view.addEventListener('click', onPassClick);
};
function onPassClick(e) {
  const key = e.target.closest('[data-buy]')?.dataset.buy;
  if (!key) return;
  const s = store.get();
  const p = s.tariff.passes[key];
  if (s.card.balance < p.price) {
    toast(`You need ${money(p.price)}. Top up first.`);
    return;
  }
  sheet(
    `<h2>Buy ${esc(p.label.toLowerCase())}</h2><p>${money(p.price)} from your card balance. Starts now.</p>
     <div class="actions"><button class="btn" value="cancel">Cancel</button><button class="btn primary" value="ok">Pay ${money(p.price)}</button></div>`,
    () => {
      const now = Date.now();
      store.update((x) => {
        x.card.balance -= p.price;
        x.pass = { kind: key, from: now, until: now + p.days * DAY, price: p.price };
      });
      toast(`${p.label} active`);
    },
  );
}

// ---------- Owner ----------
function ownerView(s) {
  const L = store.todaysLedger(s);
  const cash = L.reduce((a, e) => a + e.fare, 0);
  const passValue = L.filter((e) => e.note === 'pass').reduce((a, e) => a + e.fareValue, 0);
  const total = cash + passValue;
  const estimated = L.filter((e) => e.method === 'estimated').length;
  const byBus = BUSES.map((b) => {
    const rows = L.filter((e) => e.bus === b.plate);
    const value = rows.reduce((a, e) => a + (e.note === 'pass' ? e.fareValue : e.fare), 0);
    return { ...b, rides: rows.length, km: rows.reduce((a, e) => a + e.km, 0), value };
  });
  const T = s.tariff;
  return `<section class="stack wide">
    <h1>Owner</h1>
    <p class="muted">Today, all buses. Demo data on this phone.</p>
    <div class="tiles">
      <div class="tile"><span>Fares paid</span><strong>${money(cash)}</strong></div>
      <div class="tile"><span>Pass rides value</span><strong>${money(passValue)}</strong></div>
      <div class="tile"><span>Rides</span><strong>${L.length}</strong></div>
      <div class="tile"><span>Conductor commission</span><strong>${money(commission(total, T))}</strong></div>
    </div>
    <div class="panel"><h2>Buses</h2>
      <div class="scroll"><table class="table">
        <thead><tr><th>Bus</th><th>Route</th><th class="num">Rides</th><th class="num hide-sm">Km</th><th class="num">Takings</th></tr></thead>
        <tbody>${byBus.map((b) => `<tr><td class="nowrap"><strong>${esc(b.plate)}</strong><div class="muted small">${esc(b.conductor)}</div></td><td>${esc(routeById(b.routeId).name)}</td><td class="num">${b.rides}</td><td class="num hide-sm">${b.km.toFixed(0)}</td><td class="num"><strong>${money(b.value)}</strong></td></tr>`).join('')}</tbody>
      </table></div>
      <p class="muted small">Takings include each bus’s share of the pass pool. Commission is ${Math.round(T.commissionRate * 100)}% of takings.</p>
    </div>
    <div class="panel"><h2>Alerts</h2>
      <ul class="list alerts">
        ${s.owner.alerts.map((a) => `<li><div class="row-between"><strong>${esc(a.kind)} · ${esc(a.bus)}</strong>${ts(a.t)}</div><p>${esc(a.text)}</p></li>`).join('')}
        ${estimated ? `<li><div class="row-between"><strong>Estimated fares</strong><span class="ts">${estimated} today</span></div><p>Charged from ride time because there was no GPS fix at the stop. Each is checked when the reader’s GPS log syncs; the passenger can only be refunded.</p></li>` : ''}
      </ul>
    </div>
    <div class="panel"><h2>Recent fares</h2>
      <ul class="list">${L.slice(-8).reverse().map((e) => `<li class="row-between"><span><strong>${money(e.note === 'pass' ? e.fareValue : e.fare)}</strong> <span class="muted">${esc(e.bus)} · ${km(e.km)}${e.note === 'pass' ? ' · pass' : ''}${e.method === 'estimated' ? ' · estimated' : ''}</span></span>${ts(e.t)}</li>`).join('')}</ul>
    </div>
    <form class="panel" id="tariff"><h2>Fare settings</h2>
      <div class="grid2">
        ${T.bands.map((b, i) => `<label class="field"><span>${bandLabel(i, T)}</span><input type="number" min="0" step="0.5" name="band${i}" value="${b.fare}" inputmode="decimal"></label>`).join('')}
        <label class="field"><span>Daily cap</span><input type="number" min="0" name="dailyCap" value="${T.dailyCap}" inputmode="decimal"></label>
        <label class="field"><span>Day pass</span><input type="number" min="0" name="day" value="${T.passes.day.price}" inputmode="decimal"></label>
        <label class="field"><span>Week pass</span><input type="number" min="0" name="week" value="${T.passes.week.price}" inputmode="decimal"></label>
        <label class="field"><span>Detour limit (× straight line)</span><input type="number" min="1" max="3" step="0.1" name="detourFactor" value="${T.detourFactor}" inputmode="decimal"></label>
        <label class="field"><span>Commission %</span><input type="number" min="0" max="50" step="0.5" name="commission" value="${T.commissionRate * 100}" inputmode="decimal"></label>
      </div>
      <div class="actions"><button class="btn primary" type="submit">Save fares</button><button class="btn" type="button" id="reset">Reset demo data</button></div>
    </form>
  </section>`;
}

bind.owner = () => {
  $('#tariff').addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    store.update((s) => {
      s.tariff.bands.forEach((b, i) => (b.fare = Number(fd.get(`band${i}`))));
      s.tariff.dailyCap = Number(fd.get('dailyCap'));
      s.tariff.passes.day.price = Number(fd.get('day'));
      s.tariff.passes.week.price = Number(fd.get('week'));
      s.tariff.detourFactor = Number(fd.get('detourFactor'));
      s.tariff.commissionRate = Number(fd.get('commission')) / 100;
    });
    toast('Fares saved');
  });
  $('#reset').addEventListener('click', () => {
    store.reset();
    rideOpts = { detour: false, gap: false, noExitFix: false };
    toast('Demo data reset');
  });
};

// ---------- feedback ----------
let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}
function buzz() {
  try {
    navigator.vibrate?.(40);
  } catch {
    /* not supported */
  }
}

// ---------- install ----------
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  $('#install').hidden = false;
});
$('#install').addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  $('#install').hidden = true;
});

// ---------- start ----------
// Each render replaces #view's content, so clear delegated listeners first.
const delegated = [onCardClick, onPassClick];
store.onChange(() => {
  delegated.forEach((fn) => view.removeEventListener('click', fn));
  render();
});
window.addEventListener('hashchange', () => {
  delegated.forEach((fn) => view.removeEventListener('click', fn));
  render();
  window.scrollTo(0, 0);
});
store.load();
render();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
