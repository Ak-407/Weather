# Cloud Wonder

Cloud Wonder is a React weather dashboard. Search for a city or use your current location to see current conditions, the next six hours, and a seven-day forecast. Save up to 15 places and switch between Celsius and Fahrenheit. Saved places and units stay in this browser.

## Run locally

Use `npm ci` and `npm start`. Open http://localhost:3000. Run the regression tests with `npm test -- --watchAll=false`.

## Deploy

Run `npm run build` and publish the `build/` directory. On Vercel, choose the Create React App preset. Relative assets also work under a GitHub Pages project path.

Location search uses Open-Meteo geocoding. The forecast uses Open-Meteo and displays each city's local time. Neither service requires a key for this demo.
