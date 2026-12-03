import type { WeatherData } from '../types/database';

function decodeWmoWeather(code: number): { en: string; hi: string; heavyRain: boolean } {
  if (code === 0) return { en: 'Clear sky', hi: 'साफ़ आसमान', heavyRain: false };
  if (code <= 3) return { en: 'Partly cloudy', hi: 'आंशिक बादल', heavyRain: false };
  if (code === 45 || code === 48) return { en: 'Fog / mist', hi: 'कोहरा / धुंध', heavyRain: false };
  if (code >= 51 && code <= 57) return { en: 'Drizzle', hi: 'हल्की बूंदाबांदी', heavyRain: false };
  if (code >= 61 && code <= 63) return { en: 'Moderate rain', hi: 'मध्यम वर्षा', heavyRain: false };
  if (code === 65 || code === 67 || code === 82 || code >= 95) {
    return { en: 'Heavy rain / thunderstorm', hi: 'भारी वर्षा / गरज-चमक', heavyRain: true };
  }
  if (code >= 80 && code <= 81) return { en: 'Rain showers', hi: 'बारिश की बौछारें', heavyRain: false };
  return { en: 'Cloudy / unsettled', hi: 'बादल छाए हुए', heavyRain: false };
}

/**
 * Fetches live Jabalpur weather from Open-Meteo (real meteorological data, no API key required).
 * Throws an error if offline or unavailable — never fabricates weather warnings.
 */
export async function fetchJabalpurWeather(
  lat = 23.1815,
  lon = 79.9864
): Promise<WeatherData> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m` +
    `&hourly=precipitation_probability,rain&forecast_days=1&timezone=Asia%2FKolkata`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Weather API responded with status ${response.status}`);
  }
  const data = await response.json();
  const current = data.current;
  if (!current) {
    throw new Error('Weather data format unavailable.');
  }

  const wmo = decodeWmoWeather(Number(current.weather_code ?? 0));
  const hourlyProb: number[] = Array.isArray(data.hourly?.precipitation_probability)
    ? data.hourly.precipitation_probability
    : [];
  const hourlyRain: number[] = Array.isArray(data.hourly?.rain) ? data.hourly.rain : [];

  const next24hMaxRainProb = hourlyProb.length ? Math.max(...hourlyProb.map(Number)) : 0;
  const next24hTotalRainMm = Number(
    hourlyRain.reduce((acc, v) => acc + (Number(v) || 0), 0).toFixed(1)
  );
  const rainMm = Number(current.rain ?? 0);
  const precipitationMm = Number(current.precipitation ?? 0);

  return {
    temperatureC: Number(current.temperature_2m ?? 0),
    precipitationMm,
    rainMm,
    windKmh: Number(current.wind_speed_10m ?? 0),
    humidityPct: Number(current.relative_humidity_2m ?? 0),
    weatherCode: Number(current.weather_code ?? 0),
    conditionEn: wmo.en,
    conditionHi: wmo.hi,
    isHeavyRain: wmo.heavyRain || rainMm >= 7.5 || next24hTotalRainMm >= 35,
    next24hMaxRainProb,
    next24hTotalRainMm,
    fetchedAt: new Date().toISOString(),
    sourceName: 'Open-Meteo (Jabalpur Live Feed)',
  };
}
