import { nextHours, temperature, validPlace } from './weatherData';

test('forecast hours follow the local city clock across midnight', () => {
  const data = {
    current: { time: '2026-11-28T23:45' },
    hourly: {
      time: ['2026-11-28T23:00', '2026-11-29T00:00', '2026-11-29T01:00'],
      temperature_2m: [4, 0, null],
    },
  };
  expect(nextHours(data).map(({ label, value }) => [label, value])).toEqual([
    ['00:00', 0],
    ['01:00', null],
  ]);
  expect(temperature(0, 'F')).toBe(32);
  expect(temperature(null, 'F')).toBe('—');
});

test('places from storage must have a name and valid coordinates', () => {
  expect(validPlace({ name: 'Srinagar', latitude: 34.08, longitude: 74.8 })).toBeTruthy();
  expect(validPlace({ name: 'Srinagar', latitude: 94, longitude: 74.8 })).toBeFalsy();
  expect(validPlace({ name: '', latitude: 34.08, longitude: 74.8 })).toBeFalsy();
});
