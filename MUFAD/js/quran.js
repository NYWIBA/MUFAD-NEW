
"use strict";

/* =========================================================
   MUFAD — PREMIUM QUR'AN READER
   114 Surahs | Arabic | English | Alafasy Audio
   Bookmarks | Continue Reading | Adjustable Text
   Shared MUFAD Audio Player Integration
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  const API = "https://api.alquran.cloud/v1";
  const AUDIO = "https://cdn.islamic.network/quran/audio/128/ar.alafasy";
  const STORAGE = "mufadQuranReaderV1";

  const elements = {
    search: document.getElementById("surahSearch"),
    select: document.getElementById("surahSelect"),
    playSelected: document.getElementById("playSelectedSurah"),
    playFull: document.getElementById("playFullSurah"),
    information: document.getElementById("surahInformation"),
    englishName: document.getElementById("surahEnglishName"),
    arabicName: document.getElementById("surahArabicName"),
    details: document.getElementById("surahDetails"),
    verses: document.getElementById("quranVerses"),
    message: document.getElementById("quranMessage"),
    bookmarks: document.getElementById("quranBookmarks"),
    bookmarkCount: document.getElementById("bookmarkCount"),
    progress: document.getElementById("readingProgress"),
    continueButton: document.getElementById("continueReading"),
    increase: document.getElementById("fontIncrease"),
    decrease: document.getElementById("fontDecrease")
  };

  const required = [
    "search", "select", "playSelected", "playFull",
    "information", "englishName", "arabicName", "details",
    "verses", "message", "bookmarks", "bookmarkCount",
    "progress", "continueButton", "increase", "decrease"
  ];

  if (required.some(key => !elements[key])) {
    console.error("MUFAD Qur'an: Required page elements are missing.");
    return;
  }

  /* ---------------- SHARED AUDIO ---------------- */

  const sharedAudio = window.MUFADAudio || null;

  const audioElement = sharedAudio
    ? sharedAudio.getAudio()
    : new Audio();

  if (!audioElement) {
    console.error("MUFAD: Audio engine could not be initialized.");
    return;
  }

  const state = {
    surahs: [],
    currentSurah: null,
    currentAyahs: [],
    bookmarks: [],
    lastReading: null,
    audio: audioElement,
    audioQueue: [],
    audioIndex: 0,
    audioMode: null,
    fontSize: 30,
    loadingSurah: false,
    requestNumber: 0
  };

  state.audio.preload = "metadata";

  /* ---------------- STORAGE ---------------- */

  function readStorage() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE) || "{}");

      state.bookmarks = Array.isArray(saved.bookmarks)
        ? saved.bookmarks
        : [];

      state.lastReading = saved.lastReading || null;

      const savedFont = Number(saved.fontSize);

      if (Number.isFinite(savedFont)) {
        state.fontSize = Math.max(22, Math.min(42, savedFont));
      }
    } catch (error) {
      console.warn("MUFAD Qur'an: Local data could not be read.", error);
    }

    renderBookmarks();
    renderProgress();
    applyFontSize();
  }

  function saveStorage() {
    try {
      localStorage.setItem(STORAGE, JSON.stringify({
        bookmarks: state.bookmarks,
        lastReading: state.lastReading,
        fontSize: state.fontSize
      }));
    } catch (error) {
      showMessage(
        "Your browser could not save reading data on this device.",
        "error"
      );
    }
  }

  /* ---------------- HELPERS ---------------- */

  function showMessage(message, type = "") {
    elements.message.textContent = message;
    elements.message.className = "notice" + (type ? " " + type : "");
  }

  function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
      element.className = className;
    }

    if (text !== undefined) {
      element.textContent = text;
    }

    return element;
  }

  async function getJSON(url) {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("The Qur'an service is temporarily unavailable.");
    }

    const result = await response.json();

    if (result.code !== 200 || !result.data) {
      throw new Error("The Qur'an data could not be retrieved.");
    }

    return result.data;
  }

  /* ---------------- SURAH LIST ---------------- */

  async function loadSurahs() {
    showMessage("Loading all 114 Surahs…");

    try {
      const data = await getJSON(API + "/surah");

      if (!Array.isArray(data) || data.length !== 114) {
        throw new Error("The complete Surah list could not be loaded.");
      }

      state.surahs = data;

      renderSurahOptions(state.surahs);

      elements.select.disabled = false;
      elements.playSelected.disabled = false;

      showMessage(
        "All 114 Surahs are ready. Select a Surah to begin.",
        "success"
      );

      if (state.lastReading && state.lastReading.surahNumber) {
        elements.continueButton.hidden = false;
      }
    } catch (error) {
      console.error("MUFAD Qur'an:", error);

      showMessage(
        "Unable to load the Surah list. Please check your internet connection and try again.",
        "error"
      );

      elements.verses.replaceChildren(
        createElement(
          "div",
          "empty-state",
          "The Qur'an reader could not connect. Please refresh and try again."
        )
      );
    }
  }

  function renderSurahOptions(list) {
    const previous = elements.select.value;

    elements.select.replaceChildren();

    const placeholder = createElement(
      "option",
      "",
      "Choose a Surah"
    );

    placeholder.value = "";
    elements.select.appendChild(placeholder);

    list.forEach(surah => {
      const option = createElement(
        "option",
        "",
        `${surah.number}. ${surah.englishName} — ${surah.name}`
      );

      option.value = String(surah.number);
      elements.select.appendChild(option);
    });

    if (previous && list.some(s => String(s.number) === previous)) {
      elements.select.value = previous;
    }
  }

  function searchSurahs() {
    const term = elements.search.value.trim().toLowerCase();

    const filtered = state.surahs.filter(surah => {
      return (
        surah.name.toLowerCase().includes(term) ||
        surah.englishName.toLowerCase().includes(term) ||
        surah.englishNameTranslation.toLowerCase().includes(term) ||
        String(surah.number) === term
      );
    });

    renderSurahOptions(filtered);
  }

  /* ---------------- LOAD SURAH ---------------- */

  async function loadSurah(number, targetAyah = null) {
    const surah = state.surahs.find(
      item => item.number === Number(number)
    );

    if (!surah) {
      showMessage("Please select a valid Surah.", "error");
      return;
    }

    const request = ++state.requestNumber;

    stopAudio();

    state.loadingSurah = true;
    state.currentSurah = surah;
    state.currentAyahs = [];

    elements.select.value = String(surah.number);
    elements.information.hidden = false;

    elements.englishName.textContent = surah.englishName;
    elements.arabicName.textContent = surah.name;

    elements.details.textContent =
      `${surah.englishNameTranslation} · ${surah.numberOfAyahs} Ayahs · ${surah.revelationType}`;

    elements.verses.replaceChildren(
      createElement("div", "empty-state", "Loading Qur'an verses…")
    );

    showMessage("Loading Arabic text and English translation…");

    try {
      const editions = await getJSON(
        `${API}/surah/${surah.number}/editions/quran-uthmani,en.sahih`
      );

      if (request !== state.requestNumber) return;

      if (!Array.isArray(editions) || editions.length < 2) {
        throw new Error("The selected Surah could not be loaded.");
      }

      const arabicEdition = editions.find(
        item => item.edition.identifier === "quran-uthmani"
      );

      const englishEdition = editions.find(
        item => item.edition.identifier === "en.sahih"
      );

      if (!arabicEdition || !englishEdition) {
        throw new Error("The Arabic or English edition is unavailable.");
      }

      if (arabicEdition.ayahs.length !== englishEdition.ayahs.length) {
        throw new Error("The verse data could not be matched correctly.");
      }

      state.currentAyahs = arabicEdition.ayahs.map((ayah, index) => ({
        number: ayah.number,
        numberInSurah: ayah.numberInSurah,
        arabic: ayah.text,
        translation: englishEdition.ayahs[index].text
      }));

      renderVerses();

      state.loadingSurah = false;

      showMessage(
        `${surah.englishName} loaded successfully. ${state.currentAyahs.length} Ayahs available.`,
        "success"
      );

      if (targetAyah) {
        const target = document.getElementById(`ayah-${targetAyah}`);

        if (target) {
          target.scrollIntoView({
            behavior: "smooth",
            block: "center"
          });
        }
      } else {
        window.scrollTo({
          top: 0,
          behavior: "smooth"
        });
      }
    } catch (error) {
      if (request !== state.requestNumber) return;

      console.error("MUFAD Qur'an:", error);

      state.loadingSurah = false;

      elements.verses.replaceChildren(
        createElement(
          "div",
          "empty-state",
          "Unable to load this Surah. Please try again."
        )
      );

      showMessage(
        error.message || "Unable to load this Surah.",
        "error"
      );
    }
  }

  /* ---------------- VERSES ---------------- */

  function renderVerses() {
    elements.verses.replaceChildren();

    if (!state.currentAyahs.length) {
      elements.verses.appendChild(
        createElement("div", "empty-state", "No verses available.")
      );
      return;
    }

    const fragment = document.createDocumentFragment();

    state.currentAyahs.forEach(ayah => {
      const card = createElement("article", "verse-card");

      card.id = `ayah-${ayah.numberInSurah}`;

      const meta = createElement("div", "verse-meta");

      const number = createElement(
        "span",
        "verse-number",
        String(ayah.numberInSurah)
      );

      const actions = createElement("div", "verse-actions");

      const playButton = createElement("button", "", "▶ Listen");

      playButton.type = "button";

      playButton.addEventListener("click", () => {
        playAyah(ayah);
      });

      const bookmarkButton = createElement(
        "button",
        "",
        isBookmarked(
          state.currentSurah.number,
          ayah.numberInSurah
        )
          ? "★ Saved"
          : "☆ Bookmark"
      );

      bookmarkButton.type = "button";

      bookmarkButton.addEventListener("click", () => {
        toggleBookmark(ayah);

        bookmarkButton.textContent =
          isBookmarked(
            state.currentSurah.number,
            ayah.numberInSurah
          )
            ? "★ Saved"
            : "☆ Bookmark";
      });

      actions.append(playButton, bookmarkButton);
      meta.append(number, actions);

      const arabic = createElement(
        "p",
        "quran-arabic",
        ayah.arabic
      );

      arabic.lang = "ar";
      arabic.dir = "rtl";

      const translation = createElement(
        "p",
        "quran-translation",
        ayah.translation
      );

      card.append(meta, arabic, translation);
      fragment.appendChild(card);
    });

    elements.verses.appendChild(fragment);

    applyFontSize();
  }

  /* ---------------- READING PROGRESS ---------------- */

  function updateProgress(ayahNumber) {
    if (!state.currentSurah) return;

    state.lastReading = {
      surahNumber: state.currentSurah.number,
      ayahNumber: ayahNumber
    };

    saveStorage();
    renderProgress();
  }

  function renderProgress() {
    if (!state.lastReading) {
      elements.progress.textContent =
        "Your reading position will appear here.";

      elements.continueButton.hidden = true;
      return;
    }

    const surah = state.surahs.find(
      item => item.number === Number(state.lastReading.surahNumber)
    );

    if (!surah) {
      elements.progress.textContent =
        "Your saved reading position is available.";

      return;
    }

    elements.progress.textContent =
      `${surah.englishName} · Ayah ${state.lastReading.ayahNumber}`;

    elements.continueButton.hidden = false;
  }

  async function continueReading() {
    if (!state.lastReading) return;

    const surahNumber = Number(state.lastReading.surahNumber);
    const ayahNumber = Number(state.lastReading.ayahNumber);

    await loadSurah(surahNumber, ayahNumber);
  }

  /* ---------------- BOOKMARKS ---------------- */

  function isBookmarked(surahNumber, ayahNumber) {
    return state.bookmarks.some(item =>
      item.surahNumber === surahNumber &&
      item.ayahNumber === ayahNumber
    );
  }

  function toggleBookmark(ayah) {
    if (!state.currentSurah) return;

    const surahNumber = state.currentSurah.number;
    const ayahNumber = ayah.numberInSurah;

    const index = state.bookmarks.findIndex(item =>
      item.surahNumber === surahNumber &&
      item.ayahNumber === ayahNumber
    );

    if (index >= 0) {
      state.bookmarks.splice(index, 1);

      showMessage("Bookmark removed.", "success");
    } else {
      state.bookmarks.push({
        surahNumber,
        ayahNumber,
        surahName: state.currentSurah.englishName,
        arabic: ayah.arabic,
        translation: ayah.translation
      });

      showMessage("Ayah added to your bookmarks.", "success");
    }

    saveStorage();
    renderBookmarks();
  }

  function renderBookmarks() {
    elements.bookmarks.replaceChildren();

    elements.bookmarkCount.textContent =
      `${state.bookmarks.length} saved`;

    if (!state.bookmarks.length) {
      elements.bookmarks.appendChild(
        createElement(
          "div",
          "empty-state",
          "You haven't bookmarked any Ayahs yet."
        )
      );

      return;
    }

    const fragment = document.createDocumentFragment();

    state.bookmarks.forEach(bookmark => {
      const card = createElement("article", "bookmark-card");

      const title = createElement(
        "h3",
        "",
        `${bookmark.surahName} · Ayah ${bookmark.ayahNumber}`
      );

      const arabic = createElement(
        "p",
        "bookmark-arabic",
        bookmark.arabic
      );

      arabic.lang = "ar";
      arabic.dir = "rtl";

      const translation = createElement(
        "p",
        "",
        bookmark.translation
      );

      const actions = createElement("div", "bookmark-actions");

      const openButton = createElement("button", "", "Open Ayah");

      openButton.type = "button";

      openButton.addEventListener("click", () => {
        loadSurah(bookmark.surahNumber, bookmark.ayahNumber);
      });

      const removeButton = createElement("button", "", "Remove");

      removeButton.type = "button";

      removeButton.addEventListener("click", () => {
        state.bookmarks = state.bookmarks.filter(item =>
          !(
            item.surahNumber === bookmark.surahNumber &&
            item.ayahNumber === bookmark.ayahNumber
          )
        );

        saveStorage();
        renderBookmarks();

        if (
          state.currentSurah &&
          state.currentSurah.number === bookmark.surahNumber
        ) {
          renderVerses();
        }

        showMessage("Bookmark removed.", "success");
      });

      actions.append(openButton, removeButton);

      card.append(title, arabic, translation, actions);

      fragment.appendChild(card);
    });

    elements.bookmarks.appendChild(fragment);
  }

  /* ---------------- AUDIO ---------------- */

  function playAyah(ayah) {
    if (!ayah || !ayah.number) return;

    stopAudio();

    state.audioMode = "single";
    state.audioQueue = [ayah];
    state.audioIndex = 0;

    playCurrentAudio();
  }

  function playFullSurah() {
    if (!state.currentAyahs.length) {
      showMessage(
        "Please load a Surah before playing its recitation.",
        "error"
      );

      return;
    }

    stopAudio();

    state.audioMode = "surah";
    state.audioQueue = [...state.currentAyahs];
    state.audioIndex = 0;

    playCurrentAudio();
  }

  function playCurrentAudio() {
    const ayah = state.audioQueue[state.audioIndex];

    if (!ayah) {
      finishAudio();
      return;
    }

    const surahName = state.currentSurah
      ? state.currentSurah.englishName
      : "Qur'an";

    const audioSource = `${AUDIO}/${ayah.number}.mp3`;

    let playback;

    if (sharedAudio) {
      playback = sharedAudio.play({
        src: audioSource,
        title: surahName,
        subtitle: `Ayah ${ayah.numberInSurah || ""}`,
        category: "Qur’an Recitation"
      });
    } else {
      state.audio.src = audioSource;
      playback = state.audio.play();
    }

    Promise.resolve(playback)
      .then(() => {
        if (state.audioMode === "surah") {
          updateProgress(ayah.numberInSurah);
        }

        showMessage(
          `Playing ${surahName} · Ayah ${ayah.numberInSurah || ""}`,
          "success"
        );
      })
      .catch(error => {
        console.error("MUFAD audio:", error);

        stopAudio();

        showMessage(
          "Audio could not play. Check your connection and tap Listen again.",
          "error"
        );
      });
  }

  /* ---------------- AUDIO EVENTS ---------------- */

  state.audio.addEventListener("ended", () => {
    if (state.audioMode === "surah") {
      state.audioIndex++;

      if (state.audioIndex < state.audioQueue.length) {
        playCurrentAudio();
      } else {
        finishAudio();
      }
    } else {
      finishAudio();
    }
  });

  state.audio.addEventListener("error", () => {
    if (state.audioMode) {
      stopAudio();

      showMessage(
        "The recitation audio is temporarily unavailable.",
        "error"
      );
    }
  });

  function finishAudio() {
    if (sharedAudio) {
      sharedAudio.stop();
    } else {
      state.audio.pause();
      state.audio.removeAttribute("src");
      state.audio.load();
    }

    state.audioQueue = [];
    state.audioIndex = 0;
    state.audioMode = null;

    showMessage("Recitation completed.", "success");
  }

  function stopAudio() {
    if (sharedAudio) {
      sharedAudio.stop();
    } else {
      state.audio.pause();
      state.audio.removeAttribute("src");
      state.audio.load();
    }

    state.audioQueue = [];
    state.audioIndex = 0;
    state.audioMode = null;
  }

  /* ---------------- FONT CONTROLS ---------------- */

  function applyFontSize() {
    document.querySelectorAll(".quran-arabic").forEach(element => {
      element.style.fontSize = `${state.fontSize}px`;
    });

    document.querySelectorAll(".bookmark-arabic").forEach(element => {
      element.style.fontSize =
        `${Math.max(20, state.fontSize - 8)}px`;
    });
  }

  function changeFont(amount) {
    state.fontSize = Math.max(
      22,
      Math.min(42, state.fontSize + amount)
    );

    applyFontSize();
    saveStorage();
  }

  /* ---------------- EVENTS ---------------- */

  elements.search.addEventListener("input", searchSurahs);

  elements.select.addEventListener("change", () => {
    if (elements.select.value) {
      loadSurah(Number(elements.select.value));
    }
  });

  elements.playSelected.addEventListener("click", () => {
    const number = Number(elements.select.value);

    if (!number) {
      showMessage("Choose a Surah first.", "error");
      return;
    }

    if (
      !state.currentSurah ||
      state.currentSurah.number !== number ||
      !state.currentAyahs.length
    ) {
      loadSurah(number).then(() => {
        if (
          state.currentSurah &&
          state.currentSurah.number === number &&
          state.currentAyahs.length
        ) {
          playFullSurah();
        }
      });

      return;
    }

    playFullSurah();
  });

  elements.playFull.addEventListener("click", playFullSurah);

  elements.continueButton.addEventListener(
    "click",
    continueReading
  );

  elements.increase.addEventListener("click", () => {
    changeFont(2);
  });

  elements.decrease.addEventListener("click", () => {
    changeFont(-2);
  });

  /* ---------------- START ---------------- */

  readStorage();
  loadSurahs();
});
