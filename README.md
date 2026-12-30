<div align="center">

<img src="public/icon.svg" alt="allMeteo logo" width="96" height="96">

# allMeteo

**One forecast you can trust, built from many.**

allMeteo asks up to 12 weather models at once, merges them into a single consensus
forecast and tells you how much they agree.<br>
No ads, no accounts, no API keys. It installs on your phone and works offline.

[![CI](https://github.com/Omar76901/all-meteo/actions/workflows/ci.yml/badge.svg)](https://github.com/Omar76901/all-meteo/actions/workflows/ci.yml)
[![Upstream services](https://github.com/Omar76901/all-meteo/actions/workflows/upstream-check.yml/badge.svg)](https://github.com/Omar76901/all-meteo/actions/workflows/upstream-check.yml)
[![License: PolyForm Noncommercial](https://img.shields.io/badge/license-PolyForm%20Noncommercial%201.0.0-blue)](LICENSE)
![PWA](https://img.shields.io/badge/PWA-installable-5a0fc8)

### [**▶ Open the live app**](https://omar76901.github.io/all-meteo/)

<img src="docs/images/dashboard-dark.jpg" alt="allMeteo in dark theme: rainy night landscape with the current conditions, 48-hour chart with the range between sources, 7-day forecast and air quality" width="820">

</div>

---

## Why allMeteo?

Every weather app shows **one** model's opinion and hides how uncertain it is. But models
disagree, especially a few days out or in the mountains, and the one your app picked
is not always right.

allMeteo takes a different approach:

- 🌍 **Asks everyone.** ECMWF, ICON, GFS and MET Norway, plus the high-resolution regional
  model for your area (ICON-2I in Italy, AROME in France, HRRR in the US, …).
- 🎯 **Merges smartly.** A weighted median, robust to the one model that goes off on its own.
  Regional 1–3 km models count double where they cover you.
- 📊 **Shows the uncertainty.** It tells you whether the models agree, and draws a band on the
  temperature chart between the coldest and the warmest model: a wide band means "don't trust the detail".

## Features

<table>
<tr>
<td width="50%" valign="top">

**Forecast**
- Consensus of up to 12 sources, with agreement index
- Current conditions, next 48 hours, 7 days with detail
  every 3 hours
- 48-hour charts: temperature with the range between sources,
  rain, wind with direction, pressure, humidity, UV
- Side-by-side comparison of every source

**Alerts & environment**
- Heat, frost, wind, gusts, heavy rain, storms, snow, UV
  alerts derived from the next 48 hours
- European Air Quality Index with advice, next 24 hours,
  PM2.5, PM10, O₃, NO₂
- Pollen in season (grasses, birch, olive, ragweed, …)
- Animated precipitation radar, full screen

</td>
<td width="50%" valign="top">

**Everyday comfort**
- City search, GPS, favourites
- Shareable links: `…/all-meteo/?lat=45.7&lon=9.7&name=Bergamo`
- Opens instantly with the last forecast, then refreshes
- °C / °F and km/h, m/s, knots, mph
- English and Italian
- Dark, light or system theme; a landscape that follows
  the weather, the time of day and the temperature

**App**
- Installable PWA on Android, iOS and desktop
- Works offline with the last data
- Updates itself automatically
- No tracking, no cookies, no backend

</td>
</tr>
</table>

<div align="center">
<img src="docs/images/forecast-air-light.jpg" alt="Light theme: 7-day forecast with today open hour by hour, and air quality with the European index and pollutants" width="820">
</div>

## Data sources

| | Source | What it provides |
|---|---|---|
| 🌐 | [Open-Meteo](https://open-meteo.com) | Global models **ECMWF**, **ICON**, **GFS**; geocoding; air quality & pollen (CAMS) |
| 🎯 | Regional models via Open-Meteo | **ICON-2I** (Italy), **ICON-CH2** (Alps), **ICON-D2** (Central Europe), **AROME** (France), **UKV** (UK), **HRRR** (USA), **HRDPS** (Canada), **MSM** (Japan), used only where they cover the location |
| 🇳🇴 | [MET Norway](https://api.met.no) | An independent forecast |
| 📡 | [RainViewer](https://www.rainviewer.com) | Precipitation radar |
| 🗺️ | Esri Gray Canvas · © OpenStreetMap | Basemap |
| 📍 | [BigDataCloud](https://www.bigdatacloud.com) | Place name from GPS |

All free and key-less. A [daily automated check](docs/ci-and-security.md#daily-upstream-check)
makes sure each one still works.

## How the consensus works

```
 ECMWF   12.6°  ─┐
 ICON    13.0°  ─┤
 GFS     11.0°  ─┼──▶  weighted median  ──▶  12.8°   models partly agree
 MET     12.9°  ─┤     (regional ×2)
 ICON-2I 12.8°  ─┘                           (spread 11.0° → 13.0°)
```

Numeric values use a **weighted median**, wind direction a **circular mean** (the average
of 350° and 10° is 0°, not 180°), and the sky condition a **weighted vote** where ties go
to the more severe weather. The condition of a day is the prevailing one in daylight. Details in [docs/consensus.md](docs/consensus.md).

## Quick start

```bash
git clone https://github.com/Omar76901/all-meteo.git
cd all-meteo
npm ci          # exact, locked dependency versions
npm run dev     # → http://localhost:5173
```

| Command | |
|---|---|
| `npm test` | Run the test suite (Vitest) |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `node scripts/check-upstreams.mjs` | Check that every external service is up |

### Run it on your home network with Docker

```bash
docker compose up -d --build
```

Then open `http://<your-PC-IP>:8080` from any device on the LAN. It runs on non-root nginx.
Offline mode and installation need HTTPS, see [deployment](docs/deployment.md#docker-on-your-lan).

## Built with

React 19 · TypeScript · Vite · Tailwind CSS v4 · Recharts · Leaflet · Workbox (vite-plugin-pwa) · Vitest

## Quality & security

- **Three-stage CI**: gitleaks, Trivy and Bearer first; then `npm audit`, typecheck,
  tests and build; then deploy to GitHub Pages
- **Strict Content Security Policy**, no third-party scripts, no CDN at runtime; validated
  input from links, storage and APIs; anti-clickjacking; GPS rounded to ~1 km
- **Pinned dependencies** with a committed lockfile, updated weekly by Dependabot
- **Daily upstream check** that catches silent API changes, such as a tile server
  answering `200 OK` with an "API KEY REQUIRED" image

## Documentation

| | |
|---|---|
| [Architecture](docs/architecture.md) | Layers, data model, data flow, state, theming, offline |
| [Data sources](docs/data-sources.md) | Every API, the exact requests, normalisation |
| [Consensus algorithm](docs/consensus.md) | Weights, median, circular mean, agreement index |
| [Features](docs/features.md) | Every panel, alert thresholds, AQI bands |
| [Development](docs/development.md) | Setup, structure, testing, conventions, how to extend |
| [Deployment](docs/deployment.md) | GitHub Pages, Docker, CSP, PWA caching |
| [CI & security](docs/ci-and-security.md) | Pipeline, upstream check, Dependabot |
| [Troubleshooting](docs/troubleshooting.md) | Known problems and their fixes |

## License

Released under the [PolyForm Noncommercial License 1.0.0](LICENSE).
You are free to use, study, modify and share this software for **personal and
non-commercial** purposes. **Any commercial use, such as selling it, reselling it or
offering paid services based on it, is not allowed.**

Weather data © the respective providers: Open-Meteo (CC BY 4.0), MET Norway (CC BY 4.0),
RainViewer, Copernicus/CAMS, Esri and OpenStreetMap contributors.
