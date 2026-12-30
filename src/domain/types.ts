export interface City {
  name: string;
  region?: string;
  lat: number;
  lon: number;
}

/** All times are ISO UTC (e.g. "2026-07-15T12:00:00.000Z"). Fields are null when the source does not provide them. */
export interface HourlyPoint {
  time: string;
  temperature: number | null;
  apparentTemperature: number | null;
  precipitation: number | null;          // mm
  precipitationProbability: number | null; // %
  windSpeed: number | null;              // km/h
  windGusts: number | null;              // km/h
  windDirection: number | null;          // degrees it blows from
  humidity: number | null;               // %
  pressure: number | null;               // hPa
  uvIndex: number | null;
  weatherCode: number | null;            // WMO
}

export interface DailyPoint {
  date: string;                          // "YYYY-MM-DD"
  tempMin: number | null;
  tempMax: number | null;
  precipitationSum: number | null;
  precipitationProbability: number | null;
  windSpeedMax: number | null;
  weatherCode: number | null;
  sunrise: string | null;                // ISO UTC
  sunset: string | null;                 // ISO UTC
}

export interface SourceForecast {
  sourceId: string;                      // 'ecmwf' | 'icon' | 'gfs' | 'met_norway' | id from LOCAL_MODELS
  sourceName: string;
  timezone: string | null;               // IANA tz of the city, if known
  hourly: HourlyPoint[];
  daily: DailyPoint[];                   // may be [] (MET Norway)
  local?: boolean;                       // high-resolution regional model: weighs more in the consensus
}
