import * as store from './store.js';
import { $, ICONS } from './ui.js';
import { homeView, bindHome } from './views/home.js';
import { cityView, bindCity } from './views/city.js';
import { walletView, bindWallet, passesView, bindPasses } from './views/wallet.js';
import { ownerView, bindOwner } from './views/owner.js';
import { searchView, bindSearch, seatView, bindSeat, ticketView, bindTicket } from './views/intercity.js';

const view = $('#view');

const TABS = [
  { id: 'home', href: '#/', label: 'Home', icon: ICONS.home },
  { id: 'city', href: '#/city', label: 'City', icon: ICONS.city },
  { id: 'intercity', href: '#/intercity', label: 'Intercity', icon: ICONS.coach },
  { id: 'wallet', href: '#/wallet', label: 'Wallet', icon: ICONS.wallet },
];

// path -> [tab, render, bind]
function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  const [a, b] = parts;
  switch (a) {
    case 'city': return { tab: 'city', render: cityView, bind: bindCity };
    case 'intercity':
      return b
        ? { tab: 'intercity', render: (s) => seatView(s, b), bind: (r, s) => bindSeat(r, s, b), sub: true }
        : { tab: 'intercity', render: searchView, bind: bindSearch };
    case 'ticket': return { tab: 'intercity', render: (s) => ticketView(s, b), bind: (r, s) => bindTicket(r, s, b), sub: true };
    case 'wallet': return { tab: 'wallet', render: walletView, bind: bindWallet };
    case 'passes': return { tab: 'wallet', render: passesView, bind: bindPasses, sub: true };
    case 'owner': return { tab: 'home', render: ownerView, bind: bindOwner, sub: true };
    default: return { tab: 'home', render: homeView, bind: bindHome };
  }
}

function renderNav(tab) {
  $('#nav').innerHTML = TABS.map(
    (t) => `<a href="${t.href}" class="tab${t.id === tab ? ' on' : ''}" ${t.id === tab ? 'aria-current="page"' : ''}>${t.icon}<span>${t.label}</span></a>`,
  ).join('');
}

let lastKey = '';
function render() {
  const s = store.get();
  const r = route();
  renderNav(r.tab);
  document.body.dataset.tab = r.tab;
  view.innerHTML = r.render(s);
  r.bind?.(view.firstElementChild, s);
  // Scroll to the top only when the page itself changes, not on every update.
  if (location.hash !== lastKey) {
    lastKey = location.hash;
    window.scrollTo(0, 0);
  }
  const bal = $('#top-balance');
  if (bal) bal.textContent = `K${Number(s.card.balance).toLocaleString('en-ZM', { maximumFractionDigits: 2 })}`;
}

// Opening animation: size the name so it slides out exactly, then remove the
// splash when it ends, or at once if tapped.
const splash = $('#splash');
if (splash) {
  const word = $('.sp-word', splash);
  splash.style.setProperty('--ww', `${Math.ceil(word.getBoundingClientRect().width)}px`);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const done = () => splash.remove();
  splash.addEventListener('click', () => {
    splash.classList.add('skip');
    setTimeout(done, 240);
  });
  setTimeout(done, reduce ? 300 : 4050);
}

store.onChange(render);
window.addEventListener('hashchange', render);

// Install button (Android Chrome and desktop).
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

store.load();
render();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
