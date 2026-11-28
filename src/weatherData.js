export const defaultPlace = {
  name: 'Srinagar',
  region: 'Jammu and Kashmir',
  country: 'India',
  latitude: 34.0857,
  longitude: 74.8056,
};

export function validPlace(place) {
  return (
    place &&
    typeof place.name === 'string' &&
    place.name.trim() &&
    Number.isFinite(place.latitude) &&
    Math.abs(place.latitude) <= 90 &&
    Number.isFinite(place.longitude) &&
    Math.abs(place.longitude) <= 180
  );
}
export function placeKey(place) {
  return place.latitude.toFixed(3) + ',' + place.longitude.toFixed(3);
}
export function temperature(celsius, unit) {
  if (!Number.isFinite(celsius)) return '—';
  return Math.round(unit === 'F' ? (celsius * 9) / 5 + 32 : celsius);
}
export function condition(code) {
  const labels = {
    0: 'Clear skies',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Rime fog',
    51: 'Light drizzle',
    53: 'Drizzle',
    55: 'Dense drizzle',
    56: 'Freezing drizzle',
    57: 'Heavy freezing drizzle',
    61: 'Light rain',
    63: 'Rain',
    65: 'Heavy rain',
    66: 'Freezing rain',
    67: 'Heavy freezing rain',
    71: 'Light snow',
    73: 'Snow',
    75: 'Heavy snow',
    77: 'Snow grains',
    80: 'Light rain showers',
    81: 'Rain showers',
    82: 'Heavy rain showers',
    85: 'Snow showers',
    86: 'Heavy snow showers',
    95: 'Thunderstorms',
    96: 'Thunderstorms with hail',
    99: 'Thunderstorms with heavy hail',
  };
  return labels[code] || 'Conditions unavailable';
}
export function dayLabel(iso) {
  const date = new Date(iso + 'T12:00:00Z');
  return Number.isNaN(date.valueOf())
    ? '—'
    : date.toLocaleDateString('en', { weekday: 'short', timeZone: 'UTC' });
}
export function nextHours(data) {
  const hourly = data?.hourly;
  if (!Array.isArray(hourly?.time) || !data.current?.time) return [];
  // Both timestamps use the forecast location's local time, including midnight rollover.
  const start = hourly.time.findIndex((time) => time >= data.current.time);
  if (start < 0) return [];
  return hourly.time.slice(start, start + 6).map((time, i) => ({
    time,
    label: time.slice(11, 16),
    value: hourly.temperature_2m?.[start + i],
  }));
}
async function getJSON(endpoint, params, signal) {
  const response = await fetch(endpoint + '?' + new URLSearchParams(params), { signal });
  if (!response.ok) throw new Error('Weather service unavailable.');
  return response.json();
}
export async function findPlaces(name, signal) {
  const data = await getJSON(
    'https://geocoding-api.open-meteo.com/v1/search',
    {
      name,
      count: '6',
      language: 'en',
      format: 'json',
    },
    signal,
  );
  return (data.results || [])
    .map((p) => ({
      name: p.name,
      region: p.admin1 || '',
      country: p.country || p.country_code || '',
      latitude: p.latitude,
      longitude: p.longitude,
    }))
    .filter(validPlace);
}
export async function getForecast(place, signal) {
  const data = await getJSON(
    'https://api.open-meteo.com/v1/forecast',
    {
      latitude: place.latitude,
      longitude: place.longitude,
      timezone: 'auto',
      forecast_days: '7',
      current:
        'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m',
      hourly: 'temperature_2m',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    },
    signal,
  );
  if (!Number.isFinite(data?.current?.temperature_2m)) throw new Error('Incomplete forecast.');
  return data;
}
