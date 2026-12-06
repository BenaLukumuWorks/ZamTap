import * as store from '../store.js';
import { esc, money, km, ts, ICONS, toast, sheet, DAY } from '../ui.js';
import { passActive, passSaving } from '../fare.js';

function tripRow(t) {
  const flags = [];
  if (t.method === 'estimated') flags.push('Estimated, GPS check pending');
  if (t.method === 'no-tap-out') flags.push('No tap-out, full route charged');
  if (t.detourCapped) flags.push('Detour protection');
  if (t.note === 'pass') flags.push('Pass ride');
  if (t.note === 'daily-cap') flags.push('Daily cap');
  if (t.reconciled) flags.push(`GPS checked, ${money(t.reconciled)} back`);
  return `<li class="trip">
    <span class="trip-ic">${ICONS.city}</span>
    <div class="trip-main">
      <div class="trip-route">${esc(t.fromName)} to ${esc(t.toName)}</div>
      <div class="muted small">${esc(t.bus)}, ${km(t.km)}</div>
      ${ts(t.tIn)}
      ${flags.length ? `<div class="flags">${flags.map((f) => `<span class="flag">${esc(f)}</span>`).join('')}</div>` : ''}
    </div>
    <div class="trip-fare">${money(t.fare)}${t.refund > 0 ? `<em>${money(t.refund)} back</em>` : ''}</div>
  </li>`;
}

function ticketRow(t) {
  return `<li class="trip">
    <span class="trip-ic">${ICONS.coach}</span>
    <a class="trip-main" href="#/ticket/${t.code}">
      <div class="trip-route">Lusaka to ${esc(t.destName)}</div>
      <div class="muted small">${esc(t.operator)}, ${t.seats.length > 1 ? 'seats' : 'seat'} ${esc(t.seats.join(', '))}${t.status !== 'active' ? ', cancelled' : ''}</div>
      ${ts(t.dep)}
    </a>
    <div class="trip-fare">${money(t.total)}</div>
  </li>`;
}

export function capMeter(s) {
  const spent = store.spentToday(s);
  const cap = s.tariff.dailyCap;
  const pct = Math.min(100, (spent / cap) * 100);
  return `<div class="meter-wrap">
    <div class="row-between"><span>City fares today</span><strong>${money(spent)} <span class="muted">of ${money(cap)}</span></strong></div>
    <div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="${cap}" aria-valuenow="${spent}"><i style="width:${pct}%"></i></div>
    <p class="muted small">${spent >= cap ? 'Daily cap reached. The rest of today’s city rides are free.' : `Once you pay ${money(cap)} in a day, the rest of that day’s city rides are free.`}</p>
  </div>`;
}

export function walletView(s) {
  const c = s.card;
  const now = Date.now();
  const pass = passActive(s.pass, now) ? s.pass : null;
  return `<section class="screen wallet">
    <header class="page-head"><h1>Wallet</h1></header>
    <div class="paycard${c.status === 'lost' ? ' blocked' : ''}">
      <div class="pc-top"><span class="pc-brand">ZamTap</span><span class="pc-tap">${ICONS.tap}</span></div>
      <span class="pc-label">Balance</span>
      <strong class="pc-balance">${money(c.balance)}</strong>
      <div class="pc-foot"><span>${esc(c.no)}</span><span>${c.status === 'lost' ? 'Blocked' : esc(c.name)}</span></div>
    </div>
    ${c.status === 'lost' ? `<p class="note"><strong>This card is blocked.</strong> Readers refuse it on every bus. Your ${money(c.balance)} moves to your replacement card.</p>` : ''}
    <div class="actions">
      <button class="btn primary" data-act="topup">Top up</button>
      <a class="btn ghost" href="#/passes">Passes</a>
      <button class="btn ghost" data-act="lost" ${c.status === 'lost' ? 'disabled' : ''}>Lost card</button>
    </div>
    ${pass ? `<p class="note"><strong>${esc(s.tariff.passes[pass.kind].label)} active</strong> until ${ts(pass.until)}. Ride any ZamTap minibus as often as you like.</p>` : ''}
    <div class="panel">${capMeter(s)}</div>
    <div class="panel">
      <h2>Your trips</h2>
      <ul class="trips">${[...s.tickets.map((t) => ({ t: t.t, html: ticketRow(t) })), ...s.trips.map((t) => ({ t: t.tOut, html: tripRow(t) }))]
        .sort((a, b) => b.t - a.t).slice(0, 15).map((x) => x.html).join('') || '<li class="muted">No trips yet.</li>'}</ul>
    </div>
    ${s.topups.length ? `<div class="panel"><h2>Top-ups</h2><ul class="list">${s.topups.slice(0, 6).map((t) => `<li class="row-between"><span><strong>${money(t.amount)}</strong> <span class="muted">from ${esc(t.provider)}</span></span>${ts(t.t)}</li>`).join('')}</ul></div>` : ''}
  </section>`;
}

export function bindWallet(root) {
  root.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'topup') openTopup();
    if (act === 'lost') openLost();
  });
}

export function openTopup() {
  sheet(
    `<h2>Top up your wallet</h2>
     <fieldset class="amounts"><legend>Amount</legend>
       ${[20, 50, 100, 200, 500].map((a, i) => `<label class="pill"><input type="radio" name="amount" value="${a}" ${i === 2 ? 'checked' : ''}><span>${money(a)}</span></label>`).join('')}
     </fieldset>
     <label class="field"><span>Pay from</span>
       <select name="provider"><option>Zamtel Kwacha</option><option>Airtel Money</option><option>MTN MoMo</option></select></label>
     <label class="field"><span>Mobile number</span><input name="phone" inputmode="tel" autocomplete="tel" placeholder="097 000 0000" required></label>
     <p class="muted small">Demo: no real money moves. Live payments need a mobile-money partner.</p>
     <div class="actions"><button class="btn ghost" value="cancel">Cancel</button><button class="btn primary" value="ok">Top up</button></div>`,
    (fd) => {
      const amount = Number(fd.get('amount'));
      store.update((s) => {
        s.card.balance += amount;
        s.topups.unshift({ t: Date.now(), amount, provider: fd.get('provider') });
      });
      toast(`${money(amount)} added to your wallet`);
    },
  );
}

function openLost() {
  sheet(
    `<h2>Block your card?</h2>
     <p>Every bus refuses the card as soon as its reader syncs. Your balance is kept and moves to your new card.</p>
     <div class="actions"><button class="btn ghost" value="cancel">Keep card</button><button class="btn danger" value="ok">Block card</button></div>`,
    () => {
      store.update((s) => {
        s.card.status = 'lost';
      });
      toast('Card blocked');
    },
  );
}

export function passesView(s) {
  const now = Date.now();
  const active = passActive(s.pass, now) ? s.pass : null;
  const card = (key) => {
    const p = s.tariff.passes[key];
    const sv = passSaving(key, s.tariff);
    return `<div class="panel pass pass-${key}">
      <div class="row-between"><h2>${esc(p.label)}</h2><strong class="price">${money(p.price)}</strong></div>
      <p>Unlimited city rides on any ZamTap minibus for ${p.days === 1 ? '24 hours' : `${p.days} days`}.</p>
      <p class="muted small">Paying as you go at the daily cap would cost ${money(sv.payg)}. You save ${money(sv.saving)}.</p>
      <button class="btn primary" data-buy="${key}" ${active || s.card.status === 'lost' ? 'disabled' : ''}>Buy ${esc(p.label.toLowerCase())}</button>
    </div>`;
  };
  return `<section class="screen passes">
    <a class="back" href="#/wallet">${ICONS.back} Wallet</a>
    <header class="page-head"><h1>Passes</h1><p class="lede">For people who ride every day.</p></header>
    ${active ? `<p class="note"><strong>${esc(s.tariff.passes[active.kind].label)} active</strong> until ${ts(active.until)}.</p>` : ''}
    <div class="panel"><h2>Pay as you go</h2><p>Pay for each ride by distance, never more than ${money(s.tariff.dailyCap)} a day.</p>${capMeter(s)}</div>
    ${card('day')}
    ${card('week')}
    <p class="muted small">Passes are paid from your wallet (${money(s.card.balance)}). Bus owners are paid for every pass ride from the pass pool, by the distance their buses carried pass holders.</p>
  </section>`;
}

export function bindPasses(root) {
  root.addEventListener('click', (e) => {
    const key = e.target.closest('[data-buy]')?.dataset.buy;
    if (!key) return;
    const s = store.get();
    const p = s.tariff.passes[key];
    if (s.card.balance < p.price) {
      toast(`You need ${money(p.price)}. Top up your wallet first.`);
      return;
    }
    sheet(
      `<h2>Buy a ${esc(p.label.toLowerCase())}</h2><p>${money(p.price)} from your wallet. It starts now.</p>
       <div class="actions"><button class="btn ghost" value="cancel">Cancel</button><button class="btn primary" value="ok">Pay ${money(p.price)}</button></div>`,
      () => {
        const t = Date.now();
        store.update((x) => {
          x.card.balance -= p.price;
          x.pass = { kind: key, from: t, until: t + p.days * DAY, price: p.price };
        });
        toast(`${p.label} active`);
      },
    );
  });
}
