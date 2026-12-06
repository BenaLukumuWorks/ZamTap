import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createOdometer, haversineKm } from '../js/gps.js';
import { ROUTES, simulateRide } from '../js/sim.js';

test('haversine is about 1.11 km per 0.01 degree of latitude', () => {
  const d = haversineKm({ lat: -15.4, lng: 28.3 }, { lat: -15.41, lng: 28.3 });
  assert.ok(Math.abs(d - 1.112) < 0.01);
});

test('standing still with GPS jitter adds no distance', () => {
  const odo = createOdometer();
  for (let i = 0; i < 60; i++) odo.push({ t: i * 5000, lat: -15.4 + (i % 2) * 0.00002, lng: 28.3, hdop: 1, sats: 8 });
  assert.equal(odo.km, 0);
});

test('a jump from a bad fix is rejected', () => {
  const odo = createOdometer();
  odo.push({ t: 0, lat: -15.4, lng: 28.3 });
  odo.push({ t: 1000, lat: -15.5, lng: 28.3 }); // 11 km in 1 s
  odo.push({ t: 10000, lat: -15.4006, lng: 28.3 });
  assert.ok(odo.km < 0.1);
  assert.equal(odo.stats().rejected, 1);
});

test('poor fixes are ignored', () => {
  const odo = createOdometer();
  odo.push({ t: 0, lat: -15.4, lng: 28.3, hdop: 1 });
  odo.push({ t: 5000, lat: -15.402, lng: 28.3, hdop: 9 });
  assert.equal(odo.km, 0);
});

test('the odometer tracks the true driven distance', () => {
  for (const route of ROUTES) {
    const r = simulateRide(route, 0, route.stops.length - 1);
    assert.ok(Math.abs(r.drivenKm - r.trueKm) / r.trueKm < 0.03, `${route.name}: ${r.drivenKm} vs ${r.trueKm}`);
  }
});

test('a detour is counted as driven, so the fare does not disconnect', () => {
  const route = ROUTES[0];
  const plain = simulateRide(route, 0, 2);
  const detour = simulateRide(route, 0, 2, { detourKm: 2 });
  assert.ok(detour.drivenKm - plain.drivenKm > 1.8);
  assert.ok(Math.abs(detour.straightKm - plain.straightKm) < 0.05);
});

test('a GPS gap is bridged and never over-counts', () => {
  const route = ROUTES[1];
  const r = simulateRide(route, 0, 3, { gpsGap: true });
  assert.ok(r.stats.gaps >= 1);
  assert.ok(r.drivenKm <= r.trueKm + 0.05);
  assert.ok(r.drivenKm > r.trueKm * 0.85);
});
