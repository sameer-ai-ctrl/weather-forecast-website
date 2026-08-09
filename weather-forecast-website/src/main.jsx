import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

const weatherInfo = {
  0: ["Clear sky", "☀️"],
  1: ["Mainly clear", "🌤️"],
  2: ["Partly cloudy", "⛅"],
  3: ["Overcast", "☁️"],
  45: ["Fog", "🌫️"],
  48: ["Rime fog", "🌫️"],
  51: ["Light drizzle", "🌦️"],
  53: ["Drizzle", "🌦️"],
  55: ["Heavy drizzle", "🌧️"],
  61: ["Light rain", "🌦️"],
  63: ["Rain", "🌧️"],
  65: ["Heavy rain", "🌧️"],
  71: ["Light snow", "🌨️"],
  73: ["Snow", "❄️"],
  75: ["Heavy snow", "❄️"],
  80: ["Rain showers", "🌦️"],
  81: ["Rain showers", "🌧️"],
  82: ["Heavy showers", "⛈️"],
  95: ["Thunderstorm", "⛈️"],
  96: ["Thunderstorm + hail", "⛈️"],
  99: ["Thunderstorm + hail", "⛈️"]
};

function getWeatherInfo(code) {
  return weatherInfo[code] || ["Unknown", "🌡️"];
}

async function getCoordinates(city) {
  const response = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
  );
  if (!response.ok) throw new Error("Unable to search for the city.");
  const data = await response.json();
  if (!data.results?.length) throw new Error("City not found. Try another name.");
  return data.results[0];
}

async function getForecast(latitude, longitude) {
  const response = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&temperature_unit=celsius&wind_speed_unit=kmh&timezone=auto&forecast_days=7`
  );
  if (!response.ok) throw new Error("Weather data could not be loaded.");
  return response.json();
}

function formatDay(date) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "short"
  });
}

function App() {
  const [city, setCity] = useState("");
  const [location, setLocation] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [usingLocation, setUsingLocation] = useState(false);

  async function loadWeather(lat, lon, place) {
    try {
      setLoading(true);
      setError("");
      const data = await getForecast(lat, lon);
      setLocation(place);
      setForecast(data);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
      setUsingLocation(false);
    }
  }

  async function searchCity(event) {
    event.preventDefault();
    if (!city.trim()) return;

    try {
      setLoading(true);
      setError("");
      const place = await getCoordinates(city.trim());
      await loadWeather(place.latitude, place.longitude, place);
    } catch (err) {
      setLoading(false);
      setError(err.message || "City not found.");
    }
  }

  function detectLocation() {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser.");
      return;
    }

    setUsingLocation(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        await loadWeather(latitude, longitude, {
          name: "Your Location",
          latitude,
          longitude
        });
      },
      () => {
        setUsingLocation(false);
        setError("Location permission was denied. Search for a city instead.");
      }
    );
  }

  useEffect(() => {
    detectLocation();
  }, []);

  const current = forecast?.current;
  const currentInfo = current ? getWeatherInfo(current.weather_code) : null;

  return (
    <div className="app">
      <header className="header">
        <div className="container header-inner">
          <a className="brand" href="/">Weather<span>Now</span></a>
          <button className="location-button" onClick={detectLocation}>
            📍 Use my location
          </button>
        </div>
      </header>

      <main className="container main">
        <section className="search-section">
          <div>
            <p className="eyebrow">LIVE WEATHER</p>
            <h1>What's the weather like?</h1>
            <p className="subtitle">Search any city or use your current location.</p>
          </div>

          <form className="search-box" onSubmit={searchCity}>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Enter city name..."
              aria-label="City name"
            />
            <button type="submit">Search</button>
          </form>
        </section>

        {error && <div className="error">{error}</div>}

        {loading && (
          <div className="loading">
            {usingLocation ? "Detecting your location..." : "Loading weather..."}
          </div>
        )}

        {forecast && current && (
          <>
            <section className="current-card">
              <div>
                <p className="muted">CURRENT WEATHER</p>
                <h2>{location?.name}</h2>
                {location?.admin1 && <p className="place">{location.admin1}, {location.country}</p>}
                <div className="temperature">
                  <span>{Math.round(current.temperature_2m)}°</span>
                  <div>
                    <strong>{currentInfo[1]} {currentInfo[0]}</strong>
                    <p>Feels like {Math.round(current.apparent_temperature)}°C</p>
                  </div>
                </div>
              </div>

              <div className="weather-details">
                <div><span>💧</span><strong>{current.relative_humidity_2m}%</strong><small>Humidity</small></div>
                <div><span>💨</span><strong>{Math.round(current.wind_speed_10m)} km/h</strong><small>Wind</small></div>
              </div>
            </section>

            <section className="forecast-section">
              <div className="section-title">
                <div>
                  <p className="eyebrow">UPCOMING WEATHER</p>
                  <h2>7-Day Forecast</h2>
                </div>
              </div>

              <div className="forecast-grid">
                {forecast.daily.time.map((date, index) => {
                  const info = getWeatherInfo(forecast.daily.weather_code[index]);
                  return (
                    <article className={`day-card ${index === 0 ? "today" : ""}`} key={date}>
                      <strong>{index === 0 ? "Today" : formatDay(date)}</strong>
                      <span className="day-icon">{info[1]}</span>
                      <span className="condition">{info[0]}</span>
                      <div className="temps">
                        <b>{Math.round(forecast.daily.temperature_2m_max[index])}°</b>
                        <span>{Math.round(forecast.daily.temperature_2m_min[index])}°</span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {!forecast && !loading && !error && (
          <div className="empty">Search for a city to see its weather.</div>
        )}
      </main>

      <footer>
        <p>WeatherNow • Built with React & Open-Meteo</p>
      </footer>
    </div>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode><App /></React.StrictMode>
);
