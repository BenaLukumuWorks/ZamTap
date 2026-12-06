import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DESTINATIONS, departures, departureById, seatIds, takenSeats, availability, canBook, ticketCode, cancellationRefund, dayKey } from '../js/intercity.js';

const day = '2026-12-08';

test('every destination has departures every day', () => {
  for (const d of DESTINATIONS) assert.ok(departures(d.id, day).length > 0, d.name);
});

test('the timetable is the same each time it is built', () => {
  assert.deepEqual(departures('kitwe', day), departures('kitwe', day));
});

test('a departure can be found again by its id', () => {
  const dep = departures('livingstone', day)[0];
  assert.deepEqual(departureById(dep.id), dep);
});

test('seat maps have the right size', () => {
  assert.equal(seatIds('standard').length, 60);
  assert.equal(seatIds('luxury').length, 42);
});

test('seats booked on this phone show as taken', () => {
  const dep = departures('solwezi', day)[0];
  const free = seatIds(dep.cls).filter((s) => !takenSeats(dep, [], dep.dep - 5 * 86400000).has(s));
  const mine = free.slice(0, 2);
  const taken = takenSeats(dep, mine, dep.dep - 5 * 86400000);
  mine.forEach((s) => assert.ok(taken.has(s)));
  const a = availability(dep, mine, dep.dep - 5 * 86400000);
  assert.equal(a.free + a.taken, a.total);
});

test('booking closes 15 minutes before departure', () => {
  const dep = departures('kabwe', day)[0];
  assert.equal(canBook(dep, dep.dep - 20 * 60000), true);
  assert.equal(canBook(dep, dep.dep - 10 * 60000), false);
});

test('ticket codes look right and differ', () => {
  const a = ticketCode('x', ['1A'], 1);
  const b = ticketCode('x', ['1B'], 1);
  assert.match(a, /^ZT-[0-9A-Z]{3}-[0-9A-Z]{4}$/);
  assert.notEqual(a, b);
});

test('cancellation is free until 6 hours before departure', () => {
  const t = { dep: Date.parse('2026-12-08T07:00:00'), total: 500 };
  assert.equal(cancellationRefund(t, t.dep - 7 * 3600000), 500);
  assert.equal(cancellationRefund(t, t.dep - 2 * 3600000), 375);
  assert.equal(cancellationRefund(t, t.dep + 1000), 0);
});

test('dayKey uses local dates', () => {
  assert.equal(dayKey(new Date(2026, 11, 8, 23, 30).getTime()), '2026-12-08');
});
