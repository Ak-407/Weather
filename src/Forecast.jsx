import React from 'react';
import { condition, dayLabel, nextHours, temperature } from './weatherData';

const localDate = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

function reading(value, suffix) {
  return Number.isFinite(value) ? Math.round(value) + suffix : '—';
}

function degrees(value, unit) {
  return Number.isFinite(value) ? temperature(value, unit) + '°' : '—';
}

function observedTime(iso) {
  if (!iso) return '';
  // Open-Meteo supplies the location's wall clock; do not shift it to the visitor's.
  const date = new Date(iso.slice(0, 10) + 'T12:00:00Z');
  if (Number.isNaN(date.getTime())) return '';
  return localDate.format(date) + ' · ' + iso.slice(11, 16);
}

function skyType(code) {
  if (code == null) return 'cloud';
  if (code < 2) return 'clear';
  if (code < 4) return 'cloud';
  if (code === 45 || code === 48) return 'mist';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm';
  return 'rain';
}

function HourlyForecast({ data, unit }) {
  const hours = data.hourly?.time?.length ? nextHours(data).slice(0, 6) : [];
  const values = hours.map((hour) => hour.value).filter(Number.isFinite);
  const low = Math.min(...values);
  const span = Math.max(...values) - low;
  return (
    <section className="forecast-panel hourly-panel" aria-labelledby="hourly-title">
      <h2 id="hourly-title">Next six hours</h2>
      {hours.length ? (
        <>
          <ol className="hour-chart">
            {hours.map(({ time, label, value }) => {
              const height = Number.isFinite(value)
                ? span > 0
                  ? 24 + ((value - low) / span) * 68
                  : 58
                : 0;
              return (
                <li key={time}>
                  <time dateTime={time}>{label}</time>
                  <span className="hour-track" aria-hidden="true">
                    <i style={{ height: height + '%' }} />
                  </span>
                  <strong>{degrees(value, unit)}</strong>
                </li>
              );
            })}
          </ol>
          {data.timezone && (
            <p className="forecast-note">Local time in {data.timezone.replace(/_/g, ' ')}.</p>
          )}
        </>
      ) : (
        <p className="forecast-note">Hourly forecast unavailable.</p>
      )}
    </section>
  );
}

function WeeklyForecast({ daily, unit }) {
  const days = daily?.time?.slice(0, 7) || [];
  return (
    <section className="forecast-panel week-panel" aria-labelledby="week-title">
      <h2 id="week-title">Seven-day forecast</h2>
      {days.length ? (
        <table className="week-table" aria-labelledby="week-title">
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Outlook</th>
              <th scope="col">Low / High</th>
              <th scope="col">
                <abbr title="Chance of precipitation">Precip.</abbr>
              </th>
            </tr>
          </thead>
          <tbody>
            {days.map((date, i) => (
              <tr key={date}>
                <th scope="row">
                  <time dateTime={date}>{dayLabel(date)}</time>
                </th>
                <td>{daily.weather_code?.[i] == null ? '—' : condition(daily.weather_code[i])}</td>
                <td className="week-range">
                  <span>{degrees(daily.temperature_2m_min?.[i], unit)}</span>
                  <span aria-hidden="true"> / </span>
                  <strong>{degrees(daily.temperature_2m_max?.[i], unit)}</strong>
                </td>
                <td>{reading(daily.precipitation_probability_max?.[i], '%')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="forecast-note">Daily forecast unavailable.</p>
      )}
    </section>
  );
}

export default function Forecast({ place, data, unit, saved, onToggleSave }) {
  if (!place || !data?.current) return null;
  const current = data.current;
  const area = [
    ...new Set([place.region, place.country].filter((part) => part && part !== place.name)),
  ].join(', ');
  const stamp = observedTime(current.time);
  return (
    <div className="forecast">
      <section
        className={
          'current-panel sky-' +
          skyType(current.weather_code) +
          (current.is_day === 0 ? ' night' : '')
        }
        aria-labelledby="place-name"
      >
        <div className="sky-scene" aria-hidden="true">
          <i className="sky-disc" />
          <i className="sky-bank" />
          <i className="sky-front" />
          <i className="sky-grain" />
        </div>
        <div className="current-heading">
          <div>
            <p className="forecast-kicker">Current conditions</p>
            <h2 id="place-name">{place.name}</h2>
            {area && <p className="place-area">{area}</p>}
          </div>
          <button
            type="button"
            className="save-place"
            aria-label={'Save ' + place.name}
            aria-pressed={saved}
            onClick={() => onToggleSave(place)}
          >
            <span aria-hidden="true">{saved ? '★' : '☆'}</span> {saved ? 'Saved' : 'Save place'}
          </button>
        </div>
        <div className="current-reading">
          <p className="current-temperature">
            {degrees(current.temperature_2m, unit)}
            {Number.isFinite(current.temperature_2m) && <span>{unit}</span>}
          </p>
          <p className="current-description">
            {current.weather_code == null
              ? 'Conditions unavailable'
              : condition(current.weather_code)}
          </p>
          {stamp && (
            <p className="observation">
              <time dateTime={current.time}>{stamp}</time> {data.timezone_abbreviation}
            </p>
          )}
        </div>
        <dl className="current-facts">
          <div>
            <dt>Feels like</dt>
            <dd>{degrees(current.apparent_temperature, unit)}</dd>
          </div>
          <div>
            <dt>Humidity</dt>
            <dd>{reading(current.relative_humidity_2m, '%')}</dd>
          </div>
          <div>
            <dt>Wind</dt>
            <dd>{reading(current.wind_speed_10m, ' km/h')}</dd>
          </div>
        </dl>
      </section>
      <div className="forecast-details">
        <HourlyForecast data={data} unit={unit} />
        <WeeklyForecast daily={data.daily} unit={unit} />
      </div>
    </div>
  );
}
