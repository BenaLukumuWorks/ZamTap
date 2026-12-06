// Intercity coaches: timetable, seat maps and booking rules.
// Operators, times and prices here are demo data, not real companies.

export const TERMINUS = 'Lusaka Intercity Bus Terminus';

export const DESTINATIONS = [
  { id: 'kabwe', name: 'Kabwe', region: 'Central', hours: 2, price: 120 },
  { id: 'ndola', name: 'Ndola', region: 'Copperbelt', hours: 4.5, price: 220 },
  { id: 'kitwe', name: 'Kitwe', region: 'Copperbelt', hours: 5, price: 250 },
  { id: 'solwezi', name: 'Solwezi', region: 'North-Western', hours: 8.5, price: 380 },
  { id: 'livingstone', name: 'Livingstone', region: 'Southern', hours: 6.5, price: 300 },
  { id: 'mongu', name: 'Mongu', region: 'Western', hours: 7.5, price: 330 },
  { id: 'chipata', name: 'Chipata', region: 'Eastern', hours: 7, price: 320 },
  { id: 'kasama', name: 'Kasama', region: 'Northern', hours: 11, price: 420 },
  { id: 'lilongwe', name: 'Lilongwe', region: 'Malawi', hours: 12, price: 600, border: true },
  { id: 'harare', name: 'Harare', region: 'Zimbabwe', hours: 9, price: 650, border: true },
  { id: 'johannesburg', name: 'Johannesburg', region: 'South Africa', hours: 22, price: 1300, border: true },
];

export const OPERATORS = {
  copperline: { name: 'Copperline Express', serves: ['kabwe', 'ndola', 'kitwe', 'solwezi'] },
  kafue: { name: 'Kafue Liner', serves: ['kabwe', 'ndola', 'kitwe', 'livingstone', 'mongu'] },
  zambezi: { name: 'Zambezi Star', serves: ['livingstone', 'mongu', 'harare'] },
  luangwa: { name: 'Luangwa Comet', serves: ['chipata', 'lilongwe', 'kasama'] },
  northern: { name: 'Northern Arrow', serves: ['kasama', 'solwezi', 'kitwe'] },
  limpopo: { name: 'Limpopo Crossborder', serves: ['johannesburg', 'harare'] },
};

export const CLASSES = {
  standard: { label: 'Standard', layout: ['A', 'B', null, 'C', 'D'], rows: 15, factor: 1, perks: ['Air conditioning'] },
  luxury: { label: 'Luxury', layout: ['A', null, 'B', 'C'], rows: 14, factor: 1.35, perks: ['Air conditioning', 'Reclining seats', 'Charging points', 'Wi-Fi'] },
};

const TIMES = ['05:30', '06:00', '07:00', '08:30', '10:00', '13:00', '15:30', '19:00', '21:00'];

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function dayKey(t) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function atTime(day, hhmm) {
  const [y, m, d] = day.split('-').map(Number);
  const [hh, mm] = hhmm.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm).getTime();
}

export function destination(id) {
  return DESTINATIONS.find((d) => d.id === id);
}

// All departures from Lusaka to one destination on one day.
export function departures(destId, day) {
  const dest = destination(destId);
  if (!dest) return [];
  const ops = Object.entries(OPERATORS).filter(([, o]) => o.serves.includes(destId));
  const r = rng(hash(`${destId}|${day}`));
  const list = [];
  // Long trips leave early morning or evening; short ones all day.
  const slots = dest.hours >= 10 ? ['05:30', '06:00', '19:00', '21:00'] : TIMES;
  for (const [opId, op] of ops) {
    const n = 1 + Math.floor(r() * 2) + (dest.hours < 6 ? 1 : 0);
    const picks = new Set();
    while (picks.size < Math.min(n, slots.length)) picks.add(slots[Math.floor(r() * slots.length)]);
    for (const time of picks) {
      const cls = r() < 0.4 ? 'luxury' : 'standard';
      const dep = atTime(day, time);
      list.push({
        id: `${destId}.${opId}.${day}.${time.replace(':', '')}.${cls}`,
        destId,
        destName: dest.name,
        operatorId: opId,
        operator: op.name,
        cls,
        classLabel: CLASSES[cls].label,
        dep,
        arr: dep + dest.hours * 3600000,
        hours: dest.hours,
        price: Math.round((dest.price * CLASSES[cls].factor) / 5) * 5,
        border: !!dest.border,
      });
    }
  }
  return list.sort((a, b) => a.dep - b.dep);
}

export function departureById(id) {
  const [destId, , day] = String(id).split('.');
  return departures(destId, day).find((d) => d.id === id) || null;
}

export function seatIds(cls) {
  const c = CLASSES[cls];
  const ids = [];
  for (let row = 1; row <= c.rows; row++) for (const col of c.layout) if (col) ids.push(`${row}${col}`);
  return ids;
}

// Seats already sold by others (demo), plus seats in this phone's tickets.
export function takenSeats(dep, booked = [], now = Date.now()) {
  const all = seatIds(dep.cls);
  const r = rng(hash(dep.id));
  const hoursAway = (dep.dep - now) / 3600000;
  // Fuller as departure nears; evening and long routes fill up more.
  let fill = 0.25 + r() * 0.35 + (hoursAway < 24 ? 0.2 : 0) + (hoursAway < 3 ? 0.15 : 0);
  fill = Math.min(0.97, fill);
  const taken = new Set(all.filter(() => r() < fill));
  booked.forEach((s) => taken.add(s));
  return taken;
}

export function availability(dep, booked = [], now = Date.now()) {
  const total = seatIds(dep.cls).length;
  const taken = takenSeats(dep, booked, now).size;
  return { total, free: total - taken, taken };
}

export function canBook(dep, now = Date.now()) {
  return dep.dep - now > 15 * 60000; // booking closes 15 minutes before departure
}

export function ticketCode(depId, seats, t) {
  const h = hash(`${depId}|${seats.join(',')}|${t}`).toString(36).toUpperCase().padStart(7, '0');
  return `ZT-${h.slice(0, 3)}-${h.slice(3, 7)}`;
}

// Free cancellation up to 6 hours before departure, then 25% is kept.
export function cancellationRefund(ticket, now = Date.now()) {
  if (now >= ticket.dep) return 0;
  const hours = (ticket.dep - now) / 3600000;
  return hours >= 6 ? ticket.total : Math.round(ticket.total * 0.75);
}
