
document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    // =====================================================
    // NYW IBA — RAMADAN COMPANION
    // =====================================================

    const STORAGE_KEY = "nyw_iba_ramadan_progress_v1";

    // Estimated first day of Ramadan 1448 AH.
    // Subject to official moon sighting.
    const RAMADAN_START = new Date(2027, 1, 8, 0, 0, 0);

    const el = {
        countdownTitle: document.getElementById("ramadanCountdownTitle"),
        countdownDays: document.getElementById("countdownDays"),
        countdownHours: document.getElementById("countdownHours"),
        countdownMinutes: document.getElementById("countdownMinutes"),
        countdownSeconds: document.getElementById("countdownSeconds"),
        dateNote: document.getElementById("ramadanDateNote"),

        city: document.getElementById("ramadanCity"),
        country: document.getElementById("ramadanCountry"),
        findLocation: document.getElementById("findRamadanLocation"),
        locationStatus: document.getElementById("ramadanLocationStatus"),

        suhoor: document.getElementById("suhoorTime"),
        iftar: document.getElementById("iftarTime"),
        timetableDate: document.getElementById("timetableDate"),

        fastingDay: document.getElementById("fastingDay"),
        markFast: document.getElementById("markFastCompleted"),
        completedFasts: document.getElementById("completedFasts"),
        fastingProgress: document.getElementById("fastingProgress"),
        fastingMessage: document.getElementById("fastingProgressMessage"),
        fastingStatus: document.getElementById("fastingStatus"),

        deedsList: document.getElementById("dailyDeedsList"),
        deedsCompleted: document.getElementById("deedsCompleted"),

        goalInput: document.getElementById("ramadanGoalInput"),
        addGoal: document.getElementById("addRamadanGoal"),
        goalsList: document.getElementById("ramadanGoalsList")
    };

    const state = {
        completedFastingDays: {},
        dailyDeeds: {},
        goals: [],
        location: {
            city: "Lagos",
            country: "Nigeria"
        }
    };

    let countdownTimer = null;

    // =====================================================
    // STORAGE
    // =====================================================

    function saveProgress() {
        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(state)
            );
        } catch (error) {
            console.warn("Ramadan progress could not be saved:", error);
        }
    }

    function loadProgress() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);

            if (!saved) return;

            const data = JSON.parse(saved);

            if (!data || typeof data !== "object") return;

            if (
                data.completedFastingDays &&
                typeof data.completedFastingDays === "object"
            ) {
                state.completedFastingDays =
                    data.completedFastingDays;
            }

            if (
                data.dailyDeeds &&
                typeof data.dailyDeeds === "object"
            ) {
                state.dailyDeeds = data.dailyDeeds;
            }

            if (Array.isArray(data.goals)) {
                state.goals = data.goals
                    .filter(function (goal) {
                        return goal &&
                            typeof goal.text === "string" &&
                            typeof goal.completed === "boolean";
                    })
                    .slice(0, 100);
            }

            if (data.location && typeof data.location === "object") {
                if (typeof data.location.city === "string") {
                    state.location.city =
                        data.location.city.slice(0, 100);
                }

                if (typeof data.location.country === "string") {
                    state.location.country =
                        data.location.country.slice(0, 100);
                }
            }
        } catch (error) {
            console.warn("Ramadan progress could not be loaded:", error);
        }
    }

    // =====================================================
    // COUNTDOWN
    // =====================================================

    function updateCountdown() {
        const now = new Date();
        const difference = RAMADAN_START.getTime() - now.getTime();

        if (difference <= 0) {
            if (el.countdownTitle) {
                el.countdownTitle.textContent =
                    "Ramadan 1448 AH";
            }

            if (el.countdownDays) el.countdownDays.textContent = "00";
            if (el.countdownHours) el.countdownHours.textContent = "00";
            if (el.countdownMinutes) el.countdownMinutes.textContent = "00";
            if (el.countdownSeconds) el.countdownSeconds.textContent = "00";

            if (el.dateNote) {
                el.dateNote.textContent =
                    "The estimated start date has arrived. Follow the official moon-sighting announcement in your area.";
            }

            return;
        }

        const totalSeconds = Math.floor(difference / 1000);

        const days = Math.floor(totalSeconds / 86400);
        const hours = Math.floor((totalSeconds % 86400) / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        if (el.countdownTitle) {
            el.countdownTitle.textContent = "Ramadan is approaching";
        }

        if (el.countdownDays) {
            el.countdownDays.textContent = String(days).padStart(2, "0");
        }

        if (el.countdownHours) {
            el.countdownHours.textContent = String(hours).padStart(2, "0");
        }

        if (el.countdownMinutes) {
            el.countdownMinutes.textContent = String(minutes).padStart(2, "0");
        }

        if (el.countdownSeconds) {
            el.countdownSeconds.textContent = String(seconds).padStart(2, "0");
        }

        if (el.dateNote) {
            el.dateNote.textContent =
                "Expected 8 February 2027. Actual commencement depends on the moon sighting.";
        }
    }

    // =====================================================
    // DATE HELPERS
    // =====================================================

    function getTodayDate() {
        const now = new Date();

        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const day = String(now.getDate()).padStart(2, "0");

        return year + "-" + month + "-" + day;
    }

    function getApiDate() {
        const now = new Date();

        const day = String(now.getDate()).padStart(2, "0");
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const year = now.getFullYear();

        return day + "-" + month + "-" + year;
    }

    function formatDisplayDate(date) {
        return date.toLocaleDateString("en-NG", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }

    function formatTime(time) {
        if (!time) return "--:--";

        const match = String(time).match(/^(\d{1,2}):(\d{2})/);

        if (!match) return "--:--";

        let hours = Number(match[1]);
        const minutes = match[2];

        const period = hours >= 12 ? "PM" : "AM";

        hours = hours % 12 || 12;

        return String(hours).padStart(2, "0") +
            ":" + minutes + " " + period;
    }

    // =====================================================
    // LOCATION AND PRAYER TIMETABLE
    // =====================================================

    async function loadTimetable(city, country) {
        if (!city || !country) {
            if (el.locationStatus) {
                el.locationStatus.textContent =
                    "Please enter both your city and country.";
            }

            return;
        }

        if (el.findLocation) {
            el.findLocation.disabled = true;
            el.findLocation.textContent = "Loading...";
        }

        if (el.locationStatus) {
            el.locationStatus.textContent =
                "Loading prayer times for " + city + "...";
        }

        try {
            const url =
                "https://api.aladhan.com/v1/timingsByCity/" +
                encodeURIComponent(getApiDate()) +
                "?city=" + encodeURIComponent(city) +
                "&country=" + encodeURIComponent(country) +
                "&method=3";

            const response = await fetch(url);

            if (!response.ok) {
                throw new Error("Prayer timetable service is unavailable.");
            }

            const result = await response.json();

            if (
                result.code !== 200 ||
                !result.data ||
                !result.data.timings
            ) {
                throw new Error("Prayer times could not be found.");
            }

            const timings = result.data.timings;

            if (!timings.Fajr || !timings.Maghrib) {
                throw new Error("Required prayer times are unavailable.");
            }

            state.location.city = city;
            state.location.country = country;

            if (el.suhoor) {
                el.suhoor.textContent = formatTime(timings.Fajr);
            }

            if (el.iftar) {
                el.iftar.textContent = formatTime(timings.Maghrib);
            }

            if (el.timetableDate) {
                el.timetableDate.textContent =
                    "Prayer times for " + city + ", " + country +
                    " · " + formatDisplayDate(new Date()) +
                    " · Calculation: Muslim World League";
            }

            if (el.locationStatus) {
                el.locationStatus.textContent =
                    "Prayer times successfully loaded for " +
                    city + ", " + country + ".";
            }

            saveProgress();

        } catch (error) {
            console.error("Ramadan timetable error:", error);

            if (el.locationStatus) {
                el.locationStatus.textContent =
                    "Unable to load prayer times. Check your city, country and internet connection, then try again.";
            }

            if (el.suhoor) el.suhoor.textContent = "--:--";
            if (el.iftar) el.iftar.textContent = "--:--";

        } finally {
            if (el.findLocation) {
                el.findLocation.disabled = false;
                el.findLocation.textContent = "Find Location";
            }
        }
    }

    async function findLocation() {
        const city = el.city ? el.city.value.trim() : "";
        const country = el.country ? el.country.value.trim() : "";

        if (!city || !country) {
            if (el.locationStatus) {
                el.locationStatus.textContent =
                    "Enter both your city and country.";
            }

            return;
        }

        if (el.findLocation) {
            el.findLocation.disabled = true;
            el.findLocation.textContent = "Checking...";
        }

        if (el.locationStatus) {
            el.locationStatus.textContent =
                "Checking your location...";
        }

        try {
            const geocodeUrl =
                "https://geocoding-api.open-meteo.com/v1/search" +
                "?name=" + encodeURIComponent(city) +
                "&count=10&language=en&format=json";

            const response = await fetch(geocodeUrl);

            if (!response.ok) {
                throw new Error("Location service is unavailable.");
            }

            const result = await response.json();

            const matches = result.results || [];

            const match = matches.find(function (place) {
                return (
                    place.name.toLowerCase() === city.toLowerCase() &&
                    place.country.toLowerCase() === country.toLowerCase()
                );
            }) || matches.find(function (place) {
                return place.country.toLowerCase() === country.toLowerCase();
            });

            if (!match) {
                throw new Error(
                    "We could not verify that city in the selected country."
                );
            }

            await loadTimetable(match.name, match.country);

        } catch (error) {
            console.error("Location error:", error);

            if (el.locationStatus) {
                el.locationStatus.textContent = error.message ||
                    "Unable to verify your location.";
            }

            if (el.findLocation) {
                el.findLocation.disabled = false;
                el.findLocation.textContent = "Find Location";
            }
        }
    }

    // =====================================================
    // FASTING TRACKER
    // =====================================================

    function populateFastingDays() {
        if (!el.fastingDay) return;

        el.fastingDay.innerHTML =
            '<option value="">Choose a day</option>';

        for (let day = 1; day <= 30; day++) {
            const option = document.createElement("option");

            option.value = String(day);
            option.textContent = "Ramadan Day " + day;

            el.fastingDay.appendChild(option);
        }
    }

    function updateFastingDisplay() {
        const completed = Object.keys(state.completedFastingDays)
            .filter(function (day) {
                return state.completedFastingDays[day] === true;
            }).length;

        const total = Math.min(completed, 30);
        const percentage = (total / 30) * 100;

        if (el.completedFasts) {
            el.completedFasts.textContent = total + " / 30";
        }

        if (el.fastingProgress) {
            el.fastingProgress.style.width = percentage + "%";
        }

        if (el.fastingMessage) {
            if (total === 30) {
                el.fastingMessage.textContent =
                    "Alhamdulillah! All 30 fasting days have been recorded.";
            } else if (total === 0) {
                el.fastingMessage.textContent =
                    "Your fasting journey starts here.";
            } else {
                el.fastingMessage.textContent =
                    total + " fasting days recorded. Keep going!";
            }
        }

        const selectedDay = el.fastingDay
            ? el.fastingDay.value
            : "";

        if (el.markFast) {
            el.markFast.textContent =
                selectedDay &&
                state.completedFastingDays[selectedDay]
                    ? "Remove Completed Status"
                    : "Mark Fast as Completed";
        }
    }

    function toggleFast() {
        const day = el.fastingDay ? el.fastingDay.value : "";

        if (!day) {
            if (el.fastingStatus) {
                el.fastingStatus.textContent =
                    "Please select a Ramadan day first.";
            }

            return;
        }

        if (state.completedFastingDays[day]) {
            delete state.completedFastingDays[day];

            if (el.fastingStatus) {
                el.fastingStatus.textContent =
                    "Ramadan Day " + day +
                    " has been removed from completed fasts.";
            }
        } else {
            state.completedFastingDays[day] = true;

            if (el.fastingStatus) {
                el.fastingStatus.textContent =
                    "Alhamdulillah! Ramadan Day " +
                    day + " has been recorded.";
            }
        }

        saveProgress();
        updateFastingDisplay();
    }

    // =====================================================
    // DAILY GOOD DEEDS
    // =====================================================

    function getTodayDeeds() {
        const today = getTodayDate();

        if (
            !state.dailyDeeds[today] ||
            typeof state.dailyDeeds[today] !== "object"
        ) {
            state.dailyDeeds[today] = {};
        }

        return state.dailyDeeds[today];
    }

    function updateDeedsDisplay() {
        if (!el.deedsList) return;

        const todayDeeds = getTodayDeeds();

        const checkboxes =
            el.deedsList.querySelectorAll("[data-deed]");

        let completed = 0;

        checkboxes.forEach(function (checkbox) {
            const key = checkbox.dataset.deed;
            const isChecked = todayDeeds[key] === true;

            checkbox.checked = isChecked;

            if (isChecked) completed++;
        });

        if (el.deedsCompleted) {
            el.deedsCompleted.textContent =
                completed + " / " + checkboxes.length;
        }
    }

    function setupDeeds() {
        if (!el.deedsList) return;

        el.deedsList.addEventListener("change", function (event) {
            const checkbox = event.target.closest("[data-deed]");

            if (!checkbox) return;

            const todayDeeds = getTodayDeeds();

            todayDeeds[checkbox.dataset.deed] = checkbox.checked;

            saveProgress();
            updateDeedsDisplay();
        });

        updateDeedsDisplay();
    }

    // =====================================================
    // PERSONAL RAMADAN GOALS
    // =====================================================

    function renderGoals() {
        if (!el.goalsList) return;

        el.goalsList.replaceChildren();

        if (state.goals.length === 0) {
            const empty = document.createElement("p");

            empty.className = "empty-goals";
            empty.textContent =
                "Your personal Ramadan goals will appear here.";

            el.goalsList.appendChild(empty);
            return;
        }

        state.goals.forEach(function (goal, index) {
            const item = document.createElement("div");
            item.className = "goal-item";

            if (goal.completed) {
                item.classList.add("completed");
            }

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.checked = goal.completed;
            checkbox.setAttribute("aria-label", "Mark goal completed");

            checkbox.addEventListener("change", function () {
                state.goals[index].completed = checkbox.checked;

                saveProgress();
                renderGoals();
            });

            const text = document.createElement("span");
            text.textContent = goal.text;

            const remove = document.createElement("button");
            remove.type = "button";
            remove.className = "goal-delete";
            remove.textContent = "×";
            remove.setAttribute("aria-label", "Delete goal");

            remove.addEventListener("click", function () {
                state.goals.splice(index, 1);

                saveProgress();
                renderGoals();
            });

            item.appendChild(checkbox);
            item.appendChild(text);
            item.appendChild(remove);

            el.goalsList.appendChild(item);
        });
    }

    function addGoal() {
        const goalText = el.goalInput
            ? el.goalInput.value.trim()
            : "";

        if (!goalText) {
            if (el.goalInput) el.goalInput.focus();
            return;
        }

        if (state.goals.length >= 100) {
            return;
        }

        state.goals.push({
            text: goalText.slice(0, 150),
            completed: false
        });

        if (el.goalInput) {
            el.goalInput.value = "";
        }

        saveProgress();
        renderGoals();
    }

    // =====================================================
    // EVENT LISTENERS
    // =====================================================

    if (el.findLocation) {
        el.findLocation.addEventListener("click", findLocation);
    }

    if (el.markFast) {
        el.markFast.addEventListener("click", toggleFast);
    }

    if (el.fastingDay) {
        el.fastingDay.addEventListener("change", updateFastingDisplay);
    }

    if (el.addGoal) {
        el.addGoal.addEventListener("click", addGoal);
    }

    if (el.goalInput) {
        el.goalInput.addEventListener("keydown", function (event) {
            if (event.key === "Enter") {
                event.preventDefault();
                addGoal();
            }
        });
    }

    // =====================================================
    // INITIALIZATION
    // =====================================================

    loadProgress();

    if (el.city) {
        el.city.value = state.location.city;
    }

    if (el.country) {
        el.country.value = state.location.country;
    }

    populateFastingDays();
    updateFastingDisplay();
    setupDeeds();
    renderGoals();

    updateCountdown();

    countdownTimer = window.setInterval(updateCountdown, 1000);

    // Load today's Suhoor and Iftar times for the saved city.
    loadTimetable(
        state.location.city,
        state.location.country
    );

    console.log("NYW IBA Ramadan Companion initialized successfully.");
});
