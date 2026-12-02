
document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    // =========================================
    // QIBLA FINDER
    // =========================================

    const KAABA = {
        latitude: 21.422487,
        longitude: 39.826206
    };

    const STORAGE_KEY = "nyw_iba_qibla_location_v1";

    const elements = {
        locationName: document.getElementById("locationName"),
        locationStatus: document.getElementById("locationStatus"),
        qiblaDegrees: document.getElementById("qiblaDegrees"),
        kaabaDistance: document.getElementById("kaabaDistance"),
        qiblaArrow: document.getElementById("qiblaArrow"),
        compassMessage: document.getElementById("compassMessage"),
        locateButton: document.getElementById("locateButton"),
        compassButton: document.getElementById("compassButton")
    };

    let qiblaBearing = null;
    let deviceHeading = null;
    let compassEnabled = false;
    let compassTimeout = null;
    let locationRequestActive = false;

    // =========================================
    // MATHEMATICAL CALCULATIONS
    // =========================================

    function normalizeDegrees(value) {
        return ((value % 360) + 360) % 360;
    }

    function calculateBearing(latitude, longitude) {
        const lat1 = latitude * Math.PI / 180;
        const lat2 = KAABA.latitude * Math.PI / 180;

        const longitudeDifference =
            (KAABA.longitude - longitude) * Math.PI / 180;

        const y =
            Math.sin(longitudeDifference) * Math.cos(lat2);

        const x =
            Math.cos(lat1) * Math.sin(lat2) -
            Math.sin(lat1) * Math.cos(lat2) *
            Math.cos(longitudeDifference);

        return normalizeDegrees(
            Math.atan2(y, x) * 180 / Math.PI
        );
    }

    function calculateDistance(latitude, longitude) {
        const earthRadius = 6371;

        const lat1 = latitude * Math.PI / 180;
        const lat2 = KAABA.latitude * Math.PI / 180;

        const deltaLat =
            (KAABA.latitude - latitude) * Math.PI / 180;

        const deltaLon =
            (KAABA.longitude - longitude) * Math.PI / 180;

        const a =
            Math.sin(deltaLat / 2) ** 2 +
            Math.cos(lat1) * Math.cos(lat2) *
            Math.sin(deltaLon / 2) ** 2;

        const c = 2 * Math.atan2(
            Math.sqrt(a),
            Math.sqrt(1 - a)
        );

        return earthRadius * c;
    }

    function formatDistance(distance) {
        if (distance >= 1000) {
            return (distance / 1000).toFixed(2) + "k km";
        }

        return Math.round(distance).toLocaleString() + " km";
    }

    // =========================================
    // COMPASS DISPLAY
    // =========================================

    function updateCompass() {
        if (qiblaBearing === null) return;

        let arrowDirection = qiblaBearing;

        if (deviceHeading !== null) {
            arrowDirection = normalizeDegrees(
                qiblaBearing - deviceHeading
            );
        }

        elements.qiblaArrow.style.transform =
            "translate(-50%, -50%) rotate(" +
            arrowDirection +
            "deg)";

        if (compassEnabled) {
            elements.compassMessage.textContent =
                "Live compass active. Turn your phone until the gold arrow points towards the Qibla.";
        } else {
            elements.compassMessage.textContent =
                "Your Qibla direction is calculated from true north. Live compass guidance is not currently available.";
        }
    }

    // =========================================
    // LOCATION NAME
    // =========================================

    async function getLocationName(latitude, longitude) {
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

            const parts = [
                data.locality || data.city,
                data.principalSubdivision,
                data.countryName
            ].filter(Boolean);

            return [...new Set(parts)].join(", ") ||
                "Location detected";

        } catch (error) {
            console.warn("Location name lookup failed:", error);
            return "Location detected";
        }
    }

    // =========================================
    // LOCAL LOCATION STORAGE
    // =========================================

    function saveLocation(latitude, longitude) {
        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify({
                    latitude: latitude,
                    longitude: longitude,
                    savedAt: Date.now()
                })
            );
        } catch (error) {
            console.warn("Could not save location:", error);
        }
    }

    // =========================================
    // DISPLAY LOCATION AND QIBLA
    // =========================================

    async function displayLocation(latitude, longitude) {
        qiblaBearing = calculateBearing(latitude, longitude);

        const distance = calculateDistance(
            latitude,
            longitude
        );

        elements.qiblaDegrees.textContent =
            qiblaBearing.toFixed(1);

        elements.kaabaDistance.textContent =
            formatDistance(distance);

        elements.locationName.textContent =
            "Finding location name...";

        elements.locationStatus.textContent =
            "Your Qibla direction has been calculated.";

        updateCompass();

        saveLocation(latitude, longitude);

        const name = await getLocationName(
            latitude,
            longitude
        );

        elements.locationName.textContent = name;

        elements.locationStatus.textContent =
            "Latitude: " + latitude.toFixed(5) +
            " | Longitude: " + longitude.toFixed(5);
    }

    // =========================================
    // GPS LOCATION DETECTION
    // =========================================

    function detectLocation() {
        if (locationRequestActive) return;

        if (!navigator.geolocation) {
            elements.locationStatus.textContent =
                "Your browser does not support GPS location.";

            return;
        }

        locationRequestActive = true;

        elements.locateButton.disabled = true;
        elements.locateButton.textContent =
            "Detecting location...";

        elements.locationStatus.textContent =
            "Please allow location access.";

        navigator.geolocation.getCurrentPosition(
            async function (position) {
                try {
                    await displayLocation(
                        position.coords.latitude,
                        position.coords.longitude
                    );
                } catch (error) {
                    console.error(error);

                    elements.locationStatus.textContent =
                        "We could not calculate your Qibla direction.";
                } finally {
                    locationRequestActive = false;
                    elements.locateButton.disabled = false;
                    elements.locateButton.innerHTML =
                        "<span>📍</span> Detect My Location";
                }
            },

            function (error) {
                let message = "Unable to detect your location.";

                if (error.code === error.PERMISSION_DENIED) {
                    message =
                        "Location permission denied. Allow location access in your browser settings.";
                } else if (error.code === error.POSITION_UNAVAILABLE) {
                    message =
                        "Your GPS location is unavailable. Check your location settings.";
                } else if (error.code === error.TIMEOUT) {
                    message =
                        "Location detection timed out. Please try again.";
                }

                elements.locationStatus.textContent = message;

                locationRequestActive = false;
                elements.locateButton.disabled = false;
                elements.locateButton.innerHTML =
                    "<span>📍</span> Detect My Location";
            },

            {
                enableHighAccuracy: true,
                timeout: 20000,
                maximumAge: 0
            }
        );
    }

    // =========================================
    // READ DEVICE COMPASS
    // =========================================

    function activateCompassHeading(heading) {
        if (!Number.isFinite(heading)) return;

        deviceHeading = normalizeDegrees(heading);
        compassEnabled = true;

        if (compassTimeout !== null) {
            clearTimeout(compassTimeout);
            compassTimeout = null;
        }

        elements.compassButton.disabled = false;

        elements.compassButton.innerHTML =
            "<span>🧭</span> Compass Active";

        updateCompass();
    }

    // iPhone and iPad compass support
    function handleIOSOrientation(event) {
        if (
            typeof event.webkitCompassHeading === "number" &&
            Number.isFinite(event.webkitCompassHeading)
        ) {
            activateCompassHeading(
                event.webkitCompassHeading
            );

            return;
        }

        if (
            typeof event.alpha === "number" &&
            event.absolute === true
        ) {
            activateCompassHeading(360 - event.alpha);
        }
    }

    // Android absolute orientation support
    function handleAbsoluteOrientation(event) {
        if (
            typeof event.alpha === "number" &&
            Number.isFinite(event.alpha)
        ) {
            activateCompassHeading(360 - event.alpha);
        }
    }

    // Ordinary device orientation is only accepted
    // when the browser confirms that it is absolute.
    function handleStandardOrientation(event) {
        if (
            event.absolute === true &&
            typeof event.alpha === "number" &&
            Number.isFinite(event.alpha)
        ) {
            activateCompassHeading(360 - event.alpha);
        }

        if (
            typeof event.webkitCompassHeading === "number" &&
            Number.isFinite(event.webkitCompassHeading)
        ) {
            activateCompassHeading(
                event.webkitCompassHeading
            );
        }
    }

    // =========================================
    // ENABLE DEVICE COMPASS
    // =========================================

    async function enableCompass() {
        if (!window.DeviceOrientationEvent) {
            elements.compassMessage.textContent =
                "This browser does not provide device orientation sensors. The calculated Qibla bearing is still available.";

            return;
        }

        elements.compassButton.disabled = true;
        elements.compassButton.textContent =
            "Activating compass...";

        compassEnabled = false;
        deviceHeading = null;

        try {
            if (
                typeof DeviceOrientationEvent.requestPermission ===
                "function"
            ) {
                const permission =
                    await DeviceOrientationEvent.requestPermission();

                if (permission !== "granted") {
                    throw new Error(
                        "Compass permission was not granted."
                    );
                }
            }

            window.addEventListener(
                "deviceorientationabsolute",
                handleAbsoluteOrientation,
                true
            );

            window.addEventListener(
                "deviceorientation",
                handleStandardOrientation,
                true
            );

            window.addEventListener(
                "deviceorientation",
                handleIOSOrientation,
                true
            );

            elements.compassMessage.textContent =
                "Waiting for your phone's compass sensor. Keep your phone away from magnets and metal objects.";

            elements.compassButton.textContent =
                "Waiting for compass...";

            if (compassTimeout !== null) {
                clearTimeout(compassTimeout);
            }

            compassTimeout = setTimeout(function () {
                if (!compassEnabled) {
                    elements.compassButton.disabled = false;

                    elements.compassButton.innerHTML =
                        "<span>🧭</span> Try Compass Again";

                    elements.compassMessage.textContent =
                        "Your browser has not provided a reliable compass heading. Your calculated Qibla bearing remains available. Try another supported browser or use a physical compass.";
                }
            }, 10000);

        } catch (error) {
            console.error("Compass activation failed:", error);

            elements.compassButton.disabled = false;

            elements.compassButton.innerHTML =
                "<span>🧭</span> Enable Device Compass";

            elements.compassMessage.textContent =
                error.message ||
                "Compass access could not be enabled. Your calculated Qibla bearing is still available.";
        }
    }

    // =========================================
    // BUTTON EVENTS
    // =========================================

    elements.locateButton.addEventListener(
        "click",
        detectLocation
    );

    elements.compassButton.addEventListener(
        "click",
        enableCompass
    );

    // =========================================
    // RESTORE SAVED LOCATION
    // =========================================

    try {
        const saved = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "null"
        );

        if (
            saved &&
            Number.isFinite(saved.latitude) &&
            Number.isFinite(saved.longitude) &&
            saved.latitude >= -90 &&
            saved.latitude <= 90 &&
            saved.longitude >= -180 &&
            saved.longitude <= 180
        ) {
            displayLocation(
                saved.latitude,
                saved.longitude
            );
        }
    } catch (error) {
        console.warn("Could not restore saved location:", error);
    }

});
