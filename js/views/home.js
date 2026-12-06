import * as store from '../store.js';
import { esc, money, hhmm, dayName, ICONS, ART, greeting } from '../ui.js';
import { nextDepartures } from './intercity.js';
import { routeById } from '../sim.js';
import { passActive } from '../fare.js';

const POPULAR = ['kitwe', 'livingstone', 'solwezi', 'chipata', 'johannesburg'];
const NAMES = { kitwe: 'Kitwe', livingstone: 'Livingstone', solwezi: 'Solwezi', chipata: 'Chipata', johannesburg: 'Johannesburg' };

export function homeView(s) {
  const now = Date.now();
  const next = s.tickets.filter((t) => t.status === 'active' && t.arr > now).sort((a, b) => a.dep - b.dep)[0];
  const board = nextDepartures(s, 5);
  const open = s.openTrip;
  const pass = passActive(s.pass, now) ? s.pass : null;
  return `<section class="screen home">
    <header class="hello">
      <p class="hi">${greeting()}</p>
      <h1>Where are you going?</h1>
    </header>

    <div class="modes">
      <a class="mode mode-city" href="#/city">
        <span class="mode-art">${ART.minibus}</span>
        <span class="mode-text">
          <strong>City rides</strong>
          <span>Tap your card on Lusaka minibuses. Pay for the distance you ride.</span>
        </span>
      </a>
      <a class="mode mode-ic" href="#/intercity">
        <span class="mode-art">${ART.coach}</span>
        <span class="mode-text">
          <strong>Intercity</strong>
          <span>Book a coach seat to the Copperbelt, Livingstone, Johannesburg and more.</span>
        </span>
      </a>
    </div>

    ${open ? `<a class="strip-alert" href="#/city"><span class="pulse" aria-hidden="true"></span><span>You are on <strong>${esc(open.bus)}</strong>, ${esc(routeById(open.routeId).name)}. Tap out when you get off.</span></a>` : ''}

    ${next ? `<a class="ticket-mini" href="#/ticket/${next.code}">
      <span class="tm-dest">${esc(next.destName)}</span>
      <span class="tm-when">${esc(dayName(next.dep))}, ${hhmm(next.dep)}</span>
      <span class="tm-seat">${next.seats.length > 1 ? 'Seats' : 'Seat'} ${esc(next.seats.join(', '))}</span>
      <span class="tm-open">Open ticket</span></a>` : ''}

    <section class="board" aria-labelledby="board-h">
      <div class="board-head">
        <h2 id="board-h">Next coaches from Lusaka</h2>
        <a href="#/intercity">See all</a>
      </div>
      <ol class="board-rows">
        ${board.map(({ d, a }) => `<li><a href="#/intercity/${encodeURIComponent(d.id)}" data-dest="${d.destId}" data-day="${dayName(d.dep) === 'Today' ? 0 : 1}">
          <span class="b-time">${hhmm(d.dep)}</span>
          <span class="b-dest">${esc(d.destName)}<em>${esc(d.operator)}${dayName(d.dep) !== 'Today' ? `, ${esc(dayName(d.dep).toLowerCase())}` : ''}</em></span>
          <span class="b-seats${a.free <= 6 ? ' low' : ''}">${a.free === 0 ? 'Full' : `${a.free} seats`}</span>
        </a></li>`).join('')}
      </ol>
    </section>

    <section class="quick">
      <h2>Popular trips</h2>
      <div class="chips">${POPULAR.map((id) => `<button class="chip" data-go="${id}">${ICONS.pin}${NAMES[id]}</button>`).join('')}</div>
    </section>

    <a class="wallet-row" href="#/wallet">
      <span class="wr-ic">${ICONS.wallet}</span>
      <span><strong>${money(s.card.balance)}</strong><em>${pass ? `${esc(s.tariff.passes[pass.kind].label)} active` : 'Wallet balance'}</em></span>
      <span class="wr-go">Top up</span>
    </a>

    <a class="owner-link" href="#/owner">${ICONS.owner}<span>Bus owner? Open your dashboard</span></a>
  </section>`;
}

export function bindHome(root) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    store.update((s) => {
      s.ic.to = b.dataset.go;
      s.ic.day = 0;
    });
    location.hash = '#/intercity';
  });
  // The board links pick the destination too, so "back" lands on the right list.
  root.querySelectorAll('[data-dest]').forEach((a) =>
    a.addEventListener('click', () => {
      const s = store.get();
      s.ic.to = a.dataset.dest;
      s.ic.day = Number(a.dataset.day);
      store.persist();
    }),
  );
}
