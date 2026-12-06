import * as store from '../store.js';
import { BUSES } from '../store.js';
import { $, esc, money, km, ts, ICONS, toast, buzz, sound } from '../ui.js';
import { tapIn, tapOut, closeUnfinished, reconcile, bandLabel } from '../fare.js';
import { routeById, simulateRide } from '../sim.js';

let opts = { detour: false, gap: false, noExitFix: false };
export function resetCityOptions() {
  opts = { detour: false, gap: false, noExitFix: false };
}

function routeStrip(route, from) {
  return `<ol class="stops">${route.stops
    .map((st, i) => `<li class="${i === from ? 'from' : ''}"><i></i><span>${esc(st.name)}</span><em>${km(st.km)}</em></li>`)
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
    ['Refunded to your wallet', money(r.refund)],
  ].filter(Boolean);
  const lead = {
    gps: r.detourCapped ? 'The bus took a longer road. You paid only for a fair distance.' : 'Fare worked out from the bus’s GPS.',
    estimated: 'There was no GPS at your stop, so this fare is estimated from ride time. It is checked against the bus’s GPS log when it syncs, and a check can only give you money back.',
    'no-tap-out': 'You got off without tapping out, so the full-route fare was kept.',
  }[r.method];
  return `<div class="panel receipt">
    <div class="row-between"><h2>${esc(r.fromName)} to ${esc(r.toName)}</h2>${ts(r.tOut)}</div>
    <p class="muted">${lead}</p>
    <dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    ${est && r.reconciled == null ? '<button class="btn ghost" id="sync">Bus GPS log synced: check my fare</button>' : ''}
    ${r.reconciled != null ? `<p class="small"><strong>Checked against the GPS log.</strong> ${r.reconciled > 0 ? `${money(r.reconciled)} refunded.` : 'The estimate was fair, nothing to change.'}</p>` : ''}
    ${r.note === 'pass' ? '<p class="small"><strong>Pass ride.</strong> Free for you. The bus is paid from the pass pool.</p>' : ''}
    ${r.note === 'daily-cap' ? '<p class="small"><strong>Daily cap reached.</strong> The rest of today is free.</p>' : ''}
  </div>`;
}

function fareTable(s) {
  return `<div class="panel"><h2>City fares</h2>
    <table class="table"><thead><tr><th>Distance</th><th class="num">Fare</th></tr></thead>
    <tbody>${s.tariff.bands.map((b, i) => `<tr><td>${bandLabel(i, s.tariff)}</td><td class="num">${money(b.fare)}</td></tr>`).join('')}</tbody></table>
    <p class="muted small">When you tap in, the full-route fare is held. When you tap out, you pay your distance band and get the rest back. If you don’t tap out, the hold is kept. You never pay more than ${money(s.tariff.dailyCap)} in a day.</p></div>`;
}

export function cityView(s) {
  const open = s.openTrip;
  const res = s.lastResult;
  if (s.card.status === 'lost') {
    return `<section class="screen"><header class="page-head"><h1>City rides</h1></header><div class="note"><strong>Your card is blocked.</strong> Readers refuse a reported card. Get a replacement card to ride.</div></section>`;
  }
  if (!open) {
    return `<section class="screen city">
      <header class="page-head"><h1>City rides</h1><p class="lede">Tap in when you board a ZamTap minibus and tap out when you get off.</p></header>
      ${res ? receipt(res, s) : ''}
      <div class="panel tapper">
        <label class="field"><span>Bus</span>
          <select id="bus">${BUSES.map((b) => `<option value="${b.plate}">${esc(b.plate)}, ${esc(routeById(b.routeId).name)}</option>`).join('')}</select></label>
        <label class="field"><span>Boarding at</span><select id="from"></select></label>
        <button class="tapbtn" id="tapin"><span class="ripples" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>${ICONS.tap}<span>Tap in</span></button>
        <p class="muted small center" id="holdinfo"></p>
      </div>
      ${fareTable(s)}
    </section>`;
  }
  const route = routeById(open.routeId);
  return `<section class="screen city">
    <header class="page-head"><h1>On the bus</h1><p class="lede">${esc(open.bus)}, ${esc(route.name)}. Tapped in ${ts(open.t)}.</p></header>
    <div class="panel">
      <p>You boarded at <strong>${esc(route.stops[open.from].name)}</strong>. ${open.held ? `${money(open.held)} is held until you tap out.` : 'Nothing is held: your pass or daily cap covers this ride.'}</p>
      ${routeStrip(route, open.from)}
      <label class="field"><span>Getting off at</span>
        <select id="to">${route.stops.map((st, i) => (i === open.from ? '' : `<option value="${i}" ${i === route.stops.length - 1 ? 'selected' : ''}>${esc(st.name)}</option>`)).join('')}</select></label>
      <fieldset class="toggles"><legend>Try what can go wrong</legend>
        <label class="switch"><input type="checkbox" id="o-detour" ${opts.detour ? 'checked' : ''}><span>The driver detours 2 km around a closed road</span></label>
        <label class="switch"><input type="checkbox" id="o-gap" ${opts.gap ? 'checked' : ''}><span>GPS drops out for part of the trip</span></label>
        <label class="switch"><input type="checkbox" id="o-exit" ${opts.noExitFix ? 'checked' : ''}><span>No GPS at my stop</span></label>
      </fieldset>
      <button class="tapbtn out" id="tapout"><span class="ripples" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>${ICONS.tap}<span>Tap out</span></button>
      <button class="linkbtn" id="walkoff">Get off without tapping out</button>
    </div>
  </section>`;
}

export function bindCity(root, s) {
  if (s.card.status === 'lost') return;
  if (!s.openTrip) {
    const busSel = $('#bus', root);
    const fromSel = $('#from', root);
    const quote = () => {
      const r = routeById(BUSES.find((b) => b.plate === busSel.value).routeId);
      const st = store.get();
      return { r, h: tapIn({ balance: st.card.balance, routeKm: r.km, spentToday: store.spentToday(st), pass: st.pass, now: Date.now(), tariff: st.tariff }) };
    };
    const fill = () => {
      const { r, h } = quote();
      fromSel.innerHTML = r.stops.map((st, i) => `<option value="${i}">${esc(st.name)}</option>`).join('');
      $('#holdinfo', root).textContent = h.reason === 'pass' ? 'Your pass is active, so nothing is held.' : `${money(h.hold)} is held at tap-in. The unused part comes back when you tap out.`;
    };
    busSel.addEventListener('change', fill);
    fill();
    $('#tapin', root).addEventListener('click', () => {
      const { r, h } = quote();
      if (!h.ok) {
        sound('error');
        toast(`You need ${money(h.hold)} to board. Top up your wallet first.`);
        return;
      }
      buzz();
      sound('in');
      store.update((x) => {
        x.card.balance -= h.hold;
        x.openTrip = { routeId: r.id, bus: busSel.value, from: Number(fromSel.value), held: h.hold, fullFare: h.fullFare, t: Date.now() };
        x.lastResult = null;
      });
      toast(h.hold ? `Tapped in. ${money(h.hold)} held.` : 'Tapped in.');
    });
    $('#sync', root)?.addEventListener('click', syncEstimated);
    return;
  }
  [['detour', 'detour'], ['gap', 'gap'], ['exit', 'noExitFix']].forEach(([id, key]) =>
    $(`#o-${id}`, root).addEventListener('change', (e) => {
      opts[key] = e.target.checked;
    }),
  );
  $('#tapout', root).addEventListener('click', () => finish(Number($('#to', root).value)));
  $('#walkoff', root).addEventListener('click', () => finish(Number($('#to', root).value), true));
}

function finish(to, walkedOff = false) {
  const s = store.get();
  const open = s.openTrip;
  const route = routeById(open.routeId);
  const a = open.from;
  const lo = Math.min(a, to);
  const hi = Math.max(a, to);
  const sim = simulateRide(route, lo, hi, { detourKm: opts.detour ? 2 : 0, gpsGap: opts.gap, noFixAtExit: opts.noExitFix });
  const now = Date.now();
  const outcome = walkedOff
    ? { ...closeUnfinished({ held: open.held, routeKm: route.km, tariff: s.tariff }), drivenKm: sim.drivenKm, straightKm: null, detourCapped: false }
    : tapOut({
        held: open.held, routeKm: route.km, drivenKm: sim.drivenKm, straightKm: sim.straightKm, gpsOk: sim.gpsOk,
        elapsedMin: sim.elapsedMin, spentToday: store.spentToday(s), pass: s.pass, now, tariff: s.tariff,
      });
  const full = simulateRide(route, lo, hi, { detourKm: opts.detour ? 2 : 0 });
  const trip = {
    id: `${now}`, routeId: route.id, routeName: route.name,
    fromName: route.stops[a].name, toName: walkedOff ? 'no tap-out' : route.stops[to].name,
    tIn: open.t, tOut: now, bus: open.bus, held: open.held, rideMin: sim.elapsedMin,
    ...outcome,
    sim: { fullDrivenKm: full.drivenKm, straightKm: full.straightKm },
  };
  buzz();
  sound('out');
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
