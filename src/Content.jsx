import React, { useEffect, useRef, useState } from 'react';
import Forecast from './Forecast';
import { defaultPlace, findPlaces, getForecast, placeKey, validPlace } from './weatherData';

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem('cw.' + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function store(key, value) {
  try {
    localStorage.setItem('cw.' + key, JSON.stringify(value));
  } catch {
    /* Optional device storage. */
  }
}
function loadSaved() {
  const list = read('places', []);
  return Array.isArray(list) ? list.filter(validPlace).slice(0, 15) : [];
}

export default function Weather() {
  const [place, setPlace] = useState(defaultPlace);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [notice, setNotice] = useState('');
  const [saved, setSaved] = useState(loadSaved);
  const [unit, setUnit] = useState(() => (read('unit', 'C') === 'F' ? 'F' : 'C'));
  const search = useRef(null);
  const selection = useRef(0);
  useEffect(
    () => () => {
      search.current?.abort();
      selection.current++;
    },
    [],
  );
  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError('');
    getForecast(place, controller.signal)
      .then((forecast) => {
        if (!controller.signal.aborted) setData(forecast);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError('The forecast could not be loaded. Check your connection and try again.');
      });
    return () => controller.abort();
  }, [place, retry]);

  function choose(p) {
    selection.current++;
    search.current?.abort();
    setResults([]);
    setNotice('');
    setQuery('');
    setPlace(p);
  }
  async function submit(event) {
    event.preventDefault();
    const term = query.trim();
    selection.current++;
    search.current?.abort();
    setResults([]);
    if (term.length < 2) {
      setNotice('Enter at least two letters.');
      return;
    }
    const controller = new AbortController();
    search.current = controller;
    setNotice('Searching cities…');
    try {
      const found = await findPlaces(term, controller.signal);
      if (controller.signal.aborted) return;
      if (found.length === 1) {
        choose(found[0]);
        return;
      }
      setResults(found);
      setNotice(
        found.length ? 'Choose a matching city.' : 'No matching cities. Try another spelling.',
      );
    } catch {
      if (!controller.signal.aborted) setNotice('City search is unavailable. Please try again.');
    }
  }
  function locate() {
    search.current?.abort();
    const id = ++selection.current;
    setResults([]);
    if (!navigator.geolocation) {
      setNotice('This browser cannot share a location. Search for a city.');
      return;
    }
    setNotice('Locating you…');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (id === selection.current)
          choose({
            name: 'Current location',
            latitude: coords.latitude,
            longitude: coords.longitude,
          });
      },
      () => {
        if (id === selection.current)
          setNotice('Location was unavailable. Search by city instead.');
      },
      { maximumAge: 300000, timeout: 10000 },
    );
  }
  function savePlace(p) {
    const key = placeKey(p);
    const favorite = saved.some((s) => placeKey(s) === key);
    if (!favorite && saved.length === 15) {
      setNotice('You can save 15 places. Remove one to add another.');
      return;
    }
    const next = favorite ? saved.filter((s) => placeKey(s) !== key) : [...saved, p];
    setSaved(next);
    store('places', next);
  }
  function changeUnit(value) {
    setUnit(value);
    store('unit', value);
  }
  return (
    <main className="weather-shell">
      <section className="search-section" aria-labelledby="forecast-title">
        <h1 id="forecast-title">Weather forecast</h1>
        <form className="weather-search" onSubmit={submit}>
          <label htmlFor="city">City or town</label>
          <input
            id="city"
            type="search"
            autoComplete="off"
            value={query}
            placeholder="Search a city"
            maxLength="100"
            onChange={(e) => {
              setQuery(e.target.value);
              selection.current++;
              search.current?.abort();
              setResults([]);
              setNotice('');
            }}
          />
          <button type="submit">Search</button>
          <button type="button" className="locate" onClick={locate}>
            Use my location
          </button>
        </form>
        <p className="notice" role="status">
          {notice}
        </p>
        {results.length > 0 && (
          <ul className="search-results">
            {results.map((p, i) => (
              <li key={placeKey(p) + i}>
                <button type="button" onClick={() => choose(p)}>
                  {[p.name, p.region, p.country].filter(Boolean).join(', ')}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="weather-controls">
        <div className="saved-places">
          {saved.length > 0 && (
            <>
              <span>Saved places</span>
              {saved.map((p) => (
                <button
                  type="button"
                  key={placeKey(p)}
                  onClick={() => choose(p)}
                  title={[p.name, p.region, p.country].filter(Boolean).join(', ')}
                >
                  {p.name}
                </button>
              ))}
            </>
          )}
        </div>
        <div className="unit-switch" role="group" aria-label="Temperature units">
          {['C', 'F'].map((u) => (
            <button
              type="button"
              key={u}
              aria-label={u === 'C' ? 'Celsius' : 'Fahrenheit'}
              aria-pressed={unit === u}
              onClick={() => changeUnit(u)}
            >
              °{u}
            </button>
          ))}
        </div>
      </div>
      {data ? (
        <Forecast
          place={place}
          data={data}
          unit={unit}
          saved={saved.some((p) => placeKey(p) === placeKey(place))}
          onToggleSave={savePlace}
        />
      ) : (
        <div className="notice" role="status">
          {error ? (
            <>
              {error}{' '}
              <button type="button" onClick={() => setRetry((n) => n + 1)}>
                Retry forecast
              </button>
            </>
          ) : (
            'Loading forecast for ' + place.name + '…'
          )}
        </div>
      )}
    </main>
  );
}
