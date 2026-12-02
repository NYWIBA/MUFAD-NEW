
document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    const API = "https://api.alquran.cloud/v1";
    const quranSupabase = window.supabaseClient;

    const surahSelect = document.getElementById("surahSelect");
    const surahSearch = document.getElementById("surahSearch");
    const quranVerses = document.getElementById("quranVerses");
    const quranMessage = document.getElementById("quranMessage");

    const surahInformation = document.getElementById("surahInformation");
    const surahArabicName = document.getElementById("surahArabicName");
    const surahEnglishName = document.getElementById("surahEnglishName");
    const surahDetails = document.getElementById("surahDetails");

    const fontIncrease = document.getElementById("fontIncrease");
    const fontDecrease = document.getElementById("fontDecrease");
    const readingProgress = document.getElementById("readingProgress");
    const lastReading = document.getElementById("lastReading");
    const continueReading = document.getElementById("continueReading");

    const fullSurahButton = document.getElementById("playFullSurah");
    const playSelectedSurahButton = document.getElementById("playSelectedSurah");
    const bookmarksContainer = document.getElementById("quranBookmarks");

    let allSurahs = [];
    let arabicFontSize = 30;
    let currentAudio = null;
    let currentSurahNumber = 1;
    let readingObserver = null;
    let currentUser = null;

    function showMessage(message) {
        quranMessage.textContent = message;
    }

    function storageKey(name) {
        const account = currentUser ? currentUser.id : "guest";
        return `nywQuran${name}:${account}`;
    }

    function getStoredData(name, fallback) {
        try {
            const value = localStorage.getItem(storageKey(name));
            return value ? JSON.parse(value) : fallback;
        } catch (error) {
            console.error("Qur'an local storage error:", error);
            return fallback;
        }
    }

    function saveStoredData(name, value) {
        try {
            localStorage.setItem(storageKey(name), JSON.stringify(value));
        } catch (error) {
            console.error("Could not save Qur'an data:", error);
            showMessage("Your browser could not save this reading information.");
        }
    }

    async function getQuranUser() {
        if (!quranSupabase) {
            return null;
        }

        const { data, error } = await quranSupabase.auth.getUser();

        if (error) {
            console.error("Could not retrieve signed-in user:", error);
            return null;
        }

        return data.user || null;
    }

    function getSavedReading() {
        return getStoredData("LastReading", null);
    }

    function getSavedBookmarks() {
        const bookmarks = getStoredData("Bookmarks", []);
        return Array.isArray(bookmarks) ? bookmarks : [];
    }

    function saveBookmarks(bookmarks) {
        saveStoredData("Bookmarks", bookmarks);
    }

    // LOAD ALL 114 SURAHS

    async function loadSurahs() {
        try {
            showMessage("Loading the Holy Qur'an...");

            currentUser = await getQuranUser();

            const response = await fetch(`${API}/surah`);

            if (!response.ok) {
                throw new Error("Could not load Surahs.");
            }

            const result = await response.json();

            if (result.code !== 200 || !Array.isArray(result.data)) {
                throw new Error("Invalid Surah data.");
            }

            allSurahs = result.data;
            surahSelect.innerHTML = "";

            allSurahs.forEach(function (surah) {
                const option = document.createElement("option");
                option.value = surah.number;
                option.textContent =
                    `${surah.number}. ${surah.englishName} - ${surah.name}`;
                surahSelect.appendChild(option);
            });

            let saved = getSavedReading();

            if (currentUser) {
                const { data, error } = await quranSupabase
                    .from("quran_reading_progress")
                    .select("surah_number, ayah_number")
                    .eq("user_id", currentUser.id)
                    .maybeSingle();

                if (error) {
                    console.error("Cloud reading progress loading error:", error);
                } else if (data) {
                    saved = {
                        surah: data.surah_number,
                        ayah: data.ayah_number
                    };

                    saveStoredData("LastReading", saved);
                }
            }

            if (saved && saved.surah >= 1 && saved.surah <= 114) {
                surahSelect.value = saved.surah;
                await loadSurah(saved.surah, saved.ayah || 1);
            } else {
                await loadSurah(1);
            }

            updateReadingInformation();
            await loadCloudBookmarks();

        } catch (error) {
            console.error("Qur'an loading error:", error);
            showMessage(
                "Unable to load Surahs. Please check your internet connection and refresh."
            );
        }
    }

    // LOAD SELECTED SURAH

    async function loadSurah(surahNumber, startingAyah = null) {
        if (!surahNumber || Number(surahNumber) < 1 || Number(surahNumber) > 114) {
            return;
        }

        try {
            showMessage("Loading Arabic verses and English translation...");
            quranVerses.innerHTML = "";
            surahInformation.hidden = true;

            stopAudio();

            const response = await fetch(
                `${API}/surah/${surahNumber}/editions/quran-uthmani,en.sahih`
            );

            if (!response.ok) {
                throw new Error("Unable to load this Surah.");
            }

            const result = await response.json();

            if (
                result.code !== 200 ||
                !Array.isArray(result.data) ||
                result.data.length < 2
            ) {
                throw new Error("Incomplete Qur'an data.");
            }

            const arabicData = result.data[0];
            const englishData = result.data[1];

            if (
                !Array.isArray(arabicData.ayahs) ||
                !Array.isArray(englishData.ayahs) ||
                arabicData.ayahs.length !== englishData.ayahs.length
            ) {
                throw new Error("Verse data could not be matched.");
            }

            currentSurahNumber = Number(surahNumber);

            surahArabicName.textContent = arabicData.name;

            surahEnglishName.textContent =
                `${arabicData.englishName} - ${arabicData.englishNameTranslation}`;

            surahDetails.textContent =
                `Surah ${arabicData.number} • ${arabicData.ayahs.length} verses • ${arabicData.revelationType}`;

            surahInformation.hidden = false;

            arabicData.ayahs.forEach(function (ayah, index) {
                const translation = englishData.ayahs[index];

                const verse = document.createElement("article");
                verse.className = "quran-verse";
                verse.dataset.ayah = ayah.numberInSurah;
                verse.id =
                    `quran-ayah-${arabicData.number}-${ayah.numberInSurah}`;

                const number = document.createElement("span");
                number.className = "quran-verse-number";
                number.textContent = ayah.numberInSurah;

                const arabic = document.createElement("p");
                arabic.className = "quran-arabic";
                arabic.style.fontSize = `${arabicFontSize}px`;
                arabic.textContent = ayah.text;

                const english = document.createElement("p");
                english.className = "quran-translation";
                english.textContent = translation.text;

                const audioButton = document.createElement("button");
                audioButton.type = "button";
                audioButton.className = "quran-audio-button";
                audioButton.textContent = "▶ Listen to verse";

                audioButton.addEventListener("click", function () {
                    playVerse(
                        ayah.number,
                        audioButton,
                        arabicData.number,
                        ayah.numberInSurah
                    );
                });

                const bookmarkButton = document.createElement("button");
                bookmarkButton.type = "button";
                bookmarkButton.className = "quran-bookmark-button";
                bookmarkButton.textContent = "☆ Bookmark";

                bookmarkButton.addEventListener("click", function () {
                    bookmarkAyah(
                        arabicData.number,
                        ayah.numberInSurah,
                        ayah.text,
                        translation.text
                    );
                });

                verse.appendChild(number);
                verse.appendChild(arabic);
                verse.appendChild(english);
                verse.appendChild(audioButton);
                verse.appendChild(bookmarkButton);

                quranVerses.appendChild(verse);
            });

            showMessage(
                `Showing ${arabicData.ayahs.length} verses. Translation: Saheeh International.`
            );

            if (readingObserver) {
                readingObserver.disconnect();
            }

            if ("IntersectionObserver" in window) {
                readingObserver = new IntersectionObserver(function (entries) {
                    const visibleVerse = entries
                        .filter(function (entry) {
                            return entry.isIntersecting;
                        })
                        .sort(function (a, b) {
                            return b.intersectionRatio - a.intersectionRatio;
                        })[0];

                    if (visibleVerse) {
                        saveReading(
                            currentSurahNumber,
                            Number(visibleVerse.target.dataset.ayah)
                        );
                    }
                }, {
                    threshold: 0.6
                });

                document.querySelectorAll(".quran-verse").forEach(function (verse) {
                    readingObserver.observe(verse);
                });
            }

            if (startingAyah) {
                const targetVerse = document.getElementById(
                    `quran-ayah-${arabicData.number}-${startingAyah}`
                );

                if (targetVerse) {
                    targetVerse.scrollIntoView({
                        behavior: "auto",
                        block: "center"
                    });

                    saveReading(arabicData.number, startingAyah);
                }
            }

        } catch (error) {
            console.error("Surah loading error:", error);
            showMessage("Unable to load this Surah. Please try again.");
        }
    }

    // PLAY INDIVIDUAL VERSE

    function playVerse(number, button, surahNumber, verseNumber) {
        stopAudio();

        currentAudio = new Audio(
            `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${number}.mp3`
        );

        button.textContent = "Loading audio...";

        currentAudio.addEventListener("canplay", function () {
            button.textContent = "Ⅱ Playing...";
        }, { once: true });

        currentAudio.addEventListener("ended", function () {
            button.textContent = "▶ Listen to verse";
            currentAudio = null;
            saveReading(surahNumber, verseNumber);
        });

        currentAudio.addEventListener("error", function () {
            button.textContent = "▶ Listen to verse";
            showMessage("Audio could not be played. Please try again.");
            currentAudio = null;
        });

        currentAudio.play().catch(function (error) {
            console.error("Audio playback error:", error);
            button.textContent = "▶ Listen to verse";
            showMessage("Tap the audio button again to play the recitation.");
        });
    }

    // STOP AUDIO

    function stopAudio() {
        if (currentAudio) {
            currentAudio.pause();
            currentAudio.currentTime = 0;
            currentAudio = null;
        }

        document.querySelectorAll(".quran-audio-button").forEach(
            function (button) {
                button.textContent = "▶ Listen to verse";
            }
        );

        if (fullSurahButton) {
            fullSurahButton.textContent = "▶ Play Full Surah";
        }
    }

    // PLAY COMPLETE SURAH

    fullSurahButton.addEventListener("click", function () {
        if (currentAudio && !currentAudio.paused) {
            currentAudio.pause();
            fullSurahButton.textContent = "▶ Resume Full Surah";
            return;
        }

        if (currentAudio && currentAudio.paused) {
            currentAudio.play().catch(function (error) {
                console.error("Audio resume error:", error);
                showMessage("Unable to resume audio. Please try again.");
            });

            fullSurahButton.textContent = "Ⅱ Pause Full Surah";
            return;
        }

        currentAudio = new Audio(
            `https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/${currentSurahNumber}.mp3`
        );

        fullSurahButton.textContent = "Loading Surah...";

        currentAudio.addEventListener("canplay", function () {
            fullSurahButton.textContent = "Ⅱ Pause Full Surah";
        });

        currentAudio.addEventListener("ended", function () {
            currentAudio = null;
            fullSurahButton.textContent = "▶ Play Full Surah";
        });

        currentAudio.addEventListener("error", function () {
            currentAudio = null;
            fullSurahButton.textContent = "▶ Play Full Surah";
            showMessage("Unable to play this Surah. Please try again.");
        });

        currentAudio.play().catch(function (error) {
            console.error("Full Surah audio error:", error);
            currentAudio = null;
            fullSurahButton.textContent = "▶ Play Full Surah";
        });
    });

    // PLAY SELECTED SURAH

    playSelectedSurahButton.addEventListener("click", async function () {
        const selectedSurah = Number(surahSelect.value);

        if (!selectedSurah) {
            showMessage("Please select a Surah first.");
            return;
        }

        playSelectedSurahButton.disabled = true;
        playSelectedSurahButton.textContent = "Loading Surah...";

        await loadSurah(selectedSurah);

        if (currentSurahNumber === selectedSurah) {
            fullSurahButton.click();
        }

        playSelectedSurahButton.disabled = false;
        playSelectedSurahButton.textContent = "▶ Play Selected Surah";
    });

    // SAVE BOOKMARK

    async function bookmarkAyah(surah, ayah, arabic, translation) {
        const bookmarks = getSavedBookmarks();

        const exists = bookmarks.some(function (item) {
            return item.surah === surah && item.ayah === ayah;
        });

        if (exists) {
            showMessage("This Ayah is already bookmarked.");
            return;
        }

        bookmarks.push({
            surah: surah,
            ayah: ayah,
            arabic: arabic,
            translation: translation
        });

        saveBookmarks(bookmarks);
        renderBookmarks();

        showMessage("Ayah bookmarked successfully.");

        if (currentUser) {
            const { error } = await quranSupabase
                .from("quran_bookmarks")
                .upsert({
                    user_id: currentUser.id,
                    surah_number: surah,
                    ayah_number: ayah,
                    arabic_text: arabic,
                    translation_text: translation
                }, {
                    onConflict: "user_id,surah_number,ayah_number"
                });

            if (error) {
                console.error("Cloud bookmark saving error:", error);
                showMessage(
                    "Bookmark saved on this device, but cloud synchronisation failed."
                );
            }
        }
    }

    // LOAD CLOUD BOOKMARKS

    async function loadCloudBookmarks() {
        if (!currentUser) {
            renderBookmarks();
            return;
        }

        const { data, error } = await quranSupabase
            .from("quran_bookmarks")
            .select("surah_number, ayah_number, arabic_text, translation_text")
            .eq("user_id", currentUser.id);

        if (error) {
            console.error("Cloud bookmarks loading error:", error);
            renderBookmarks();
            return;
        }

        const bookmarks = getSavedBookmarks();

        (data || []).forEach(function (item) {
            const exists = bookmarks.some(function (bookmark) {
                return bookmark.surah === item.surah_number &&
                    bookmark.ayah === item.ayah_number;
            });

            if (!exists) {
                bookmarks.push({
                    surah: item.surah_number,
                    ayah: item.ayah_number,
                    arabic: item.arabic_text,
                    translation: item.translation_text
                });
            }
        });

        saveBookmarks(bookmarks);
        renderBookmarks();
    }

    // REMOVE BOOKMARK

    async function removeBookmark(surah, ayah) {
        const bookmarks = getSavedBookmarks().filter(function (item) {
            return !(item.surah === surah && item.ayah === ayah);
        });

        saveBookmarks(bookmarks);
        renderBookmarks();

        if (currentUser) {
            const { error } = await quranSupabase
                .from("quran_bookmarks")
                .delete()
                .eq("user_id", currentUser.id)
                .eq("surah_number", surah)
                .eq("ayah_number", ayah);

            if (error) {
                console.error("Cloud bookmark removal error:", error);
                showMessage(
                    "Bookmark removed on this device, but cloud removal failed."
                );
                return;
            }
        }

        showMessage("Bookmark removed.");
    }

    // DISPLAY BOOKMARKS

    function renderBookmarks() {
        if (!bookmarksContainer) return;

        const bookmarks = getSavedBookmarks();
        bookmarksContainer.innerHTML = "";

        if (bookmarks.length === 0) {
            bookmarksContainer.textContent =
                "You haven't bookmarked any Ayahs yet.";
            return;
        }

        bookmarks.forEach(function (item) {
            const card = document.createElement("article");
            card.className = "quran-bookmark-card";

            const heading = document.createElement("h4");
            heading.textContent = `Surah ${item.surah}, Ayah ${item.ayah}`;

            const arabic = document.createElement("p");
            arabic.textContent = item.arabic;

            const translation = document.createElement("p");
            translation.textContent = item.translation;

            const openButton = document.createElement("button");
            openButton.type = "button";
            openButton.textContent = "Open Ayah";

            openButton.addEventListener("click", function () {
                surahSearch.value = "";
                loadSurah(item.surah, item.ayah);
            });

            const removeButton = document.createElement("button");
            removeButton.type = "button";
            removeButton.textContent = "Remove Bookmark";

            removeButton.addEventListener("click", function () {
                removeBookmark(item.surah, item.ayah);
            });

            card.appendChild(heading);
            card.appendChild(arabic);
            card.appendChild(translation);
            card.appendChild(openButton);
            card.appendChild(removeButton);

            bookmarksContainer.appendChild(card);
        });
    }

    // SAVE READING POSITION

    async function saveReading(surah, ayah) {
        const reading = {
            surah: surah,
            ayah: ayah
        };

        saveStoredData("LastReading", reading);

        lastReading.textContent = `Surah ${surah}, Ayah ${ayah}`;

        readingProgress.textContent =
            `Your last reading position is Surah ${surah}, Ayah ${ayah}.`;

        continueReading.hidden = false;

        if (!currentUser) return;

        const { error } = await quranSupabase
            .from("quran_reading_progress")
            .upsert({
                user_id: currentUser.id,
                surah_number: surah,
                ayah_number: ayah,
                updated_at: new Date().toISOString()
            }, {
                onConflict: "user_id"
            });

        if (error) {
            console.error("Cloud reading progress error:", error);
        }
    }

    // UPDATE READING INFORMATION

    function updateReadingInformation() {
        const saved = getSavedReading();

        if (saved) {
            readingProgress.textContent =
                `Last reading position: Surah ${saved.surah}, Ayah ${saved.ayah || 1}.`;

            lastReading.textContent =
                `Surah ${saved.surah}, Ayah ${saved.ayah || 1}`;

            continueReading.hidden = false;
        } else {
            readingProgress.textContent =
                "Your reading progress will appear here.";

            lastReading.textContent =
                "You haven't started reading yet.";

            continueReading.hidden = true;
        }
    }

    // SEARCH SURAHS

    surahSearch.addEventListener("input", function () {
        const search = surahSearch.value.toLowerCase().trim();

        const filtered = allSurahs.filter(function (surah) {
            return (
                surah.englishName.toLowerCase().includes(search) ||
                surah.name.includes(search) ||
                String(surah.number) === search
            );
        });

        surahSelect.innerHTML = "";

        filtered.forEach(function (surah) {
            const option = document.createElement("option");
            option.value = surah.number;
            option.textContent =
                `${surah.number}. ${surah.englishName}`;
            surahSelect.appendChild(option);
        });

        if (filtered.length === 0) {
            const option = document.createElement("option");
            option.textContent = "No Surah found";
            option.value = "";
            surahSelect.appendChild(option);
        }
    });

    // SELECT SURAH

    surahSelect.addEventListener("change", function () {
        loadSurah(Number(surahSelect.value));
    });

    // INCREASE ARABIC FONT SIZE

    fontIncrease.addEventListener("click", function () {
        arabicFontSize += 3;

        if (arabicFontSize > 48) {
            arabicFontSize = 30;
        }

        document.querySelectorAll(".quran-arabic").forEach(
            function (verse) {
                verse.style.fontSize = `${arabicFontSize}px`;
            }
        );
    });

    // DECREASE ARABIC FONT SIZE

    fontDecrease.addEventListener("click", function () {
        arabicFontSize -= 3;

        if (arabicFontSize < 18) {
            arabicFontSize = 18;
        }

        document.querySelectorAll(".quran-arabic").forEach(
            function (verse) {
                verse.style.fontSize = `${arabicFontSize}px`;
            }
        );
    });

    // CONTINUE READING

    continueReading.addEventListener("click", function () {
        const reading = getSavedReading();

        if (!reading) return;

        surahSearch.value = "";
        surahSelect.value = reading.surah;

        loadSurah(reading.surah, reading.ayah);
    });

    // START

    loadSurahs();
});
