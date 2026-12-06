import * as store from '../store.js';
import { $, $$, esc, money, hhmm, dayName, ts, duration, ICONS, toast, buzz, sheet, DAY } from '../ui.js';
import {
  DESTINATIONS, TERMINUS, CLASSES, destination, departures, departureById, takenSeats, availability, canBook,
  ticketCode, cancellationRefund, dayKey,
} from '../intercity.js';
import qrcode from '../vendor/qrcode.mjs';

const MAX_PAX = 6;

function dayStart(offset) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime() + offset * DAY;
}

function seatsBar(a) {
  const pct = Math.round((a.free / a.total) * 100);
  const level = a.free === 0 ? 'full' : a.free <= 6 ? 'low' : 'ok';
  const text = a.free === 0 ? 'Full' : a.free <= 6 ? `Only ${a.free} seats left` : `${a.free} seats free`;
  return `<div class="seats ${level}"><span class="seats-text">${text}</span><span class="seats-bar"><i style="width:${pct}%"></i></span></div>`;
}

// ---------- search and results ----------
export function searchView(s) {
  const ic = s.ic;
  const dest = destination(ic.to);
  const day = dayKey(dayStart(ic.day));
  const now = Date.now();
  const all = departures(ic.to, day);
  const list = all.filter((d) => d.dep > now).map((d) => ({ d, a: availability(d, store.bookedSeats(s, d.id), now), open: canBook(d, now) }));
  const gone = all.length - list.length;
  const upcoming = s.tickets.filter((t) => t.status === 'active' && t.arr > now).sort((a, b) => a.dep - b.dep);
  return `<section class="screen intercity">
    <header class="page-head">
      <h1>Intercity</h1>
      <p class="lede">Book a coach seat out of Lusaka and board with the ticket on your phone.</p>
    </header>
    <form class="search card-lift" id="search">
      <div class="route-pick">
        <div class="from"><span class="tiny">From</span><strong>Lusaka</strong></div>
        <span class="route-ic" aria-hidden="true">${ICONS.arrow}</span>
        <label class="to"><span class="tiny">To</span>
          <select name="to" aria-label="Destination">${DESTINATIONS.map((d) => `<option value="${d.id}" ${d.id === ic.to ? 'selected' : ''}>${esc(d.name)}${d.border ? ` (${esc(d.region)})` : ''}</option>`).join('')}</select>
        </label>
      </div>
      <div class="days" role="radiogroup" aria-label="Travel date">
        ${[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const t = dayStart(i);
          const d = new Date(t);
          return `<label class="day"><input type="radio" name="day" value="${i}" ${i === ic.day ? 'checked' : ''}><span><em>${i === 0 ? 'Today' : i === 1 ? 'Tmrw' : d.toLocaleDateString('en-GB', { weekday: 'short' })}</em><b>${d.getDate()}</b></span></label>`;
        }).join('')}
      </div>
      <div class="pax">
        <span>Passengers</span>
        <div class="stepper">
          <button type="button" data-pax="-1" aria-label="Fewer passengers" ${ic.pax <= 1 ? 'disabled' : ''}>${ICONS.minus}</button>
          <output>${ic.pax}</output>
          <button type="button" data-pax="1" aria-label="More passengers" ${ic.pax >= MAX_PAX ? 'disabled' : ''}>${ICONS.plus}</button>
        </div>
      </div>
    </form>

    ${upcoming.length ? `<a class="ticket-mini" href="#/ticket/${upcoming[0].code}">
      <span class="tm-dest">${esc(upcoming[0].destName)}</span>
      <span class="tm-when">${esc(dayName(upcoming[0].dep))}, ${hhmm(upcoming[0].dep)}</span>
      <span class="tm-seat">${upcoming[0].seats.length > 1 ? 'Seats' : 'Seat'} ${esc(upcoming[0].seats.join(', '))}</span>
      <span class="tm-open">Open ticket</span></a>` : ''}

    <div class="results-head">
      <h2>To ${esc(dest.name)}</h2>
      <span class="muted small">${esc(dayName(dayStart(ic.day)))}, ${list.length} ${list.length === 1 ? 'coach' : 'coaches'} left, about ${duration(dest.hours)} each way</span>
    </div>
    ${!list.length ? `<div class="empty"><p><strong>No more coaches to ${esc(dest.name)} today.</strong> The last one has left.</p><button class="btn primary" type="button" id="next-day">See tomorrow’s coaches</button></div>` : ''}
    ${dest.border ? `<p class="note">Crossing into ${esc(dest.region)}: carry your passport. Border checks add time to the journey.</p>` : ''}
    <ul class="deps">
      ${list.map(({ d, a, open }) => `<li class="dep${open && a.free ? '' : ' closed'}">
        <a ${open && a.free >= ic.pax ? `href="#/intercity/${encodeURIComponent(d.id)}"` : 'aria-disabled="true"'}>
          <div class="dep-times">
            <span class="t">${hhmm(d.dep)}</span>
            <span class="line"><i></i><em>${duration(d.hours)}</em><i></i></span>
            <span class="t arr">${hhmm(d.arr)}${dayKey(d.arr) !== dayKey(d.dep) ? '<sup>+1</sup>' : ''}</span>
          </div>
          <div class="dep-meta">
            <div><strong>${esc(d.operator)}</strong><span class="cls cls-${d.cls}">${esc(d.classLabel)}</span></div>
            <div class="price">${money(d.price)}</div>
          </div>
          ${open ? seatsBar(a) : '<div class="seats full"><span class="seats-text">Boarding closed</span></div>'}
        </a>
      </li>`).join('')}
    </ul>
    ${gone && list.length ? `<p class="muted small center">${gone} earlier ${gone === 1 ? 'coach has' : 'coaches have'} already left today.</p>` : ''}
    <p class="muted small center">Departures from ${esc(TERMINUS)}. Operators, times and prices are demo data.</p>
  </section>`;
}

export function bindSearch(root) {
  const form = $('#search', root);
  $('#next-day', root)?.addEventListener('click', () => store.update((s) => { s.ic.day = Math.min(6, s.ic.day + 1); }));
  form.addEventListener('change', () => {
    const fd = new FormData(form);
    store.update((s) => {
      s.ic.to = fd.get('to');
      s.ic.day = Number(fd.get('day'));
    });
  });
  $$('[data-pax]', root).forEach((b) =>
    b.addEventListener('click', () => {
      store.update((s) => {
        s.ic.pax = Math.min(MAX_PAX, Math.max(1, s.ic.pax + Number(b.dataset.pax)));
      });
    }),
  );
}

// ---------- seat selection and payment ----------
let picked = [];
let pickedFor = '';

export function seatView(s, depId) {
  const d = departureById(depId);
  if (!d) return `<section class="screen"><a class="back" href="#/intercity">${ICONS.back} Intercity</a><p>This departure no longer exists.</p></section>`;
  if (pickedFor !== depId) {
    picked = [];
    pickedFor = depId;
  }
  const now = Date.now();
  const taken = takenSeats(d, store.bookedSeats(s, d.id), now);
  const cls = CLASSES[d.cls];
  const need = s.ic.pax;
  const total = d.price * picked.length;
  let rows = '';
  for (let r = 1; r <= cls.rows; r++) {
    rows += `<div class="seat-row" style="grid-template-columns:repeat(${cls.layout.length},1fr)">${cls.layout
      .map((c) => {
        if (!c) return '<span class="aisle" aria-hidden="true"></span>';
        const id = `${r}${c}`;
        const isTaken = taken.has(id);
        const isMine = picked.includes(id);
        return `<button type="button" class="seat${isTaken ? ' taken' : ''}${isMine ? ' mine' : ''}" data-seat="${id}" ${isTaken ? 'disabled aria-label="Seat ' + id + ', taken"' : `aria-pressed="${isMine}" aria-label="Seat ${id}"`}>${id}</button>`;
      })
      .join('')}</div>`;
  }
  return `<section class="screen seatpick">
    <a class="back" href="#/intercity">${ICONS.back} All coaches to ${esc(d.destName)}</a>
    <div class="trip-head card-night">
      <div class="th-route"><span>Lusaka</span><span class="th-line"></span><span>${esc(d.destName)}</span></div>
      <div class="th-times"><strong>${hhmm(d.dep)}</strong><span>${esc(dayName(d.dep))}, ${duration(d.hours)}</span><strong>${hhmm(d.arr)}</strong></div>
      <div class="th-op">${esc(d.operator)}, ${esc(cls.label.toLowerCase())} coach. ${esc(cls.perks.join(', '))}.</div>
    </div>
    <div class="seat-head">
      <h2>Choose ${need === 1 ? 'your seat' : `${need} seats`}</h2>
      <div class="legend"><span><i class="lg free"></i>Free</span><span><i class="lg mine"></i>Yours</span><span><i class="lg taken"></i>Taken</span></div>
    </div>
    <div class="bus">
      <div class="bus-front"><span>Front</span><span class="wheel" aria-hidden="true"></span></div>
      ${rows}
    </div>
    <div class="paybar">
      <div><span class="muted small">${picked.length ? `${picked.length > 1 ? 'Seats' : 'Seat'} ${esc(picked.join(', '))}` : `Pick ${need === 1 ? 'a seat' : `${need} seats`}`}</span><strong>${money(total || d.price * need)}</strong></div>
      <button class="btn primary" id="continue" ${picked.length === need ? '' : 'disabled'}>Continue</button>
    </div>
  </section>`;
}

export function bindSeat(root, s, depId) {
  const d = departureById(depId);
  if (!d) return;
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-seat]');
    if (!b || b.disabled) return;
    const id = b.dataset.seat;
    const need = store.get().ic.pax;
    if (picked.includes(id)) picked = picked.filter((x) => x !== id);
    else if (picked.length < need) picked = [...picked, id];
    else picked = [...picked.slice(1), id];
    buzz();
    store.save(); // re-render
  });
  $('#continue', root)?.addEventListener('click', () => checkout(d));
}

function checkout(d) {
  const s = store.get();
  const total = d.price * picked.length;
  const canWallet = s.card.balance >= total && s.card.status !== 'lost';
  sheet(
    `<h2>Pay for your ${picked.length === 1 ? 'seat' : 'seats'}</h2>
     <div class="summary">
       <div><span>Coach</span><strong>${esc(d.operator)}</strong></div>
       <div><span>Leaves</span><strong>${esc(dayName(d.dep))}, ${hhmm(d.dep)}</strong></div>
       <div><span>${picked.length === 1 ? 'Seat' : 'Seats'}</span><strong>${esc(picked.join(', '))}</strong></div>
       <div class="sum-total"><span>Total</span><strong>${money(total)}</strong></div>
     </div>
     <label class="field"><span>Passenger name${picked.length > 1 ? ' (lead passenger)' : ''}</span><input name="name" autocomplete="name" required placeholder="Full name as on your ID"></label>
     <label class="field"><span>Phone number</span><input name="phone" inputmode="tel" autocomplete="tel" required placeholder="097 000 0000"></label>
     <fieldset class="paywith"><legend>Pay with</legend>
       <label class="radio-card"><input type="radio" name="method" value="wallet" ${canWallet ? 'checked' : 'disabled'}><span><strong>ZamTap wallet</strong><em>${money(s.card.balance)} available${canWallet ? '' : ', not enough'}</em></span></label>
       <label class="radio-card"><input type="radio" name="method" value="Zamtel Kwacha" ${canWallet ? '' : 'checked'}><span><strong>Zamtel Kwacha</strong><em>Approve on your phone</em></span></label>
       <label class="radio-card"><input type="radio" name="method" value="Airtel Money"><span><strong>Airtel Money</strong><em>Approve on your phone</em></span></label>
       <label class="radio-card"><input type="radio" name="method" value="MTN MoMo"><span><strong>MTN MoMo</strong><em>Approve on your phone</em></span></label>
     </fieldset>
     <p class="muted small">Demo: no real money moves. Free cancellation until 6 hours before departure.</p>
     <div class="actions"><button class="btn ghost" value="cancel">Back</button><button class="btn primary" value="ok">Pay ${money(total)}</button></div>`,
    (fd) => {
      const now = Date.now();
      const latest = store.get();
      const takenNow = takenSeats(d, store.bookedSeats(latest, d.id), now);
      if (picked.some((x) => takenNow.has(x))) {
        toast('One of those seats was just taken. Pick again.');
        picked = [];
        store.save();
        return true;
      }
      const method = fd.get('method');
      const code = ticketCode(d.id, picked, now);
      store.update((x) => {
        if (method === 'wallet') x.card.balance -= total;
        x.tickets.unshift({
          code, depId: d.id, destName: d.destName, operator: d.operator, classLabel: d.classLabel,
          dep: d.dep, arr: d.arr, seats: [...picked], name: String(fd.get('name')).trim(), phone: String(fd.get('phone')).trim(),
          total, paidWith: method === 'wallet' ? 'ZamTap wallet' : method, t: now, status: 'active', border: d.border,
        });
      });
      picked = [];
      pickedFor = '';
      buzz();
      location.hash = `#/ticket/${code}`;
      toast('Seats booked. Your ticket is ready.');
      return true;
    },
  );
}

// ---------- ticket ----------
function qrSvg(text) {
  const q = qrcode(0, 'M');
  q.addData(text);
  q.make();
  const n = q.getModuleCount();
  let path = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) path += `M${c} ${r}h1v1h-1z`;
  return `<svg class="qr" viewBox="-2 -2 ${n + 4} ${n + 4}" role="img" aria-label="Ticket QR code"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${path}" fill="#0C1638"/></svg>`;
}

export function ticketView(s, code) {
  const t = s.tickets.find((x) => x.code === code);
  if (!t) return `<section class="screen"><a class="back" href="#/intercity">${ICONS.back} Intercity</a><p>Ticket not found on this phone.</p></section>`;
  const now = Date.now();
  const cancelled = t.status !== 'active';
  const past = t.arr < now;
  return `<section class="screen ticketpage">
    <a class="back" href="#/intercity">${ICONS.back} Intercity</a>
    <article class="ticket${cancelled ? ' void' : ''}">
      <div class="tk-top">
        <div class="tk-brand">${ICONS.tap}<span>ZamTap ticket</span></div>
        <div class="tk-route"><div><span>From</span><strong>Lusaka</strong></div><span class="tk-arrow" aria-hidden="true">${ICONS.coach}</span><div class="r"><span>To</span><strong>${esc(t.destName)}</strong></div></div>
        <div class="tk-grid">
          <div><span>Departs</span><strong>${hhmm(t.dep)}</strong><em>${esc(dayName(t.dep))}</em></div>
          <div><span>${t.seats.length > 1 ? 'Seats' : 'Seat'}</span><strong>${esc(t.seats.join(', '))}</strong><em>${esc(t.classLabel)}</em></div>
          <div><span>Arrives</span><strong>${hhmm(t.arr)}</strong><em>${esc(dayName(t.arr))}</em></div>
        </div>
      </div>
      <div class="tk-tear" aria-hidden="true"></div>
      <div class="tk-bottom">
        ${cancelled ? '<div class="void-stamp">Cancelled</div>' : qrSvg(`ZAMTAP|${t.code}|${t.depId}|${t.seats.join(',')}`)}
        <div class="tk-code">${esc(t.code)}</div>
        <dl class="tk-info">
          <div><dt>Passenger</dt><dd>${esc(t.name)}</dd></div>
          <div><dt>Coach</dt><dd>${esc(t.operator)}</dd></div>
          <div><dt>Board at</dt><dd>${esc(TERMINUS)}</dd></div>
          <div><dt>Paid</dt><dd>${money(t.total)}, ${esc(t.paidWith)}</dd></div>
          <div><dt>Booked</dt><dd>${ts(t.t)}</dd></div>
        </dl>
      </div>
    </article>
    ${cancelled ? `<p class="note">Cancelled ${ts(t.cancelledAt)}. ${money(t.refunded)} refunded to your ZamTap wallet.</p>` : ''}
    ${!cancelled && !past ? `<p class="muted small center">Show this QR code to the conductor when you board. Be at the terminus 30 minutes before departure.${t.border ? ' Carry your passport.' : ''}</p>
      <button class="btn ghost wide" id="cancel">Cancel booking</button>` : ''}
  </section>`;
}

export function bindTicket(root, s, code) {
  $('#cancel', root)?.addEventListener('click', () => {
    const t = store.get().tickets.find((x) => x.code === code);
    const refund = cancellationRefund(t, Date.now());
    sheet(
      `<h2>Cancel this booking?</h2>
       <p>${refund === t.total ? `You get the full ${money(refund)} back` : `You get ${money(refund)} back (75%, because departure is less than 6 hours away)`}, refunded to your ZamTap wallet. Your ${t.seats.length > 1 ? 'seats are' : 'seat is'} released for other passengers.</p>
       <div class="actions"><button class="btn ghost" value="cancel">Keep booking</button><button class="btn danger" value="ok">Cancel booking</button></div>`,
      () => {
        store.update((x) => {
          const tk = x.tickets.find((y) => y.code === code);
          tk.status = 'cancelled';
          tk.cancelledAt = Date.now();
          tk.refunded = refund;
          x.card.balance += refund;
        });
        toast(`Booking cancelled. ${money(refund)} refunded.`);
      },
    );
  });
}

// For the home page board.
export function nextDepartures(s, n = 5) {
  const now = Date.now();
  const today = dayKey(now);
  const tomorrow = dayKey(now + DAY);
  const all = DESTINATIONS.flatMap((dst) => [...departures(dst.id, today), ...departures(dst.id, tomorrow)])
    .filter((d) => canBook(d, now))
    .sort((a, b) => a.dep - b.dep);
  // One row per destination, soonest first.
  const seen = new Set();
  const out = [];
  for (const d of all) {
    if (seen.has(d.destId)) continue;
    seen.add(d.destId);
    out.push({ d, a: availability(d, store.bookedSeats(s, d.id), now) });
    if (out.length === n) break;
  }
  return out;
}
