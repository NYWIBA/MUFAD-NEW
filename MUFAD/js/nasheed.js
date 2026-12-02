
document.addEventListener("DOMContentLoaded", async function () {
    "use strict";

    // =========================================================
    // SUPABASE
    // =========================================================

    const db = window.supabaseClient;

    if (!db) {
        console.error("Supabase connection unavailable.");
        alert("Supabase connection is unavailable. Please refresh the page.");
        return;
    }

    const AUDIO_BUCKET = "nasheed-audio";
    const MAX_AUDIO_SIZE = 50 * 1024 * 1024;
    const ALLOWED_EXTENSIONS = ["mp3", "wav", "aac", "ogg", "m4a", "webm"];

    // =========================================================
    // PAGE ELEMENTS
    // =========================================================

    const el = {
        adminPanel: document.getElementById("nasheedAdminPanel"),
        adminForm: document.getElementById("nasheedAdminForm"),
        editId: document.getElementById("nasheedEditId"),
        formHeading: document.getElementById("nasheedFormHeading"),
        title: document.getElementById("adminNasheedTitle"),
        artist: document.getElementById("adminNasheedArtist"),
        language: document.getElementById("adminNasheedLanguage"),
        description: document.getElementById("adminNasheedDescription"),
        file: document.getElementById("adminNasheedFile"),
        publish: document.getElementById("adminNasheedPublish"),
        saveButton: document.getElementById("saveNasheedButton"),
        cancelEdit: document.getElementById("cancelNasheedEdit"),
        adminMessage: document.getElementById("nasheedAdminMessage"),
        adminList: document.getElementById("nasheedAdminList"),
      adminSearch: document.getElementById("nasheedAdminSearch"),
    adminSourceFilter: document.getElementById("nasheedAdminSourceFilter"),
    adminStatusFilter: document.getElementById("nasheedAdminStatusFilter"),
    adminRightsFilter: document.getElementById("nasheedAdminRightsFilter"),
    adminFilterCount: document.getElementById("nasheedAdminFilterCount"),
        search: document.getElementById("nasheedSearch"),
        languageFilter: document.getElementById("nasheedLanguage"),
        count: document.getElementById("nasheedCount"),
        list: document.getElementById("nasheedList"),
        message: document.getElementById("nasheedMessage"),
        player: document.getElementById("nasheedPlayer"),
        playingTitle: document.getElementById("nowPlayingTitle"),
        playingArtist: document.getElementById("nowPlayingArtist"),
        autoplay: document.getElementById("nasheedAutoplay"),
        favourites: document.getElementById("nasheedFavourites")
    };

    const requiredElements = [
        "adminForm", "editId", "title", "artist", "language",
        "description", "file", "publish", "saveButton",
        "adminMessage", "adminList", "search", "languageFilter",
        "count", "list", "message", "player", "playingTitle",
        "playingArtist", "autoplay", "favourites"
    ];

    const missingElements = requiredElements.filter(function (key) {
        return !el[key];
    });

    if (missingElements.length) {
        console.error("Nasheed page is missing HTML elements:", missingElements);
        alert("The Nasheed page is missing required HTML elements: " +
            missingElements.join(", "));
        return;
    }

    const year = document.getElementById("year");
    if (year) year.textContent = new Date().getFullYear();

    // =========================================================
    // APPLICATION STATE
    // =========================================================

    let nasheeds = [];
let playableNasheeds = [];
let adminNasheeds = [];
let currentNasheedIndex = -1;
    let playbackRequest = 0;
    let isPlatformAdmin = false;
    let favourites = loadFavourites();

    // =========================================================
    // MESSAGE HELPERS
    // =========================================================

    function showMessage(message) {
        el.message.textContent = message || "";
    }

    function showAdminMessage(message) {
        el.adminMessage.textContent = message || "";
    }

    function getErrorMessage(error) {
        if (!error) return "Unknown error.";

        const parts = [];

        if (error.message) parts.push(error.message);
        if (error.code) parts.push("Code: " + error.code);
        if (error.details) parts.push("Details: " + error.details);
        if (error.hint) parts.push("Hint: " + error.hint);
        if (error.statusCode) parts.push("Status: " + error.statusCode);

        return parts.length ? parts.join(" | ") : String(error);
    }

    // =========================================================
    // FAVOURITES
    // =========================================================

    function loadFavourites() {
        try {
            const saved = JSON.parse(
                localStorage.getItem("nywNasheedFavourites") || "[]"
            );

            return Array.isArray(saved) ? saved : [];

        } catch (error) {
            console.error("Favourites could not be loaded:", error);
            return [];
        }
    }

    function saveFavourites() {
        try {
            localStorage.setItem(
                "nywNasheedFavourites",
                JSON.stringify(favourites)
            );

        } catch (error) {
            console.error("Favourites could not be saved:", error);
            showMessage("Unable to save favourites on this device.");
        }
    }

    // =========================================================
    // ADMINISTRATOR VERIFICATION
    // =========================================================

async function checkAdministrator() {
    try {
        const { data: userData, error: userError } =
        await db.auth.getUser();
        
        if (userError) throw userError;
        
        if (!userData || !userData.user) {
            showAdminMessage("No signed-in user was detected.");
            console.error("ADMIN CHECK: No signed-in user.");
            return false;
        }
        
        console.log(
            "SIGNED-IN ADMIN ACCOUNT:",
            userData.user.email,
            userData.user.id
        );
        
        showAdminMessage(
            "Checking administrator access for " +
            userData.user.email + "..."
        );
        
        const { data, error } =
        await db.rpc("is_platform_admin");
        
        if (error) throw error;
        
        console.log("ADMIN VERIFICATION RESULT:", data);
        
        showAdminMessage(
            "Account: " + userData.user.email +
            " | Administrator: " + String(data)
        );
        
        return data === true;
        
    } catch (error) {
        console.error(
            "Administrator verification failed:",
            error
        );
        
        showAdminMessage(
            "Administrator verification failed: " +
            getErrorMessage(error)
        );
        
        return false;
    }
}
    // =========================================================
    // AUDIO FILE VALIDATION AND UPLOAD
    // =========================================================

    function validateAudioFile(file) {
        if (!file) {
            throw new Error("Please choose an audio recording.");
        }

        const extension = (
            file.name.split(".").pop() || ""
        ).toLowerCase();

        if (!ALLOWED_EXTENSIONS.includes(extension)) {
            throw new Error(
                "Unsupported audio format. Use MP3, WAV, AAC, OGG, M4A or WEBM."
            );
        }

        if (file.size <= 0) {
            throw new Error("The selected audio file is empty.");
        }

        if (file.size > MAX_AUDIO_SIZE) {
            throw new Error("The audio file must not exceed 50 MB.");
        }

        return extension;
    }

    async function uploadAudioFile(file) {
        const extension = validateAudioFile(file);

        if (!isPlatformAdmin) {
            throw new Error(
                "Administrator permission is required to upload audio."
            );
        }

        if (!window.crypto || !window.crypto.randomUUID) {
            throw new Error(
                "This browser cannot create a secure file ID. Please update your browser."
            );
        }

        const filePath =
            "nasheeds/" + window.crypto.randomUUID() + "." + extension;

        showAdminMessage("Uploading audio file to Supabase Storage...");

        const uploadOptions = {
            cacheControl: "3600",
            upsert: false
        };

        if (file.type) {
            uploadOptions.contentType = file.type;
        }

        const { data, error } = await db.storage
            .from(AUDIO_BUCKET)
            .upload(filePath, file, uploadOptions);

        if (error) {
            console.error("Supabase Storage upload failed:", error);

            throw new Error(
                "STORAGE UPLOAD FAILED: " +
                getErrorMessage(error)
            );
        }

        if (!data || !data.path) {
            throw new Error(
                "Supabase did not return a storage path. The upload could not be confirmed."
            );
        }

        console.log("NASHEED STORAGE UPLOAD CONFIRMED:", data);

        return data.path;
    }

    // =========================================================
    // STORAGE CLEANUP
    // =========================================================

    async function deleteAudioFile(filePath) {
        if (!filePath) return;

        const { error } = await db.storage
            .from(AUDIO_BUCKET)
            .remove([filePath]);

        if (error) {
            console.error("Audio file deletion failed:", error);
            throw error;
        }
    }

    // =========================================================
    // FORM RESET AND EDITING
    // =========================================================

    function resetAdminForm() {
        el.adminForm.reset();
        el.editId.value = "";

        if (el.formHeading) {
            el.formHeading.textContent = "Add New Nasheed";
        }

        el.saveButton.textContent = "Save Nasheed";

        if (el.cancelEdit) {
            el.cancelEdit.hidden = true;
        }
    }

    function editNasheed(nasheed) {
        if (!isPlatformAdmin) return;

        el.editId.value = nasheed.id;
        el.title.value = nasheed.title || "";
        el.artist.value = nasheed.artist || "";
        el.language.value = nasheed.language || "Other";
        el.description.value = nasheed.description || "";
        el.publish.checked = nasheed.is_published === true;

        if (el.formHeading) {
            el.formHeading.textContent = "Edit Nasheed";
        }

        el.saveButton.textContent = "Update Nasheed";

        if (el.cancelEdit) {
            el.cancelEdit.hidden = false;
        }

        el.file.value = "";

        showAdminMessage(
            "Editing: " + (nasheed.title || "Nasheed")
        );

        el.adminForm.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    // =========================================================
    // ADD OR UPDATE NASHEED
    // =========================================================

    async function saveNasheed(event) {
        event.preventDefault();

        if (!isPlatformAdmin) {
            showAdminMessage("Administrator permission required.");
            return;
        }

        const id = el.editId.value.trim();
        const title = el.title.value.trim();

        const selectedFile =
            el.file.files && el.file.files[0]
                ? el.file.files[0]
                : null;

        if (!title) {
            showAdminMessage("Please enter a Nasheed title.");
            el.title.focus();
            return;
        }

        if (!id && !selectedFile) {
            showAdminMessage(
                "Choose an audio recording before saving a new Nasheed."
            );
            return;
        }

        if (selectedFile) {
            try {
                validateAudioFile(selectedFile);

            } catch (validationError) {
                showAdminMessage(validationError.message);
                return;
            }
        }

        el.saveButton.disabled = true;
        el.saveButton.textContent = "Saving...";

        let uploadedPath = null;
        let databaseSaved = false;
        let oldNasheed = null;

        try {
            // Load existing record when editing.

            if (id) {
                showAdminMessage(
                    "Loading the existing Nasheed record..."
                );

                const { data, error } = await db
                    .from("nasheeds")
                    .select("*")
                    .eq("id", id)
                    .single();

                if (error) {
                    throw new Error(
                        "COULD NOT LOAD EXISTING NASHEED: " +
                        getErrorMessage(error)
                    );
                }

                oldNasheed = data;
            }

            // Upload selected audio.

            if (selectedFile) {
                showAdminMessage("Uploading audio file...");

                uploadedPath = await uploadAudioFile(selectedFile);

                showAdminMessage(
                    "Audio stored successfully. Saving Nasheed details..."
                );
            }

            // Prepare database information.

            const nasheedData = {
                title: title,
                artist: el.artist.value.trim() || null,
                language: el.language.value || "Other",
                category: "Nasheed",
                description: el.description.value.trim() || null,
                is_published: el.publish.checked,
                updated_at: new Date().toISOString()
            };

            if (uploadedPath) {
                nasheedData.audio_url = uploadedPath;
            }

            let savedRecord;
            let databaseError;

            // Update existing record or insert a new one.

            if (id) {
                const result = await db
                    .from("nasheeds")
                    .update(nasheedData)
                    .eq("id", id)
                    .select()
                    .single();

                savedRecord = result.data;
                databaseError = result.error;

            } else {
                nasheedData.audio_url = uploadedPath;

                const result = await db
                    .from("nasheeds")
                    .insert(nasheedData)
                    .select()
                    .single();

                savedRecord = result.data;
                databaseError = result.error;
            }

            if (databaseError) {
                console.error(
                    "Nasheed database save failed:",
                    databaseError
                );

                // Keep the uploaded file so the real error can be diagnosed.

                throw new Error(
                    "AUDIO UPLOADED, BUT DATABASE SAVE FAILED: " +
                    getErrorMessage(databaseError) +
                    (uploadedPath
                        ? " | Uploaded file retained at: " + uploadedPath
                        : "")
                );
            }

            if (!savedRecord || !savedRecord.id) {
                throw new Error(
                    "The database did not return a saved Nasheed record. " +
                    "The audio file, if uploaded, has been retained."
                );
            }

            databaseSaved = true;

            console.log(
                "NASHEED DATABASE SAVE CONFIRMED:",
                savedRecord
            );

            // Remove old audio only after the database update succeeds.

            if (
                id &&
                uploadedPath &&
                oldNasheed &&
                oldNasheed.audio_url
            ) {
                try {
                    await deleteAudioFile(oldNasheed.audio_url);

                } catch (cleanupError) {
                    console.error(
                        "New recording saved, but old recording cleanup failed:",
                        cleanupError
                    );
                }
            }

            resetAdminForm();

            await loadNasheeds();

            showAdminMessage(
                id
                    ? "Nasheed updated and saved successfully."
                    : "New Nasheed and audio recording saved successfully."
            );

        } catch (error) {
            console.error(
                "NASHEED SAVE PROCESS FAILED:",
                error
            );

            // Do not delete uploaded audio if database saving fails.

            showAdminMessage(getErrorMessage(error));

            if (uploadedPath && !databaseSaved) {
                console.warn(
                    "Audio file was retained in Storage for troubleshooting:",
                    uploadedPath
                );
            }

        } finally {
            el.saveButton.disabled = false;

            el.saveButton.textContent = el.editId.value
                ? "Update Nasheed"
                : "Save Nasheed";
        }
    }

    // =========================================================
    // PUBLISH / UNPUBLISH
    // =========================================================

    async function togglePublication(nasheed) {
        if (!isPlatformAdmin) return;
if (
    !nasheed.is_published &&
    nasheed.audio_source === "external" &&
    nasheed.rights_verified !== true
) {
    showAdminMessage(
        "This imported recording cannot be published until its copyright licence has been verified."
    );
    return;
}
        const newStatus = !nasheed.is_published;

        const confirmation = confirm(
            newStatus
                ? "Publish this Nasheed for members?"
                : "Unpublish this Nasheed?"
        );

        if (!confirmation) return;

        try {
            const { error } = await db
                .from("nasheeds")
                .update({
                    is_published: newStatus,
                    updated_at: new Date().toISOString()
                })
                .eq("id", nasheed.id);

            if (error) throw error;

            showAdminMessage(
                newStatus
                    ? "Nasheed published successfully."
                    : "Nasheed unpublished successfully."
            );

            await loadNasheeds();

        } catch (error) {
            console.error("Publication update failed:", error);

            showAdminMessage(
                getErrorMessage(error)
            );
        }
    }

    // =========================================================
    // DELETE NASHEED
    // =========================================================

    async function removeNasheed(nasheed) {
        if (!isPlatformAdmin) return;

        const confirmation = confirm(
            "Permanently delete '" +
            nasheed.title +
            "' and its audio recording?"
        );

        if (!confirmation) return;

        try {
            const { error } = await db
                .from("nasheeds")
                .delete()
                .eq("id", nasheed.id);

            if (error) throw error;

if (
    nasheed.audio_url &&
    nasheed.audio_source !== "external" &&
    !/^https:\/\//i.test(nasheed.audio_url)
) {
    try {
        await deleteAudioFile(nasheed.audio_url);
                } catch (storageError) {
                    console.error(
                        "Database row deleted, but audio cleanup failed:",
                        storageError
                    );

                    showAdminMessage(
                        "Nasheed record deleted, but its audio file could not be removed: " +
                        getErrorMessage(storageError)
                    );

                    await loadNasheeds();
                    return;
                }
            }

            favourites = favourites.filter(function (favId) {
                return favId !== nasheed.id;
            });

            saveFavourites();

            showAdminMessage("Nasheed deleted successfully.");

            await loadNasheeds();

        } catch (error) {
            console.error("Nasheed deletion failed:", error);

            showAdminMessage(
                getErrorMessage(error)
            );
        }
    }

    // =========================================================
    // ADMIN COLLECTION
    // =========================================================

    function createAdminCard(nasheed) {
        const card = document.createElement("div");
        card.className = "nasheed-admin-card";

        const title = document.createElement("h4");
        title.textContent = nasheed.title || "Untitled Nasheed";

        const artist = document.createElement("p");
        artist.textContent =
            "Artist: " + (nasheed.artist || "Unknown");

        const language = document.createElement("p");
        language.textContent =
            "Language: " + (nasheed.language || "Other");

        const status = document.createElement("p");

        status.textContent = nasheed.is_published
            ? "Status: Published"
            : "Status: Unpublished";
if (nasheed.audio_source === "external") {
    const source = document.createElement("p");
    source.textContent =
        "Source: " + (nasheed.source_platform || "External catalogue");
    
    const licence = document.createElement("p");
    licence.textContent =
        "Licence: " + (nasheed.license_name || "Not specified");
    
    const rights = document.createElement("p");
    rights.textContent =
        "Rights verified: " +
        (nasheed.rights_verified ? "Yes" : "No");
    
    card.append(source, licence, rights);
}
        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "Edit";

        editButton.addEventListener("click", function () {
            editNasheed(nasheed);
        });

        const publishButton = document.createElement("button");
        publishButton.type = "button";

        publishButton.textContent = nasheed.is_published
            ? "Unpublish"
            : "Publish";

        publishButton.addEventListener("click", function () {
            togglePublication(nasheed);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", function () {
            removeNasheed(nasheed);
        });

        card.append(
            title,
            artist,
            language,
            status,
            editButton,
            publishButton,
            deleteButton
        );

        return card;
    }

    function renderAdminList() {
    if (!isPlatformAdmin) return;
    
    const searchTerm = el.adminSearch ?
        el.adminSearch.value.trim().toLowerCase() :
        "";
    
    const selectedSource = el.adminSourceFilter ?
        el.adminSourceFilter.value :
        "all";
    
    const selectedStatus = el.adminStatusFilter ?
        el.adminStatusFilter.value :
        "all";
    
    const selectedRights = el.adminRightsFilter ?
        el.adminRightsFilter.value :
        "all";
    
    const filtered = adminNasheeds.filter(function(nasheed) {
        const title = (nasheed.title || "").toLowerCase();
        const artist = (nasheed.artist || "").toLowerCase();
        
        const source = nasheed.audio_source || "supabase";
        
        const matchesSearch =
            title.includes(searchTerm) ||
            artist.includes(searchTerm);
        
        const matchesSource =
            selectedSource === "all" ||
            source === selectedSource;
        
        const matchesStatus =
            selectedStatus === "all" ||
            (selectedStatus === "published" ?
                nasheed.is_published === true :
                nasheed.is_published !== true);
        
        const matchesRights =
            selectedRights === "all" ||
            (selectedRights === "verified" ?
                nasheed.rights_verified === true :
                nasheed.rights_verified !== true);
        
        return (
            matchesSearch &&
            matchesSource &&
            matchesStatus &&
            matchesRights
        );
    });
    
    el.adminList.innerHTML = "";
    
    if (el.adminFilterCount) {
        el.adminFilterCount.textContent =
            "Showing " + filtered.length +
            " of " + adminNasheeds.length +
            " recordings.";
    }
    
    if (!filtered.length) {
        el.adminList.textContent =
            adminNasheeds.length ?
            "No recordings match your filters." :
            "No Nasheeds have been added yet.";
        
        return;
    }
    
    filtered.forEach(function(nasheed) {
        el.adminList.appendChild(
            createAdminCard(nasheed)
        );
    });
}

    // =========================================================
    // MEMBER COLLECTION
    // =========================================================

    function createNasheedCard(nasheed) {
        const card = document.createElement("div");
        card.className = "nasheed-card";

        const title = document.createElement("h3");
        title.textContent =
            nasheed.title || "Untitled Nasheed";

        const artist = document.createElement("p");
        artist.textContent =
            "Artist: " + (nasheed.artist || "Unknown");

        const language = document.createElement("p");
        language.textContent =
            "Language: " + (nasheed.language || "Other");

        card.append(title, artist, language);

        if (nasheed.description) {
            const description = document.createElement("p");
            description.textContent = nasheed.description;
            card.appendChild(description);
        }

        const playButton = document.createElement("button");
        playButton.type = "button";
        playButton.textContent = "▶ Play";

        playButton.addEventListener("click", function () {
            playNasheed(nasheed);
        });

        const favouriteButton = document.createElement("button");
        favouriteButton.type = "button";
        favouriteButton.className = "nasheed-favourite-button";

        function updateFavouriteButton() {
            favouriteButton.textContent =
                favourites.includes(nasheed.id)
                    ? "♥ Saved"
                    : "♡ Favourite";
        }

        updateFavouriteButton();

        favouriteButton.addEventListener("click", function () {
            if (favourites.includes(nasheed.id)) {
                favourites = favourites.filter(function (id) {
                    return id !== nasheed.id;
                });

                showMessage("Removed from favourites.");

            } else {
                favourites.push(nasheed.id);
                showMessage("Added to favourites.");
            }

            saveFavourites();
            updateFavouriteButton();
            renderFavourites();
        });

        card.append(playButton, favouriteButton);

        return card;
    }

    function renderNasheeds() {
        const searchTerm =
            el.search.value.trim().toLowerCase();

        const selectedLanguage =
            el.languageFilter.value;

        const filtered = nasheeds.filter(function (nasheed) {
            const title =
                (nasheed.title || "").toLowerCase();

            const artist =
                (nasheed.artist || "").toLowerCase();

            const language =
                nasheed.language || "Other";

            const description =
                (nasheed.description || "").toLowerCase();

            const matchesSearch =
                title.includes(searchTerm) ||
                artist.includes(searchTerm) ||
                description.includes(searchTerm);

            const matchesLanguage =
                selectedLanguage === "all" ||
                language.toLowerCase() ===
                    selectedLanguage.toLowerCase();

            return matchesSearch && matchesLanguage;
        });

        el.list.innerHTML = "";

        el.count.textContent =
            filtered.length + " Nasheed(s) available";

        if (!filtered.length) {
            el.list.textContent =
                nasheeds.length
                    ? "No matching Nasheeds found."
                    : "No Nasheeds have been published yet.";

            return;
        }

        filtered.forEach(function (nasheed) {
            el.list.appendChild(
                createNasheedCard(nasheed)
            );
        });
    }

    // =========================================================
    // AUDIO PLAYBACK
    // =========================================================

    async function playNasheed(nasheed) {
    if (!nasheed.audio_url) {
        showMessage("No audio recording is attached to this Nasheed.");
        return;
    }
    
    const request = ++playbackRequest;
    
    showMessage("Preparing Nasheed...");
    
    try {
        let playbackUrl;
        
        // External catalogue recordings.
        if (
            nasheed.audio_source === "external" ||
            /^https:\/\/nasheed\.lomeyo\.com\//i.test(nasheed.audio_url)
        ) {
            const externalUrl = new URL(nasheed.audio_url);
            
            if (
                externalUrl.protocol !== "https:" ||
                externalUrl.hostname !== "nasheed.lomeyo.com"
            ) {
                throw new Error("Untrusted external audio address.");
            }
            
            playbackUrl = externalUrl.toString();
            
        } else {
            // Recordings uploaded to our Supabase Storage.
            const { data, error } = await db.storage
                .from(AUDIO_BUCKET)
                .createSignedUrl(nasheed.audio_url, 3600);
            
            if (error) throw error;
            
            if (!data || !data.signedUrl) {
                throw new Error("Supabase did not return a playback link.");
            }
            
            playbackUrl = data.signedUrl;
        }
        
        if (request !== playbackRequest) return;
        
        el.player.pause();
        el.player.src = playbackUrl;
        
        el.playingTitle.textContent =
            nasheed.title || "Untitled Nasheed";
        
        el.playingArtist.textContent =
            nasheed.artist || "Unknown artist";
        
        currentNasheedIndex = nasheeds.findIndex(function(item) {
            return item.id === nasheed.id;
        });
        
        await el.player.play();
        
        showMessage(
            "Now playing: " + (nasheed.title || "Nasheed")
        );
        
    } catch (error) {
        if (request !== playbackRequest) return;
        
        console.error("Nasheed playback failed:", error);
        
        showMessage(
            "Unable to play this recording: " +
            getErrorMessage(error)
        );
    }
}
    el.player.addEventListener("ended", function () {
        if (!el.autoplay.checked) return;

        const nextIndex = currentNasheedIndex + 1;

        if (nextIndex >= nasheeds.length) {
            showMessage(
                "You have reached the end of the collection."
            );
            return;
        }

        playNasheed(nasheeds[nextIndex]);
    });

    el.player.addEventListener("error", function () {
        if (el.player.currentSrc) {
            showMessage(
                "There was a problem loading this recording."
            );
        }
    });

    // =========================================================
    // FAVOURITES DISPLAY
    // =========================================================

    function renderFavourites() {
        el.favourites.innerHTML = "";

        const available = nasheeds.filter(function (nasheed) {
            return favourites.includes(nasheed.id);
        });

        const availableIds = new Set(
            nasheeds.map(function (nasheed) {
                return nasheed.id;
            })
        );

        favourites = favourites.filter(function (id) {
            return availableIds.has(id);
        });

        saveFavourites();

        if (!available.length) {
            el.favourites.textContent =
                "No favourites added yet.";

            return;
        }

        available.forEach(function (nasheed) {
            const item = document.createElement("p");

            item.textContent =
                "♥ " + nasheed.title + " ";

            const playButton = document.createElement("button");
            playButton.type = "button";
            playButton.textContent = "▶ Play";

            playButton.addEventListener("click", function () {
                playNasheed(nasheed);
            });

            const removeButton = document.createElement("button");
            removeButton.type = "button";
            removeButton.textContent = "Remove";

            removeButton.addEventListener("click", function () {
                favourites = favourites.filter(function (id) {
                    return id !== nasheed.id;
                });

                saveFavourites();
                renderFavourites();
                renderNasheeds();

                showMessage("Favourite removed.");
            });

            item.append(
                playButton,
                document.createTextNode(" "),
                removeButton
            );

            el.favourites.appendChild(item);
        });
    }

    // =========================================================
    // LOAD NASHEEDS
    // =========================================================

    async function loadNasheeds() {
        el.list.textContent = "Loading Nasheeds...";

        try {
            let query = db
                .from("nasheeds")
                .select(
    "id, title, artist, language, category, description, audio_url, cover_url, is_published, created_at, audio_source, license_name, license_url, source_url, attribution_text, rights_verified, duration_seconds, instrumentation, verification_status, content_reviewed, external_catalog_id, external_catalog_slug, source_platform"
);

            if (!isPlatformAdmin) {
                query = query.eq("is_published", true);
            }

            const { data, error } = await query.order(
                "created_at",
                { ascending: false }
            );

            if (error) throw error;

adminNasheeds = isPlatformAdmin ? (data || []) : [];

playableNasheeds = (data || []).filter(function(item) {
    return item.is_published === true;
});

nasheeds = playableNasheeds;
            renderNasheeds();
            renderFavourites();

            if (isPlatformAdmin) {
                renderAdminList();
            }

            showMessage(
                nasheeds.length +
                " Nasheed(s) loaded successfully."
            );

        } catch (error) {
            console.error(
                "Nasheed collection loading failed:",
                error
            );

            el.list.textContent =
                "Unable to load the Nasheed collection.";

            showMessage(
                "Database loading error: " +
                getErrorMessage(error)
            );

            if (isPlatformAdmin) {
                el.adminList.textContent =
                    "Unable to load management collection.";
            }
        }
    }

    // =========================================================
    // EVENT LISTENERS
    // =========================================================

    el.search.addEventListener(
        "input",
        renderNasheeds
    );

el.languageFilter.addEventListener(
    "change",
    renderNasheeds
);

// ADMIN FILTER EVENT LISTENERS

if (el.adminSearch) {
    el.adminSearch.addEventListener("input", renderAdminList);
}

if (el.adminSourceFilter) {
    el.adminSourceFilter.addEventListener("change", renderAdminList);
}

if (el.adminStatusFilter) {
    el.adminStatusFilter.addEventListener("change", renderAdminList);
}

if (el.adminRightsFilter) {
    el.adminRightsFilter.addEventListener("change", renderAdminList);
}
    el.adminForm.addEventListener(
        "submit",
        saveNasheed
    );

    if (el.cancelEdit) {
        el.cancelEdit.addEventListener(
            "click",
            function () {
                resetAdminForm();
                showAdminMessage("");
            }
        );
    }

    // =========================================================
    // INITIALIZE
    // =========================================================

    isPlatformAdmin = await checkAdministrator();

    if (isPlatformAdmin) {
        el.adminPanel.hidden = false;

        showAdminMessage(
            "Administrator access verified."
        );

    } else {
        if (el.adminPanel) {
            el.adminPanel.hidden = true;
        }
    }

    await loadNasheeds();

});

/* COPYRIGHT REVIEW CENTRE */

async function loadCopyrightReviewCentre() {
    const reviewList = document.getElementById("copyrightReviewList");
    const reviewSummary = document.getElementById("copyrightReviewSummary");

    if (!reviewList || !reviewSummary) return;

    reviewList.innerHTML = "Loading recordings...";

    const db = window.supabaseClient;

    if (!db) {
        reviewList.textContent = "Database connection unavailable.";
        return;
    }

    const { data, error } = await db
        .from("nasheeds")
        .select(`
            id,
            title,
            artist,
            license_name,
            license_url,
            source_url,
            attribution_text,
            rights_evidence,
            rights_verified,
            rights_reviewed_by,
 rights_reviewed_at,
content_reviewed_by,
content_reviewed_at,
            content_reviewed,
            is_published
        `)
        .eq("audio_source", "external")
        .order("created_at", { ascending: false });

    if (error) {
        reviewList.textContent = error.message;
        return;
    }

    const total = data.length;
    const verified = data.filter(item => item.rights_verified).length;
    const reviewed = data.filter(item => item.content_reviewed).length;

    reviewSummary.textContent =
        `${total} imported recordings | ${verified} rights verified | ${reviewed} content reviewed`;

    if (!total) {
        reviewList.textContent = "No imported recordings found.";
        return;
    }

    reviewList.innerHTML = data.map(item => `
    <article class="copyright-review-card">
        <h4>${escapeHTML(item.title)}</h4>

        <p>Artist: ${escapeHTML(item.artist || "Unknown")}</p>

        <p>Licence: ${escapeHTML(item.license_name || "Not specified")}</p>

        <p>
            Source:
            ${item.source_url
                ? `<a href="${escapeHTML(item.source_url)}" target="_blank" rel="noopener">Open original source</a>`
                : "No source link"}
        </p>

        <p>
            Licence document:
            ${item.license_url
                ? `<a href="${escapeHTML(item.license_url)}" target="_blank" rel="noopener">View licence</a>`
                : "No licence link"}
        </p>

        <p>Attribution: ${escapeHTML(item.attribution_text || "Not provided")}</p>

        <p>Rights evidence: ${escapeHTML(item.rights_evidence || "No evidence provided")}</p>

        <p>Rights verified: ${item.rights_verified ? "Yes" : "No"}</p>

        <p>Content reviewed: ${item.content_reviewed ? "Yes" : "No"}</p>

        <p>Publication: ${item.is_published ? "Published" : "Unpublished"}</p>
        <button
    type="button"
    class="verify-nasheed-rights"
    data-id="${item.id}"
>
    Verify Copyright Rights
</button>

<button
    type="button"
    class="review-nasheed-content"
    data-id="${item.id}"
>
    Mark Content Reviewed
</button>
        <button
    type="button"
    class="edit-copyright-evidence"
    data-id="${item.id}"
>
    Add / Edit Copyright Evidence
</button>
    </article>
`).join("");
reviewList.querySelectorAll(".edit-copyright-evidence").forEach(button => {
    
    button.addEventListener("click", function() {
        
        const selectedNasheed = data.find(
            item => item.id === button.dataset.id
        );
        
        if (!selectedNasheed) return;
        
        document.getElementById("copyrightEvidenceNasheedId").value =
            selectedNasheed.id;
        
        document.getElementById("copyrightEvidenceText").value =
            selectedNasheed.rights_evidence || "";
        
        document.getElementById("copyrightEvidenceEditor").style.display =
            "block";
        
        document.getElementById("copyrightEvidenceEditor").scrollIntoView({
            behavior: "smooth"
        });
    });
    
});
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}
document.addEventListener("DOMContentLoaded", function() {
    loadCopyrightReviewCentre();
});

/* SAVE NASHEED COPYRIGHT EVIDENCE */

document.addEventListener("DOMContentLoaded", function () {

    const saveButton = document.getElementById("saveCopyrightEvidence");
    const evidenceInput = document.getElementById("copyrightEvidenceText");
    const nasheedIdInput = document.getElementById("copyrightEvidenceNasheedId");
    const message = document.getElementById("copyrightEvidenceMessage");

    if (!saveButton || !evidenceInput || !nasheedIdInput || !message) {
        return;
    }

    saveButton.addEventListener("click", async function () {

        const db = window.supabaseClient;
        const nasheedId = nasheedIdInput.value.trim();
        const evidence = evidenceInput.value.trim();

        if (!nasheedId) {
            message.textContent = "Please select a Nasheed first.";
            return;
        }

        if (!evidence) {
            message.textContent = "Please enter copyright evidence.";
            return;
        }

        saveButton.disabled = true;
        message.textContent = "Saving copyright evidence...";

        try {
            const { error } = await db
                .from("nasheeds")
                .update({
                    rights_evidence: evidence
                })
                .eq("id", nasheedId);

            if (error) throw error;

            message.textContent = "Copyright evidence saved successfully.";

            await loadCopyrightReviewCentre();

        } catch (error) {
            console.error("Copyright evidence error:", error);
            message.textContent = error.message || "Could not save evidence.";
        } finally {
            saveButton.disabled = false;
        }
    });
});
