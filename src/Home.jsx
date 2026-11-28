import React from 'react';
import Navbar from './navbar';
import Content from './Content';

export default function Home() {
  return <><Navbar /><Content /><footer className="weather-footer">Weather data from <a href="https://open-meteo.com/">Open-Meteo</a> · City names from <a href="https://www.geonames.org/">GeoNames</a></footer></>;
}
