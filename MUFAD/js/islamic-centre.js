
"use strict";

/* =========================================================
   MUFAD — ISLAMIC CENTRE
   Prayer Times | Adhan | Qibla | Hijri Calendar
   Authentic Duas & Adhkar | Tasbih

   Prayer calculations: AlAdhan API
   City search: Open-Meteo Geocoding
   Local progress: account-specific device storage
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const KEYS = {
    location: "mufad_islamic_location_v1",
    tasbih: "mufad_tasbih_v1",
    adhan: "mufad_adhan_enabled_v1",
    alerts: "mufad_adhan_alerts_v1"
  };

  const state = {
    userId: "device",
    location: null,
    timings: null,
    timezone: null,
    qiblaBearing: null,
    heading: null,
    audioUnlocked: false,
    adhanEnabled: false,
    lastPrayerKey: null,
    timer: null,
    lastReminderDate: null,
    tasbih: {
      dhikr: "SubhanAllah",
      count: 0,
      target: 100
    }
  };

  const prayerNames = [
    ["Fajr", "Fajr"],
    ["Dhuhr", "Dhuhr"],
    ["Asr", "Asr"],
    ["Maghrib", "Maghrib"],
    ["Isha", "Isha"]
  ];

  const duas = [
    {
      category: "quran",
      title: "Goodness in this world and the Hereafter",
      arabic: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
      translation: "Our Lord, give us good in this world and good in the Hereafter and protect us from the punishment of the Fire.",
      reference: "Qur'an 2:201"
    },
    {
      category: "quran",
      title: "Steadfastness of the heart",
      arabic: "رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ",
      translation: "Our Lord, let not our hearts deviate after You have guided us and grant us from Yourself mercy. Indeed, You are the Bestower.",
      reference: "Qur'an 3:8"
    },
    {
      category: "quran",
      title: "Increase me in knowledge",
      arabic: "رَبِّ زِدْنِي عِلْمًا",
      translation: "My Lord, increase me in knowledge.",
      reference: "Qur'an 20:114"
    },
    {
      category: "quran",
      title: "Seeking forgiveness",
      arabic: "رَبَّنَا ظَلَمْنَا أَنفُسَنَا وَإِن لَّمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ",
      translation: "Our Lord, we have wronged ourselves, and if You do not forgive us and have mercy upon us, we will surely be among the losers.",
      reference: "Qur'an 7:23"
    },
    {
      category: "dhikr",
      title: "SubhanAllahi wa bihamdihi",
      arabic: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
      translation: "Glory be to Allah and praise belongs to Him.",
      reference: "Sahih Muslim 2691 — 100 repetitions are mentioned."
    },
    {
      category: "dhikr",
      title: "The declaration of Tawhid",
      arabic: "لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ",
      translation: "There is no deity worthy of worship except Allah alone, without partner. To Him belongs the dominion and all praise, and He has power over all things.",
      reference: "Sahih al-Bukhari 3293; Sahih Muslim 2691"
    },
    {
      category: "dhikr",
      title: "Seeking forgiveness",
      arabic: "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ",
      translation: "I seek Allah's forgiveness and repent to Him.",
      reference: "Sahih al-Bukhari 6307 — the Prophet ﷺ reported saying this frequently."
    }
  ];

  const occasions = [
    ["1 Muharram", "Islamic New Year"],
    ["10 Muharram", "Day of Ashura"],
    ["12 Rabi al-Awwal", "Mawlid — observance varies"],
    ["27 Rajab", "Isra and Mi'raj — observance varies"],
    ["15 Sha'ban", "Mid-Sha'ban — observance varies"],
    ["1 Ramadan", "Beginning of Ramadan"],
    ["1 Shawwal", "Eid al-Fitr"],
    ["9 Dhul-Hijjah", "Day of Arafah"],
    ["10 Dhul-Hijjah", "Eid al-Adha"]
  ];

  /* ---------------- MESSAGE ---------------- */

  function message(text) {
    const element = $("centreMessage");
    if (element) element.textContent = text;
  }

  function showPrayerMessage(text, type = "") {
    const element = $("adhanStatus");
    if (!element) return;
    element.textContent = text;
    element.style.color = type === "error" ? "#b52d2d" : "";
  }

  /* ---------------- ACCOUNT-SCOPED STORAGE ---------------- */

  function storageKey(base) {
    return `${base}_${state.userId}`;
  }

  function readSavedLocation() {
    try {
      return JSON.parse(localStorage.getItem(storageKey(KEYS.location)) || "null");
    } catch {
      return null;
    }
  }

  function saveLocation(location) {
    state.location = location;

    try {
      localStorage.setItem(
        storageKey(KEYS.location),
        JSON.stringify(location)
      );
    } catch {
      message("Location could not be saved on this device.");
    }
  }

  async function initialiseAccount() {
    const db = window.supabaseClient;

    if (!db) return;

    try {
      const { data, error } = await db.auth.getSession();
      if (error) throw error;

      state.userId = data?.session?.user?.id || "device";
    } catch (error) {
      console.warn("MUFAD: Account context unavailable.", error);
    }

    loadTasbih();
    loadAdhanSetting();
  }

  /* ---------------- DATE DISPLAY ---------------- */

  function displayDates() {
    const now = new Date();

    $("todayLabel").textContent = new Intl.DateTimeFormat(
      "en-NG",
      { weekday: "long", day: "numeric", month: "long", year: "numeric" }
    ).format(now);

    $("gregorianDate").textContent = new Intl.DateTimeFormat(
      "en-NG",
      { day: "numeric", month: "long", year: "numeric" }
    ).format(now);

    try {
      const hijri = new Intl.DateTimeFormat(
        "en-TN-u-ca-islamic-umalqura",
        { day: "numeric", month: "long", year: "numeric" }
      ).format(now);

      $("hijriDate").textContent = hijri + " AH";
    } catch (error) {
      $("hijriDate").textContent =
        new Intl.DateTimeFormat(
          "en-TN-u-ca-islamic",
          { day: "numeric", month: "long", year: "numeric" }
        ).format(now) + " AH";
    }

    renderOccasions();
  }

  function renderOccasions() {
    const container = $("islamicOccasions");
    container.replaceChildren();

    occasions.forEach(([date, title]) => {
      const card = document.createElement("article");
      card.className = "occasion-card";

      const name = document.createElement("strong");
      name.textContent = title;

      const dateText = document.createElement("span");
      dateText.textContent = date + " AH";

      card.append(name, dateText);
      container.appendChild(card);
    });
  }

  /* ---------------- CITY SEARCH ---------------- */

  async function searchCity() {
    const query = $("cityInput").value.trim();

    if (!query) {
      message("Enter a city name first.");
      return;
    }

    const button = $("searchCity");
    button.disabled = true;
    button.textContent = "Searching…";

    try {
      const url =
        "https://geocoding-api.open-meteo.com/v1/search?name=" +
        encodeURIComponent(query) +
        "&count=5&language=en&format=json";

      const response = await fetch(url);
      if (!response.ok) throw new Error("City search failed.");

      const result = await response.json();
      const places = result.results || [];

      if (!places.length) {
        throw new Error("No matching city was found.");
      }

      const place = places[0];

      await setLocation({
        latitude: place.latitude,
        longitude: place.longitude,
        city: place.name,
        country: place.country || ""
      });

      message("Location updated to " + place.name + ".");
    } catch (error) {
      message(error.message || "Unable to find that city.");
    } finally {
      button.disabled = false;
      button.textContent = "Find city";
    }
  }

  /* ---------------- DEVICE LOCATION ---------------- */

  function useDeviceLocation() {
    if (!navigator.geolocation) {
      message("Location services are not supported by this browser.");
      return;
    }

    const button = $("useLocation");
    button.disabled = true;
    button.textContent = "Finding location…";

    navigator.geolocation.getCurrentPosition(
      async position => {
        try {
          await setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            city: "Current location",
            country: ""
          });

          message("Your current location has been loaded.");
        } catch (error) {
          message(error.message || "Could not load prayer times.");
        } finally {
          button.disabled = false;
          button.textContent = "Use my location";
        }
      },
      error => {
        button.disabled = false;
        button.textContent = "Use my location";

        const descriptions = {
          1: "Location permission was denied. You can search for your city instead.",
          2: "Your location could not be determined.",
          3: "Location request timed out."
        };

        message(descriptions[error.code] || "Unable to access location.");
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 300000 }
    );
  }

  /* ---------------- PRAYER TIMES ---------------- */

  async function setLocation(location) {
    const latitude = Number(location.latitude);
    const longitude = Number(location.longitude);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    ) {
      throw new Error("The location coordinates are invalid.");
    }

    saveLocation({
      latitude,
      longitude,
      city: location.city || "Selected location",
      country: location.country || ""
    });

    const label = [state.location.city, state.location.country]
      .filter(Boolean)
      .join(", ");

    $("locationLabel").textContent = label;

    await loadPrayerTimes();
    await loadQibla();
  }

  function getCleanTime(value) {
    return String(value || "").split(" ")[0].split("(")[0].trim();
  }

  function timeToMinutes(value) {
    const clean = getCleanTime(value);
    const parts = clean.split(":").map(Number);

    if (parts.length < 2 || parts.some(n => !Number.isFinite(n))) {
      return null;
    }

    return parts[0] * 60 + parts[1];
  }

  function getLocationClock() {
    const now = new Date();

    try {
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: state.timezone || undefined,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23"
      }).formatToParts(now);

      const hour = Number(parts.find(p => p.type === "hour").value);
      const minute = Number(parts.find(p => p.type === "minute").value);

      return {
        hour,
        minute,
        total: hour * 60 + minute
      };
    } catch {
      return {
        hour: now.getHours(),
        minute: now.getMinutes(),
        total: now.getHours() * 60 + now.getMinutes()
      };
    }
  }

  function formatTime(value) {
    const minutes = timeToMinutes(value);

    if (minutes === null) return "—";

    const hour = Math.floor(minutes / 60);
    const minute = minutes % 60;

    const date = new Date();
    date.setHours(hour, minute, 0, 0);

    return new Intl.DateTimeFormat("en", {
      hour: "numeric",
      minute: "2-digit"
    }).format(date);
  }

  async function loadPrayerTimes() {
    if (!state.location) return;

    const method = Number($("calculationMethod").value);
    const timestamp = Math.floor(Date.now() / 1000);

    $("prayerTimes").replaceChildren(
      createEmpty("Calculating prayer times…")
    );

    try {
      const url = new URL(
        `https://api.aladhan.com/v1/timings/${timestamp}`
      );

      url.searchParams.set("latitude", state.location.latitude);
      url.searchParams.set("longitude", state.location.longitude);
      url.searchParams.set("method", method);

      const response = await fetch(url);
      if (!response.ok) throw new Error("Prayer time service unavailable.");

      const result = await response.json();

      if (result.code !== 200 || !result.data?.timings) {
        throw new Error("Prayer times could not be calculated.");
      }

      state.timings = result.data.timings;
      state.timezone = result.data.meta?.timezone || null;

      $("prayerDate").textContent =
        result.data.date?.readable || "";

      renderPrayerTimes();
      updateNextPrayer();

      showPrayerMessage(
        "Prayer times loaded. Test the Adhan before enabling page reminders."
      );
    } catch (error) {
      $("prayerTimes").replaceChildren(
        createEmpty("Prayer times could not be loaded. Check your connection and try again.")
      );

      $("nextPrayerName").textContent = "Unavailable";
      $("nextPrayerCountdown").textContent = "Please retry your location.";

      showPrayerMessage(error.message || "Unable to load prayer times.", "error");
    }
  }

  function renderPrayerTimes() {
    const container = $("prayerTimes");
    container.replaceChildren();

    if (!state.timings) return;

    prayerNames.forEach(([key, label]) => {
      const card = document.createElement("article");
      card.className = "prayer-item";
      card.dataset.prayer = key;

      const name = document.createElement("strong");
      name.textContent = label;

      const time = document.createElement("time");
      time.textContent = formatTime(state.timings[key]);
      time.dateTime = getCleanTime(state.timings[key]);

      const status = document.createElement("small");
      status.textContent = "Daily prayer";

      card.append(name, time, status);
      container.appendChild(card);
    });
  }

  function getNextPrayer() {
    if (!state.timings) return null;

    const now = getLocationClock();

    for (const [key, label] of prayerNames) {
      const prayerMinute = timeToMinutes(state.timings[key]);

      if (prayerMinute !== null && prayerMinute > now.total) {
        return {
          key,
          label,
          minute: prayerMinute,
          difference: prayerMinute - now.total
        };
      }
    }

    const fajrMinute = timeToMinutes(state.timings.Fajr);

    if (fajrMinute === null) return null;

    return {
      key: "Fajr",
      label: "Fajr",
      minute: fajrMinute,
      difference: 1440 - now.total + fajrMinute
    };
  }

  function updateNextPrayer() {
    if (!state.timings) return;

    const next = getNextPrayer();

    if (!next) return;

    const hours = Math.floor(next.difference / 60);
    const minutes = next.difference % 60;

    $("nextPrayerName").textContent = next.label;
    $("nextPrayerCountdown").textContent =
      `Approximately ${hours}h ${minutes}m remaining`;

    document.querySelectorAll(".prayer-item").forEach(card => {
      card.classList.toggle(
        "next",
        card.dataset.prayer === next.key
      );
    });
  }

  /* ---------------- ADHAN AUDIO ---------------- */

  function loadAdhanSetting() {
    state.adhanEnabled =
      localStorage.getItem(storageKey(KEYS.adhan)) === "true";

    $("enableAdhan").textContent =
      state.adhanEnabled ? "Disable page reminders" : "Enable page reminders";
  }

  async function testAdhan() {
    const audio = $("adhanAudio");

    try {
      audio.pause();
      audio.currentTime = 0;

      await audio.play();

      state.audioUnlocked = true;

      showPrayerMessage(
        "Adhan audio is playing. If you can hear it, page reminders can be enabled."
      );
    } catch (error) {
      console.error("MUFAD Adhan playback:", error);

      showPrayerMessage(
        "Audio could not play. Check your internet connection and try again.",
        "error"
      );
    }
  }

  function stopAdhan() {
    const audio = $("adhanAudio");

    audio.pause();
    audio.currentTime = 0;

    showPrayerMessage("Adhan audio stopped.");
  }

  async function toggleAdhan() {
    if (!state.audioUnlocked) {
      showPrayerMessage(
        "Please test the Adhan audio first. Your browser requires a user interaction before audio can play.",
        "error"
      );
      return;
    }

    if (state.adhanEnabled) {
      state.adhanEnabled = false;
      localStorage.setItem(storageKey(KEYS.adhan), "false");

      $("enableAdhan").textContent = "Enable page reminders";
      showPrayerMessage("Page reminders have been disabled.");
      return;
    }

    if ("Notification" in window && Notification.permission === "default") {
      try {
        await Notification.requestPermission();
      } catch (error) {
        console.warn("Notification permission was not granted.", error);
      }
    }

    state.adhanEnabled = true;
    localStorage.setItem(storageKey(KEYS.adhan), "true");

    $("enableAdhan").textContent = "Disable page reminders";

    showPrayerMessage(
      "Page reminders are enabled. Keep this page open for prayer-time alerts."
    );
  }

  function getLocationDateKey() {
    const now = new Date();

    try {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: state.timezone || undefined,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }).formatToParts(now);

      const get = type => parts.find(p => p.type === type).value;

      return `${get("year")}-${get("month")}-${get("day")}`;
    } catch {
      return now.toISOString().slice(0, 10);
    }
  }

  function checkPrayerReminder() {
    if (!state.adhanEnabled || !state.timings) return;

    if (document.visibilityState === "hidden") return;

    const now = getLocationClock();
    const dateKey = getLocationDateKey();

    for (const [key, label] of prayerNames) {
      const prayerMinute = timeToMinutes(state.timings[key]);

      if (prayerMinute !== now.total) continue;

      const reminderKey = `${dateKey}_${key}`;
      const saved = localStorage.getItem(storageKey(KEYS.alerts));

      if (saved === reminderKey) return;

      localStorage.setItem(storageKey(KEYS.alerts), reminderKey);

      const audio = $("adhanAudio");

      audio.currentTime = 0;
      audio.play().catch(error => {
        console.warn("Automatic Adhan playback was blocked.", error);
        showPrayerMessage(
          `${label} time has arrived. Tap Test Adhan if audio did not play.`
        );
      });

      if ("Notification" in window && Notification.permission === "granted") {
        try {
          new Notification(`MUFAD — ${label} prayer`, {
            body: `It is time for ${label} prayer.`,
            icon: "images/nasfat-iba-logo.png"
          });
        } catch (error) {
          console.warn("Notification could not be displayed.", error);
        }
      }

      showPrayerMessage(`${label} prayer time has arrived.`);
      break;
    }
  }

  /* ---------------- QIBLA CALCULATION ---------------- */

  function calculateQibla(latitude, longitude) {
    const kaabaLatitude = 21.422487 * Math.PI / 180;
    const kaabaLongitude = 39.826206 * Math.PI / 180;

    const userLatitude = latitude * Math.PI / 180;
    const userLongitude = longitude * Math.PI / 180;

    const deltaLongitude = kaabaLongitude - userLongitude;

    const y = Math.sin(deltaLongitude);

    const x =
      Math.cos(userLatitude) * Math.tan(kaabaLatitude) -
      Math.sin(userLatitude) * Math.cos(deltaLongitude);

    const bearing = Math.atan2(y, x) * 180 / Math.PI;

    return (bearing + 360) % 360;
  }

  async function loadQibla() {
    if (!state.location) return;

    state.qiblaBearing = calculateQibla(
      state.location.latitude,
      state.location.longitude
    );

    $("qiblaBearing").textContent =
      `${state.qiblaBearing.toFixed(1)}°`;

    $("qiblaMessage").textContent =
      `From ${state.location.city}, the Qibla bearing is ${state.qiblaBearing.toFixed(1)}° clockwise from true north.`;

    updateCompass();
  }

  function updateCompass() {
    if (state.qiblaBearing === null) return;

    const heading = Number.isFinite(state.heading)
      ? state.heading
      : 0;

    $("compassNeedle").style.transform =
      `rotate(${state.qiblaBearing - heading}deg)`;
  }

  async function enableCompass() {
    if (!("DeviceOrientationEvent" in window)) {
      $("compassStatus").textContent =
        "This device does not provide a supported compass sensor.";
      return;
    }

    try {
      if (typeof DeviceOrientationEvent.requestPermission === "function") {
        const permission =
          await DeviceOrientationEvent.requestPermission();

        if (permission !== "granted") {
          throw new Error("Compass permission was not granted.");
        }
      }

      const handler = event => {
        let heading = null;

        if (Number.isFinite(event.webkitCompassHeading)) {
          heading = event.webkitCompassHeading;
        } else if (Number.isFinite(event.alpha)) {
          heading = 360 - event.alpha;
        }

        if (heading !== null) {
          state.heading = (heading + 360) % 360;
          updateCompass();

          $("compassStatus").textContent =
            "Compass sensor is active. Hold your phone flat and away from magnetic interference.";
        }
      };

      window.addEventListener("deviceorientationabsolute", handler, true);
      window.addEventListener("deviceorientation", handler, true);

      $("compassStatus").textContent =
        "Waiting for compass sensor readings…";
    } catch (error) {
      $("compassStatus").textContent =
        error.message || "Compass permission is unavailable.";
    }
  }

  /* ---------------- DUAS & ADHKAR ---------------- */

  function renderDuas(filter = "all") {
    const container = $("duaList");
    container.replaceChildren();

    const filtered = duas.filter(dua =>
      filter === "all" || dua.category === filter
    );

    filtered.forEach(dua => {
      const card = document.createElement("article");
      card.className = "dua-card";

      const title = document.createElement("h3");
      title.textContent = dua.title;

      const arabic = document.createElement("p");
      arabic.className = "dua-arabic";
      arabic.lang = "ar";
      arabic.dir = "rtl";
      arabic.textContent = dua.arabic;

      const translation = document.createElement("p");
      translation.className = "dua-translation";
      translation.textContent = dua.translation;

      const reference = document.createElement("div");
      reference.className = "dua-reference";
      reference.textContent = dua.reference;

      card.append(title, arabic, translation, reference);
      container.appendChild(card);
    });

    document.querySelectorAll(".filter-button").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.filter === filter
      );
    });
  }

  /* ---------------- TASBIH STORAGE ---------------- */

  function loadTasbih() {
    try {
      const saved = JSON.parse(
        localStorage.getItem(storageKey(KEYS.tasbih)) || "null"
      );

      if (saved && typeof saved === "object") {
        state.tasbih.dhikr =
          typeof saved.dhikr === "string"
            ? saved.dhikr
            : "SubhanAllah";

        state.tasbih.count =
          Number.isFinite(Number(saved.count))
            ? Math.max(0, Number(saved.count))
            : 0;

        state.tasbih.target =
          Number.isFinite(Number(saved.target))
            ? Math.max(1, Math.min(100000, Number(saved.target)))
            : 100;
      }
    } catch (error) {
      console.warn("MUFAD Tasbih data could not be read.", error);
    }

    $("dhikrChoice").value = state.tasbih.dhikr;

    if ([33, 100].includes(state.tasbih.target)) {
      $("tasbihTarget").value = String(state.tasbih.target);
      $("customTarget").hidden = true;
    } else {
      $("tasbihTarget").value = "custom";
      $("customTarget").hidden = false;
      $("customTarget").value = state.tasbih.target;
    }

    renderTasbih();
  }

  function saveTasbih() {
    try {
      localStorage.setItem(
        storageKey(KEYS.tasbih),
        JSON.stringify(state.tasbih)
      );

      $("tasbihSaved").textContent =
        "Your Tasbih progress is saved on this device.";
    } catch (error) {
      $("tasbihSaved").textContent =
        "Unable to save your progress on this device.";
    }
  }

  function getTasbihTarget() {
    const choice = $("tasbihTarget").value;

    if (choice === "custom") {
      const custom = Number($("customTarget").value);

      if (!Number.isInteger(custom) || custom < 1 || custom > 100000) {
        message("Enter a custom target between 1 and 100,000.");
        return null;
      }

      return custom;
    }

    return Number(choice);
  }

  function renderTasbih() {
    const count = state.tasbih.count;
    const target = state.tasbih.target;

    $("tasbihCount").textContent = String(count);
    $("tasbihProgressText").textContent =
      `${count} of ${target}`;

    $("tasbihProgressBar").style.width =
      `${Math.min(100, count / target * 100)}%`;
  }

  function incrementTasbih() {
    state.tasbih.count++;
    saveTasbih();
    renderTasbih();

    if (state.tasbih.count === state.tasbih.target) {
      message("Your selected Tasbih target has been reached. May Allah accept your remembrance.");
    }
  }

  function undoTasbih() {
    if (state.tasbih.count <= 0) return;

    state.tasbih.count--;
    saveTasbih();
    renderTasbih();
  }

  function resetTasbih() {
    if (state.tasbih.count > 0 &&
        !window.confirm("Reset your current Tasbih count?")) {
      return;
    }

    state.tasbih.count = 0;
    saveTasbih();
    renderTasbih();
    message("Tasbih counter reset.");
  }

  function changeDhikr() {
    state.tasbih.dhikr = $("dhikrChoice").value;
    state.tasbih.count = 0;
    saveTasbih();
    renderTasbih();
  }

  function changeTarget() {
    const target = getTasbihTarget();

    if (target === null) return;

    state.tasbih.target = target;
    saveTasbih();
    renderTasbih();
  }

  /* ---------------- HELPERS ---------------- */

  function createEmpty(text) {
    const element = document.createElement("div");
    element.className = "empty-state";
    element.textContent = text;
    return element;
  }

  /* ---------------- EVENT LISTENERS ---------------- */

  $("searchCity").addEventListener("click", searchCity);
  $("cityInput").addEventListener("keydown", event => {
    if (event.key === "Enter") searchCity();
  });

  $("useLocation").addEventListener("click", useDeviceLocation);
  $("qiblaLocation").addEventListener("click", useDeviceLocation);
  $("enableCompass").addEventListener("click", enableCompass);

  $("calculationMethod").addEventListener("change", loadPrayerTimes);

  $("testAdhan").addEventListener("click", testAdhan);
  $("stopAdhan").addEventListener("click", stopAdhan);
  $("enableAdhan").addEventListener("click", toggleAdhan);

  $("dhikrChoice").addEventListener("change", changeDhikr);
  $("tasbihTarget").addEventListener("change", () => {
    $("customTarget").hidden =
      $("tasbihTarget").value !== "custom";

    changeTarget();
  });

  $("customTarget").addEventListener("change", changeTarget);

  $("countTasbih").addEventListener("click", incrementTasbih);
  $("undoTasbih").addEventListener("click", undoTasbih);
  $("resetTasbih").addEventListener("click", resetTasbih);

  document.querySelectorAll(".filter-button").forEach(button => {
    button.addEventListener("click", () => {
      renderDuas(button.dataset.filter);
    });
  });

  document.querySelectorAll(".tool-nav a").forEach(link => {
    link.addEventListener("click", () => {
      document.querySelectorAll(".tool-nav a").forEach(item => {
        item.classList.remove("active");
      });

      link.classList.add("active");
    });
  });

  /* ---------------- START ---------------- */

  async function initialise() {
    displayDates();
    renderDuas();
    await initialiseAccount();

    const savedLocation = readSavedLocation();

    if (savedLocation) {
      try {
        await setLocation(savedLocation);
      } catch (error) {
        message("Saved location could not be loaded. Search for your city.");
      }
    } else {
      // A convenient starting location; users can choose another city.
      $("cityInput").value = "Lagos";
      try {
        await searchCity();
      } catch (error) {
        message("Search for your city to load prayer times.");
      }
    }

    if (state.timer) clearInterval(state.timer);

    state.timer = window.setInterval(() => {
      updateNextPrayer();
      checkPrayerReminder();
    }, 15000);
  }

  initialise();
});
