# Features

A tour of what the user sees, with the exact rules behind each panel. The interface is in
English by default and can be switched to Italian; the labels below are the English ones.

## Header

| Control | Behaviour |
|---|---|
| **Search city** | City search (Open-Meteo geocoding), from 2 characters, 300 ms debounce, up to 6 results |
| Location pin | Uses the browser's geolocation, rounded to ~1 km for privacy, then reverse-geocodes the name (falls back to "Current position") |
| °C / °F | Cycles the temperature unit |
| km/h → m/s → kn → mph | Cycles the wind unit |
| Moon / sun / screen | Cycles dark, light and follow-system theme |
| EN / IT | Switches the language. English on the first visit, whatever the browser language |
| **Updated N min ago** | Age of the data; click to refresh now |
| Star | Adds or removes the current city from favourites; favourites appear as buttons below |

Units, theme and language are saved on the device. Data is always kept in °C and km/h and only
converted for display, so changing units never changes alerts or the consensus.

## Updates

The forecast is refreshed every 15 minutes while the page is visible, together with air
quality. Coming back to a page whose data is older than that refreshes it immediately. The
button in the header refreshes at any time. The radar follows the same rule every 10 minutes.

## Shareable links

The current city is always written in the address bar:

```
https://omar76901.github.io/all-meteo/?lat=45.6983&lon=9.6773&name=Bergamo
```

Opening such a link shows that city, ahead of the last city used on that device. The URL
is updated with `history.replaceState`, so switching city does not fill the back-button
history. Invalid coordinates (non-numeric, |lat| > 90, |lon| > 180) are ignored.

## Instant start

The last successful forecast is saved together with its city. When you open the app (or
come back to that city) within 12 hours, it is rendered immediately while the fresh data
loads; the button in the header tells how old it is. If the refresh fails the
saved data stays on screen with the notice "Update failed · showing previous
data".

## Current conditions

A drawn landscape carries city, temperature, sky, apparent temperature and today's min/max
from the consensus. It is decoration that follows the data (`src/domain/scene.ts`,
`src/components/WeatherScene.tsx`):

- **weather**: clear, partly cloudy, overcast, fog, rain, snow, thunderstorm, plus a windy
  scene when gusts reach 50 km/h under a dry sky;
- **time of day**: the sun moves between the city's sunrise and sunset, with dawn and dusk
  colours within 45 minutes of them; at night there are moon and stars and the windows light up;
- **temperature**: smoke from the chimney below 10 °C felt, flowers from 15 °C.

It is all SVG and CSS, and it stands still for people who ask for reduced motion.

Below it, **Models agree / partly agree / disagree** is the
[agreement index](consensus.md#5-agreement-index). Each tick is the temperature given by one
source right now, the thick one is the consensus. If a source is missing the caption says so
("7 of 8 sources").

Humidity, rain chance, wind, gusts, pressure and UV index are in the row underneath.

## Weather alerts

Alerts are **derived from the consensus over the next 48 hours**. They are not official
warnings, and the banner says so ("estimated from the source consensus"). Thresholds
(`src/domain/alerts.ts`):

| Alert | 🟡 Yellow | 🟠 Orange | 🔴 Red |
|---|---|---|---|
| Intense heat | ≥ 35 °C | ≥ 37 °C | ≥ 40 °C |
| Frost | ≤ −5 °C | ≤ −10 °C | ≤ −15 °C |
| Strong wind | ≥ 50 km/h | ≥ 70 km/h | ≥ 90 km/h |
| Violent gusts | ≥ 70 km/h | ≥ 90 km/h | ≥ 110 km/h |
| Heavy rain | ≥ 6 mm/h | ≥ 15 mm/h | ≥ 30 mm/h |
| Very high UV | ≥ 8 | ≥ 10 | ≥ 11 |
| Thunderstorms | WMO 95 | WMO 96, 99 (hail) | — |
| Snow | WMO 71, 73, 77, 85 | WMO 75, 86 | — |

Each alert shows the peak value and when it happens, in the selected units. Alerts are
sorted red → orange → yellow.

## Next 48 hours

One chart with the consensus temperature, the range between the coldest and the warmest
source (a wide band means low agreement), rain in mm/h, the sky every 4 hours and night hours
shaded. Moving over it, or using the arrow keys, reads out a single hour.

## Next 7 days

One row per day: condition, rain probability and total, and a bar from low to high. The bars
share the same scale, and the colours go from cold to warm in the same way for every city.

The condition is the **prevailing one in daylight**, see [consensus.md](consensus.md#4-daily-merge).

A row opens to show when it will rain most, gusts from 40 km/h, the forecast every 3 hours
(with the most severe sky of each slot), rain total, maximum wind and UV, sunrise and sunset.
Today starts open. In the polar night and with the midnight sun there are no sun times to show.

## Air quality

From the Copernicus (CAMS) model via Open-Meteo. The gauge shows the **European Air Quality
Index (EAQI)** with the bands of the European Environment Agency (EEA):

| EAQI | Label |
|---|---|
| 0–20 | good |
| 20–40 | fair |
| 40–60 | moderate |
| 60–80 | poor |
| 80–100 | very poor |
| > 100 | extremely poor |

- **Advice**: the EEA wording for the general population; the Italian text is our translation.
- **Next 24 hours**: the hourly index, with the hour when the air is cleanest.
- **Pollutants**: PM2.5, PM10, NO₂ and ozone in µg/m³, each with its own index. "Mainly …"
  names the one that determines the overall index. It is left out when that is a pollutant
  not listed here.
- **Pollen** (alder, birch, grasses, mugwort, olive, ragweed): only when present
  (≥ 1 grain/m³), from the highest. Levels use indicative thresholds common to all types:
  low < 10, medium < 50, high ≥ 50 grains/m³. Pollen is modelled only in Europe and in season.

If the service is unreachable the whole panel hides itself.

## In detail, 48 hours

Five small charts: wind and gusts in the selected unit (arrows show where the wind blows
towards), rain chance, pressure, humidity and UV index.

## Radar

An animated precipitation radar centred on the city (RainViewer):

- about 2 hours of observed frames, one every 10 minutes, playing in a loop;
- pause and play, a slider to scrub through the frames;
- the expand button or a tap on the map for full screen;
- the header shows the time of the displayed frame (in the city's timezone) and the age of the latest one
  ("latest data 9 min ago"), in amber when it is more than 30 minutes old;
- frames are refreshed every 10 minutes while the page is visible;
- city labels are drawn above the radar so they stay readable.

## Source comparison

The last panel: a table with the current temperature, precipitation and wind of every
source, with one decimal so the differences are visible. Regional models are marked
**regional** (they weigh double). Failed sources are listed as "unavailable", and the last
row is the consensus.

## Installable app (PWA)

On Android (Chrome) use **⋮ → Installa app / Aggiungi a schermata Home**; on iOS
(Safari) use **Condividi → Aggiungi alla schermata Home**. The app then opens full
screen, works offline with the last data and updates itself in the background.
