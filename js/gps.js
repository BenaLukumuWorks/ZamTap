// ZamTap GPS odometer.
//
// The reader keeps one running odometer for the bus, built from GPS fixes.
// A trip's distance is (odometer at tap-out) - (odometer at tap-in): the
// distance the bus actually drove, whatever road it took. No fixed route is
// needed, so a detour or a closed road never "disconnects" the fare.
//
// The same logic is ported to the ESP32 firmware; this file is the reference.

const R_KM = 6371.0088;

export function haversineKm(a, b) {
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R_KM * Math.asin(Math.min(1, Math.sqrt(s)));
}

export const ODOMETER_DEFAULTS = {
  maxHdop: 3.0, // reject poor fixes
  minSats: 4,
  maxSpeedKmh: 120, // a jump faster than this is a bad fix, not movement
  minStepKm: 0.008, // ignore wander under 8 m while standing still
  standstillKmh: 3,
  gapSeconds: 30, // a longer silence counts as a GPS gap
};

// fix: { t: ms, lat, lng, hdop?, sats?, valid? }
export function createOdometer(options = {}) {
  const o = { ...ODOMETER_DEFAULTS, ...options };
  let km = 0;
  let last = null;
  let accepted = 0;
  let rejected = 0;
  let gaps = 0;
  let bridgedKm = 0;

  function push(fix) {
    if (
      fix.valid === false ||
      (fix.hdop != null && fix.hdop > o.maxHdop) ||
      (fix.sats != null && fix.sats < o.minSats)
    ) {
      rejected++;
      return false;
    }
    if (!last) {
      last = fix;
      accepted++;
      return true;
    }
    const dt = (fix.t - last.t) / 1000;
    if (dt <= 0) {
      rejected++;
      return false;
    }
    const d = haversineKm(last, fix);
    const speed = d / (dt / 3600);
    if (speed > o.maxSpeedKmh) {
      rejected++; // a jump: keep the last good fix
      return false;
    }
    if (d < o.minStepKm && speed < o.standstillKmh) {
      return true; // jitter at a standstill: count nothing, keep the anchor
    }
    if (dt > o.gapSeconds) {
      // Signal was lost. Bridge the gap with the straight line between the
      // last good fix and this one: never more than the road distance, so the
      // passenger is never overcharged for a gap.
      gaps++;
      bridgedKm += d;
    }
    km += d;
    last = fix;
    accepted++;
    return true;
  }

  return {
    push,
    get km() {
      return km;
    },
    get lastFix() {
      return last;
    },
    stats() {
      return { km, accepted, rejected, gaps, bridgedKm };
    },
  };
}
