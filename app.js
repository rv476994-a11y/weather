const form = document.querySelector("#search-form");
const cityInput = document.querySelector("#city-input");
const searchButton = document.querySelector("#search-button");
const statusArea = document.querySelector("#status");
const currentCard = document.querySelector("#current-weather");
const forecastArea = document.querySelector("#forecast");

const weatherLabels = {
  0: "Clear", 1: "Mainly clear", 2: "Partly cloudy", 3: "Cloudy",
  45: "Fog", 48: "Rime fog",
  51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle",
  56: "Freezing drizzle", 57: "Heavy freezing drizzle",
  61: "Light rain", 63: "Rain", 65: "Heavy rain",
  66: "Freezing rain", 67: "Heavy freezing rain",
  71: "Light snow", 73: "Snow", 75: "Heavy snow", 77: "Snow grains",
  80: "Rain showers", 81: "Moderate rain showers", 82: "Heavy rain showers",
  85: "Snow showers", 86: "Heavy snow showers",
  95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Heavy thunderstorm with hail"
};

function weatherText(code) {
  return weatherLabels[code] || "Unknown conditions";
}

async function findCity(name) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=en&format=json`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("network");

  const data = await response.json();
  if (!data.results || data.results.length === 0) throw new Error("not-found");

  const city = data.results[0];
  return {
    name: city.name,
    country: city.country || "",
    latitude: city.latitude,
    longitude: city.longitude
  };
}

async function getWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: "temperature_2m,weather_code",
    daily: "temperature_2m_max,temperature_2m_min,weather_code",
    forecast_days: "5",
    timezone: "auto"
  });

  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!response.ok) throw new Error("network");
  return response.json();
}

function showCurrent(city, weather) {
  const current = weather.current;
  currentCard.replaceChildren();

  const heading = document.createElement("h2");
  heading.textContent = `${city.name}${city.country ? ", " + city.country : ""}`;

  const temperature = document.createElement("p");
  temperature.className = "temperature";
  temperature.textContent = `${Math.round(current.temperature_2m)}°C`;

  const condition = document.createElement("p");
  condition.className = "condition";
  condition.textContent = `Current weather: ${weatherText(current.weather_code)}`;

  currentCard.append(heading, temperature, condition);
}

function showForecast(weather) {
  forecastArea.replaceChildren();
  const daily = weather.daily;

  daily.time.forEach((date, index) => {
    const card = document.createElement("article");
    card.className = "forecast-card";

    const day = document.createElement("h3");
    day.textContent = new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
      weekday: "short", month: "short", day: "numeric"
    });

    const condition = document.createElement("p");
    condition.textContent = weatherText(daily.weather_code[index]);

    const high = document.createElement("p");
    high.className = "high";
    high.textContent = `${Math.round(daily.temperature_2m_max[index])}°`;

    const low = document.createElement("p");
    low.textContent = `Low: ${Math.round(daily.temperature_2m_min[index])}°`;

    card.append(day, condition, high, low);
    forecastArea.append(card);
  });
}

async function searchWeather(name) {
  searchButton.disabled = true;
  statusArea.className = "status";
  statusArea.textContent = "Loading...";
  currentCard.replaceChildren();
  forecastArea.replaceChildren();

  try {
    const city = await findCity(name);
    const weather = await getWeather(city.latitude, city.longitude);
    showCurrent(city, weather);
    showForecast(weather);
    statusArea.textContent = `Showing weather for ${city.name}.`;
    localStorage.setItem("lastCity", name);
  } catch (error) {
    statusArea.className = "status error";
    if (error.message === "not-found") {
      statusArea.textContent = "City not found. Please check the spelling and try again.";
    } else {
      statusArea.textContent = "Network problem. Please check your connection and try again.";
    }
  } finally {
    searchButton.disabled = false;
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const city = cityInput.value.trim();

  if (!city) {
    statusArea.className = "status error";
    statusArea.textContent = "Please enter a city name.";
    cityInput.focus();
    return;
  }

  searchWeather(city);
});

const lastCity = localStorage.getItem("lastCity") || "Pune";
cityInput.value = lastCity;
searchWeather(lastCity);
