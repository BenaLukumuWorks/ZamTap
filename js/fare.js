// ZamTap fare engine: distance bands, tap in / tap out.
//
// Rules (see docs/FARES.md):
// 1. Tap in: the card is charged the full-route fare as a hold.
// 2. Tap out: the real fare is worked out and the difference is refunded.
//    Forgetting to tap out simply means the hold stands (full-route fare).
// 3. Distance = what the bus actually drove between the two taps (odometer),
//    so detours and closed roads never break the fare.
// 4. Detour protection: the passenger pays for at most
//    detourFactor x the straight-line distance between boarding and alighting.
// 5. No GPS at tap-out: the fare is estimated from ride time, marked
//    "estimated", and corrected when the reader's GPS log syncs.
//    Corrections only ever refund the passenger.
// 6. Daily cap and passes limit what the passenger pays; every ride still
//    records its full fare value so the bus owner is paid from the pass pool.

export const DEFAULT_TARIFF = {
  bands: [
    { maxKm: 3, fare: 5 },
    { maxKm: 7, fare: 8 },
    { maxKm: 12, fare: 10 },
    { maxKm: 20, fare: 12 },
    { maxKm: null, fare: 15 }, // null = no upper limit
  ],
  detourFactor: 1.4,
  fallbackSpeedKmh: 18,
  dailyCap: 40,
  passes: {
    day: { label: 'Day pass', days: 1, price: 30 },
    week: { label: 'Week pass', days: 7, price: 170 },
  },
  commissionRate: 0.08,
};

export function bandFor(km, tariff = DEFAULT_TARIFF) {
  const bands = tariff.bands;
  for (let i = 0; i < bands.length; i++) {
    const b = bands[i];
    if (b.maxKm == null || km <= b.maxKm) return { index: i, ...b };
  }
  const b = bands[bands.length - 1];
  return { index: bands.length - 1, ...b };
}

export function bandLabel(i, tariff = DEFAULT_TARIFF) {
  const bands = tariff.bands;
  const lo = i === 0 ? 0 : bands[i - 1].maxKm;
  const hi = bands[i].maxKm;
  return hi == null ? `Over ${lo} km` : `${lo}–${hi} km`;
}

// The km the passenger pays for.
export function chargeableKm(drivenKm, straightKm, tariff = DEFAULT_TARIFF) {
  const driven = Math.max(0, drivenKm || 0);
  if (straightKm == null) return { km: driven, detourCapped: false };
  const cap = straightKm * tariff.detourFactor;
  return cap < driven ? { km: cap, detourCapped: true } : { km: driven, detourCapped: false };
}

export function passActive(pass, now) {
  return !!pass && pass.from <= now && now < pass.until;
}

// Tap in. Returns the hold to take from the card.
export function tapIn({ balance, routeKm, spentToday = 0, pass = null, now, tariff = DEFAULT_TARIFF }) {
  const fullFare = bandFor(routeKm, tariff).fare;
  if (passActive(pass, now)) {
    return { ok: true, hold: 0, fullFare, reason: 'pass' };
  }
  const capLeft = Math.max(0, tariff.dailyCap - spentToday);
  const hold = Math.min(fullFare, capLeft);
  if (balance < hold) {
    return { ok: false, hold, fullFare, reason: 'low-balance' };
  }
  return { ok: true, hold, fullFare, reason: hold < fullFare ? 'daily-cap' : 'hold' };
}

// Tap out. drivenKm from the odometer; straightKm between boarding and
// alighting fixes (null if unknown); gpsOk false when there is no recent fix.
export function tapOut({
  held,
  routeKm,
  drivenKm,
  straightKm = null,
  gpsOk = true,
  elapsedMin = 0,
  spentToday = 0,
  pass = null,
  now,
  tariff = DEFAULT_TARIFF,
}) {
  let method = 'gps';
  let km;
  let detourCapped = false;
  if (gpsOk) {
    ({ km, detourCapped } = chargeableKm(drivenKm, straightKm, tariff));
  } else {
    method = 'estimated';
    km = Math.min(routeKm, (elapsedMin / 60) * tariff.fallbackSpeedKmh);
  }
  const band = bandFor(km, tariff);
  const fareValue = band.fare; // what the ride is worth to the bus
  let fare = fareValue;
  let note = '';
  if (passActive(pass, now)) {
    fare = 0;
    note = 'pass';
  } else {
    // spentToday excludes this trip's hold.
    const capLeft = Math.max(0, tariff.dailyCap - spentToday);
    if (fare > capLeft) {
      fare = capLeft;
      note = 'daily-cap';
    }
  }
  fare = Math.min(fare, held); // never more than was held
  return {
    method,
    km: round2(km),
    drivenKm: round2(drivenKm || 0),
    straightKm: straightKm == null ? null : round2(straightKm),
    detourCapped,
    band: band.index,
    fareValue,
    fare,
    refund: round2(held - fare),
    note,
  };
}

// No tap-out: the hold stands as the fare.
export function closeUnfinished({ held, routeKm, tariff = DEFAULT_TARIFF }) {
  return {
    method: 'no-tap-out',
    km: routeKm,
    band: bandFor(routeKm, tariff).index,
    fareValue: bandFor(routeKm, tariff).fare,
    fare: held,
    refund: 0,
    note: 'no-tap-out',
  };
}

// When the reader's GPS log for an estimated trip arrives, work out the true
// fare. Returns the refund due (0 if the estimate was fair or low).
export function reconcile({ charged, drivenKm, straightKm = null, tariff = DEFAULT_TARIFF }) {
  const { km } = chargeableKm(drivenKm, straightKm, tariff);
  const trueFare = bandFor(km, tariff).fare;
  return { trueFare, refund: Math.max(0, charged - trueFare) };
}

// Pass price compared with paying as you go at the daily cap.
export function passSaving(passKey, tariff = DEFAULT_TARIFF) {
  const p = tariff.passes[passKey];
  const payg = tariff.dailyCap * p.days;
  return { payg, saving: Math.max(0, payg - p.price), pct: Math.round((1 - p.price / payg) * 100) };
}

export function commission(amount, tariff = DEFAULT_TARIFF) {
  return round2(amount * tariff.commissionRate);
}

function round2(n) {
  return Math.round(n * 100) / 100;
}
