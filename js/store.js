// Demo data store. Everything lives on this phone (localStorage) until the
// app is connected to the ZamTap server; then this module is the only one
// that changes.

import { DEFAULT_TARIFF, bandFor } from './fare.js';
import { ROUTES } from './sim.js';

const KEY = 'zamtap.v1';
const HOUR = 3600000;

export const BUSES = [
  { plate: 'BAX 4421', routeId: 'matero', conductor: 'Conductor A' },
  { plate: 'BAH 2231', routeId: 'chilenje', conductor: 'Conductor B' },
  { plate: 'BCD 7810', routeId: 'chelstone', conductor: 'Conductor C' },
  { plate: 'BAJ 1196', routeId: 'kalingalinga', conductor: 'Conductor D' },
];

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function startOfDay(t) {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function seed(now) {
  const rand = seededRandom(20261207);
  const day = startOfDay(now);
  const ledger = [];
  for (let i = 0; i < 90; i++) {
    const bus = BUSES[i % BUSES.length];
    const route = ROUTES.find((r) => r.id === bus.routeId);
    const t = day + 5.5 * HOUR + rand() * Math.max(1, now - day - 5.5 * HOUR);
    if (t > now) continue;
    const km = 0.8 + rand() * (route.km - 0.8);
    const fareValue = bandFor(km, DEFAULT_TARIFF).fare;
    const pass = rand() < 0.15;
    const estimated = !pass && rand() < 0.04;
    ledger.push({
      t,
      bus: bus.plate,
      km: Math.round(km * 10) / 10,
      fareValue,
      fare: pass ? 0 : fareValue,
      method: estimated ? 'estimated' : 'gps',
      note: pass ? 'pass' : '',
    });
  }
  ledger.sort((a, b) => a.t - b.t);

  const trips = [];
  const y = day - 24 * HOUR;
  trips.push(mkTrip('matero', 0, 3, y + 7.2 * HOUR, 7.21, 7.0, 8, 8, 'BAX 4421'));
  trips.push(mkTrip('matero', 3, 1, y + 17.6 * HOUR, 5.1, 4.9, 8, 8, 'BAX 4421'));
  trips.push(mkTrip('chilenje', 0, 1, day + 6.9 * HOUR, 2.0, 1.9, 5, 5, 'BAH 2231'));

  return {
    v: 2,
    tickets: [],
    ic: { to: 'kitwe', day: 0, pax: 1 },
    tariff: structuredClone(DEFAULT_TARIFF),
    card: { no: 'ZT 4821 0093', name: 'Demo passenger', balance: 120, status: 'active' },
    pass: null,
    openTrip: null,
    lastResult: null,
    trips: trips.reverse(),
    topups: [{ t: y + 6.5 * HOUR, amount: 100, provider: 'Zamtel Kwacha' }],
    owner: {
      ledger,
      alerts: [
        { t: day + 10.5 * HOUR, kind: 'Missing fares', bus: 'BAH 2231', text: 'Fare records 1182 to 1185 are missing between 10:14 and 10:31. About K24 unaccounted.' },
        { t: day + 12.1 * HOUR, kind: 'Copied card', bus: 'BCD 7810', text: 'Card ZT •••• 7712 was tapped on two buses 3 minutes apart. The card is blocked on all buses.' },
      ],
    },
  };
}

function mkTrip(routeId, a, b, tIn, drivenKm, straightKm, fare, fareValue, bus) {
  const r = ROUTES.find((x) => x.id === routeId);
  return {
    id: `${tIn}`,
    routeId,
    routeName: r.name,
    fromName: r.stops[a].name,
    toName: r.stops[b].name,
    tIn,
    tOut: tIn + (drivenKm / 22) * HOUR,
    km: drivenKm,
    drivenKm,
    straightKm,
    method: 'gps',
    fare,
    fareValue,
    held: bandFor(r.km).fare,
    refund: bandFor(r.km).fare - fare,
    note: '',
    bus,
  };
}

let state = null;
const listeners = new Set();

export function load(now = Date.now()) {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = JSON.parse(raw);
  } catch {
    state = null;
  }
  if (state && state.v === 1) {
    state.v = 2;
    state.tickets = [];
    state.ic = { to: 'kitwe', day: 0, pax: 1 };
  }
  if (!state || state.v !== 2) state = seed(now);
  return state;
}

export function get() {
  return state || load();
}

// Write to the phone without redrawing the screen.
export function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: keep working in memory */
  }
}

export function save() {
  persist();
  listeners.forEach((fn) => fn(state));
}

export function update(fn) {
  fn(get());
  save();
}

export function reset(now = Date.now()) {
  state = seed(now);
  save();
}

export function onChange(fn) {
  listeners.add(fn);
}

export function spentToday(s, now = Date.now()) {
  const d = startOfDay(now);
  return s.trips.filter((t) => t.tOut >= d).reduce((sum, t) => sum + (t.fare || 0), 0);
}

export function bookedSeats(s, depId) {
  return s.tickets.filter((t) => t.depId === depId && t.status === 'active').flatMap((t) => t.seats);
}

export function todaysLedger(s, now = Date.now()) {
  const d = startOfDay(now);
  return s.owner.ledger.filter((e) => e.t >= d);
}
