# How ZamTap charges fares

ZamTap charges by **distance band**. You tap in when you board and tap out when you get off.
Code: [`js/fare.js`](../js/fare.js) (fare rules) and [`js/gps.js`](../js/gps.js) (GPS odometer). Both are covered by tests in [`test/`](../test).

## 1. The rules

| Step | What happens |
| --- | --- |
| Tap in | The card is charged the **full-route fare** as a hold. A card that cannot cover it is refused. |
| Tap out | The real fare is worked out from the distance ridden, and the rest of the hold is refunded at once. |
| No tap-out | The hold stands, so the passenger pays the full-route fare. Nobody rides free by walking off. |
| Daily cap | Once a passenger has paid the cap in a day (demo: K40), every other ride that day is free. |
| Passes | A day or week pass means unlimited rides. Each ride still records its fare value, so bus owners are paid from the pass pool by the distance they carried pass holders. |

Demo bands (owners change them in the app):

| Distance | Fare |
| --- | --- |
| 0–3 km | K5 |
| 3–7 km | K8 |
| 7–12 km | K10 |
| 12–20 km | K12 |
| Over 20 km | K15 |

Bands give round fares, like K5 or K8, instead of odd amounts such as K6.37. Small GPS errors also don't change a fare unless the ride is right at a band edge.

## 2. The Kigali problem, and how ZamTap avoids it

In Kigali's distance-based system, commuters reported that when a bus leaves its route to avoid traffic or a closed road, the GPS "disconnects" and passengers are not refunded until the bus rejoins its original path.

The cause is matching the bus to a fixed route: once the bus leaves that route, the system cannot place it. ZamTap does not use a fixed route at all.

### 2.1 Measure what the bus actually drove

Each reader keeps **one running odometer** built from GPS fixes:

```
trip distance = odometer at tap-out - odometer at tap-in
```

A detour is simply more road driven. Nothing has to match a route, so nothing can disconnect. The tap-in odometer reading is stored on the card, which also means a tap-out on the same bus works offline.

The odometer only accepts good GPS fixes:

| Filter | Why |
| --- | --- |
| Reject fixes with poor precision (HDOP > 3) or fewer than 4 satellites | Bad fixes wander |
| Reject a jump faster than 120 km/h | Signals bouncing off buildings make the position jump |
| Ignore wander under 8 m while standing still | A parked bus must not "drive" while it waits at a stage |

### 2.2 Don't make passengers pay for the driver's detour

Measuring the real road is fair to the owner. A long detour should not cost the passenger more, though. So the charged distance is capped:

```
charged km = min(distance driven, detour limit x straight line from boarding to alighting)
```

The detour limit defaults to **1.4**, because roads are normally 20–40% longer than a straight line. A normal ride is never affected. A ride where the driver went far out of the way is charged as a normal ride. Owners can change the limit per fleet.

### 2.3 GPS lost during the trip

The odometer bridges the gap with a straight line from the last good fix to the next one. A straight line is never longer than the road, so a gap can only make the fare lower, never higher.

### 2.4 No GPS at all when the passenger taps out

This can happen under a roof or in a deep street.

1. The fare is **estimated from ride time** (demo: 18 km/h average) and capped at the full-route fare. The receipt says "estimated".
2. The reader keeps its GPS log. When the log syncs, the server works out the true fare.
3. **A check can only refund.** If the estimate was too high, the difference goes back to the card automatically. It never takes extra money after the trip.

Passengers are never stuck waiting for a bus to rejoin a route. In the worst case they get a fair estimate and an automatic refund later.

## 3. What the reader needs

- A GPS module on the reader (for example a u-blox NEO-6M or NEO-M8N on UART), with its antenna under the roof panel.
- The firmware keeps the odometer in RAM, saves it to flash every 30 s, and writes `odometer_at_tap_in` and the boarding fix into the trip record on the card.
- The trip records stay signed and chained as before, so a deleted fare still shows up as a gap.

## 4. Later add-ons

- Fare zones or stages for routes where owners prefer them.
- Peak and off-peak bands that are set and published in advance, so peak prices can't be raised on the spot.
- Monthly passes and student or senior fares.
- Payouts from the pass pool straight to owners' and conductors' mobile-money wallets.
