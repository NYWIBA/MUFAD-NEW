
document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    // =====================================================
    // NYW IBA — ISLAMIC CALENDAR
    // Hijri dates supplied by AlAdhan Islamic Calendar API
    // =====================================================

    const API = "https://api.aladhan.com/v1";

    const $ = id => document.getElementById(id);

    const calendarGrid = $("calendarGrid");
    const hijriMonthName = $("hijriMonthName");
    const gregorianMonthName = $("gregorianMonthName");

    const todayHijriDate = $("todayHijriDate");
    const todayGregorianDate = $("todayGregorianDate");
    const todayHijriDay = $("todayHijriDay");

    const selectedHijriDate = $("selectedHijriDate");
    const selectedGregorianDate = $("selectedGregorianDate");
    const selectedDateEvent = $("selectedDateEvent");

    const islamicEvents = $("islamicEvents");

    const gregorianInput = $("gregorianInput");
    const conversionResult = $("conversionResult");

    const todayButton = $("todayButton");
    const previousMonth = $("previousMonth");
    const nextMonth = $("nextMonth");
    const convertDateButton = $("convertDateButton");

    const today = new Date();
    today.setHours(12, 0, 0, 0);

    let currentHijriMonth = null;
    let currentHijriYear = null;

    let selectedDate = null;
    let monthEntries = [];
    let loadingRequest = 0;

    const monthNames = [
        "Muharram",
        "Safar",
        "Rabi al-Awwal",
        "Rabi al-Thani",
        "Jumada al-Awwal",
        "Jumada al-Thani",
        "Rajab",
        "Sha'ban",
        "Ramadan",
        "Shawwal",
        "Dhul Qi'dah",
        "Dhul Hijjah"
    ];

    // =====================================================
    // IMPORTANT ISLAMIC OCCASIONS
    // =====================================================

    const occasions = [
        {
            month: 1,
            day: 1,
            name: "Islamic New Year",
            description: "Beginning of the month of Muharram and a new Hijri year."
        },
        {
            month: 1,
            day: 10,
            name: "Day of Ashura",
            description: "A recommended day of fasting in the month of Muharram."
        },
        {
            month: 3,
            day: 12,
            name: "12th Rabi al-Awwal",
            description: "Observed by some Muslim communities in remembrance of the Prophet Muhammad ﷺ. Its observance and significance are understood differently among Muslims."
        },
        {
            month: 7,
            day: 27,
            name: "27th Rajab",
            description: "Commonly associated with Isra and Mi'raj. The exact historical date is not established with certainty."
        },
        {
            month: 8,
            day: 15,
            name: "15th Sha'ban",
            description: "A night regarded as significant by some Muslim communities. Practices and scholarly views differ."
        },
        {
            month: 9,
            day: 1,
            name: "Beginning of Ramadan",
            description: "Beginning of the blessed month of fasting, subject to the accepted moon-sighting decision."
        },
        {
            month: 9,
            day: 17,
            name: "17th Ramadan",
            description: "Traditionally associated with the Battle of Badr."
        },
        {
            month: 10,
            day: 1,
            name: "Eid al-Fitr",
            description: "The festival marking the completion of Ramadan."
        },
        {
            month: 12,
            day: 9,
            name: "Day of Arafah",
            description: "A special day of worship and supplication during Hajj. Fasting is recommended for non-pilgrims."
        },
        {
            month: 12,
            day: 10,
            name: "Eid al-Adha",
            description: "The festival of sacrifice, beginning on the tenth of Dhul Hijjah."
        },
        {
            month: 12,
            day: 11,
            name: "First Day of Tashreeq",
            description: "One of the days of Tashreeq following Eid al-Adha."
        },
        {
            month: 12,
            day: 12,
            name: "Second Day of Tashreeq",
            description: "A day of remembrance and gratitude to Allah."
        },
        {
            month: 12,
            day: 13,
            name: "Third Day of Tashreeq",
            description: "The final day of Tashreeq."
        }
    ];

    // =====================================================
    // GENERAL DATE HELPERS
    // =====================================================

    function formatGregorian(date) {
        return new Intl.DateTimeFormat("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric"
        }).format(date);
    }

    function formatGregorianMonth(date) {
        return new Intl.DateTimeFormat("en", {
            month: "long",
            year: "numeric"
        }).format(date);
    }

    function getWeekday(date) {
        return new Intl.DateTimeFormat("en", {
            weekday: "long"
        }).format(date);
    }

    function sameDay(a, b) {
        return a &&
            b &&
            a.getFullYear() === b.getFullYear() &&
            a.getMonth() === b.getMonth() &&
            a.getDate() === b.getDate();
    }

    function parseApiDate(value) {
        if (!value) return null;

        const parts = value.split("-");

        if (parts.length !== 3) return null;

        const day = Number(parts[0]);
        const month = Number(parts[1]);
        const year = Number(parts[2]);

        const date = new Date(year, month - 1, day, 12, 0, 0);

        if (
            date.getFullYear() !== year ||
            date.getMonth() !== month - 1 ||
            date.getDate() !== day
        ) {
            return null;
        }

        return date;
    }

    function formatHijri(entry) {
        if (!entry || !entry.hijri) return "Hijri date unavailable";

        const h = entry.hijri;

        const day = h.day;
        const month = h.month.en;
        const year = h.year;

        return day + " " + month + " " + year + " AH";
    }

    function getEvent(month, day) {
        return occasions.filter(event =>
            event.month === Number(month) &&
            event.day === Number(day)
        );
    }

    function showError(message) {
        calendarGrid.innerHTML = "";

        const error = document.createElement("div");
        error.className = "calendar-loading";
        error.textContent = message;

        calendarGrid.appendChild(error);
    }

    // =====================================================
    // API REQUEST
    // =====================================================

    async function apiRequest(endpoint) {
        const response = await fetch(API + endpoint);

        if (!response.ok) {
            throw new Error("Calendar service is unavailable.");
        }

        const result = await response.json();

        if (
            result.code !== 200 ||
            !result.data
        ) {
            throw new Error("Unable to retrieve calendar information.");
        }

        return result.data;
    }

    function getGregorianApiDate(date) {
        const day = String(date.getDate()).padStart(2, "0");
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const year = date.getFullYear();

        return day + "-" + month + "-" + year;
    }

    // =====================================================
    // TODAY'S HIJRI DATE
    // =====================================================

    async function loadToday() {
        todayHijriDate.textContent = "Loading Hijri date...";
        todayGregorianDate.textContent = formatGregorian(today);
        todayHijriDay.textContent = getWeekday(today);

        try {
            const data = await apiRequest(
                "/gToH/" + getGregorianApiDate(today) +
                "?calendarMethod=UAQ&adjustment=0"
            );

            todayHijriDate.textContent =
                formatHijri(data);

            if (data.hijri && data.hijri.weekday) {
                todayHijriDay.textContent =
                    data.hijri.weekday.en || getWeekday(today);
            }

            currentHijriMonth = Number(data.hijri.month.number);
            currentHijriYear = Number(data.hijri.year);

            return data;
        } catch (error) {
            todayHijriDate.textContent =
                "Unable to load Hijri date";

            todayHijriDay.textContent =
                "Please check your internet connection.";

            throw error;
        }
    }

    // =====================================================
    // SELECTED DATE
    // =====================================================

    function displaySelectedDate(entry) {
        if (!entry) return;

        selectedDate = parseApiDate(entry.gregorian.date);

        if (!selectedDate) return;

        selectedHijriDate.textContent =
            formatHijri(entry);

        selectedGregorianDate.textContent =
            formatGregorian(selectedDate);

        const events = getEvent(
            entry.hijri.month.number,
            entry.hijri.day
        );

        selectedDateEvent.textContent = events.length
            ? events.map(event => event.name).join(" · ")
            : "No listed Islamic occasion for this date.";

        renderCalendar();
    }

    // =====================================================
    // CALENDAR MONTH HEADING
    // =====================================================

    function displayMonthHeading() {
        hijriMonthName.textContent =
            monthNames[currentHijriMonth - 1] +
            " " +
            currentHijriYear +
            " AH";

        if (monthEntries.length) {
            const first = parseApiDate(
                monthEntries[0].gregorian.date
            );

            const last = parseApiDate(
                monthEntries[monthEntries.length - 1].gregorian.date
            );

            gregorianMonthName.textContent =
                formatGregorianMonth(first) +
                " – " +
                formatGregorianMonth(last);
        }
    }

    // =====================================================
    // RENDER HIJRI CALENDAR
    // =====================================================

    function renderCalendar() {
        calendarGrid.innerHTML = "";

        displayMonthHeading();

        if (!monthEntries.length) {
            showError("No calendar dates are available.");
            return;
        }

        const firstDate = parseApiDate(
            monthEntries[0].gregorian.date
        );

        if (!firstDate) {
            showError("Unable to read calendar dates.");
            return;
        }

        const firstWeekday = firstDate.getDay();

        for (let i = 0; i < firstWeekday; i++) {
            const empty = document.createElement("div");
            empty.className = "calendar-empty";
            calendarGrid.appendChild(empty);
        }

        monthEntries.forEach(function (entry) {
            const gregorianDate = parseApiDate(
                entry.gregorian.date
            );

            if (!gregorianDate) return;

            const button = document.createElement("button");

            button.type = "button";
            button.className = "calendar-day";

            button.setAttribute(
                "aria-label",
                formatHijri(entry) +
                ", " +
                formatGregorian(gregorianDate)
            );

            const hijriDay = Number(entry.hijri.day);
            const hijriMonth = Number(entry.hijri.month.number);

            if (sameDay(gregorianDate, today)) {
                button.classList.add("is-today");
            }

            if (sameDay(gregorianDate, selectedDate)) {
                button.classList.add("is-selected");
            }

            if (gregorianDate.getDay() === 5) {
                button.classList.add("is-friday");
            }

            const events = getEvent(hijriMonth, hijriDay);

            if (events.length) {
                button.classList.add("has-event");
                button.title = events.map(e => e.name).join(", ");
            }

            const hijriNumber = document.createElement("span");
            hijriNumber.className = "hijri-number";
            hijriNumber.textContent = hijriDay;

            const gregorianNumber = document.createElement("span");
            gregorianNumber.className = "gregorian-number";
            gregorianNumber.textContent = gregorianDate.getDate();

            button.appendChild(hijriNumber);
            button.appendChild(gregorianNumber);

            button.addEventListener("click", function () {
                displaySelectedDate(entry);
            });

            calendarGrid.appendChild(button);
        });

        const remainder = calendarGrid.children.length % 7;

        if (remainder) {
            for (let i = 0; i < 7 - remainder; i++) {
                const empty = document.createElement("div");
                empty.className = "calendar-empty";
                calendarGrid.appendChild(empty);
            }
        }
    }

    // =====================================================
    // LOAD A COMPLETE HIJRI MONTH
    // =====================================================

    async function loadHijriMonth(month, year) {
        const requestNumber = ++loadingRequest;

        calendarGrid.innerHTML =
            '<div class="calendar-loading">Loading Hijri month...</div>';

        hijriMonthName.textContent = "Loading...";
        gregorianMonthName.textContent = "";

        try {
            const data = await apiRequest(
                "/hToGCalendar/" +
                month +
                "/" +
                year +
                "?calendarMethod=UAQ&adjustment=0"
            );

            if (requestNumber !== loadingRequest) return;

            if (!Array.isArray(data) || data.length === 0) {
                throw new Error("No dates found for this Hijri month.");
            }

            monthEntries = data;

            currentHijriMonth = month;
            currentHijriYear = year;

            renderCalendar();

        } catch (error) {
            if (requestNumber !== loadingRequest) return;

            showError(
                "Unable to load the Islamic calendar. Please check your internet connection and try again."
            );
        }
    }

    // =====================================================
    // MONTH NAVIGATION
    // =====================================================

    function goToPreviousMonth() {
        let month = currentHijriMonth - 1;
        let year = currentHijriYear;

        if (month < 1) {
            month = 12;
            year--;
        }

        loadHijriMonth(month, year);
    }

    function goToNextMonth() {
        let month = currentHijriMonth + 1;
        let year = currentHijriYear;

        if (month > 12) {
            month = 1;
            year++;
        }

        loadHijriMonth(month, year);
    }

    async function goToToday() {
        try {
            const data = await apiRequest(
                "/gToH/" + getGregorianApiDate(today) +
                "?calendarMethod=UAQ&adjustment=0"
            );

            const month = Number(data.hijri.month.number);
            const year = Number(data.hijri.year);

            await loadHijriMonth(month, year);

            const todayEntry = monthEntries.find(entry => {
                const date = parseApiDate(entry.gregorian.date);
                return sameDay(date, today);
            });

            if (todayEntry) {
                displaySelectedDate(todayEntry);
            }

        } catch (error) {
            showError("Unable to return to today's calendar.");
        }
    }

    // =====================================================
    // GREGORIAN TO HIJRI CONVERTER
    // =====================================================

    async function convertGregorianDate() {
        const value = gregorianInput.value;

        if (!value) {
            conversionResult.textContent =
                "Please select a Gregorian date first.";
            return;
        }

        const parts = value.split("-");

        const date = new Date(
            Number(parts[0]),
            Number(parts[1]) - 1,
            Number(parts[2]),
            12
        );

        if (Number.isNaN(date.getTime())) {
            conversionResult.textContent =
                "Please enter a valid date.";
            return;
        }

        conversionResult.textContent =
            "Converting date...";

        try {
            const data = await apiRequest(
                "/gToH/" +
                getGregorianApiDate(date) +
                "?calendarMethod=UAQ&adjustment=0"
            );

            conversionResult.textContent =
                formatGregorian(date) +
                " corresponds to " +
                formatHijri(data) +
                " using the Umm al-Qura calendar.";

        } catch (error) {
            conversionResult.textContent =
                "Unable to convert this date. Please check your internet connection.";
        }
    }

    // =====================================================
    // ISLAMIC OCCASIONS
    // =====================================================

    function renderIslamicEvents() {
        islamicEvents.innerHTML = "";

        occasions.forEach(function (event) {
            const card = document.createElement("article");
            card.className = "event-card";

            const title = document.createElement("h3");
            title.textContent = event.name;

            const description = document.createElement("p");
            description.textContent = event.description;

            const date = document.createElement("p");
            date.className = "event-date";
            date.textContent =
                event.day + " " + monthNames[event.month - 1];

            card.appendChild(title);
            card.appendChild(description);
            card.appendChild(date);

            islamicEvents.appendChild(card);
        });
    }

    // =====================================================
    // EVENT LISTENERS
    // =====================================================

    previousMonth.addEventListener(
        "click",
        goToPreviousMonth
    );

    nextMonth.addEventListener(
        "click",
        goToNextMonth
    );

    todayButton.addEventListener(
        "click",
        goToToday
    );

    convertDateButton.addEventListener(
        "click",
        convertGregorianDate
    );

    // =====================================================
    // INITIALIZE
    // =====================================================

    async function initializeCalendar() {
        gregorianInput.value =
            today.getFullYear() +
            "-" +
            String(today.getMonth() + 1).padStart(2, "0") +
            "-" +
            String(today.getDate()).padStart(2, "0");

        renderIslamicEvents();

        try {
            const data = await loadToday();

            await loadHijriMonth(
                Number(data.hijri.month.number),
                Number(data.hijri.year)
            );

            const todayEntry = monthEntries.find(entry => {
                const date = parseApiDate(entry.gregorian.date);
                return sameDay(date, today);
            });

            if (todayEntry) {
                displaySelectedDate(todayEntry);
            }

        } catch (error) {
            showError(
                "The Islamic calendar could not connect. Please check your internet connection and refresh the page."
            );
        }
    }

    initializeCalendar();

});
