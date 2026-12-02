
document.addEventListener("DOMContentLoaded", async function () {

    const audioList = document.getElementById("memberAudioList");
    const audioSearch = document.getElementById("audioSearch");
    const categoryFilter = document.getElementById("audioCategoryFilter");
    const audioCount = document.getElementById("audioCount");
    const audioMessage = document.getElementById("audioLibraryMessage");

    const AUDIO_BUCKET = "nyw-iba-audio";

    let audioRecords = [];

    // Display current year
    const year = document.getElementById("year");

    if (year) {
        year.textContent = new Date().getFullYear();
    }

    function showMessage(message) {
        audioMessage.textContent = message;
    }

    function formatDuration(seconds) {

        if (!seconds || seconds < 0) {
            return "";
        }

        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;

        return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
    }

    function createAudioCard(audio) {

        const card = document.createElement("article");
        card.className = "member-audio-card";

        const category = document.createElement("span");
        category.className = "member-audio-category";
        category.textContent = audio.category;

        const title = document.createElement("h3");
        title.textContent = audio.title;

        const description = document.createElement("p");
        description.className = "member-audio-description";
        description.textContent =
            audio.description || "No description provided.";

        card.appendChild(category);
        card.appendChild(title);
        card.appendChild(description);

        if (audio.duration_seconds) {

            const duration = document.createElement("p");
            duration.className = "audio-duration";
            duration.textContent =
                "Duration: " + formatDuration(audio.duration_seconds);

            card.appendChild(duration);
        }

        if (audio.signedUrl) {

            const player = document.createElement("audio");

            player.controls = true;
            player.preload = "none";
            player.src = audio.signedUrl;
            player.setAttribute(
                "aria-label",
                "Play " + audio.title
            );

            card.appendChild(player);

        } else {

            const unavailable = document.createElement("p");

            unavailable.className = "audio-library-message";
            unavailable.textContent =
                "This audio is temporarily unavailable.";

            card.appendChild(unavailable);
        }

        return card;
    }

    function displayAudio() {

        audioList.replaceChildren();

        const searchTerm = audioSearch.value
            .trim()
            .toLowerCase();

        const selectedCategory = categoryFilter.value;

        const filteredAudio = audioRecords.filter(function (audio) {

            const matchesSearch =
                audio.title.toLowerCase().includes(searchTerm) ||
                (audio.description || "").toLowerCase().includes(searchTerm);

            const matchesCategory =
                selectedCategory === "all" ||
                audio.category === selectedCategory;

            return matchesSearch && matchesCategory;
        });

        audioCount.textContent =
            filteredAudio.length +
            (filteredAudio.length === 1 ? " audio available" : " audios available");

        if (filteredAudio.length === 0) {

            const emptyMessage = document.createElement("div");

            emptyMessage.className = "audio-empty";
            emptyMessage.textContent =
                audioRecords.length === 0
                    ? "No published audio is available yet."
                    : "No audio matches your search.";

            audioList.appendChild(emptyMessage);
            return;
        }

        filteredAudio.forEach(function (audio) {
            audioList.appendChild(createAudioCard(audio));
        });
    }

    async function loadAudioLibrary() {

        audioList.textContent = "Loading the audio library...";
        audioCount.textContent = "Loading...";

        try {

            // Confirm that the visitor is signed in
            const {
                data: { user },
                error: authError
            } = await supabaseClient.auth.getUser();

            if (authError || !user) {
                window.location.replace("login.html");
                return;
            }

            // Confirm that the member has completed their profile
            const {
                data: profile,
                error: profileError
            } = await supabaseClient
                .from("member_profiles")
                .select("user_id")
                .eq("user_id", user.id)
                .maybeSingle();

            if (profileError) {
                throw profileError;
            }

            if (!profile) {
                window.location.replace("profile-setup.html");
                return;
            }

            // Load published audio records
            const {
                data,
                error: audioError
            } = await supabaseClient
                .from("audio_library")
                .select(`
                    id,
                    title,
                    description,
                    category,
                    audio_url,
                    duration_seconds,
                    created_at
                `)
                .eq("is_published", true)
                .order("created_at", { ascending: false });

            if (audioError) {
                throw audioError;
            }

            // Generate temporary playback links
            audioRecords = await Promise.all(

                (data || []).map(async function (audio) {

                    const {
                        data: signedData,
                        error: signedError
                    } = await supabaseClient
                        .storage
                        .from(AUDIO_BUCKET)
                        .createSignedUrl(audio.audio_url, 3600);

                    if (signedError) {
                        console.error(
                            "Audio URL error:",
                            audio.title,
                            signedError
                        );

                        return {
                            ...audio,
                            signedUrl: null
                        };
                    }

                    return {
                        ...audio,
                        signedUrl: signedData.signedUrl
                    };
                })

            );

            displayAudio();

        } catch (error) {

            console.error("Audio library error:", error);

            audioList.textContent =
                "Unable to load the audio library.";

            audioCount.textContent = "Unavailable";

            showMessage(
                "Please refresh the page or try again later."
            );
        }
    }

    // Search audio
    audioSearch.addEventListener("input", displayAudio);

    // Filter by category
    categoryFilter.addEventListener("change", displayAudio);

    // Start loading
    await loadAudioLibrary();

});
