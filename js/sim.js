// Demo routes and a GPS track simulator, used by the Ride screen to show the
// fare engine at work. Route shapes are illustrative, not surveyed maps.

import { haversineKm, createOdometer } from './gps.js';

const ORIGIN = { lat: -15.4167, lng: 28.2833 }; // Lusaka town centre (approx.)
const KM_LAT = 1 / 110.574;
const KM_LNG = 1 / (111.32 * Math.cos((ORIGIN.lat * Math.PI) / 180));

function pointAt(xKm, yKm) {
  return { lat: ORIGIN.lat + yKm * KM_LAT, lng: ORIGIN.lng + xKm * KM_LNG };
}

// Each route: legs as [bearingDeg, km, stopName].
const ROUTE_DEFS = [
  { id: 'matero', name: 'Town – Matero', legs: [[300, 2.2, 'Lumumba Road'], [330, 2.6, 'Mandevu'], [290, 2.4, 'Matero']] },
  { id: 'chilenje', name: 'Town – Chilenje', legs: [[160, 2.0, 'Kamwala'], [130, 2.8, 'Libala'], [150, 2.5, 'Chilenje']] },
  { id: 'kalingalinga', name: 'Town – Kalingalinga', legs: [[100, 2.4, 'Longacres'], [80, 2.1, 'Kabulonga Road'], [95, 1.9, 'Kalingalinga']] },
  { id: 'chelstone', name: 'Town – Chelstone', legs: [[60, 3.0, 'Manda Hill'], [75, 3.5, 'Arcades'], [55, 5.2, 'Chelstone']] },
];

function buildRoute(def) {
  let x = 0;
  let y = 0;
  const pts = [{ ...pointAt(0, 0), km: 0 }];
  const stops = [{ name: 'Town', idx: 0, km: 0 }];
  let km = 0;
  for (const [bearing, len, stop] of def.legs) {
    const steps = Math.max(4, Math.round(len / 0.1));
    const rad = (bearing * Math.PI) / 180;
    for (let s = 1; s <= steps; s++) {
      const wobble = Math.sin((s / steps) * Math.PI * 2) * 0.12; // roads bend
      const r = rad + wobble * 0.6;
      x += Math.sin(r) * (len / steps);
      y += Math.cos(r) * (len / steps);
      const p = pointAt(x, y);
      km += haversineKm(pts[pts.length - 1], p);
      pts.push({ ...p, km });
    }
    stops.push({ name: stop, idx: pts.length - 1, km });
  }
  return { id: def.id, name: def.name, points: pts, stops, km };
}

export const ROUTES = ROUTE_DEFS.map(buildRoute);

export function routeById(id) {
  return ROUTES.find((r) => r.id === id) || ROUTES[0];
}

// Deterministic pseudo-random noise so the demo is repeatable.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Simulate a ride from stop a to stop b and run the odometer on it.
// opts.detourKm: extra km driven on a side road mid-trip.
// opts.gpsGap: lose GPS for the middle stretch of the trip.
// opts.noFixAtExit: no GPS fix at the alighting stop.
export function simulateRide(route, a, b, opts = {}) {
  const { detourKm = 0, gpsGap = false, noFixAtExit = false, speedKmh = 24 } = opts;
  const rand = rng(route.km * 1000 + a * 31 + b * 7 + detourKm * 13);
  const from = route.stops[a].idx;
  const to = route.stops[b].idx;
  const path = route.points.slice(from, to + 1).map((p) => ({ lat: p.lat, lng: p.lng }));

  // Insert an out-and-back detour at the middle of the path.
  if (detourKm > 0 && path.length > 2) {
    const mid = Math.floor(path.length / 2);
    const base = path[mid];
    const out = [];
    const half = detourKm / 2;
    const n = Math.max(3, Math.round(half / 0.1));
    for (let i = 1; i <= n; i++) {
      out.push({ lat: base.lat + (half * i) / n * KM_LAT * 0.6, lng: base.lng - (half * i) / n * KM_LNG * 0.8 });
    }
    const back = out.slice(0, -1).reverse();
    path.splice(mid + 1, 0, ...out, ...back, { ...base });
  }

  // Turn the path into timed fixes with a little GPS noise.
  const fixes = [];
  let t = 0;
  for (let i = 0; i < path.length; i++) {
    if (i > 0) t += (haversineKm(path[i - 1], path[i]) / speedKmh) * 3600 * 1000;
    const noise = () => (rand() - 0.5) * 0.000025; // about ±1.4 m
    fixes.push({ t, lat: path[i].lat + noise(), lng: path[i].lng + noise(), hdop: 1.1, sats: 9 });
  }
  // A few dwell fixes at the boarding stop (standing jitter must not count).
  for (let k = 1; k <= 3; k++) {
    fixes.unshift({ ...fixes[0], t: -k * 5000, lat: fixes[0].lat + (rand() - 0.5) * 0.00003 });
  }
  fixes.sort((p, q) => p.t - q.t);
  // One bad jump (a reflection off a building) that the filter must reject.
  const j = Math.floor(fixes.length / 3);
  fixes.splice(j + 1, 0, { ...fixes[j], t: fixes[j].t + 500, lat: fixes[j].lat + 0.01 });

  let usable = fixes;
  if (gpsGap) {
    const lo = Math.floor(fixes.length * 0.35);
    const hi = Math.floor(fixes.length * 0.7);
    usable = fixes.filter((_, i) => i < lo || i > hi);
  }
  if (noFixAtExit) {
    const cut = Math.floor(usable.length * 0.75);
    usable = usable.slice(0, cut);
  }

  const odo = createOdometer();
  for (const f of usable) odo.push(f);

  const boardFix = fixes[0];
  const exitFix = noFixAtExit ? null : usable[usable.length - 1];
  const elapsedMin = (fixes[fixes.length - 1].t - fixes[0].t) / 60000;
  const trueKm = path.reduce((s, p, i) => (i ? s + haversineKm(path[i - 1], p) : 0), 0);

  return {
    drivenKm: odo.km,
    straightKm: exitFix ? haversineKm(boardFix, exitFix) : null,
    gpsOk: !noFixAtExit,
    elapsedMin,
    trueKm,
    stats: odo.stats(),
    routeKm: route.km,
  };
}
