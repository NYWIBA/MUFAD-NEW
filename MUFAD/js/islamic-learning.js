
document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    // =========================================
    // STORAGE
    // =========================================

    const STORAGE_KEY = "nyw_iba_islamic_learning_v1";

    function loadProgress() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

            if (
                saved &&
                Array.isArray(saved.completedLessons)
            ) {
                return saved;
            }
        } catch (error) {
            console.warn("Could not load learning progress:", error);
        }

        return {
            completedLessons: []
        };
    }

    let progress = loadProgress();
    let activeCategory = "all";
    let activeLesson = null;
    let quizIndex = 0;
    let quizScore = 0;
    let quizAnswered = false;

    function saveProgress() {
        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(progress)
            );
        } catch (error) {
            console.error("Could not save learning progress:", error);
        }
    }

    // =========================================
    // LESSON LIBRARY
    // =========================================

    const lessons = [

        {
            id: "aqeedah-001",
            category: "aqeedah",
            icon: "☪",
            title: "The Five Pillars of Islam",
            description: "Understand the five foundations of Islamic practice.",
            duration: "5 min",
            content: `
                <h2>The Five Pillars of Islam</h2>

                <p>
                    Islam is built upon five important foundations.
                    These are known as the Five Pillars of Islam.
                    They provide the framework for a Muslim's acts
                    of worship and religious practice.
                </p>

                <h3>1. Shahadah</h3>
                <p>
                    Bearing witness that none has the right to be
                    worshipped except Allah and that Muhammad is
                    the Messenger of Allah.
                </p>

                <h3>2. Salah</h3>
                <p>
                    Establishing the five obligatory daily prayers.
                    Salah strengthens a Muslim's relationship with Allah.
                </p>

                <h3>3. Zakah</h3>
                <p>
                    Giving the prescribed obligatory charity when
                    its conditions are fulfilled.
                </p>

                <h3>4. Sawm</h3>
                <p>
                    Fasting during the month of Ramadan for the sake
                    of Allah, observing its conditions.
                </p>

                <h3>5. Hajj</h3>
                <p>
                    Performing pilgrimage to the Sacred House in
                    Makkah at least once in a lifetime for those
                    who are physically and financially able.
                </p>

                <p class="lesson-source">
                    Source: Sahih al-Bukhari 8; Sahih Muslim 16.
                </p>
            `
        },

        {
            id: "aqeedah-002",
            category: "aqeedah",
            icon: "🌙",
            title: "The Six Articles of Faith",
            description: "Learn the six essential matters of Islamic belief.",
            duration: "6 min",
            content: `
                <h2>The Six Articles of Faith</h2>

                <p>
                    Iman, or faith, includes belief in six fundamental
                    matters taught by Prophet Muhammad ﷺ.
                </p>

                <h3>1. Belief in Allah</h3>
                <p>
                    To believe in Allah as the one true God, His
                    existence, His lordship, His names and attributes,
                    and His right to be worshipped alone.
                </p>

                <h3>2. Belief in His Angels</h3>
                <p>
                    To believe in the angels created by Allah and
                    the duties He has assigned to them.
                </p>

                <h3>3. Belief in His Books</h3>
                <p>
                    To believe in the revealed scriptures sent by Allah,
                    including the Qur'an, the final revealed Book.
                </p>

                <h3>4. Belief in His Messengers</h3>
                <p>
                    To believe in all the messengers sent by Allah,
                    including Nuh, Ibrahim, Musa, Isa and Muhammad
                    (peace be upon them all).
                </p>

                <h3>5. Belief in the Last Day</h3>
                <p>
                    To believe in resurrection, judgement, Paradise
                    and Hell, as taught in revelation.
                </p>

                <h3>6. Belief in Divine Decree</h3>
                <p>
                    To believe in Allah's knowledge, will and decree,
                    including what is pleasant and what is difficult.
                </p>

                <p class="lesson-source">
                    Source: Sahih Muslim 8a, the Hadith of Jibril.
                </p>
            `
        },

        {
            id: "quran-001",
            category: "quran",
            icon: "📖",
            title: "Introduction to the Holy Qur'an",
            description: "Discover the final revelation and its purpose.",
            duration: "5 min",
            content: `
                <h2>Introduction to the Holy Qur'an</h2>

                <p>
                    The Qur'an is the Book revealed by Allah to
                    Prophet Muhammad ﷺ through Angel Jibril.
                    It is guidance for humanity.
                </p>

                <h3>The final revelation</h3>
                <p>
                    Muslims believe that the Qur'an is the final
                    revealed scripture and that Allah has promised
                    to preserve it.
                </p>

                <h3>Why was the Qur'an revealed?</h3>
                <p>
                    The Qur'an teaches people about their Creator,
                    worship, morality, accountability and the purpose
                    of life. It calls humanity to guidance and righteousness.
                </p>

                <h3>How should we approach it?</h3>
                <p>
                    Read with respect, seek to understand its meanings,
                    reflect on its guidance and strive to practise
                    its teachings.
                </p>

                <h3>A reminder</h3>
                <p>
                    Allah describes the Qur'an as guidance and mercy
                    for those who believe.
                </p>

                <p class="lesson-source">
                    Sources: Qur'an 2:2, 15:9 and 17:9.
                </p>
            `
        },

        {
            id: "quran-002",
            category: "quran",
            icon: "✨",
            title: "The Importance of Reciting the Qur'an",
            description: "Learn about recitation, reflection and practice.",
            duration: "5 min",
            content: `
                <h2>The Importance of Reciting the Qur'an</h2>

                <p>
                    Reciting the Qur'an is an act of worship.
                    A Muslim should try to develop a regular
                    relationship with the Book of Allah.
                </p>

                <h3>Recitation</h3>
                <p>
                    Read carefully and strive to pronounce the
                    words correctly. Learning the rules of
                    Tajwid helps improve recitation.
                </p>

                <h3>Understanding</h3>
                <p>
                    Read reliable translations and explanations
                    to understand the message. A translation
                    conveys meanings but is not the Arabic Qur'an itself.
                </p>

                <h3>Reflection and action</h3>
                <p>
                    Think about what Allah teaches and apply
                    its guidance in daily life.
                </p>

                <p>
                    Prophet Muhammad ﷺ taught that the best people
                    are those who learn the Qur'an and teach it.
                </p>

                <p class="lesson-source">
                    Sources: Qur'an 38:29; Sahih al-Bukhari 5027.
                </p>
            `
        },

        {
            id: "hadith-001",
            category: "hadith",
            icon: "📜",
            title: "What Is Hadith?",
            description: "Understand the sayings, actions and approvals of the Prophet.",
            duration: "5 min",
            content: `
                <h2>What Is Hadith?</h2>

                <p>
                    Hadith reports describe sayings, actions,
                    approvals and characteristics attributed
                    to Prophet Muhammad ﷺ.
                </p>

                <h3>Why are Hadith important?</h3>
                <p>
                    Hadith help Muslims understand how the Prophet
                    taught and practised Islam. They explain many
                    matters of worship and everyday conduct.
                </p>

                <h3>Hadith and the Sunnah</h3>
                <p>
                    The Sunnah refers to the Prophet's guidance
                    and example. Hadith reports are an important
                    means through which this guidance is known.
                </p>

                <h3>Authenticity matters</h3>
                <p>
                    Hadith scholars examine chains of transmission
                    and the reports themselves. Not every statement
                    circulated as a Hadith is authentic.
                </p>

                <p class="lesson-source">
                    Sources: Qur'an 4:59 and 59:7.
                </p>
            `
        },

        {
            id: "hadith-002",
            category: "hadith",
            icon: "💚",
            title: "The Importance of Good Intentions",
            description: "Understand why intention matters in worship.",
            duration: "4 min",
            content: `
                <h2>The Importance of Good Intentions</h2>

                <p>
                    Islam teaches that intention is an important
                    part of a person's actions. A Muslim should
                    seek Allah's pleasure in acts of worship.
                </p>

                <h3>The Hadith of Intention</h3>
                <p>
                    Prophet Muhammad ﷺ taught that actions are
                    judged according to intentions and that each
                    person receives according to what they intended.
                </p>

                <h3>Applying this lesson</h3>
                <p>
                    Before praying, giving charity, studying or
                    helping someone, renew your intention to
                    seek Allah's reward.
                </p>

                <h3>Remember sincerity</h3>
                <p>
                    Good actions should not be performed merely
                    to impress people. Sincerity means seeking
                    the pleasure of Allah.
                </p>

                <p class="lesson-source">
                    Sources: Sahih al-Bukhari 1; Sahih Muslim 1907.
                </p>
            `
        },

        {
            id: "fiqh-001",
            category: "fiqh",
            icon: "🕌",
            title: "Introduction to Salah",
            description: "Learn the importance and place of daily prayer.",
            duration: "6 min",
            content: `
                <h2>Introduction to Salah</h2>

                <p>
                    Salah is the obligatory prayer performed
                    by Muslims five times each day. It is one
                    of the Five Pillars of Islam.
                </p>

                <h3>The five daily prayers</h3>
                <p>
                    Fajr, Dhuhr, Asr, Maghrib and Isha are the
                    five obligatory daily prayers.
                </p>

                <h3>Preparation for prayer</h3>
                <p>
                    A Muslim prepares by observing the required
                    conditions, including purification, covering
                    the required parts of the body, facing the
                    Qiblah and praying within the prescribed time.
                </p>

                <h3>Khushu'</h3>
                <p>
                    Khushu' means humility and attentiveness in
                    prayer. Muslims should strive to pray with
                    understanding and concentration.
                </p>

                <p class="lesson-source">
                    Sources: Qur'an 2:43 and 4:103.
                </p>
            `
        },

        {
            id: "fiqh-002",
            category: "fiqh",
            icon: "🌙",
            title: "Introduction to Fasting",
            description: "Learn the purpose and basic principles of Ramadan fasting.",
            duration: "6 min",
            content: `
                <h2>Introduction to Fasting</h2>

                <p>
                    Fasting during Ramadan is obligatory for
                    Muslims who meet its conditions. It is an
                    important act of worship and a means of
                    developing Taqwa.
                </p>

                <h3>When does the fast begin?</h3>
                <p>
                    The fast begins at true dawn and continues
                    until sunset.
                </p>

                <h3>The purpose of fasting</h3>
                <p>
                    Fasting teaches self-restraint, gratitude,
                    patience and awareness of Allah.
                </p>

                <h3>Exemptions and rulings</h3>
                <p>
                    Islamic law provides exemptions and different
                    rulings for circumstances such as illness,
                    travel and other situations. The details
                    should be learned from qualified scholars.
                </p>

                <p class="lesson-source">
                    Sources: Qur'an 2:183–185.
                </p>
            `
        },

        {
            id: "seerah-001",
            category: "seerah",
            icon: "🌙",
            title: "The Birth and Early Life of Prophet Muhammad ﷺ",
            description: "Discover the early life of the final Messenger.",
            duration: "6 min",
            content: `
                <h2>The Early Life of Prophet Muhammad ﷺ</h2>

                <p>
                    Prophet Muhammad ﷺ was born in Makkah.
                    He belonged to the Quraysh tribe and the
                    family of Banu Hashim.
                </p>

                <h3>His childhood</h3>
                <p>
                    His father, Abdullah, died before his birth.
                    His mother, Aminah, died when he was still
                    a child. He was cared for by his grandfather
                    Abdul Muttalib and later by his uncle Abu Talib.
                </p>

                <h3>His character</h3>
                <p>
                    Before receiving revelation, Muhammad ﷺ
                    was known among his people for his honesty
                    and trustworthiness.
                </p>

                <h3>Lessons from his early life</h3>
                <p>
                    His life teaches patience, trust in Allah,
                    responsibility and good character even
                    during difficult circumstances.
                </p>

                <p class="lesson-source">
                    Further reading: Ibn Hisham's biography of
                    the Prophet. Details of early historical
                    reports may differ in their reliability.
                </p>
            `
        },

        {
            id: "seerah-002",
            category: "seerah",
            icon: "📖",
            title: "The First Revelation",
            description: "Learn about the beginning of Prophethood.",
            duration: "5 min",
            content: `
                <h2>The First Revelation</h2>

                <p>
                    At the age of forty, Prophet Muhammad ﷺ
                    received the first revelation while
                    worshipping and reflecting in the Cave
                    of Hira near Makkah.
                </p>

                <h3>The first revealed verses</h3>
                <p>
                    Angel Jibril came to him with the command
                    to read. The first revealed verses are
                    found at the beginning of Surah Al-Alaq.
                </p>

                <h3>The beginning of Prophethood</h3>
                <p>
                    This event marked the beginning of his
                    mission as the Messenger of Allah.
                </p>

                <h3>Lessons</h3>
                <p>
                    The first revelation highlights the
                    importance of knowledge, reading,
                    reflection and recognising Allah as
                    the Creator.
                </p>

                <p class="lesson-source">
                    Sources: Qur'an 96:1–5; Sahih al-Bukhari 3.
                </p>
            `
        },

        {
            id: "manners-001",
            category: "manners",
            icon: "🤝",
            title: "Truthfulness in Islam",
            description: "Learn why honesty is essential to Muslim character.",
            duration: "4 min",
            content: `
                <h2>Truthfulness in Islam</h2>

                <p>
                    Truthfulness is an important quality in
                    Islam. Muslims are encouraged to speak
                    honestly and avoid deception.
                </p>

                <h3>Truth in speech</h3>
                <p>
                    A Muslim should avoid lying, false promises,
                    slander and spreading information without
                    checking whether it is true.
                </p>

                <h3>Truth in conduct</h3>
                <p>
                    Honesty also includes fulfilling responsibilities,
                    keeping trusts and dealing fairly with others.
                </p>

                <h3>A practical exercise</h3>
                <p>
                    Make a commitment to speak truthfully today,
                    even when honesty is difficult. If you make
                    a mistake, acknowledge it and seek to correct it.
                </p>

                <p class="lesson-source">
                    Sources: Qur'an 9:119; Sahih al-Bukhari 6094;
                    Sahih Muslim 2607.
                </p>
            `
        },

        {
            id: "manners-002",
            category: "manners",
            icon: "💚",
            title: "Kindness to Parents",
            description: "Understand the Islamic duty of honouring parents.",
            duration: "5 min",
            content: `
                <h2>Kindness to Parents</h2>

                <p>
                    Islam gives great importance to treating
                    parents with kindness, respect and gratitude.
                </p>

                <h3>Speak respectfully</h3>
                <p>
                    Allah commands believers not to speak harshly
                    to their parents, even expressing irritation
                    through the word "uff".
                </p>

                <h3>Show practical kindness</h3>
                <p>
                    Help your parents where possible, listen
                    respectfully and make Du'a for them.
                </p>

                <h3>When a parent asks for something wrong</h3>
                <p>
                    Obedience to parents does not mean obeying
                    a command to disobey Allah. Even then,
                    Muslims should maintain good conduct
                    towards them.
                </p>

                <p class="lesson-source">
                    Sources: Qur'an 17:23–24 and 31:14–15.
                </p>
            `
        },

        {
            id: "history-001",
            category: "history",
            icon: "🏛️",
            title: "The Hijrah to Madinah",
            description: "Understand the migration and its lessons.",
            duration: "6 min",
            content: `
                <h2>The Hijrah to Madinah</h2>

                <p>
                    The Hijrah was the migration of Prophet
                    Muhammad ﷺ and the Muslims from Makkah
                    to Madinah to escape persecution and
                    establish a Muslim community.
                </p>

                <h3>A turning point</h3>
                <p>
                    The migration took place in 622 CE and
                    became the starting point of the Islamic
                    Hijri calendar under the later leadership
                    of Caliph Umar ibn al-Khattab.
                </p>

                <h3>Brotherhood</h3>
                <p>
                    The Muslims of Madinah welcomed and
                    supported those who migrated from Makkah.
                    This established a powerful example
                    of solidarity and generosity.
                </p>

                <h3>Lessons</h3>
                <p>
                    The Hijrah teaches sacrifice, planning,
                    trust in Allah, perseverance and the
                    importance of a supportive community.
                </p>

                <p class="lesson-source">
                    Sources: Qur'an 9:40 and 59:9;
                    Sahih al-Bukhari 3906.
                </p>
            `
        },

        {
            id: "history-002",
            category: "history",
            icon: "📚",
            title: "The Rightly Guided Caliphs",
            description: "Meet the four companions who led the Muslim community.",
            duration: "6 min",
            content: `
                <h2>The Rightly Guided Caliphs</h2>

                <p>
                    After the death of Prophet Muhammad ﷺ,
                    the Muslim community was led by four
                    companions commonly known as the
                    Rightly Guided Caliphs.
                </p>

                <h3>Abu Bakr as-Siddiq</h3>
                <p>
                    The first caliph. His leadership helped
                    preserve the unity of the Muslim community
                    after the Prophet's death.
                </p>

                <h3>Umar ibn al-Khattab</h3>
                <p>
                    The second caliph. His period of leadership
                    saw major developments in administration
                    and the expansion of Muslim territories.
                </p>

                <h3>Uthman ibn Affan</h3>
                <p>
                    The third caliph. He is especially remembered
                    for the standardisation and distribution
                    of official Qur'an manuscripts.
                </p>

                <h3>Ali ibn Abi Talib</h3>
                <p>
                    The fourth caliph. He was the Prophet's
                    cousin and son-in-law and a distinguished
                    companion known for his knowledge and courage.
                </p>

                <p class="lesson-source">
                    Further reading: Reliable books of Islamic
                    history and the biographies of the companions.
                </p>
            `
        }

    ];

    const categoryNames = {
        all: "All Subjects",
        aqeedah: "Aqeedah",
        quran: "Qur'an Studies",
        hadith: "Hadith Studies",
        fiqh: "Fiqh",
        seerah: "Seerah",
        manners: "Islamic Manners",
        history: "Islamic History"
    };

    // =========================================
    // PAGE ELEMENTS
    // =========================================

    const lessonsContainer = document.getElementById("learningLessons");
    const searchInput = document.getElementById("lessonSearch");
    const categoriesContainer = document.getElementById("learningCategories");
    const emptyMessage = document.getElementById("learningEmpty");

    const reader = document.getElementById("lessonReader");
    const readerContent = document.getElementById("lessonContent");
    const closeLessonButton = document.getElementById("closeLesson");
    const completeLessonButton = document.getElementById("markLessonCompleted");
    const completionMessage = document.getElementById("lessonCompletionMessage");

    // =========================================
    // LEARNING PROGRESS
    // =========================================

    function updateLearningProgress() {
        const completedCount = progress.completedLessons.length;
        const totalLessons = lessons.length;

        const percentage = totalLessons > 0
            ? (completedCount / totalLessons) * 100
            : 0;

        document.getElementById("completedLessons").textContent =
            completedCount;

        document.getElementById("learningProgressFill").style.width =
            percentage + "%";

        const progressMessage =
            document.getElementById("learningProgressMessage");

        if (completedCount === 0) {
            progressMessage.textContent =
                "Begin your journey of Islamic knowledge.";
        } else if (completedCount === totalLessons) {
            progressMessage.textContent =
                "Alhamdulillah! You have completed all available lessons.";
        } else {
            progressMessage.textContent =
                "Alhamdulillah! Keep learning. " +
                (totalLessons - completedCount) +
                " lessons remaining.";
        }
    }

    function isLessonCompleted(id) {
        return progress.completedLessons.includes(id);
    }

    // =========================================
    // DISPLAY LESSONS
    // =========================================

    function displayLessons() {
        const searchTerm = searchInput.value.trim().toLowerCase();

        const filteredLessons = lessons.filter(function (lesson) {
            const matchesCategory =
                activeCategory === "all" ||
                lesson.category === activeCategory;

            const matchesSearch =
                lesson.title.toLowerCase().includes(searchTerm) ||
                lesson.description.toLowerCase().includes(searchTerm) ||
                categoryNames[lesson.category].toLowerCase().includes(searchTerm);

            return matchesCategory && matchesSearch;
        });

        lessonsContainer.innerHTML = "";

        emptyMessage.hidden = filteredLessons.length !== 0;

        document.getElementById("lessonSectionTitle").textContent =
            activeCategory === "all"
                ? "Available Lessons"
                : categoryNames[activeCategory] + " Lessons";

        filteredLessons.forEach(function (lesson) {
            const completed = isLessonCompleted(lesson.id);

            const card = document.createElement("article");
            card.className = "learning-lesson-card";

            if (completed) {
                card.classList.add("completed");
            }

            const icon = document.createElement("div");
            icon.className = "learning-lesson-icon";
            icon.textContent = lesson.icon;

            const info = document.createElement("div");
            info.className = "learning-lesson-info";

            const title = document.createElement("h3");
            title.textContent = lesson.title;

            const description = document.createElement("p");
            description.textContent = lesson.description;

            const duration = document.createElement("small");
            duration.textContent = completed
                ? "✓ Completed · " + lesson.duration
                : categoryNames[lesson.category] + " · " + lesson.duration;

            info.appendChild(title);
            info.appendChild(description);
            info.appendChild(duration);

            const openButton = document.createElement("button");
            openButton.type = "button";
            openButton.className = "learning-open-btn";
            openButton.textContent = "Read Lesson";

            openButton.addEventListener("click", function () {
                openLesson(lesson.id);
            });

            card.appendChild(icon);
            card.appendChild(info);
            card.appendChild(openButton);

            lessonsContainer.appendChild(card);
        });
    }

    // =========================================
    // OPEN AND CLOSE LESSONS
    // =========================================

    function openLesson(id) {
        const lesson = lessons.find(function (item) {
            return item.id === id;
        });

        if (!lesson) {
            return;
        }

        activeLesson = lesson;

        readerContent.innerHTML = lesson.content;

        const completed = isLessonCompleted(lesson.id);

        completeLessonButton.disabled = completed;

        completeLessonButton.textContent = completed
            ? "Lesson Already Completed ✓"
            : "Mark Lesson as Completed";

        completionMessage.textContent = completed
            ? "Alhamdulillah! You have already completed this lesson."
            : "";

        reader.hidden = false;

        reader.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    function closeLesson() {
        reader.hidden = true;
        activeLesson = null;
        completionMessage.textContent = "";
    }

    function markLessonCompleted() {
        if (!activeLesson) {
            return;
        }

        if (isLessonCompleted(activeLesson.id)) {
            return;
        }

        progress.completedLessons.push(activeLesson.id);

        saveProgress();
        updateLearningProgress();
        displayLessons();

        completeLessonButton.disabled = true;
        completeLessonButton.textContent = "Lesson Completed ✓";

        completionMessage.textContent =
            "Alhamdulillah! Your lesson has been recorded successfully.";
    }

    // =========================================
    // CATEGORY FILTERS
    // =========================================

    categoriesContainer.addEventListener("click", function (event) {
        const button = event.target.closest(".learning-category");

        if (!button) {
            return;
        }

        activeCategory = button.dataset.category;

        document.querySelectorAll(".learning-category").forEach(function (item) {
            item.classList.remove("active");
        });

        button.classList.add("active");

        displayLessons();

        reader.hidden = true;
    });

    searchInput.addEventListener("input", displayLessons);

    closeLessonButton.addEventListener("click", closeLesson);

    completeLessonButton.addEventListener(
        "click",
        markLessonCompleted
    );

    // =========================================
    // KNOWLEDGE QUIZ
    // =========================================

    const questions = [
        {
            question: "How many pillars of Islam are there?",
            options: ["Three", "Four", "Five", "Six"],
            answer: 2,
            explanation: "Islam is built upon five pillars."
        },
        {
            question: "Which is the final revealed Book in Islam?",
            options: ["Tawrah", "Zabur", "Injil", "The Qur'an"],
            answer: 3,
            explanation: "Muslims believe the Qur'an is the final revealed scripture."
        },
        {
            question: "How many obligatory prayers are performed daily?",
            options: ["Three", "Four", "Five", "Seven"],
            answer: 2,
            explanation: "The five obligatory prayers are Fajr, Dhuhr, Asr, Maghrib and Isha."
        },
        {
            question: "Which angel brought revelation to Prophet Muhammad ﷺ?",
            options: ["Mikail", "Jibril", "Israfil", "Malik"],
            answer: 1,
            explanation: "Angel Jibril brought revelation to the Prophet."
        },
        {
            question: "In which month do Muslims observe obligatory fasting?",
            options: ["Muharram", "Rajab", "Ramadan", "Shawwal"],
            answer: 2,
            explanation: "Fasting during Ramadan is an obligation for eligible Muslims."
        },
        {
            question: "What was the first revealed passage of the Qur'an?",
            options: ["Surah Al-Fatihah", "Surah Al-Alaq 96:1–5", "Surah Al-Ikhlas", "Ayat al-Kursi"],
            answer: 1,
            explanation: "The first five verses of Surah Al-Alaq are traditionally identified as the first revelation."
        },
        {
            question: "Where did Prophet Muhammad ﷺ receive the first revelation?",
            options: ["Cave of Hira", "Masjid al-Aqsa", "Cave of Thawr", "Mount Uhud"],
            answer: 0,
            explanation: "The first revelation came while the Prophet was in the Cave of Hira."
        },
        {
            question: "What is Zakah?",
            options: ["A voluntary journey", "Obligatory almsgiving", "A type of prayer", "A historical event"],
            answer: 1,
            explanation: "Zakah is an obligatory form of giving when its conditions are fulfilled."
        },
        {
            question: "Which city did the Prophet ﷺ migrate to from Makkah?",
            options: ["Ta'if", "Jerusalem", "Madinah", "Cairo"],
            answer: 2,
            explanation: "The Prophet migrated to Madinah in the Hijrah."
        },
        {
            question: "Which Surah is recited in every unit of obligatory Salah?",
            options: ["Al-Fatihah", "Al-Kawthar", "Al-Falaq", "An-Nas"],
            answer: 0,
            explanation: "Surah Al-Fatihah is recited in every unit of prayer."
        }
    ];

    const quizQuestion = document.getElementById("quizQuestion");
    const quizOptions = document.getElementById("quizOptions");
    const quizFeedback = document.getElementById("quizFeedback");
    const quizNextButton = document.getElementById("nextQuizQuestion");
    const quizRestartButton = document.getElementById("restartQuiz");
    const quizFinalResult = document.getElementById("quizFinalResult");

    function displayQuizQuestion() {
        const current = questions[quizIndex];

        quizAnswered = false;

        document.getElementById("quizQuestionNumber").textContent =
            "Question " + (quizIndex + 1) + " of " + questions.length;

        document.getElementById("quizScore").textContent =
            "Score: " + quizScore;

        document.getElementById("quizProgressFill").style.width =
            (quizIndex / questions.length * 100) + "%";

        quizQuestion.textContent = current.question;
        quizOptions.innerHTML = "";
        quizFeedback.textContent = "";

        quizNextButton.disabled = true;
        quizNextButton.hidden = false;
        quizRestartButton.hidden = true;
        quizFinalResult.hidden = true;

        current.options.forEach(function (option, index) {
            const button = document.createElement("button");

            button.type = "button";
            button.className = "quiz-option";
            button.textContent = option;

            button.addEventListener("click", function () {
                answerQuestion(index);
            });

            quizOptions.appendChild(button);
        });
    }

    function answerQuestion(selectedIndex) {
        if (quizAnswered) {
            return;
        }

        quizAnswered = true;

        const current = questions[quizIndex];
        const buttons = quizOptions.querySelectorAll(".quiz-option");

        buttons.forEach(function (button, index) {
            button.disabled = true;

            if (index === current.answer) {
                button.classList.add("correct");
            }

            if (index === selectedIndex && selectedIndex !== current.answer) {
                button.classList.add("incorrect");
            }
        });

        if (selectedIndex === current.answer) {
            quizScore++;

            quizFeedback.textContent =
                "Correct! " + current.explanation;
        } else {
            quizFeedback.textContent =
                "Not quite. " + current.explanation;
        }

        document.getElementById("quizScore").textContent =
            "Score: " + quizScore;

        quizNextButton.disabled = false;

        quizNextButton.textContent =
            quizIndex === questions.length - 1
                ? "View My Results"
                : "Next Question";
    }

    function showQuizResults() {
        quizQuestion.hidden = true;
        quizOptions.hidden = true;
        quizFeedback.hidden = true;
        quizNextButton.hidden = true;

        document.getElementById("quizQuestionNumber").textContent =
            "Quiz Completed";

        document.getElementById("quizProgressFill").style.width = "100%";

        const percentage = Math.round(
            (quizScore / questions.length) * 100
        );

        let message = "";

        if (percentage === 100) {
            message = "Excellent! A perfect score. Alhamdulillah!";
        } else if (percentage >= 70) {
            message = "Very good work! Keep strengthening your knowledge.";
        } else if (percentage >= 50) {
            message = "Good effort! Review your lessons and try again.";
        } else {
            message = "Keep learning. Every effort to gain beneficial knowledge matters.";
        }

        quizFinalResult.innerHTML =
            "<h3>" + quizScore + " / " + questions.length + "</h3>" +
            "<p>" + percentage + "% correct</p>" +
            "<p>" + message + "</p>";

        quizFinalResult.hidden = false;
        quizRestartButton.hidden = false;
    }

    function nextQuizQuestion() {
        if (!quizAnswered) {
            return;
        }

        if (quizIndex === questions.length - 1) {
            showQuizResults();
            return;
        }

        quizIndex++;
        displayQuizQuestion();
    }

    function restartQuiz() {
        quizIndex = 0;
        quizScore = 0;
        quizAnswered = false;

        quizQuestion.hidden = false;
        quizOptions.hidden = false;
        quizFeedback.hidden = false;

        displayQuizQuestion();
    }

    quizNextButton.addEventListener("click", nextQuizQuestion);
    quizRestartButton.addEventListener("click", restartQuiz);

    // =========================================
    // INITIALISE PAGE
    // =========================================

    updateLearningProgress();
    displayLessons();
    displayQuizQuestion();

});
