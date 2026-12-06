# ZamTap

One app for getting around Zambia:

- **City rides:** tap your card on Lusaka minibuses, tap out when you get off, and pay for the distance you rode.
- **Intercity:** book a coach seat from Lusaka to the Copperbelt, Solwezi, Livingstone, Johannesburg and more, then board with the QR ticket on your phone.

This repository is the ZamTap web app. It's a Progressive Web App (PWA), so you can install it on a phone from the browser, with no app store needed.

**Status: demo.** All data lives on the phone that opens the app, and top-ups are simulated. No real money moves.

## What's in the app

| Screen | For | What it does |
| --- | --- | --- |
| Home | Everyone | Choose city rides or intercity, see the next coaches leaving Lusaka, open your next ticket |
| City | Passengers and demos | Tap in, pick a stop, tap out, see the full fare working. Switches let you test a detour, lost GPS and no GPS at the stop |
| Intercity | Travellers | Pick a destination, date and number of passengers, compare coaches and free seats, choose seats on a seat map, pay, get a QR ticket, cancel if plans change |
| Wallet | Passengers | Balance, top-up, lost card, passes (day and week), daily cap, all trips and tickets |
| Owner | Bus owners | Takings per bus, pass-pool value, conductor commission, alerts (missing fares, copied cards, estimated fares) and fare settings |

The fare rules, including how ZamTap avoids the "GPS disconnects on a detour" problem seen in Kigali, are explained in [docs/FARES.md](docs/FARES.md).

## Install on your phone

1. Open the site in Chrome on Android, or Safari on iPhone.
2. Android: tap **Install** at the top of the app, or use the browser menu and choose **Add to Home screen**. iPhone: tap **Share**, then **Add to Home Screen**.
3. Once opened, it works offline.

## Publish with GitHub Pages

In the repository, go to **Settings → Pages**. Under **Build and deployment**, set **Source: Deploy from a branch**, then choose **Branch: main** and **/ (root)**, and save. After about a minute the app is live at:

`https://benalukumuworks.github.io/ZamTap/`

## Project layout

```
index.html            app shell
css/app.css           styles (light daylight theme with one blue accent; Archivo font)
fonts/                Archivo variable font (SIL Open Font License)
js/app.js             page routing
js/ui.js              shared helpers, icons and illustrations
js/views/             screens: home, city, intercity, wallet, owner
js/intercity.js       intercity timetable, seat maps, tickets, cancellation rules
js/vendor/qrcode.mjs  QR code generator (MIT, Kazuhiko Arase)
js/fare.js            fare engine: bands, hold and refund, detour limit, caps, passes
js/gps.js             GPS odometer with fix filtering (reference for the reader firmware)
js/sim.js             demo routes and a GPS track simulator for the Ride screen
js/store.js           demo data on the phone (the only file that changes when a server is added)
sw.js                 service worker (offline)
manifest.webmanifest  install details and icons
docs/FARES.md         fare design
test/                 fare and GPS tests
```

## Run the tests

Needs Node.js 22 or later.

```
npm test
```

## Next steps

- Connect `js/store.js` to the ZamTap server (or Supabase), so cards, trips and owners are real accounts.
- Port `js/gps.js` and `js/fare.js` into the ESP32 reader firmware, together with a GPS module.
- Add real mobile-money top-ups through a licensed partner.
