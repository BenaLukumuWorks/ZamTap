import * as store from '../store.js';
import { BUSES } from '../store.js';
import { $, esc, money, km, ts, ICONS, toast } from '../ui.js';
import { bandLabel, commission } from '../fare.js';
import { routeById } from '../sim.js';
import { resetCityOptions } from './city.js';

export function ownerView(s) {
  const L = store.todaysLedger(s);
  const paid = L.reduce((a, e) => a + e.fare, 0);
  const passValue = L.filter((e) => e.note === 'pass').reduce((a, e) => a + e.fareValue, 0);
  const total = paid + passValue;
  const estimated = L.filter((e) => e.method === 'estimated').length;
  const T = s.tariff;
  const byBus = BUSES.map((b) => {
    const rows = L.filter((e) => e.bus === b.plate);
    return { ...b, rides: rows.length, km: rows.reduce((a, e) => a + e.km, 0), value: rows.reduce((a, e) => a + (e.note === 'pass' ? e.fareValue : e.fare), 0) };
  });
  const best = Math.max(1, ...byBus.map((b) => b.value));
  return `<section class="screen owner">
    <a class="back" href="#/">${ICONS.back} Home</a>
    <header class="page-head"><h1>Owner dashboard</h1><p class="lede">Today across your minibuses. Demo data stored on this phone.</p></header>
    <div class="tiles">
      <div class="tile t-main"><span>Takings today</span><strong>${money(total)}</strong><em>${money(paid)} in fares, ${money(passValue)} from the pass pool</em></div>
      <div class="tile"><span>Rides</span><strong>${L.length}</strong></div>
      <div class="tile"><span>Conductor commission</span><strong>${money(commission(total, T))}</strong></div>
    </div>
    <div class="panel"><h2>Buses</h2>
      <ul class="bus-list">${byBus.map((b) => `<li>
        <div class="bl-top"><strong>${esc(b.plate)}</strong><span class="muted small">${esc(routeById(b.routeId).name)}</span><strong class="bl-val">${money(b.value)}</strong></div>
        <div class="bl-bar"><i style="width:${(b.value / best) * 100}%"></i></div>
        <div class="muted small">${b.rides} rides, ${Math.round(b.km)} km carried, ${esc(b.conductor)}</div>
      </li>`).join('')}</ul>
    </div>
    <div class="panel"><h2>Alerts</h2>
      <ul class="list alerts">
        ${s.owner.alerts.map((a) => `<li><div class="row-between"><strong>${esc(a.kind)}, ${esc(a.bus)}</strong>${ts(a.t)}</div><p>${esc(a.text)}</p></li>`).join('')}
        ${estimated ? `<li><div class="row-between"><strong>Estimated fares</strong><span class="ts">${estimated} today</span></div><p>Charged from ride time because there was no GPS fix at the stop. Each one is checked when the reader’s GPS log syncs. Passengers can only be refunded.</p></li>` : ''}
      </ul>
    </div>
    <div class="panel"><h2>Latest fares</h2>
      <ul class="list">${L.slice(-8).reverse().map((e) => `<li class="row-between"><span><strong>${money(e.note === 'pass' ? e.fareValue : e.fare)}</strong> <span class="muted">${esc(e.bus)}, ${km(e.km)}${e.note === 'pass' ? ', pass' : ''}${e.method === 'estimated' ? ', estimated' : ''}</span></span>${ts(e.t)}</li>`).join('')}</ul>
    </div>
    <form class="panel" id="tariff"><h2>Fare settings</h2>
      <div class="grid2">
        ${T.bands.map((b, i) => `<label class="field"><span>${bandLabel(i, T)}</span><input type="number" min="0" step="0.5" name="band${i}" value="${b.fare}" inputmode="decimal"></label>`).join('')}
        <label class="field"><span>Daily cap</span><input type="number" min="0" name="dailyCap" value="${T.dailyCap}" inputmode="decimal"></label>
        <label class="field"><span>Day pass</span><input type="number" min="0" name="day" value="${T.passes.day.price}" inputmode="decimal"></label>
        <label class="field"><span>Week pass</span><input type="number" min="0" name="week" value="${T.passes.week.price}" inputmode="decimal"></label>
        <label class="field"><span>Detour limit (times straight line)</span><input type="number" min="1" max="3" step="0.1" name="detourFactor" value="${T.detourFactor}" inputmode="decimal"></label>
        <label class="field"><span>Commission (%)</span><input type="number" min="0" max="50" step="0.5" name="commission" value="${T.commissionRate * 100}" inputmode="decimal"></label>
      </div>
      <div class="actions"><button class="btn primary" type="submit">Save fares</button><button class="btn ghost" type="button" id="reset">Reset demo data</button></div>
    </form>
  </section>`;
}

export function bindOwner(root) {
  $('#tariff', root).addEventListener('submit', (e) => {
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
  $('#reset', root).addEventListener('click', () => {
    store.reset();
    resetCityOptions();
    toast('Demo data reset');
  });
}
