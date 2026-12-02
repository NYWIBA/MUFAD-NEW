
document.addEventListener("DOMContentLoaded", async function () {
    "use strict";

    // =====================================================
    // NYW IBA — SOLAT TIMES & ADHAN AUDIO
    // =====================================================

    const db = window.supabaseClient;

    const API_BASE = "https://api.aladhan.com/v1";
    const GEOCODING_API = "https://geocoding-api.open-meteo.com/v1/search";

    const elements = {
        locationName: document.getElementById("locationName"),
        locationDescription: document.getElementById("locationDescription"),
        detectLocationButton: document.getElementById("detectLocationButton"),
        manualLocationButton: document.getElementById("manualLocationButton"),
        refreshPrayerTimes: document.getElementById("refreshPrayerTimes"),
        cityInput: document.getElementById("cityInput"),
        countryInput: document.getElementById("countryInput"),
        gregorianDate: document.getElementById("gregorianDate"),
        hijriDate: document.getElementById("hijriDate"),
        nextPrayerName: document.getElementById("nextPrayerName"),
        nextPrayerCountdown: document.getElementById("nextPrayerCountdown"),
        nextPrayerMessage: document.getElementById("nextPrayerMessage"),
        prayerTimesMessage: document.getElementById("prayerTimesMessage"),
        calculationMethod: document.getElementById("calculationMethod"),
        notificationsEnabled: document.getElementById("notificationsEnabled"),
        adhanEnabled: document.getElementById("adhanEnabled"),
        savePrayerSettings: document.getElementById("savePrayerSettings"),
        settingsMessage: document.getElementById("settingsMessage"),
        adhanAudio: document.getElementById("adhanAudio"),
        testAdhanButton: document.getElementById("testAdhanButton"),
        stopAdhanButton: document.getElementById("stopAdhanButton")
    };

    const prayerElements = {
        Fajr: document.getElementById("fajrTime"),
        Sunrise: document.getElementById("sunriseTime"),
        Dhuhr: document.getElementById("dhuhrTime"),
        Asr: document.getElementById("asrTime"),
        Maghrib: document.getElementById("maghribTime"),
        Isha: document.getElementById("ishaTime")
    };

    const reminderNames = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
    const prayerNames = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

    const state = {
        user: null,
        location: null,
        timezone: null,
        calculationMethod: "auto",
        today: null,
        tomorrow: null,
        hijri: null,
        notificationKeys: new Set(),
        adhanKeys: new Set(),
        adhanAttemptKeys: new Set(),
        adhanPendingKeys: new Set(),
        adhanPromptKeys: new Set(),
        adhanRetryAfter: new Map(),
        countdownTimer: null,
        refreshTimer: null,
        loading: false,
        audioUnlocked: false,
        audioSourcePrayer: null
    };

    let notificationPermissionMessage = null;
    let enableNotificationsButton = null;

    // =====================================================
    // BASIC UTILITIES
    // =====================================================

    function showPrayerMessage(message) {
        elements.prayerTimesMessage.textContent = message;
    }

    function showSettingsMessage(message, isError) {
        elements.settingsMessage.textContent = message;
        elements.settingsMessage.style.color =
            isError ? "#b42318" : "#075c35";
    }

    function showAdhanMessage(message, isError) {
        const messageElement = document.getElementById(
            "adhanPlaybackMessage"
        );

        if (!messageElement) return;

        messageElement.textContent = message;
        messageElement.style.color =
            isError ? "#b42318" : "#075c35";
    }

    function formatDateForAPI(dateString) {
        const parts = dateString.split("-");
        return parts[2] + "-" + parts[1] + "-" + parts[0];
    }

    function addDays(dateString, numberOfDays) {
        const parts = dateString.split("-").map(Number);

        const date = new Date(
            Date.UTC(parts[0], parts[1] - 1, parts[2] + numberOfDays)
        );

        return date.getUTCFullYear() + "-" +
            String(date.getUTCMonth() + 1).padStart(2, "0") + "-" +
            String(date.getUTCDate()).padStart(2, "0");
    }

    function getDateInTimezone(timezone) {
        const parts = new Intl.DateTimeFormat("en-CA", {
            timeZone: timezone,
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).formatToParts(new Date());

        const values = {};

        parts.forEach(function (part) {
            if (part.type !== "literal") {
                values[part.type] = part.value;
            }
        });

        return values.year + "-" + values.month + "-" + values.day;
    }

    function getZonedParts(date, timezone) {
        const parts = new Intl.DateTimeFormat("en-GB", {
            timeZone: timezone,
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hourCycle: "h23"
        }).formatToParts(date);

        const values = {};

        parts.forEach(function (part) {
            if (part.type !== "literal") {
                values[part.type] = Number(part.value);
            }
        });

        return values;
    }

    function zonedTimeToDate(dateString, timeString, timezone) {
        const dateParts = dateString.split("-").map(Number);
        const timeMatch = timeString.match(/^(\d{1,2}):(\d{2})/);

        if (!timeMatch) {
            throw new Error("Invalid prayer time received.");
        }

        const hour = Number(timeMatch[1]);
        const minute = Number(timeMatch[2]);

        const desiredUTC = Date.UTC(
            dateParts[0],
            dateParts[1] - 1,
            dateParts[2],
            hour,
            minute,
            0
        );

        let result = new Date(desiredUTC);

        for (let i = 0; i < 3; i++) {
            const actual = getZonedParts(result, timezone);

            const actualUTC = Date.UTC(
                actual.year,
                actual.month - 1,
                actual.day,
                actual.hour,
                actual.minute,
                actual.second
            );

            result = new Date(result.getTime() + desiredUTC - actualUTC);
        }

        return result;
    }

    function cleanPrayerTime(value) {
        const match = String(value || "").match(/\d{1,2}:\d{2}/);

        if (!match) {
            throw new Error("A prayer time could not be read.");
        }

        return match[0];
    }

    function formatPrayerTime(value) {
        const clean = cleanPrayerTime(value);
        const parts = clean.split(":");

        let hour = Number(parts[0]);
        const minute = parts[1];
        const period = hour >= 12 ? "PM" : "AM";

        hour = hour % 12 || 12;

        return String(hour).padStart(2, "0") + ":" + minute + " " + period;
    }

    function getSelectedCalculationMethod() {
        const selected = elements.calculationMethod.value;

        if (selected !== "auto") {
            return Number(selected);
        }

        return 3;
    }

    // =====================================================
    // NOTIFICATION PERMISSION CONTROLS
    // =====================================================

    function notificationSupported() {
        return (
            "Notification" in window &&
            typeof Notification.requestPermission === "function"
        );
    }

    function showNotificationPermissionMessage(message, isError) {
        if (!notificationPermissionMessage) return;

        notificationPermissionMessage.textContent = message;
        notificationPermissionMessage.style.color =
            isError ? "#b42318" : "#075c35";
    }

    function updateNotificationControls() {
        if (!notificationSupported()) {
            elements.notificationsEnabled.checked = false;

            if (enableNotificationsButton) {
                enableNotificationsButton.disabled = true;
                enableNotificationsButton.textContent =
                    "Notifications Not Supported";
            }

            showNotificationPermissionMessage(
                "Your browser does not support web notifications. You can still use prayer times and Adhan audio while this page is active.",
                true
            );

            return;
        }

        const permission = Notification.permission;

        if (permission === "granted") {
            if (enableNotificationsButton) {
                enableNotificationsButton.disabled = false;
                enableNotificationsButton.textContent =
                    "Notifications Allowed";
            }

            showNotificationPermissionMessage(
                "Browser notification permission is enabled. Save your prayer settings to keep your reminder preferences.",
                false
            );

        } else if (permission === "denied") {
            if (enableNotificationsButton) {
                enableNotificationsButton.disabled = false;
                enableNotificationsButton.textContent =
                    "Open Browser Settings";
            }

            showNotificationPermissionMessage(
                "Notifications are blocked by your browser. Open Chrome site settings, allow notifications for this website, then return here.",
                true
            );

        } else {
            if (enableNotificationsButton) {
                enableNotificationsButton.disabled = false;
                enableNotificationsButton.textContent =
                    "Enable Browser Notifications";
            }

            showNotificationPermissionMessage(
                "Tap Enable Browser Notifications and choose Allow when your browser asks.",
                false
            );
        }
    }

    async function requestNotificationPermission() {
        if (!notificationSupported()) {
            showNotificationPermissionMessage(
                "This browser does not support web notifications.",
                true
            );
            return false;
        }

        if (!window.isSecureContext) {
            showNotificationPermissionMessage(
                "Notifications require a secure HTTPS website. Open the live NYW IBA website using HTTPS.",
                true
            );
            return false;
        }

        if (Notification.permission === "granted") {
            elements.notificationsEnabled.checked = true;

            showNotificationPermissionMessage(
                "Notifications are already allowed. Save your settings to enable your selected prayer reminders.",
                false
            );

            return true;
        }

        if (Notification.permission === "denied") {
            showNotificationPermissionMessage(
                "Permission was previously blocked. In Chrome, open the website settings, select Permissions, open Notifications and change the setting to Allow. Then reload this page.",
                true
            );

            return false;
        }

        try {
            showNotificationPermissionMessage(
                "Waiting for your browser notification permission...",
                false
            );

            const permission = await Notification.requestPermission();

            if (permission === "granted") {
                elements.notificationsEnabled.checked = true;

                showNotificationPermissionMessage(
                    "Notifications successfully allowed. Save your prayer settings to keep your preferences.",
                    false
                );

                return true;
            }

            elements.notificationsEnabled.checked = false;

            if (permission === "denied") {
                showNotificationPermissionMessage(
                    "You selected Block. Open Chrome site settings and change Notifications to Allow.",
                    true
                );
            } else {
                showNotificationPermissionMessage(
                    "Notification permission was not granted. You can try again.",
                    true
                );
            }

            return false;

        } catch (error) {
            console.error("Notification permission error:", error);

            showNotificationPermissionMessage(
                "Your browser could not open the notification permission request. Check the website's notification settings in Chrome.",
                true
            );

            return false;
        }
    }

    function initialiseNotificationControls() {
        const notificationInput = elements.notificationsEnabled;

        if (!notificationInput) return;

        const notificationRow = notificationInput.closest(
            ".solat-setting-row"
        );

        const controls = document.createElement("div");

        controls.style.marginTop = "12px";
        controls.style.width = "100%";

        enableNotificationsButton = document.createElement("button");
        enableNotificationsButton.type = "button";
        enableNotificationsButton.id = "enableNotificationsButton";
        enableNotificationsButton.textContent =
            "Enable Browser Notifications";

        enableNotificationsButton.style.padding = "11px 16px";
        enableNotificationsButton.style.border = "0";
        enableNotificationsButton.style.borderRadius = "8px";
        enableNotificationsButton.style.background = "#168B4B";
        enableNotificationsButton.style.color = "#ffffff";
        enableNotificationsButton.style.fontWeight = "600";
        enableNotificationsButton.style.cursor = "pointer";

        notificationPermissionMessage = document.createElement("p");
        notificationPermissionMessage.id =
            "notificationPermissionMessage";

        notificationPermissionMessage.setAttribute("role", "status");
        notificationPermissionMessage.setAttribute("aria-live", "polite");

        notificationPermissionMessage.style.margin = "10px 0 0";
        notificationPermissionMessage.style.lineHeight = "1.5";
        notificationPermissionMessage.style.fontSize = "14px";

        controls.appendChild(enableNotificationsButton);
        controls.appendChild(notificationPermissionMessage);

        if (notificationRow) {
            notificationRow.insertAdjacentElement("afterend", controls);
        } else {
            notificationInput.parentElement.appendChild(controls);
        }

        enableNotificationsButton.addEventListener(
            "click",
            async function () {
                await requestNotificationPermission();
            }
        );

        notificationInput.addEventListener("change", async function () {
            if (notificationInput.checked) {
                await requestNotificationPermission();
            } else {
                showNotificationPermissionMessage(
                    "Prayer notifications are switched off. Save your settings to keep this preference.",
                    false
                );
            }
        });

        updateNotificationControls();
    }

    // =====================================================
    // ADHAN AUDIO PLAYER
    // =====================================================

    function isAdhanAudioAvailable() {
        return Boolean(
            elements.adhanAudio &&
            typeof elements.adhanAudio.play === "function"
        );
    }

    async function playAdhan(source, prayerName) {
        if (!isAdhanAudioAvailable()) {
            showAdhanMessage(
                "The Adhan audio player could not be found. Check solat-times.html.",
                true
            );
            return false;
        }

        const audio = elements.adhanAudio;

        try {
            audio.pause();
            audio.currentTime = 0;

            state.audioSourcePrayer =
                source === "test"
                    ? "Test playback"
                    : prayerName || "Prayer time";

            const playback = audio.play();

            if (!playback || typeof playback.then !== "function") {
                showAdhanMessage(
                    "Your browser could not confirm audio playback.",
                    true
                );
                return false;
            }

            await playback;

            state.audioUnlocked = true;

            showAdhanMessage(
                source === "test"
                    ? "Adhan test playback is now playing."
                    : "Adhan is playing for " + prayerName + ".",
                false
            );

            return true;

        } catch (error) {
            console.error("Adhan audio playback failed:", error);

            showAdhanMessage(
                "Adhan playback was blocked or failed. Tap Test Adhan, check your device volume and try again.",
                true
            );

            return false;
        }
    }

    function stopAdhan() {
        if (!isAdhanAudioAvailable()) return;

        const audio = elements.adhanAudio;

        audio.pause();

        try {
            audio.currentTime = 0;
        } catch (error) {
            console.warn("Unable to reset Adhan audio:", error);
        }

        state.audioSourcePrayer = null;

        showAdhanMessage("Adhan playback stopped.", false);
    }

    function initialiseAdhanAudio() {
        if (!isAdhanAudioAvailable()) {
            showAdhanMessage(
                "Adhan audio player is missing. Check solat-times.html.",
                true
            );
            return;
        }

        elements.adhanAudio.preload = "auto";

        elements.adhanAudio.addEventListener("ended", function () {
            state.audioSourcePrayer = null;
            showAdhanMessage("Adhan playback completed.", false);
        });

        elements.adhanAudio.addEventListener("error", function () {
            state.audioSourcePrayer = null;

            showAdhanMessage(
                "Unable to load audio/adhan.ogg. Check that the recording exists in your project.",
                true
            );
        });

        elements.adhanAudio.addEventListener("playing", function () {
            if (!state.audioSourcePrayer) return;

            showAdhanMessage(
                state.audioSourcePrayer === "Test playback"
                    ? "Adhan test playback is now playing."
                    : "Adhan is playing for " + state.audioSourcePrayer + ".",
                false
            );
        });

        if (elements.testAdhanButton) {
            elements.testAdhanButton.addEventListener(
                "click",
                async function () {
                    elements.testAdhanButton.disabled = true;
                    elements.testAdhanButton.textContent = "Playing...";

                    const played = await playAdhan("test", null);

                    if (played) {
                        state.audioUnlocked = true;

                        // Check immediately in case a prayer time
                        // arrived while the user was testing audio.
                        if (state.today && state.tomorrow) {
                            updateNextPrayer();
                        }
                    }

                    elements.testAdhanButton.disabled = false;
                    elements.testAdhanButton.textContent = "▶ Test Adhan";
                }
            );
        }

        if (elements.stopAdhanButton) {
            elements.stopAdhanButton.addEventListener("click", stopAdhan);
        }

        showAdhanMessage(
            "Adhan audio is ready. Tap Test Adhan once to unlock automatic playback.",
            false
        );
    }

    // =====================================================
    // AUTHENTICATION
    // =====================================================

    async function loadAuthenticatedUser() {
        if (!db) {
            showSettingsMessage(
                "Supabase connection is unavailable. Check js/supabase.js.",
                true
            );
            return;
        }

        try {
            const { data, error } = await db.auth.getUser();

            if (error) throw error;

            state.user = data && data.user ? data.user : null;

        } catch (error) {
            console.error("Solat Times authentication error:", error);
            state.user = null;

            showSettingsMessage(
                "Unable to verify your account. Settings cannot be saved.",
                true
            );
        }
    }

    // =====================================================
    // LOAD MEMBER SETTINGS
    // =====================================================

    async function loadMemberSettings() {
        if (!db || !state.user) return;

        try {
            const { data, error } = await db
                .from("member_islamic_settings")
                .select("*")
                .eq("user_id", state.user.id)
                .maybeSingle();

            if (error) throw error;
            if (!data) return;

            state.location = (
                data.latitude !== null &&
                data.longitude !== null
            ) ? {
                latitude: Number(data.latitude),
                longitude: Number(data.longitude),
                city: data.city || "",
                state: data.state || "",
                country: data.country || "",
                source: data.location_source || "manual"
            } : null;

            state.calculationMethod = data.calculation_method || "auto";
            elements.calculationMethod.value = state.calculationMethod;

            elements.notificationsEnabled.checked =
                data.notifications_enabled === true;

            elements.adhanEnabled.checked =
                data.adhan_enabled === true;

            reminderNames.forEach(function (name) {
                const checkbox = document.getElementById(name + "Enabled");

                if (checkbox) {
                    checkbox.checked = data[name + "_enabled"] === true;
                }
            });

            updateNotificationControls();

            if (
                notificationSupported() &&
                Notification.permission !== "granted" &&
                elements.notificationsEnabled.checked
            ) {
                elements.notificationsEnabled.checked = false;

                showNotificationPermissionMessage(
                    "Your saved notification preference is on, but browser permission is not granted. Tap Enable Browser Notifications.",
                    true
                );
            }

            if (state.location) {
                updateLocationDisplay();
                showPrayerMessage("Loading your saved prayer location...");
                await loadPrayerTimes();
            }

        } catch (error) {
            console.error("Member Islamic settings error:", error);

            showSettingsMessage(
                "Unable to load your saved prayer settings.",
                true
            );
        }
    }

    // =====================================================
    // LOCATION DISPLAY
    // =====================================================

    function updateLocationDisplay() {
        if (!state.location) {
            elements.locationName.textContent = "Location not selected";
            elements.locationDescription.textContent =
                "Choose your location to calculate prayer times.";
            return;
        }

        const location = state.location;

        const nameParts = [
            location.city,
            location.state,
            location.country
        ].filter(Boolean);

        elements.locationName.textContent =
            nameParts.length ? nameParts.join(", ") : "GPS Location";

        elements.locationDescription.textContent =
            location.source === "gps"
                ? "Using your device's GPS location."
                : "Using your manually selected location.";
    }

    // =====================================================
    // GPS LOCATION
    // =====================================================

    async function reverseGeocode(latitude, longitude) {
        try {
            const url =
                "https://api.bigdatacloud.net/data/reverse-geocode-client" +
                "?latitude=" + encodeURIComponent(latitude) +
                "&longitude=" + encodeURIComponent(longitude) +
                "&localityLanguage=en";

            const response = await fetch(url);

            if (!response.ok) {
                throw new Error("Location lookup failed.");
            }

            const data = await response.json();

            return {
                city: data.city || data.locality ||
                    data.principalSubdivision || "",
                state: data.principalSubdivision || "",
                country: data.countryName || ""
            };

        } catch (error) {
            console.warn("Reverse geocoding unavailable:", error);

            return {
                city: "",
                state: "",
                country: ""
            };
        }
    }

    async function detectLocation() {
        if (!navigator.geolocation) {
            showPrayerMessage(
                "Your browser does not support location detection. Please enter your city manually."
            );
            return;
        }

        elements.detectLocationButton.disabled = true;
        elements.detectLocationButton.textContent = "Detecting location...";
        showPrayerMessage("Requesting your location...");

        navigator.geolocation.getCurrentPosition(
            async function (position) {
                try {
                    const latitude = position.coords.latitude;
                    const longitude = position.coords.longitude;

                    const details = await reverseGeocode(latitude, longitude);

                    state.location = {
                        latitude: latitude,
                        longitude: longitude,
                        city: details.city,
                        state: details.state,
                        country: details.country,
                        source: "gps"
                    };

                    state.timezone = null;

                    updateLocationDisplay();
                    await loadPrayerTimes();

                    showSettingsMessage(
                        "GPS location detected. Save your settings to keep this location.",
                        false
                    );

                } catch (error) {
                    console.error("GPS processing failed:", error);

                    showPrayerMessage(
                        "Unable to process your location. Please try again."
                    );

                } finally {
                    elements.detectLocationButton.disabled = false;
                    elements.detectLocationButton.textContent = "Use My Location";
                }
            },

            function (error) {
                console.error("GPS permission error:", error);

                let message =
                    "Location detection failed. Please enter your city manually.";

                if (error.code === 1) {
                    message =
                        "Location permission was denied. Enable location permission or enter your city manually.";
                }

                if (error.code === 3) {
                    message =
                        "Location detection timed out. Please try again.";
                }

                showPrayerMessage(message);

                elements.detectLocationButton.disabled = false;
                elements.detectLocationButton.textContent = "Use My Location";
            },

            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 300000
            }
        );
    }

    // =====================================================
    // MANUAL CITY LOCATION
    // =====================================================

    async function findManualLocation() {
        const city = elements.cityInput.value.trim();
        const country = elements.countryInput.value.trim();

        if (!city || !country) {
            showPrayerMessage("Please enter both your city and country.");
            return;
        }

        elements.manualLocationButton.disabled = true;
        elements.manualLocationButton.textContent = "Searching...";
        showPrayerMessage("Finding your selected city...");

        try {
            const url =
                GEOCODING_API +
                "?name=" + encodeURIComponent(city) +
                "&count=10&language=en&format=json";

            const response = await fetch(url);

            if (!response.ok) {
                throw new Error(
                    "The city search service is temporarily unavailable. Please try again."
                );
            }

            const result = await response.json();

            if (!result.results || result.results.length === 0) {
                throw new Error(
                    "We could not find that city. Check the spelling."
                );
            }

            const normalise = function (value) {
                return String(value || "")
                    .trim()
                    .toLowerCase()
                    .replace(/\s+/g, " ");
            };

            const requestedCountry = normalise(country);

            const match = result.results.find(function (item) {
                return normalise(item.country) === requestedCountry;
            });

            if (!match) {
                throw new Error(
                    "The city was found, but not in the country entered. Please check both entries."
                );
            }

            state.location = {
                latitude: Number(match.latitude),
                longitude: Number(match.longitude),
                city: match.name || city,
                state: match.admin1 || "",
                country: match.country || country,
                source: "manual"
            };

            state.timezone = match.timezone || null;

            updateLocationDisplay();

            await loadPrayerTimes();

            if (state.today) {
                showSettingsMessage(
                    "Location updated. Save your settings to keep it.",
                    false
                );
            }

        } catch (error) {
            console.error("Manual location error:", error);

            showPrayerMessage(
                error.message || "Unable to find your selected location."
            );

        } finally {
            elements.manualLocationButton.disabled = false;
            elements.manualLocationButton.textContent = "Apply Location";
        }
    }

    // =====================================================
    // PRAYER TIMES API
    // =====================================================

    async function fetchPrayerDay(dateString, method) {
        const apiDate = formatDateForAPI(dateString);

        const url =
            API_BASE +
            "/timings/" + apiDate +
            "?latitude=" + encodeURIComponent(state.location.latitude) +
            "&longitude=" + encodeURIComponent(state.location.longitude) +
            "&method=" + encodeURIComponent(method);

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Prayer-time service is unavailable.");
        }

        const result = await response.json();

        if (result.code !== 200 || !result.data) {
            throw new Error(
                result.status || "Prayer times could not be retrieved."
            );
        }

        return result.data;
    }

    async function loadPrayerTimes() {
        if (!state.location || state.loading) return;

        state.loading = true;
        showPrayerMessage("Calculating today's prayer times...");

        try {
            const method = getSelectedCalculationMethod();

            state.calculationMethod = elements.calculationMethod.value;

            const timezoneHint = state.timezone || "Africa/Lagos";

            const todayDate = getDateInTimezone(timezoneHint);
            const tomorrowDate = addDays(todayDate, 1);

            const todayData = await fetchPrayerDay(todayDate, method);

            const timezone =
                todayData.meta && todayData.meta.timezone
                    ? todayData.meta.timezone
                    : timezoneHint;

            state.timezone = timezone;

            const actualToday = getDateInTimezone(timezone);
            const actualTomorrow = addDays(actualToday, 1);

            if (actualToday !== todayDate) {
                state.today = await fetchPrayerDay(actualToday, method);
                state.tomorrow = await fetchPrayerDay(actualTomorrow, method);
            } else {
                state.today = todayData;
                state.tomorrow = await fetchPrayerDay(tomorrowDate, method);
            }

            state.hijri = state.today.date && state.today.date.hijri
                ? state.today.date.hijri
                : null;

            displayPrayerTimes();

            showPrayerMessage(
                "Prayer times successfully updated for " +
                (state.timezone || "your location") + "."
            );

        } catch (error) {
            console.error("Prayer times error:", error);

            showPrayerMessage(
                error.message ||
                "Unable to load prayer times. Check your internet connection."
            );

        } finally {
            state.loading = false;
        }
    }

    // =====================================================
    // DISPLAY PRAYER TIMES
    // =====================================================

    function displayPrayerTimes() {
        if (!state.today || !state.timezone) return;

        const timings = state.today.timings;

        Object.keys(prayerElements).forEach(function (prayer) {
            const element = prayerElements[prayer];

            if (element && timings[prayer]) {
                element.textContent = formatPrayerTime(timings[prayer]);
            }
        });

        const gregorian = state.today.date.gregorian;

        if (gregorian) {
            elements.gregorianDate.textContent =
                gregorian.weekday.en + ", " +
                gregorian.day + " " +
                gregorian.month.en + " " +
                gregorian.year;
        }

        if (state.hijri) {
            elements.hijriDate.textContent =
                state.hijri.day + " " +
                state.hijri.month.en + " " +
                state.hijri.year + " AH";
        }

        updateNextPrayer();
    }

    // =====================================================
    // NEXT PRAYER AND COUNTDOWN
    // =====================================================

    function getPrayerSchedule() {
        if (!state.today || !state.tomorrow || !state.timezone) return [];

        const schedule = [];

        const todayDate = getDateInTimezone(state.timezone);
        const tomorrowDate = addDays(todayDate, 1);

        prayerNames.forEach(function (prayer) {
            const time = state.today.timings[prayer];

            if (time) {
                schedule.push({
                    name: prayer,
                    date: todayDate,
                    time: cleanPrayerTime(time),
                    timestamp: zonedTimeToDate(
                        todayDate,
                        time,
                        state.timezone
                    ).getTime()
                });
            }
        });

        const fajrTomorrow = state.tomorrow.timings.Fajr;

        if (fajrTomorrow) {
            schedule.push({
                name: "Fajr",
                date: tomorrowDate,
                time: cleanPrayerTime(fajrTomorrow),
                timestamp: zonedTimeToDate(
                    tomorrowDate,
                    fajrTomorrow,
                    state.timezone
                ).getTime()
            });
        }

        return schedule.sort(function (a, b) {
            return a.timestamp - b.timestamp;
        });
    }

    function updateNextPrayer() {
        const schedule = getPrayerSchedule();

        if (!schedule.length) return;

        const now = Date.now();

        const nextPrayer = schedule.find(function (prayer) {
            return prayer.timestamp > now;
        });

        if (nextPrayer) {
            const remaining = Math.max(0, nextPrayer.timestamp - now);
            const totalSeconds = Math.floor(remaining / 1000);

            const hours = Math.floor(totalSeconds / 3600);
            const minutes = Math.floor((totalSeconds % 3600) / 60);
            const seconds = totalSeconds % 60;

            elements.nextPrayerName.textContent = nextPrayer.name;

            elements.nextPrayerCountdown.textContent =
                String(hours).padStart(2, "0") + ":" +
                String(minutes).padStart(2, "0") + ":" +
                String(seconds).padStart(2, "0");

            elements.nextPrayerMessage.textContent =
                "Next prayer: " +
                nextPrayer.name +
                " at " +
                formatPrayerTime(nextPrayer.time) + ".";

            document.querySelectorAll(".solat-prayer-card").forEach(
                function (card) {
                    card.classList.toggle(
                        "active",
                        card.dataset.prayer === nextPrayer.name
                    );
                }
            );
        }

        // Always process alerts, even if the next prayer is not found.
        processPrayerAlerts(schedule);
    }

    // =====================================================
    // PRAYER ALERTS AND AUTOMATIC ADHAN
    // =====================================================

    function processPrayerAlerts(schedule) {
        const now = Date.now();

        schedule.forEach(function (prayer) {
            const notificationKey = prayer.date + "-" + prayer.name;

            // Allow a 90-second window after the calculated prayer time.
            const isPrayerTime =
                now >= prayer.timestamp &&
                now < prayer.timestamp + 90000;

            if (!isPrayerTime) return;

            const adhanEnabled = elements.adhanEnabled.checked;

            // -------------------------------------------------
            // AUTOMATIC ADHAN
            // Independent of individual reminder checkboxes.
            // -------------------------------------------------

            if (
                adhanEnabled &&
                !state.adhanKeys.has(notificationKey) &&
                !state.adhanPendingKeys.has(notificationKey)
            ) {
                if (!state.audioUnlocked) {
                    if (!state.adhanPromptKeys.has(notificationKey)) {
                        state.adhanPromptKeys.add(notificationKey);

                        showAdhanMessage(
                            prayer.name +
                            " time has arrived. Tap Test Adhan once to unlock automatic audio playback. The system will keep checking during this prayer window.",
                            false
                        );
                    }

                } else if (isAdhanAudioAvailable()) {
                    const retryAfter =
                        state.adhanRetryAfter.get(notificationKey) || 0;

                    if (now >= retryAfter) {
                        if (elements.adhanAudio.paused) {
                            state.adhanPendingKeys.add(notificationKey);

                            playAdhan("automatic", prayer.name)
                                .then(function (played) {
                                    if (played) {
                                        state.adhanKeys.add(notificationKey);
                                        state.adhanAttemptKeys.add(notificationKey);
                                        state.adhanRetryAfter.delete(notificationKey);
                                    } else {
                                        // Retry after a short delay instead
                                        // of permanently abandoning this prayer.
                                        state.adhanRetryAfter.set(
                                            notificationKey,
                                            Date.now() + 15000
                                        );
                                    }
                                })
                                .catch(function (error) {
                                    console.error(
                                        "Automatic Adhan error:",
                                        error
                                    );

                                    state.adhanRetryAfter.set(
                                        notificationKey,
                                        Date.now() + 15000
                                    );
                                })
                                .finally(function () {
                                    state.adhanPendingKeys.delete(
                                        notificationKey
                                    );
                                });

                        } else {
                            // An Adhan is already playing, including
                            // a manual test that began at prayer time.
                            state.adhanKeys.add(notificationKey);
                            state.adhanAttemptKeys.add(notificationKey);

                            showAdhanMessage(
                                "Adhan audio is already playing.",
                                false
                            );
                        }
                    }
                }
            }

            // -------------------------------------------------
            // BROWSER NOTIFICATIONS
            // Individual reminder settings apply only here.
            // -------------------------------------------------

            const reminder = document.getElementById(
                prayer.name.toLowerCase() + "Enabled"
            );

            if (!reminder || !reminder.checked) return;

            if (!elements.notificationsEnabled.checked) return;
            if (!notificationSupported()) return;
            if (Notification.permission !== "granted") return;

            if (state.notificationKeys.has(notificationKey)) return;

            state.notificationKeys.add(notificationKey);

            const title = adhanEnabled
                ? "Prayer Time — " + prayer.name
                : "NYW IBA Prayer Reminder";

            const body = adhanEnabled
                ? "It is time for " + prayer.name + " prayer."
                : prayer.name + " prayer time has arrived.";

            try {
                new Notification(title, {
                    body: body,
                    icon: "images/nasfat-iba-logo.png",
                    tag: notificationKey
                });

            } catch (error) {
                console.error("Prayer notification failed:", error);
            }
        });
    }

    // =====================================================
    // SAVE PERSONAL SETTINGS
    // =====================================================

    async function savePrayerSettings() {
        if (!db) {
            showSettingsMessage("Supabase is not connected.", true);
            return;
        }

        if (!state.user) {
            showSettingsMessage(
                "Please sign in before saving personal prayer settings.",
                true
            );
            return;
        }

        if (!state.location) {
            showSettingsMessage(
                "Please select your location before saving.",
                true
            );
            return;
        }

        if (
            elements.notificationsEnabled.checked &&
            (
                !notificationSupported() ||
                Notification.permission !== "granted"
            )
        ) {
            elements.notificationsEnabled.checked = false;

            showNotificationPermissionMessage(
                "Allow browser notifications first. Your other prayer settings can still be saved.",
                true
            );
        }

        elements.savePrayerSettings.disabled = true;
        elements.savePrayerSettings.textContent = "Saving Settings...";

        showSettingsMessage("Saving your personal settings...", false);

        const settings = {
            user_id: state.user.id,
            location_source: state.location.source || "manual",
            latitude: state.location.latitude,
            longitude: state.location.longitude,
            city: state.location.city || null,
            state: state.location.state || null,
            country: state.location.country || null,
            timezone: state.timezone || null,
            calculation_method: elements.calculationMethod.value,
            notifications_enabled: elements.notificationsEnabled.checked,
            adhan_enabled: elements.adhanEnabled.checked,
            fajr_enabled: document.getElementById("fajrEnabled").checked,
            dhuhr_enabled: document.getElementById("dhuhrEnabled").checked,
            asr_enabled: document.getElementById("asrEnabled").checked,
            maghrib_enabled: document.getElementById("maghribEnabled").checked,
            isha_enabled: document.getElementById("ishaEnabled").checked,
            updated_at: new Date().toISOString()
        };

        try {
            const { error } = await db
                .from("member_islamic_settings")
                .upsert(settings, {
                    onConflict: "user_id"
                });

            if (error) throw error;

            showSettingsMessage(
                "Your prayer settings have been saved successfully.",
                false
            );

        } catch (error) {
            console.error("Saving prayer settings failed:", error);

            showSettingsMessage(
                error.message || "Unable to save your prayer settings.",
                true
            );

        } finally {
            elements.savePrayerSettings.disabled = false;
            elements.savePrayerSettings.textContent = "Save My Prayer Settings";
        }
    }

    // =====================================================
    // EVENT LISTENERS
    // =====================================================

    elements.detectLocationButton.addEventListener("click", detectLocation);
    elements.manualLocationButton.addEventListener("click", findManualLocation);

    elements.refreshPrayerTimes.addEventListener("click", async function () {
        if (!state.location) {
            showPrayerMessage(
                "Select your location before refreshing prayer times."
            );
            return;
        }

        await loadPrayerTimes();
    });

    elements.calculationMethod.addEventListener("change", async function () {
        if (state.location) {
            await loadPrayerTimes();
        }
    });

    elements.savePrayerSettings.addEventListener("click", savePrayerSettings);

    // Recheck prayer time immediately when the user returns
    // to the website or switches back to its browser tab.
    document.addEventListener("visibilitychange", function () {
        if (!document.hidden && state.today && state.tomorrow) {
            updateNextPrayer();
        }
    });

    window.addEventListener("focus", function () {
        if (state.today && state.tomorrow) {
            updateNextPrayer();
        }
    });

    // =====================================================
    // AUTOMATIC REFRESH
    // =====================================================

    function startPrayerClock() {
        if (state.countdownTimer) clearInterval(state.countdownTimer);
        if (state.refreshTimer) clearInterval(state.refreshTimer);

        state.countdownTimer = setInterval(function () {
            if (state.today && state.tomorrow) {
                updateNextPrayer();
            }
        }, 1000);

        state.refreshTimer = setInterval(async function () {
            if (!state.location) return;

            const expectedDate = getDateInTimezone(
                state.timezone || "Africa/Lagos"
            );

            const loadedDate = state.today &&
                state.today.date &&
                state.today.date.gregorian
                    ? state.today.date.gregorian.date
                    : "";

            if (loadedDate !== formatDateForAPI(expectedDate)) {
                await loadPrayerTimes();
            }
        }, 60000);
    }

    // =====================================================
    // INITIALISE
    // =====================================================

    async function initialiseSolatTimes() {
        initialiseNotificationControls();
        initialiseAdhanAudio();

        showPrayerMessage(
            "Preparing your personal prayer timetable..."
        );

        await loadAuthenticatedUser();
        await loadMemberSettings();

        startPrayerClock();

        if (!state.location) {
            showPrayerMessage(
                "Welcome. Use GPS or enter your city and country to view prayer times."
            );
        }
    }

    await initialiseSolatTimes();

});
