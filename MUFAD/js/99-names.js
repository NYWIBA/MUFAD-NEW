
/* =========================================================
   NYW IBA — 99 NAMES OF ALLAH
   Complete standalone JavaScript
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    const namesGrid = document.getElementById("namesGrid");
    const searchInput = document.getElementById("namesSearch");
    const resultsCount = document.getElementById("namesResultsCount");
    const emptyState = document.getElementById("namesEmptyState");
    const learnedCount = document.getElementById("namesLearnedCount");
    const progressFill = document.getElementById("namesProgressFill");
    const progressText = document.getElementById("namesProgressText");
    const filterButtons = document.querySelectorAll(".names-filter");

    if (
        !namesGrid ||
        !searchInput ||
        !resultsCount ||
        !emptyState ||
        !learnedCount ||
        !progressFill ||
        !progressText
    ) {
        console.error("99 Names page elements are missing.");
        return;
    }

    // =====================================================
    // 99 NAMES OF ALLAH
    // Commonly circulated traditional enumeration.
    // English meanings are brief learning translations.
    // =====================================================

    const names = [
        {
            id: 1,
            arabic: "الرَّحْمَٰنُ",
            transliteration: "Ar-Rahman",
            meaning: "The Most Merciful",
            description: "Allah's mercy encompasses all creation."
        },
        {
            id: 2,
            arabic: "الرَّحِيمُ",
            transliteration: "Ar-Rahim",
            meaning: "The Especially Merciful",
            description: "Allah bestows special mercy upon whom He wills."
        },
        {
            id: 3,
            arabic: "الْمَلِكُ",
            transliteration: "Al-Malik",
            meaning: "The King",
            description: "Allah is the true Sovereign and Owner of everything."
        },
        {
            id: 4,
            arabic: "الْقُدُّوسُ",
            transliteration: "Al-Quddus",
            meaning: "The Most Holy",
            description: "Allah is perfectly pure and free from every imperfection."
        },
        {
            id: 5,
            arabic: "السَّلَامُ",
            transliteration: "As-Salam",
            meaning: "The Source of Peace",
            description: "Allah is free from all defects and is the source of peace."
        },
        {
            id: 6,
            arabic: "الْمُؤْمِنُ",
            transliteration: "Al-Mumin",
            meaning: "The Giver of Security",
            description: "Allah grants safety and confirms the truth of His promises."
        },
        {
            id: 7,
            arabic: "الْمُهَيْمِنُ",
            transliteration: "Al-Muhaymin",
            meaning: "The Guardian",
            description: "Allah watches over and protects all things."
        },
        {
            id: 8,
            arabic: "الْعَزِيزُ",
            transliteration: "Al-Aziz",
            meaning: "The Almighty",
            description: "Allah possesses absolute might and honour."
        },
        {
            id: 9,
            arabic: "الْجَبَّارُ",
            transliteration: "Al-Jabbar",
            meaning: "The Compeller",
            description: "Allah's power is irresistible, and He restores what is broken."
        },
        {
            id: 10,
            arabic: "الْمُتَكَبِّرُ",
            transliteration: "Al-Mutakabbir",
            meaning: "The Supreme",
            description: "True greatness and majesty belong to Allah alone."
        },
        {
            id: 11,
            arabic: "الْخَالِقُ",
            transliteration: "Al-Khaliq",
            meaning: "The Creator",
            description: "Allah creates everything with perfect knowledge and wisdom."
        },
        {
            id: 12,
            arabic: "الْبَارِئُ",
            transliteration: "Al-Bari",
            meaning: "The Originator",
            description: "Allah brings creation into existence in perfect proportion."
        },
        {
            id: 13,
            arabic: "الْمُصَوِّرُ",
            transliteration: "Al-Musawwir",
            meaning: "The Fashioner",
            description: "Allah gives every creature its unique form."
        },
        {
            id: 14,
            arabic: "الْغَفَّارُ",
            transliteration: "Al-Ghaffar",
            meaning: "The Constant Forgiver",
            description: "Allah repeatedly forgives those who sincerely repent."
        },
        {
            id: 15,
            arabic: "الْقَهَّارُ",
            transliteration: "Al-Qahhar",
            meaning: "The All-Subduer",
            description: "Everything is subject to Allah's supreme power."
        },
        {
            id: 16,
            arabic: "الْوَهَّابُ",
            transliteration: "Al-Wahhab",
            meaning: "The Bestower",
            description: "Allah gives generously without expecting anything in return."
        },
        {
            id: 17,
            arabic: "الرَّزَّاقُ",
            transliteration: "Ar-Razzaq",
            meaning: "The Provider",
            description: "Allah provides sustenance for all His creation."
        },
        {
            id: 18,
            arabic: "الْفَتَّاحُ",
            transliteration: "Al-Fattah",
            meaning: "The Opener",
            description: "Allah opens doors of mercy, provision and understanding."
        },
        {
            id: 19,
            arabic: "الْعَلِيمُ",
            transliteration: "Al-Alim",
            meaning: "The All-Knowing",
            description: "Allah knows everything, visible and hidden."
        },
        {
            id: 20,
            arabic: "الْقَابِضُ",
            transliteration: "Al-Qabid",
            meaning: "The Withholder",
            description: "Allah withholds according to His perfect wisdom."
        },
        {
            id: 21,
            arabic: "الْبَاسِطُ",
            transliteration: "Al-Basit",
            meaning: "The Expander",
            description: "Allah expands provision and grants relief as He wills."
        },
        {
            id: 22,
            arabic: "الْخَافِضُ",
            transliteration: "Al-Khafid",
            meaning: "The Abaser",
            description: "Allah lowers whom He wills with perfect justice."
        },
        {
            id: 23,
            arabic: "الرَّافِعُ",
            transliteration: "Ar-Rafi",
            meaning: "The Exalter",
            description: "Allah raises whom He wills in rank and honour."
        },
        {
            id: 24,
            arabic: "الْمُعِزُّ",
            transliteration: "Al-Muizz",
            meaning: "The Giver of Honour",
            description: "Allah grants honour and dignity to whom He wills."
        },
        {
            id: 25,
            arabic: "الْمُذِلُّ",
            transliteration: "Al-Mudhill",
            meaning: "The Humiliator",
            description: "Allah alone has ultimate authority over honour and humiliation."
        },
        {
            id: 26,
            arabic: "السَّمِيعُ",
            transliteration: "As-Sami",
            meaning: "The All-Hearing",
            description: "Allah hears every sound, prayer and whisper."
        },
        {
            id: 27,
            arabic: "الْبَصِيرُ",
            transliteration: "Al-Basir",
            meaning: "The All-Seeing",
            description: "Nothing is hidden from Allah's sight."
        },
        {
            id: 28,
            arabic: "الْحَكَمُ",
            transliteration: "Al-Hakam",
            meaning: "The Judge",
            description: "Allah's judgement is perfect and decisive."
        },
        {
            id: 29,
            arabic: "الْعَدْلُ",
            transliteration: "Al-Adl",
            meaning: "The Just",
            description: "Allah is perfectly just and never wrongs anyone."
        },
        {
            id: 30,
            arabic: "اللَّطِيفُ",
            transliteration: "Al-Latif",
            meaning: "The Most Gentle",
            description: "Allah is subtle in His knowledge and gentle in His care."
        },
        {
            id: 31,
            arabic: "الْخَبِيرُ",
            transliteration: "Al-Khabir",
            meaning: "The All-Aware",
            description: "Allah knows the deepest realities of everything."
        },
        {
            id: 32,
            arabic: "الْحَلِيمُ",
            transliteration: "Al-Halim",
            meaning: "The Forbearing",
            description: "Allah is forbearing and does not hasten punishment."
        },
        {
            id: 33,
            arabic: "الْعَظِيمُ",
            transliteration: "Al-Azim",
            meaning: "The Magnificent",
            description: "Allah possesses incomparable greatness."
        },
        {
            id: 34,
            arabic: "الْغَفُورُ",
            transliteration: "Al-Ghafur",
            meaning: "The All-Forgiving",
            description: "Allah forgives the sins of those who turn to Him."
        },
        {
            id: 35,
            arabic: "الشَّكُورُ",
            transliteration: "Ash-Shakur",
            meaning: "The Appreciative",
            description: "Allah rewards sincere good deeds abundantly."
        },
        {
            id: 36,
            arabic: "الْعَلِيُّ",
            transliteration: "Al-Aliyy",
            meaning: "The Most High",
            description: "Allah is exalted above all creation."
        },
        {
            id: 37,
            arabic: "الْكَبِيرُ",
            transliteration: "Al-Kabir",
            meaning: "The Most Great",
            description: "Allah is greater than everything."
        },
        {
            id: 38,
            arabic: "الْحَفِيظُ",
            transliteration: "Al-Hafiz",
            meaning: "The Preserver",
            description: "Allah protects and preserves all things."
        },
        {
            id: 39,
            arabic: "الْمُقِيتُ",
            transliteration: "Al-Muqit",
            meaning: "The Sustainer",
            description: "Allah provides and maintains what every creature needs."
        },
        {
            id: 40,
            arabic: "الْحَسِيبُ",
            transliteration: "Al-Hasib",
            meaning: "The Reckoner",
            description: "Allah is sufficient for His servants and takes account of all deeds."
        },
        {
            id: 41,
            arabic: "الْجَلِيلُ",
            transliteration: "Al-Jalil",
            meaning: "The Majestic",
            description: "Allah possesses supreme majesty and dignity."
        },
        {
            id: 42,
            arabic: "الْكَرِيمُ",
            transliteration: "Al-Karim",
            meaning: "The Most Generous",
            description: "Allah's generosity and kindness are without limit."
        },
        {
            id: 43,
            arabic: "الرَّقِيبُ",
            transliteration: "Ar-Raqib",
            meaning: "The Watchful",
            description: "Allah observes and watches over everything."
        },
        {
            id: 44,
            arabic: "الْمُجِيبُ",
            transliteration: "Al-Mujib",
            meaning: "The Responsive",
            description: "Allah responds to the supplications of His servants."
        },
        {
            id: 45,
            arabic: "الْوَاسِعُ",
            transliteration: "Al-Wasi",
            meaning: "The All-Encompassing",
            description: "Allah's knowledge, mercy and generosity encompass everything."
        },
        {
            id: 46,
            arabic: "الْحَكِيمُ",
            transliteration: "Al-Hakim",
            meaning: "The All-Wise",
            description: "Allah's decisions and actions are founded on perfect wisdom."
        },
        {
            id: 47,
            arabic: "الْوَدُودُ",
            transliteration: "Al-Wadud",
            meaning: "The Most Loving",
            description: "Allah is loving towards His righteous servants."
        },
        {
            id: 48,
            arabic: "الْمَجِيدُ",
            transliteration: "Al-Majid",
            meaning: "The Most Glorious",
            description: "Allah is perfect in glory, honour and greatness."
        },
        {
            id: 49,
            arabic: "الْبَاعِثُ",
            transliteration: "Al-Baith",
            meaning: "The Resurrector",
            description: "Allah will raise the dead for the Day of Judgement."
        },
        {
            id: 50,
            arabic: "الشَّهِيدُ",
            transliteration: "Ash-Shahid",
            meaning: "The All-Witnessing",
            description: "Allah witnesses everything that takes place."
        },
        {
            id: 51,
            arabic: "الْحَقُّ",
            transliteration: "Al-Haqq",
            meaning: "The Truth",
            description: "Allah is the ultimate and everlasting truth."
        },
        {
            id: 52,
            arabic: "الْوَكِيلُ",
            transliteration: "Al-Wakil",
            meaning: "The Trustee",
            description: "Allah is the One upon whom believers place their trust."
        },
        {
            id: 53,
            arabic: "الْقَوِيُّ",
            transliteration: "Al-Qawiyy",
            meaning: "The All-Strong",
            description: "Allah possesses perfect and unlimited strength."
        },
        {
            id: 54,
            arabic: "الْمَتِينُ",
            transliteration: "Al-Matin",
            meaning: "The Firm",
            description: "Allah's strength and power are unwavering."
        },
        {
            id: 55,
            arabic: "الْوَلِيُّ",
            transliteration: "Al-Waliyy",
            meaning: "The Protecting Friend",
            description: "Allah protects and supports His believing servants."
        },
        {
            id: 56,
            arabic: "الْحَمِيدُ",
            transliteration: "Al-Hamid",
            meaning: "The Praiseworthy",
            description: "Allah deserves all praise in every circumstance."
        },
        {
            id: 57,
            arabic: "الْمُحْصِي",
            transliteration: "Al-Muhsi",
            meaning: "The Enumerator",
            description: "Allah has perfect knowledge and count of everything."
        },
        {
            id: 58,
            arabic: "الْمُبْدِئُ",
            transliteration: "Al-Mubdi",
            meaning: "The Originator",
            description: "Allah begins creation without any prior example."
        },
        {
            id: 59,
            arabic: "الْمُعِيدُ",
            transliteration: "Al-Muid",
            meaning: "The Restorer",
            description: "Allah will return creation after its end."
        },
        {
            id: 60,
            arabic: "الْمُحْيِي",
            transliteration: "Al-Muhyi",
            meaning: "The Giver of Life",
            description: "Allah gives life to whom and what He wills."
        },
        {
            id: 61,
            arabic: "الْمُمِيتُ",
            transliteration: "Al-Mumit",
            meaning: "The Bringer of Death",
            description: "Allah has authority over life and death."
        },
        {
            id: 62,
            arabic: "الْحَيُّ",
            transliteration: "Al-Hayy",
            meaning: "The Ever-Living",
            description: "Allah's life is perfect and never ends."
        },
        {
            id: 63,
            arabic: "الْقَيُّومُ",
            transliteration: "Al-Qayyum",
            meaning: "The Self-Subsisting",
            description: "Allah needs nothing, while all creation depends on Him."
        },
        {
            id: 64,
            arabic: "الْوَاجِدُ",
            transliteration: "Al-Wajid",
            meaning: "The Finder",
            description: "Nothing is absent from Allah's knowledge or power."
        },
        {
            id: 65,
            arabic: "الْمَاجِدُ",
            transliteration: "Al-Majid",
            meaning: "The Noble",
            description: "Allah possesses complete nobility and honour."
        },
        {
            id: 66,
            arabic: "الْوَاحِدُ",
            transliteration: "Al-Wahid",
            meaning: "The One",
            description: "Allah is uniquely One without partner."
        },
        {
            id: 67,
            arabic: "الصَّمَدُ",
            transliteration: "As-Samad",
            meaning: "The Eternal Refuge",
            description: "All creation turns to Allah, while He needs none."
        },
        {
            id: 68,
            arabic: "الْقَادِرُ",
            transliteration: "Al-Qadir",
            meaning: "The All-Powerful",
            description: "Allah has power over everything."
        },
        {
            id: 69,
            arabic: "الْمُقْتَدِرُ",
            transliteration: "Al-Muqtadir",
            meaning: "The All-Determining",
            description: "Allah exercises absolute power and authority."
        },
        {
            id: 70,
            arabic: "الْمُقَدِّمُ",
            transliteration: "Al-Muqaddim",
            meaning: "The One Who Brings Forward",
            description: "Allah advances what He wills according to His wisdom."
        },
        {
            id: 71,
            arabic: "الْمُؤَخِّرُ",
            transliteration: "Al-Muakhkhir",
            meaning: "The One Who Delays",
            description: "Allah delays what He wills according to His wisdom."
        },
        {
            id: 72,
            arabic: "الْأَوَّلُ",
            transliteration: "Al-Awwal",
            meaning: "The First",
            description: "Nothing existed before Allah."
        },
        {
            id: 73,
            arabic: "الْآخِرُ",
            transliteration: "Al-Akhir",
            meaning: "The Last",
            description: "Allah remains when everything else passes away."
        },
        {
            id: 74,
            arabic: "الظَّاهِرُ",
            transliteration: "Az-Zahir",
            meaning: "The Manifest",
            description: "Allah is evident through His signs and supreme over creation."
        },
        {
            id: 75,
            arabic: "الْبَاطِنُ",
            transliteration: "Al-Batin",
            meaning: "The Hidden",
            description: "Nothing is beyond Allah's knowledge."
        },
        {
            id: 76,
            arabic: "الْوَالِي",
            transliteration: "Al-Waali",
            meaning: "The Governor",
            description: "Allah governs and manages all affairs."
        },
        {
            id: 77,
            arabic: "الْمُتَعَالِي",
            transliteration: "Al-Mutaali",
            meaning: "The Most Exalted",
            description: "Allah is far above every imperfection."
        },
        {
            id: 78,
            arabic: "الْبَرُّ",
            transliteration: "Al-Barr",
            meaning: "The Source of Goodness",
            description: "Allah is abundant in kindness and goodness."
        },
        {
            id: 79,
            arabic: "التَّوَّابُ",
            transliteration: "At-Tawwab",
            meaning: "The Accepter of Repentance",
            description: "Allah accepts sincere repentance from His servants."
        },
        {
            id: 80,
            arabic: "الْمُنْتَقِمُ",
            transliteration: "Al-Muntaqim",
            meaning: "The Avenger",
            description: "Allah administers justice against persistent wrongdoing."
        },
        {
            id: 81,
            arabic: "الْعَفُوُّ",
            transliteration: "Al-Afuww",
            meaning: "The Pardoner",
            description: "Allah erases sins and grants pardon."
        },
        {
            id: 82,
            arabic: "الرَّؤُوفُ",
            transliteration: "Ar-Rauf",
            meaning: "The Most Kind",
            description: "Allah is exceptionally compassionate towards His servants."
        },
        {
            id: 83,
            arabic: "مَالِكُ الْمُلْكِ",
            transliteration: "Malik-ul-Mulk",
            meaning: "Owner of All Sovereignty",
            description: "All dominion belongs to Allah alone."
        },
        {
            id: 84,
            arabic: "ذُو الْجَلَالِ وَالْإِكْرَامِ",
            transliteration: "Dhul-Jalali wal-Ikram",
            meaning: "Lord of Majesty and Honour",
            description: "Allah possesses majesty, generosity and honour."
        },
        {
            id: 85,
            arabic: "الْمُقْسِطُ",
            transliteration: "Al-Muqsit",
            meaning: "The Equitable",
            description: "Allah establishes justice and gives every right its due."
        },
        {
            id: 86,
            arabic: "الْجَامِعُ",
            transliteration: "Al-Jami",
            meaning: "The Gatherer",
            description: "Allah gathers creation for the Day of Resurrection."
        },
        {
            id: 87,
            arabic: "الْغَنِيُّ",
            transliteration: "Al-Ghaniyy",
            meaning: "The Self-Sufficient",
            description: "Allah is free of all needs."
        },
        {
            id: 88,
            arabic: "الْمُغْنِي",
            transliteration: "Al-Mughni",
            meaning: "The Enricher",
            description: "Allah enriches whom He wills."
        },
        {
            id: 89,
            arabic: "الْمَانِعُ",
            transliteration: "Al-Mani",
            meaning: "The Withholder",
            description: "Allah prevents and withholds according to His wisdom."
        },
        {
            id: 90,
            arabic: "الضَّارُّ",
            transliteration: "Ad-Darr",
            meaning: "The One Who Allows Adversity",
            description: "Nothing occurs outside Allah's knowledge and decree."
        },
        {
            id: 91,
            arabic: "النَّافِعُ",
            transliteration: "An-Nafi",
            meaning: "The Giver of Benefit",
            description: "All true benefit comes by Allah's permission."
        },
        {
            id: 92,
            arabic: "النُّورُ",
            transliteration: "An-Nur",
            meaning: "The Light",
            description: "Allah is the Light of the heavens and the earth."
        },
        {
            id: 93,
            arabic: "الْهَادِي",
            transliteration: "Al-Hadi",
            meaning: "The Guide",
            description: "Allah guides whom He wills to the straight path."
        },
        {
            id: 94,
            arabic: "الْبَدِيعُ",
            transliteration: "Al-Badi",
            meaning: "The Incomparable Originator",
            description: "Allah creates without precedent or example."
        },
        {
            id: 95,
            arabic: "الْبَاقِي",
            transliteration: "Al-Baqi",
            meaning: "The Everlasting",
            description: "Allah alone remains forever."
        },
        {
            id: 96,
            arabic: "الْوَارِثُ",
            transliteration: "Al-Warith",
            meaning: "The Inheritor",
            description: "All things ultimately return to Allah."
        },
        {
            id: 97,
            arabic: "الرَّشِيدُ",
            transliteration: "Ar-Rashid",
            meaning: "The Guide to the Right Way",
            description: "Allah directs all affairs with perfect wisdom."
        },
        {
            id: 98,
            arabic: "الصَّبُورُ",
            transliteration: "As-Sabur",
            meaning: "The Most Patient",
            description: "Allah does not hasten punishment despite the wrongdoing of people."
        },
        {
            id: 99,
            arabic: "اللَّهُ",
            transliteration: "Allah",
            meaning: "The One True God",
            description: "The proper name of the One worthy of all worship."
        }
    ];

    // =====================================================
    // STORAGE
    // =====================================================

    const STORAGE_KEY = "nyw_iba_99_names_progress_v1";

    let favourites = new Set();
    let learned = new Set();
    let activeFilter = "all";

    function loadProgress() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);

            if (!saved) return;

            const data = JSON.parse(saved);

            if (Array.isArray(data.favourites)) {
                favourites = new Set(
                    data.favourites.filter(id =>
                        Number.isInteger(id) &&
                        id >= 1 &&
                        id <= 99
                    )
                );
            }

            if (Array.isArray(data.learned)) {
                learned = new Set(
                    data.learned.filter(id =>
                        Number.isInteger(id) &&
                        id >= 1 &&
                        id <= 99
                    )
                );
            }
        } catch (error) {
            console.error("Could not load learning progress:", error);
        }
    }

    function saveProgress() {
        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify({
                    favourites: Array.from(favourites),
                    learned: Array.from(learned)
                })
            );
        } catch (error) {
            console.error("Could not save learning progress:", error);
        }
    }

    // =====================================================
    // SECURITY: ESCAPE TEXT BEFORE INSERTING HTML
    // =====================================================

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, function (character) {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            };

            return entities[character];
        });
    }

    // =====================================================
    // PROGRESS
    // =====================================================

    function updateProgress() {
        const totalLearned = learned.size;
        const percentage = (totalLearned / 99) * 100;

        learnedCount.textContent = totalLearned;
        progressFill.style.width = percentage + "%";

        if (totalLearned === 99) {
            progressText.textContent =
                "Alhamdulillah! You have marked all 99 names as learned.";
        } else if (totalLearned === 0) {
            progressText.textContent =
                "Begin exploring the 99 beautiful names of Allah.";
        } else {
            progressText.textContent =
                "You have marked " + totalLearned +
                " of 99 names as learned. Keep learning!";
        }
    }

    // =====================================================
    // FILTERING AND SEARCH
    // =====================================================

    function getVisibleNames() {
        const searchTerm = searchInput.value
            .trim()
            .toLocaleLowerCase();

        return names.filter(function (name) {
            const matchesSearch =
                name.arabic.includes(searchTerm) ||
                name.transliteration.toLocaleLowerCase().includes(searchTerm) ||
                name.meaning.toLocaleLowerCase().includes(searchTerm) ||
                name.description.toLocaleLowerCase().includes(searchTerm);

            let matchesFilter = true;

            if (activeFilter === "favourites") {
                matchesFilter = favourites.has(name.id);
            }

            if (activeFilter === "learned") {
                matchesFilter = learned.has(name.id);
            }

            return matchesSearch && matchesFilter;
        });
    }

    // =====================================================
    // RENDER NAME CARDS
    // =====================================================

    function renderNames() {
        const visibleNames = getVisibleNames();

        namesGrid.innerHTML = "";

        resultsCount.textContent =
            visibleNames.length + " name" +
            (visibleNames.length === 1 ? "" : "s") +
            " displayed";

        emptyState.hidden = visibleNames.length !== 0;

        if (visibleNames.length === 0) {
            return;
        }

        const fragment = document.createDocumentFragment();

        visibleNames.forEach(function (name) {
            const isFavourite = favourites.has(name.id);
            const isLearned = learned.has(name.id);

            const card = document.createElement("article");
            card.className = "name-card";

            card.innerHTML = `
                <div class="name-card-top">

                    <span class="name-number">
                        ${name.id}
                    </span>

                    <div class="name-card-actions">

                        <button
                            type="button"
                            class="name-action ${isFavourite ? "is-favourite" : ""}"
                            data-action="favourite"
                            data-id="${name.id}"
                            aria-label="${isFavourite ? "Remove from favourites" : "Add to favourites"}"
                            aria-pressed="${isFavourite}">
                            ${isFavourite ? "♥" : "♡"}
                        </button>

                        <button
                            type="button"
                            class="name-action ${isLearned ? "is-learned" : ""}"
                            data-action="learned"
                            data-id="${name.id}"
                            aria-label="${isLearned ? "Mark as not learned" : "Mark as learned"}"
                            aria-pressed="${isLearned}">
                            ${isLearned ? "✓" : "○"}
                        </button>

                    </div>

                </div>

                <div class="name-arabic" lang="ar" dir="rtl">
                    ${escapeHTML(name.arabic)}
                </div>

                <h3 class="name-transliteration">
                    ${escapeHTML(name.transliteration)}
                </h3>

                <p class="name-meaning">
                    ${escapeHTML(name.meaning)}
                </p>

                <p class="name-description">
                    ${escapeHTML(name.description)}
                </p>

                <div class="name-card-footer">

                    <button
                        type="button"
                        class="name-detail-button"
                        data-action="details"
                        data-id="${name.id}">
                        Learn more →
                    </button>

                    <span class="name-status ${isLearned ? "learned" : ""}">
                        ${isLearned ? "✓ Learned" : "Not learned"}
                    </span>

                </div>
            `;

            fragment.appendChild(card);
        });

        namesGrid.appendChild(fragment);
    }

    // =====================================================
    // BUTTON ACTIONS
    // =====================================================

    namesGrid.addEventListener("click", function (event) {
        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const action = button.dataset.action;
        const id = Number(button.dataset.id);

        if (!Number.isInteger(id)) return;

        const name = names.find(item => item.id === id);

        if (!name) return;

        if (action === "favourite") {
            if (favourites.has(id)) {
                favourites.delete(id);
            } else {
                favourites.add(id);
            }

            saveProgress();
            renderNames();
            return;
        }

        if (action === "learned") {
            if (learned.has(id)) {
                learned.delete(id);
            } else {
                learned.add(id);
            }

            saveProgress();
            updateProgress();
            renderNames();
            return;
        }

        if (action === "details") {
            window.alert(
                name.id + ". " + name.transliteration +
                "\n\nArabic: " + name.arabic +
                "\n\nMeaning: " + name.meaning +
                "\n\nReflection: " + name.description
            );
        }
    });

    // =====================================================
    // SEARCH
    // =====================================================

    searchInput.addEventListener("input", renderNames);

    // =====================================================
    // FILTER BUTTONS
    // =====================================================

    filterButtons.forEach(function (button) {
        button.addEventListener("click", function () {
            activeFilter = button.dataset.filter || "all";

            filterButtons.forEach(function (item) {
                item.classList.toggle("active", item === button);
            });

            renderNames();
        });
    });

    // =====================================================
    // INITIALISE
    // =====================================================

    loadProgress();
    updateProgress();
    renderNames();

    console.log("99 Names of Allah feature initialised.");
    console.log("Names available:", names.length);

});
