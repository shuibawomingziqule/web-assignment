const btn = document.getElementById('menuBtn');
const menu = document.getElementById('menu');
if (btn && menu) {
    btn.addEventListener('click', () => {
        const open = menu.classList.toggle('show');
        btn.setAttribute('aria-expanded', String(open));
    });
}

const form = document.getElementById('searchForm');
const cityInput = document.getElementById('city');
const formError = document.getElementById('formError');
const locationInfo = document.getElementById('locationInfo');
const currentEl = document.getElementById('current');
const forecastEl = document.getElementById('forecast');

const weatherCodeMap = {
    0: { icon: "☀️", text: "Clear" },
    1: { icon: "🌤️", text: "Mostly clear" },
    2: { icon: "⛅", text: "Partly cloudy" },
    3: { icon: "☁️", text: "Overcast" },
    45: { icon: "🌫️", text: "Fog" },
    48: { icon: "🌫️", text: "Depositing rime fog" },
    51: { icon: "🌦️", text: "Drizzle (light)" },
    53: { icon: "🌦️", text: "Drizzle (moderate)" },
    55: { icon: "🌧️", text: "Drizzle (dense)" },
    61: { icon: "🌦️", text: "Rain (slight)" },
    63: { icon: "🌧️", text: "Rain (moderate)" },
    65: { icon: "🌧️", text: "Rain (heavy)" },
    71: { icon: "🌨️", text: "Snow (slight)" },
    73: { icon: "🌨️", text: "Snow (moderate)" },
    75: { icon: "❄️", text: "Snow (heavy)" },
    80: { icon: "🌦️", text: "Rain showers (slight)" },
    81: { icon: "🌧️", text: "Rain showers (moderate)" },
    82: { icon: "🌧️", text: "Rain showers (violent)" },
    95: { icon: "⛈️", text: "Thunderstorm" }
};

function codeToIconText(code) {
    return weatherCodeMap[code] || { icon: "🌡️", text: `Code ${code}` };
}
function fmtDate(iso) {
    const d = new Date(iso);
    return `${d.getMonth() + 1}/${d.getDate()}`;
}

form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    formError.textContent = '';
    locationInfo.textContent = '';
    currentEl.innerHTML = '';
    forecastEl.innerHTML = '';

    const q = cityInput.value.trim();
    if (!q) {
        formError.textContent = 'Please enter a city name.';
        cityInput.focus();
        return;
    }

    try {
        const geoURL = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=en&format=json`;
        const geoRes = await fetch(geoURL);
        if (!geoRes.ok) throw new Error('Geocoding failed');
        const geo = await geoRes.json();
        if (!geo.results || !geo.results.length) {
            formError.textContent = 'No matching city found. Try another search.';
            return;
        }
        const { name, country, latitude, longitude, admin1 } = geo.results[0];

        locationInfo.textContent = `Location: ${name}${admin1 ? ' · ' + admin1 : ''} · ${country} (${latitude.toFixed(2)}, ${longitude.toFixed(2)})`;

        const weatherURL = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;
        const wRes = await fetch(weatherURL);
        if (!wRes.ok) throw new Error('Weather request failed');
        const wx = await wRes.json();

        const cur = wx.current;
        const cc = codeToIconText(cur.weather_code);
        currentEl.innerHTML = `
      <div class="big">${cc.icon} ${cur.temperature_2m}°C · ${cc.text}</div>
      <div>Wind: ${cur.wind_speed_10m} km/h</div>
      <div>Local time: ${new Date(wx.current.time).toLocaleString()}</div>
    `;

        const days = wx.daily.time.slice(0, 5);
        const codes = wx.daily.weather_code.slice(0, 5);
        const tmax = wx.daily.temperature_2m_max.slice(0, 5);
        const tmin = wx.daily.temperature_2m_min.slice(0, 5);

        const frag = document.createDocumentFragment();
        days.forEach((d, i) => {
            const m = codeToIconText(codes[i]);
            const card = document.createElement('article');
            card.className = 'forecast-item';
            card.setAttribute('role', 'listitem');
            card.innerHTML = `
        <div class="day">${fmtDate(d)}</div>
        <div class="icon" aria-hidden="true" style="font-size:22px">${m.icon}</div>
        <div class="desc">${m.text}</div>
        <div class="temp">High ${tmax[i]}°C · Low ${tmin[i]}°C</div>
      `;
            frag.appendChild(card);
        });
        forecastEl.appendChild(frag);
    } catch (err) {
        console.error(err);
        formError.textContent = 'Something went wrong. Please try again.';
    }
});

window.addEventListener('DOMContentLoaded', () => {
    if (cityInput) {
        cityInput.value = 'Calgary';
        form?.dispatchEvent(new Event('submit'));
    }
});