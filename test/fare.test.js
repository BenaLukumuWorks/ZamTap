import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_TARIFF as T, bandFor, tapIn, tapOut, chargeableKm, reconcile, closeUnfinished, passSaving } from '../js/fare.js';

const now = Date.parse('2026-12-07T07:30:00+02:00');

test('bands pick the right fare', () => {
  assert.equal(bandFor(0.5, T).fare, 5);
  assert.equal(bandFor(3, T).fare, 5);
  assert.equal(bandFor(3.01, T).fare, 8);
  assert.equal(bandFor(19.9, T).fare, 12);
  assert.equal(bandFor(40, T).fare, 15);
});

test('tap in holds the full-route fare', () => {
  const r = tapIn({ balance: 50, routeKm: 11, now, tariff: T });
  assert.equal(r.ok, true);
  assert.equal(r.hold, 10);
});

test('tap in refuses a card that cannot cover the hold', () => {
  const r = tapIn({ balance: 6, routeKm: 11, now, tariff: T });
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'low-balance');
});

test('short ride refunds the difference', () => {
  const r = tapOut({ held: 10, routeKm: 11, drivenKm: 2.4, straightKm: 2.2, now, tariff: T });
  assert.equal(r.fare, 5);
  assert.equal(r.refund, 5);
  assert.equal(r.method, 'gps');
});

test('a detour does not raise the fare beyond the detour cap', () => {
  // Bus drove 6.5 km to cover a 2.5 km straight-line trip.
  const c = chargeableKm(6.5, 2.5, T);
  assert.equal(c.detourCapped, true);
  assert.ok(Math.abs(c.km - 3.5) < 1e-9);
  const r = tapOut({ held: 10, routeKm: 11, drivenKm: 6.5, straightKm: 2.5, now, tariff: T });
  assert.equal(r.fare, 8); // charged as 3.5 km, not 6.5 km
  assert.equal(r.detourCapped, true);
});

test('a big detour on a short trip is still charged as a short trip', () => {
  const r = tapOut({ held: 10, routeKm: 11, drivenKm: 9, straightKm: 1.8, now, tariff: T });
  assert.equal(r.fare, 5); // 1.8 x 1.4 = 2.52 km -> first band
});

test('no GPS at tap-out falls back to a time estimate and is marked', () => {
  const r = tapOut({ held: 10, routeKm: 11, drivenKm: 0, gpsOk: false, elapsedMin: 12, now, tariff: T });
  assert.equal(r.method, 'estimated');
  assert.equal(r.km, 3.6); // 12 min at 18 km/h
  assert.equal(r.fare, 8);
});

test('reconciliation only ever refunds', () => {
  assert.deepEqual(reconcile({ charged: 8, drivenKm: 2.1, straightKm: 2, tariff: T }), { trueFare: 5, refund: 3 });
  assert.equal(reconcile({ charged: 5, drivenKm: 9, straightKm: 8, tariff: T }).refund, 0);
});

test('forgetting to tap out keeps the hold as the fare', () => {
  const r = closeUnfinished({ held: 10, routeKm: 11, tariff: T });
  assert.equal(r.fare, 10);
  assert.equal(r.refund, 0);
});

test('daily cap stops charging once reached', () => {
  const inn = tapIn({ balance: 100, routeKm: 11, spentToday: 36, now, tariff: T });
  assert.equal(inn.hold, 4);
  assert.equal(inn.reason, 'daily-cap');
  const out = tapOut({ held: 4, routeKm: 11, drivenKm: 10, straightKm: 9, spentToday: 36, now, tariff: T });
  assert.equal(out.fare, 4);
  assert.equal(out.fareValue, 10); // owner still credited the full value
  const capped = tapIn({ balance: 0, routeKm: 11, spentToday: 40, now, tariff: T });
  assert.equal(capped.ok, true);
  assert.equal(capped.hold, 0);
});

test('an active pass rides free but records fare value', () => {
  const pass = { kind: 'week', from: now - 1000, until: now + 86400000 };
  const inn = tapIn({ balance: 0, routeKm: 11, pass, now, tariff: T });
  assert.equal(inn.ok, true);
  assert.equal(inn.hold, 0);
  const out = tapOut({ held: 0, routeKm: 11, drivenKm: 5, straightKm: 4.8, pass, now, tariff: T });
  assert.equal(out.fare, 0);
  assert.equal(out.fareValue, 8);
});

test('passes are cheaper than paying the cap every day', () => {
  assert.ok(passSaving('week', T).saving > 0);
  assert.ok(passSaving('day', T).saving > 0);
});
