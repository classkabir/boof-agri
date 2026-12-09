(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const cityInput = $("weatherCity");
  const searchBtn = $("weatherSearchBtn");
  const status = $("weatherStatus");
  const currentBox = $("weatherCurrent");
  const insightBox = $("weatherInsights");
  const hourlyBox = $("weatherHourly");
  const dailyBox = $("weatherDaily");

  if (!cityInput || !searchBtn || !status || !currentBox ||
      !insightBox || !hourlyBox || !dailyBox) return;

  let weatherData = null;
  let requestNumber = 0;
  const charts = {};

  const lang = () =>
    localStorage.getItem("wheatpi_language") === "en" ? "en" : "fa";

  const messages = {
    fa: {
      loading: "در حال دریافت اطلاعات هواشناسی...",
      cityRequired: "نام شهر را وارد کن.",
      notFound: "شهر موردنظر پیدا نشد.",
      geoError: "خطا در جست‌وجوی شهر.",
      weatherError: "دریافت اطلاعات هواشناسی ناموفق بود.",
      updated: "آخرین به‌روزرسانی",
      current: "وضعیت فعلی",
      feels: "دمای احساس‌شده",
      humidity: "رطوبت",
      wind: "سرعت باد",
      rain: "بارش",
      pressure: "فشار هوا",
      dew: "نقطه شبنم",
      uv: "شاخص UV",
      cloud: "پوشش ابر",
      sunrise: "طلوع خورشید",
      sunset: "غروب خورشید",
      insights: "🧑‍🌾 تحلیل هوشمند کشاورزی",
      frost: "❄️ خطر سرمازدگی",
      spray: "🧪 شرایط سم‌پاشی",
      fungal: "🍃 خطر بیماری قارچی",
      irrigation: "💧 تبخیر و تعرق مرجع",
      noFrost: "در پیش‌بینی فعلی خطر جدی سرمازدگی دیده نمی‌شود.",
      frostAlert: "دمای پیش‌بینی‌شده به محدوده خطر سرمازدگی می‌رسد.",
      frostHigh: "احتمال سرمازدگی جدی است؛ برای حفاظت از محصولات آماده شوید.",
      sprayGood: "شرایط اولیه باد و بارش مناسب‌تر است؛ برچسب سم را بررسی کنید.",
      sprayBad: "باد، بارش یا دمای هوا ممکن است برای سم‌پاشی نامناسب باشد.",
      fungalHigh: "رطوبت و دمای پیش‌بینی‌شده می‌توانند خطر بیماری قارچی را افزایش دهند.",
      fungalLow: "نشانه پررنگی از شرایط مساعد بیماری قارچی در داده‌های فعلی دیده نمی‌شود.",
      et0: "تبخیر و تعرق مرجع امروز",
      noEt0: "داده تبخیر و تعرق در دسترس نیست.",
      hourly: "🕒 پیش‌بینی ساعتی ۴۸ ساعت آینده",
      daily: "📅 پیش‌بینی روزانه ۱۴ روز آینده",
      temperature: "دما",
      rainChart: "بارش",
      windChart: "سرعت باد",
      hour: "ساعت",
      min: "حداقل",
      max: "حداکثر",
      rainChance: "احتمال بارش",
      today: "امروز",
      tomorrow: "فردا",
      unknown: "نامشخص",
      chartsUnavailable: "کتابخانه نمودار در دسترس نیست."
    },
    en: {
      loading: "Loading weather information...",
      cityRequired: "Enter a city name.",
      notFound: "City not found.",
      geoError: "City search failed.",
      weatherError: "Weather data could not be retrieved.",
      updated: "Last updated",
      current: "Current conditions",
      feels: "Feels like",
      humidity: "Humidity",
      wind: "Wind speed",
      rain: "Precipitation",
      pressure: "Pressure",
      dew: "Dew point",
      uv: "UV index",
      cloud: "Cloud cover",
      sunrise: "Sunrise",
      sunset: "Sunset",
      insights: "🧑‍🌾 Smart agricultural insights",
      frost: "❄️ Frost risk",
      spray: "🧪 Spraying conditions",
      fungal: "🍃 Fungal disease risk",
      irrigation: "💧 Reference evapotranspiration",
      noFrost: "No significant frost risk appears in the current forecast.",
      frostAlert: "Forecast temperatures are approaching frost-risk levels.",
      frostHigh: "Significant frost risk. Prepare crop protection measures.",
      sprayGood: "Wind and rainfall conditions look more favorable. Check the pesticide label.",
      sprayBad: "Wind, rain, or temperature may make spraying unsuitable.",
      fungalHigh: "Forecast humidity and temperature may increase fungal disease risk.",
      fungalLow: "Current forecast shows no strong indication of favorable fungal conditions.",
      et0: "Today's reference evapotranspiration",
      noEt0: "Evapotranspiration data unavailable.",
      hourly: "🕒 48-hour hourly forecast",
      daily: "📅 14-day forecast",
      temperature: "Temperature",
      rainChart: "Precipitation",
      windChart: "Wind speed",
      hour: "Hour",
      min: "Low",
      max: "High",
      rainChance: "Rain probability",
      today: "Today",
      tomorrow: "Tomorrow",
      unknown: "Unknown",
      chartsUnavailable: "Chart library unavailable."
    }
  };

  function t(key) {
    return messages[lang()][key] || key;
  }

  function safe(value) {
    return String(value ?? "").replace(/[&<>"']/g, ch => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;",
      '"': "&quot;", "'": "&#39;"
    })[ch]);
  }

  function number(value, digits = 0) {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) {
      return t("unknown");
    }
    return Number(value).toFixed(digits);
  }

  function weatherName(code) {
    const fa = {
      0: "آسمان صاف ☀️", 1: "عمدتاً صاف 🌤️",
      2: "نیمه‌ابری ⛅", 3: "ابری ☁️",
      45: "مه‌آلود 🌫️", 48: "مه یخ‌زده 🌫️",
      51: "نم‌نم باران 🌦️", 53: "باران ملایم 🌦️",
      55: "باران شدید 🌧️", 56: "باران یخ‌زده 🌧️",
      57: "باران یخ‌زده شدید 🌧️", 61: "باران خفیف 🌧️",
      63: "باران متوسط 🌧️", 65: "باران شدید 🌧️",
      66: "باران یخ‌زده 🌧️", 67: "باران یخ‌زده شدید 🌧️",
      71: "برف خفیف ❄️", 73: "برف متوسط ❄️",
      75: "برف شدید ❄️", 77: "دانه‌های برف ❄️",
      80: "رگبار خفیف 🌦️", 81: "رگبار متوسط 🌧️",
      82: "رگبار شدید 🌧️", 85: "رگبار برف 🌨️",
      86: "رگبار شدید برف 🌨️", 95: "رعدوبرق ⛈️",
      96: "رعدوبرق و تگرگ ⛈️", 99: "رعدوبرق و تگرگ شدید ⛈️"
    };
    const en = {
      0: "Clear sky ☀️", 1: "Mainly clear 🌤️",
      2: "Partly cloudy ⛅", 3: "Overcast ☁️",
      45: "Fog 🌫️", 48: "Freezing fog 🌫️",
      51: "Light drizzle 🌦️", 53: "Drizzle 🌦️",
      55: "Dense drizzle 🌧️", 56: "Freezing drizzle 🌧️",
      57: "Dense freezing drizzle 🌧️", 61: "Light rain 🌧️",
      63: "Moderate rain 🌧️", 65: "Heavy rain 🌧️",
      66: "Freezing rain 🌧️", 67: "Heavy freezing rain 🌧️",
      71: "Light snow ❄️", 73: "Moderate snow ❄️",
      75: "Heavy snow ❄️", 77: "Snow grains ❄️",
      80: "Light showers 🌦️", 81: "Moderate showers 🌧️",
      82: "Heavy showers 🌧️", 85: "Snow showers 🌨️",
      86: "Heavy snow showers 🌨️", 95: "Thunderstorm ⛈️",
      96: "Thunderstorm with hail ⛈️", 99: "Severe thunderstorm ⛈️"
    };
    return (lang() === "en" ? en : fa)[code] || t("unknown");
  }

  function formatDate(date, options = {}) {
    const locale = lang() === "en" ? "en-US" : "fa-IR";
    return new Date(date + "T12:00:00").toLocaleDateString(locale, options);
  }

  function renderCurrent(data) {
    const c = data.current;
    const d = data.daily;
    const u = data.current_units || {};
    const sunrise = d.sunrise?.[0]?.slice(11, 16) || t("unknown");
    const sunset = d.sunset?.[0]?.slice(11, 16) || t("unknown");

    currentBox.innerHTML = `
      <div class="weather-current-grid">
        <div class="weather-current-main">
          <h3>${safe(weatherName(c.weather_code))}</h3>
          <div class="weather-temperature">${number(c.temperature_2m)}°C</div>
          <p>${safe(t("feels"))}: ${number(c.apparent_temperature)}°C</p>
          <small>${safe(t("updated"))}: ${safe(c.time || "")}</small>
        </div>
        <div class="weather-metric">💧 ${safe(t("humidity"))}
          <strong>${number(c.relative_humidity_2m)}٪</strong>
        </div>
        <div class="weather-metric">💨 ${safe(t("wind"))}
          <strong>${number(c.wind_speed_10m)} ${safe(u.wind_speed_10m || "km/h")}</strong>
        </div>
        <div class="weather-metric">🌧️ ${safe(t("rain"))}
          <strong>${number(c.precipitation, 1)} ${safe(u.precipitation || "mm")}</strong>
        </div>
        <div class="weather-metric">🌡️ ${safe(t("dew"))}
          <strong>${number(c.dew_point_2m)}°C</strong>
        </div>
        <div class="weather-metric">🔵 ${safe(t("pressure"))}
          <strong>${number(c.pressure_msl)} hPa</strong>
        </div>
        <div class="weather-metric">☀️ ${safe(t("uv"))}
          <strong>${number(c.uv_index, 1)}</strong>
        </div>
        <div class="weather-metric">☁️ ${safe(t("cloud"))}
          <strong>${number(c.cloud_cover)}٪</strong>
        </div>
        <div class="weather-metric">🌅 ${safe(t("sunrise"))}
          <strong>${safe(sunrise)}</strong>
        </div>
        <div class="weather-metric">🌇 ${safe(t("sunset"))}
          <strong>${safe(sunset)}</strong>
        </div>
      </div>`;
  }

  function renderInsights(data) {
    const d = data.daily;
    console.log("[BOOF] renderCharts started", typeof Chart, Chart?.version);
    const h = data.hourly;
    const minTemp = Math.min(...d.temperature_2m_min.filter(Number.isFinite));
    const frost = minTemp <= 0 ? t("frostHigh") :
      minTemp <= 2 ? t("frostAlert") : t("noFrost");

    const nextHours = h.time.slice(0, 6).map((_, i) => i);
    const wind = data.current.wind_speed_10m;
    const rainSoon = nextHours.some(i =>
      (h.precipitation_probability[i] ?? 0) >= 50 ||
      (h.precipitation[i] ?? 0) >= 0.5
    );
    const temp = data.current.temperature_2m;
    const sprayGood = wind <= 15 && !rainSoon && temp >= 10 && temp <= 28;

    const humidHours = h.time.slice(0, 24).filter((_, i) =>
      h.relative_humidity_2m[i] >= 85 &&
      h.temperature_2m[i] >= 10 && h.temperature_2m[i] <= 25
    ).length;

    const fungal = humidHours >= 8 ? t("fungalHigh") : t("fungalLow");
    const et0 = d.et0_fao_evapotranspiration?.[0];

    const items = [
      [t("frost"), frost],
      [t("spray"), sprayGood ? t("sprayGood") : t("sprayBad")],
      [t("fungal"), fungal],
      [t("irrigation"), et0 == null ? t("noEt0") :
        `${t("et0")}: ${number(et0, 1)} mm`]
    ];

    insightBox.innerHTML = `
      <h3>${safe(t("insights"))}</h3>
      <div class="weather-insight-grid">
        ${items.map(([title, value]) => `
          <div class="weather-insight">
            <strong>${safe(title)}</strong>
            <p>${safe(value)}</p>
          </div>`).join("")}
      </div>
      <p class="weather-note">
        ${lang() === "en"
          ? "Advisories are estimates based on forecast data, not a substitute for local measurements, product labels, or agronomic judgment."
          : "این هشدارها تخمینی و مبتنی بر پیش‌بینی هوا هستند؛ جایگزین اندازه‌گیری محلی، برچسب سم یا نظر کارشناسی نیستند."}
      </p>`;
  }

  function renderHourly(data) {
    const h = data.hourly;
    const list = h.time.slice(0, 48).map((time, i) => {
      const hour = time.slice(11, 16);
      return `
        <div class="weather-hour-item">
          <strong>${safe(hour)}</strong>
          <div>${safe(weatherName(h.weather_code[i]))}</div>
          <p>🌡️ ${number(h.temperature_2m[i])}°</p>
          <p>💧 ${number(h.relative_humidity_2m[i])}٪</p>
          <p>🌧️ ${number(h.precipitation_probability[i])}٪</p>
          <p>💨 ${number(h.wind_speed_10m[i])}</p>
        </div>`;
    }).join("");

    hourlyBox.innerHTML = `
      <h3>${safe(t("hourly"))}</h3>
      <div class="weather-hourly-list">${list}</div>`;
  }

  function renderDaily(data) {
    const d = data.daily;
    const list = d.time.map((date, i) => {
      const label = i === 0 ? t("today") :
        i === 1 ? t("tomorrow") :
        formatDate(date, { weekday: "short", day: "numeric", month: "short" });

      return `
        <div class="weather-day-item">
          <strong>${safe(label)}</strong>
          <div>${safe(weatherName(d.weather_code[i]))}</div>
          <p>🌡️ ${safe(t("min"))}: ${number(d.temperature_2m_min[i])}°</p>
          <p>🌡️ ${safe(t("max"))}: ${number(d.temperature_2m_max[i])}°</p>
          <p>🌧️ ${safe(t("rainChance"))}: ${number(d.precipitation_probability_max[i])}٪</p>
          <p>💨 ${number(d.wind_speed_10m_max[i])} km/h</p>
          <p>☀️ UV: ${number(d.uv_index_max[i], 1)}</p>
        </div>`;
    }).join("");

    dailyBox.innerHTML = `
      <h3>${safe(t("daily"))}</h3>
      <div class="weather-daily-list">${list}</div>`;
  }

  function chartColors() {
    const style = getComputedStyle(document.documentElement);
    return {
      text: style.getPropertyValue("--text").trim() || "#f3f7f1",
      grid: style.getPropertyValue("--border").trim() || "#55705c",
      green: style.getPropertyValue("--green").trim() || "#83d99a",
      gold: style.getPropertyValue("--gold").trim() || "#e5bd68"
    };
  }

  function renderCharts(data) {
    const section = $("weatherCharts");
    if (!section) return;

    let debug = $("weatherChartDebug");
    if (!debug) {
      debug = document.createElement("div");
      debug.id = "weatherChartDebug";
      debug.style.cssText = "padding:10px;margin:10px 0;background:#fff3cd;color:#664d03;";
      section.prepend(debug);
    }

    if (typeof Chart === "undefined") {
      debug.textContent = "خطا: Chart.js بارگذاری نشده است.";
      return;
    }

    const h = data.hourly;
    const labels = h.time.slice(0, 48).map(v => v.slice(11, 16));
    const colors = chartColors();

    const specs = [
      ["weatherTempChart", h.temperature_2m, t("temperature"), colors.gold, "°C"],
      ["weatherHumidityChart", h.relative_humidity_2m, t("humidity"), colors.green, "%"],
      ["weatherRainChart", h.precipitation, t("rainChart"), "#4da6d9", " mm"],
      ["weatherWindChart", h.wind_speed_10m, t("windChart"), "#c58ce0", " km/h"]
    ];

    let created = 0;
    const errors = [];

    specs.forEach(([id, values, label, color, unit]) => {
      const canvas = $(id);
      if (!canvas) {
        errors.push(id + ": canvas missing");
        return;
      }

      try {
        if (charts[id]) charts[id].destroy();

        charts[id] = new Chart(canvas, {
          type: "line",
          data: {
            labels,
            datasets: [{
              label,
              data: values.slice(0, 48),
              borderColor: color,
              backgroundColor: color + "22",
              fill: true,
              tension: 0.3,
              pointRadius: 0,
              pointHitRadius: 12,
              borderWidth: 2
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: true,
            interaction: { intersect: false, mode: "index" },
            plugins: {
              legend: { labels: { color: colors.text } },
              tooltip: {
                callbacks: {
                  label: context => `${label}: ${context.parsed.y}${unit}`
                }
              }
            },
            scales: {
              x: {
                ticks: { color: colors.text, maxTicksLimit: 8 },
                grid: { color: colors.grid }
              },
              y: {
                ticks: { color: colors.text },
                grid: { color: colors.grid }
              }
            }
          }
        });
        created++;
      } catch (error) {
        errors.push(id + ": " + error.message);
      }
    });

    debug.textContent = errors.length
      ? "نمودار ساخته‌شده: " + created + "/4 | " + errors.join(" | ")
      : "هر ۴ نمودار ساخته شدند؛ Chart.js " + Chart.version;
  }

  function renderAll() {
    if (!weatherData) return;
    renderCurrent(weatherData);
    renderInsights(weatherData);
    renderHourly(weatherData);
    renderDaily(weatherData);
    renderCharts(weatherData);
  }

  async function loadWeather() {
    const city = cityInput.value.trim();
    if (!city) {
      status.textContent = t("cityRequired");
      return;
    }

    const currentRequest = ++requestNumber;
    searchBtn.disabled = true;
    status.textContent = t("loading");

    try {
      const geoUrl =
        "https://geocoding-api.open-meteo.com/v1/search?name=" +
        encodeURIComponent(city) +
        "&count=1&language=" + (lang() === "en" ? "en" : "fa") +
        "&format=json";

      const geoResponse = await fetch(geoUrl);
      if (!geoResponse.ok) throw new Error(t("geoError"));

      const geoData = await geoResponse.json();
      if (!geoData.results?.length) throw new Error(t("notFound"));

      const place = geoData.results[0];

      const params = new URLSearchParams({
        latitude: place.latitude,
        longitude: place.longitude,
        current: [
          "temperature_2m", "relative_humidity_2m",
          "apparent_temperature", "precipitation",
          "weather_code", "wind_speed_10m",
          "wind_direction_10m", "pressure_msl",
          "dew_point_2m", "cloud_cover", "uv_index"
        ].join(","),
        hourly: [
          "temperature_2m", "relative_humidity_2m",
          "precipitation_probability", "precipitation",
          "weather_code", "wind_speed_10m",
          "dew_point_2m", "uv_index"
        ].join(","),
        daily: [
          "weather_code", "temperature_2m_max",
          "temperature_2m_min", "precipitation_probability_max",
          "precipitation_sum", "wind_speed_10m_max",
          "sunrise", "sunset", "uv_index_max",
          "et0_fao_evapotranspiration"
        ].join(","),
        forecast_days: "14",
        forecast_hours: "48",
        timezone: "auto",
        wind_speed_unit: "kmh"
      });

      const response = await fetch(
        "https://api.open-meteo.com/v1/forecast?" + params.toString()
      );

      if (!response.ok) throw new Error(t("weatherError"));

      const data = await response.json();
      if (currentRequest !== requestNumber) return;

      if (!data.current || !data.hourly || !data.daily) {
        throw new Error(t("weatherError"));
      }

      weatherData = data;
      renderAll();

      const country = place.country ? "، " + place.country : "";
      status.textContent = "📍 " + place.name + country +
        " | " + data.timezone;

    } catch (error) {
      if (currentRequest === requestNumber) {
        status.textContent = "⚠️ " + error.message;
      }
    } finally {
      if (currentRequest === requestNumber) {
        searchBtn.disabled = false;
      }
    }
  }

  searchBtn.addEventListener("click", loadWeather);

  cityInput.addEventListener("keydown", event => {
    if (event.key === "Enter") loadWeather();
  });

  window.addEventListener("languageChanged", () => {
    if (weatherData) {
      renderAll();
      const place = status.textContent;
      status.textContent = place;
    }
  });

  window.addEventListener("themeChanged", () => {
    if (weatherData) renderCharts(weatherData);
  });

  window.addEventListener("pageChanged", event => {
    if (event.detail?.page !== "weather" || !weatherData) return;

    requestAnimationFrame(() => {
      renderCharts(weatherData);
    });
  });

  loadWeather();
})();
