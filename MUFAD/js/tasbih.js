
document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    const STORAGE_KEY = "nyw_iba_tasbih_progress_v1";

    const el = {
        dhikrOptions: document.querySelectorAll("[data-dhikr]"),
        customBox: document.getElementById("customDhikrBox"),
        customInput: document.getElementById("customDhikrInput"),
        saveCustom: document.getElementById("saveCustomDhikr"),
        currentDhikr: document.getElementById("currentDhikr"),
        currentArabic: document.getElementById("currentDhikrArabic"),
        count: document.getElementById("countDisplay"),
        countButton: document.getElementById("countButton"),
        progressFill: document.getElementById("progressFill"),
        progressText: document.getElementById("progressText"),
        counterStatus: document.getElementById("counterStatus"),
        undoButton: document.getElementById("undoButton"),
        resetButton: document.getElementById("resetButton"),
        targetOptions: document.querySelectorAll("[data-target]"),
        targetMessage: document.getElementById("targetMessage"),
        sessionTotal: document.getElementById("sessionTotal"),
        completedTargets: document.getElementById("completedTargets"),
        allTimeTotal: document.getElementById("allTimeTotal"),
        vibrationToggle: document.getElementById("vibrationToggle"),
        soundToggle: document.getElementById("soundToggle")
    };

    if (
        !el.count ||
        !el.countButton ||
        !el.currentDhikr ||
        !el.progressFill ||
        !el.progressText
    ) {
        console.error("Tasbih: Required HTML elements are missing.");
        return;
    }

    const presets = {
        subhanallah: {
            name: "SubhanAllah",
            arabic: "سُبْحَانَ اللَّهِ"
        },
        alhamdulillah: {
            name: "Alhamdulillah",
            arabic: "الْحَمْدُ لِلَّهِ"
        },
        allahuakbar: {
            name: "Allahu Akbar",
            arabic: "اللَّهُ أَكْبَرُ"
        }
    };

    const state = {
        selected: "subhanallah",
        customName: "",
        counts: {
            subhanallah: 0,
            alhamdulillah: 0,
            allahuakbar: 0,
            custom: 0
        },
        target: 33,
        sessionTotal: 0,
        completedTargets: 0,
        allTimeTotal: 0,
        vibration: true,
        sound: false,
        history: {
            subhanallah: [],
            alhamdulillah: [],
            allahuakbar: [],
            custom: []
        }
    };

    function saveProgress() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (error) {
            console.warn("Tasbih progress could not be saved:", error);
        }
    }

    function loadProgress() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (!saved) return;

            const data = JSON.parse(saved);
            if (!data || typeof data !== "object") return;

            if (presets[data.selected] || data.selected === "custom") {
                state.selected = data.selected;
            }

            if (typeof data.customName === "string") {
                state.customName = data.customName.slice(0, 100);
            }

            if (data.counts && typeof data.counts === "object") {
                Object.keys(state.counts).forEach(function (key) {
                    const value = Number(data.counts[key]);

                    if (Number.isSafeInteger(value) && value >= 0) {
                        state.counts[key] = value;
                    }
                });
            }

            const target = Number(data.target);

            if ([0, 33, 99, 100].includes(target)) {
                state.target = target;
            }

            [
                "sessionTotal",
                "completedTargets",
                "allTimeTotal"
            ].forEach(function (key) {
                const value = Number(data[key]);

                if (Number.isSafeInteger(value) && value >= 0) {
                    state[key] = value;
                }
            });

            if (typeof data.vibration === "boolean") {
                state.vibration = data.vibration;
            }

            if (typeof data.sound === "boolean") {
                state.sound = data.sound;
            }

            if (data.history && typeof data.history === "object") {
                Object.keys(state.history).forEach(function (key) {
                    if (!Array.isArray(data.history[key])) return;

                    state.history[key] = data.history[key]
                        .filter(function (item) {
                            return item &&
                                Number.isSafeInteger(item.previousCount) &&
                                item.previousCount >= 0 &&
                                typeof item.completed === "boolean";
                        })
                        .slice(-500);
                });
            }
        } catch (error) {
            console.warn("Tasbih progress could not be loaded:", error);
        }
    }

    function currentName() {
        if (state.selected === "custom") {
            return state.customName || "Custom Dhikr";
        }

        return presets[state.selected].name;
    }

    function currentArabic() {
        if (state.selected === "custom") {
            return "Your chosen remembrance";
        }

        return presets[state.selected].arabic;
    }

    function setStatus(message) {
        if (el.counterStatus) {
            el.counterStatus.textContent = message;
        }
    }

    function updateDisplay() {
        const count = state.counts[state.selected];
        const target = state.target;

        el.currentDhikr.textContent = currentName();
        el.count.textContent = count.toLocaleString();

        if (el.currentArabic) {
            el.currentArabic.textContent = currentArabic();
        }

        if (target === 0) {
            el.progressText.textContent =
                count.toLocaleString() + " recitations · No limit";

            el.progressFill.style.width = "0%";
        } else {
            const remainder = count % target;
            const progress = remainder === 0 && count > 0
                ? target
                : remainder;

            el.progressText.textContent = progress + " / " + target;

            el.progressFill.style.width =
                Math.min(100, (progress / target) * 100) + "%";
        }

        if (el.sessionTotal) {
            el.sessionTotal.textContent =
                state.sessionTotal.toLocaleString();
        }

        if (el.completedTargets) {
            el.completedTargets.textContent =
                state.completedTargets.toLocaleString();
        }

        if (el.allTimeTotal) {
            el.allTimeTotal.textContent =
                state.allTimeTotal.toLocaleString();
        }

        if (el.vibrationToggle) {
            el.vibrationToggle.checked = state.vibration;
        }

        if (el.soundToggle) {
            el.soundToggle.checked = state.sound;
        }

        if (el.undoButton) {
            el.undoButton.disabled =
                state.history[state.selected].length === 0;
        }

        el.dhikrOptions.forEach(function (button) {
            const active = button.dataset.dhikr === state.selected;

            button.classList.toggle("active", active);
            button.setAttribute("aria-pressed", String(active));
        });

        el.targetOptions.forEach(function (button) {
            const active =
                Number(button.dataset.target) === state.target;

            button.classList.toggle("active", active);
            button.setAttribute("aria-pressed", String(active));
        });

        if (el.targetMessage) {
            el.targetMessage.textContent = state.target === 0
                ? "You can continue reciting without a set limit."
                : "Your current target is " + state.target + " recitations.";
        }

        saveProgress();
    }

    function giveFeedback() {
        if (state.vibration && navigator.vibrate) {
            navigator.vibrate(30);
        }

        if (!state.sound) return;

        try {
            const AudioContext =
                window.AudioContext || window.webkitAudioContext;

            if (!AudioContext) return;

            const audio = new AudioContext();
            const oscillator = audio.createOscillator();
            const gain = audio.createGain();

            oscillator.type = "sine";
            oscillator.frequency.value = 660;

            gain.gain.setValueAtTime(0.08, audio.currentTime);
            gain.gain.exponentialRampToValueAtTime(
                0.001,
                audio.currentTime + 0.08
            );

            oscillator.connect(gain);
            gain.connect(audio.destination);

            oscillator.start();
            oscillator.stop(audio.currentTime + 0.08);

            oscillator.onended = function () {
                audio.close();
            };
        } catch (error) {
            console.warn("Tasbih sound is unavailable:", error);
        }
    }

    function selectDhikr(key) {
        if (!presets[key] && key !== "custom") return;

        state.selected = key;

        if (el.customBox) {
            el.customBox.hidden = key !== "custom";
        }

        if (key === "custom" && el.customInput) {
            el.customInput.value = state.customName;
        }

        setStatus("Ready");
        updateDisplay();
    }

    el.dhikrOptions.forEach(function (button) {
        button.addEventListener("click", function () {
            selectDhikr(button.dataset.dhikr);
        });
    });

    if (el.saveCustom) {
        el.saveCustom.addEventListener("click", function () {
            const name = el.customInput
                ? el.customInput.value.trim()
                : "";

            if (!name) {
                setStatus("Please enter your custom Dhikr.");

                if (el.customInput) {
                    el.customInput.focus();
                }

                return;
            }

            state.customName = name.slice(0, 100);
            state.selected = "custom";

            setStatus("Your custom Dhikr has been saved.");
            updateDisplay();
        });
    }

    el.countButton.addEventListener("click", function () {
        const key = state.selected;
        const previousCount = state.counts[key];

        if (
            previousCount >= Number.MAX_SAFE_INTEGER ||
            state.sessionTotal >= Number.MAX_SAFE_INTEGER ||
            state.allTimeTotal >= Number.MAX_SAFE_INTEGER
        ) {
            setStatus("The maximum count has been reached.");
            return;
        }

        const newCount = previousCount + 1;

        state.counts[key] = newCount;
        state.sessionTotal++;
        state.allTimeTotal++;

        let completed = false;

        if (state.target > 0 && newCount % state.target === 0) {
            state.completedTargets++;
            completed = true;
        }

        state.history[key].push({
            previousCount: previousCount,
            completed: completed
        });

        if (state.history[key].length > 500) {
            state.history[key].shift();
        }

        giveFeedback();

        setStatus(
            completed
                ? "Alhamdulillah! Target completed."
                : "Keep remembering Allah."
        );

        updateDisplay();
    });

    if (el.undoButton) {
        el.undoButton.addEventListener("click", function () {
            const history = state.history[state.selected];

            if (!history.length) {
                setStatus("There is nothing to undo.");
                return;
            }

            const last = history.pop();

            state.counts[state.selected] = last.previousCount;
            state.sessionTotal = Math.max(0, state.sessionTotal - 1);
            state.allTimeTotal = Math.max(0, state.allTimeTotal - 1);

            if (last.completed) {
                state.completedTargets = Math.max(
                    0,
                    state.completedTargets - 1
                );
            }

            setStatus("Last recitation undone.");
            updateDisplay();
        });
    }

    if (el.resetButton) {
        el.resetButton.addEventListener("click", function () {
            const confirmed = window.confirm(
                "Reset the current Dhikr count? Your session and all-time totals will remain."
            );

            if (!confirmed) return;

            state.counts[state.selected] = 0;
            state.history[state.selected] = [];

            setStatus("Current Dhikr count has been reset.");
            updateDisplay();
        });
    }

    el.targetOptions.forEach(function (button) {
        button.addEventListener("click", function () {
            const target = Number(button.dataset.target);

            if (![0, 33, 99, 100].includes(target)) return;

            state.target = target;

            setStatus(
                target === 0
                    ? "No counting limit selected."
                    : "Your target has been updated."
            );

            updateDisplay();
        });
    });

    if (el.vibrationToggle) {
        el.vibrationToggle.addEventListener("change", function () {
            state.vibration = el.vibrationToggle.checked;
            saveProgress();
        });
    }

    if (el.soundToggle) {
        el.soundToggle.addEventListener("change", function () {
            state.sound = el.soundToggle.checked;
            saveProgress();
        });
    }

    loadProgress();

    if (el.customBox) {
        el.customBox.hidden = state.selected !== "custom";
    }

    if (el.customInput && state.customName) {
        el.customInput.value = state.customName;
    }

    updateDisplay();
    setStatus("Your Tasbih is ready.");

    console.log("NYW IBA Digital Tasbih initialized successfully.");
});
