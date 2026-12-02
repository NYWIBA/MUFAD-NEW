
"use strict";

// ======================================================
// MUFAD — GENERAL MUSLIM PROFILE SETUP
// Premium, database-compatible profile saving.
// Avatar values accepted by Supabase: male / female
// ======================================================

document.addEventListener("DOMContentLoaded", async function () {

    const db = window.supabaseClient;

    const el = {
        form: document.getElementById("profileForm"),
        fullName: document.getElementById("fullName"),
        country: document.getElementById("country"),
        state: document.getElementById("state"),
        city: document.getElementById("city"),
        avatarStyle: document.getElementById("avatarStyle"),
        pictureUrl: document.getElementById("profilePictureUrl"),
        avatarPreview: document.getElementById("avatarPreview"),
        message: document.getElementById("profileMessage"),
        saveButton: document.getElementById("saveProfileButton")
    };

    function showMessage(message, type) {
        if (!el.message) return;

        el.message.textContent = message;
        el.message.className = "message show " + type;
    }

    if (!db) {
        showMessage("MUFAD database connection was not found.", "error");
        return;
    }

    const avatarOptions = {
        male: "👨",
        female: "🧕"
    };

    let currentUser = null;

    function normalizeAvatar(value) {
        // Convert older avatar values to the database-approved values.
        if (value === "female" || value === "female_hijab") {
            return "female";
        }

        return "male";
    }

    function getErrorMessage(error) {
        if (!error) return "An unknown error occurred.";

        const parts = [];

        if (error.message) parts.push(error.message);
        if (error.code) parts.push("Code: " + error.code);
        if (error.details) parts.push("Details: " + error.details);
        if (error.hint) parts.push("Hint: " + error.hint);

        return parts.length ? parts.join(" | ") : String(error);
    }

    function updateAvatarPreview() {
        if (!el.avatarPreview || !el.avatarStyle) return;

        const style = normalizeAvatar(el.avatarStyle.value);

        el.avatarPreview.replaceChildren();

        const pictureUrl = el.pictureUrl
            ? el.pictureUrl.value.trim()
            : "";

        if (pictureUrl) {
            try {
                const parsed = new URL(pictureUrl);

                if (
                    parsed.protocol === "https:" ||
                    parsed.protocol === "http:"
                ) {
                    const img = document.createElement("img");

                    img.src = parsed.href;
                    img.alt = "Profile picture";

                    img.onerror = function () {
                        el.avatarPreview.textContent =
                            avatarOptions[style];
                    };

                    el.avatarPreview.appendChild(img);
                    return;
                }
            } catch (error) {
                // Display the selected avatar when the URL is invalid.
            }
        }

        el.avatarPreview.textContent = avatarOptions[style];
    }

    function setSaving(isSaving) {
        if (!el.saveButton) return;

        el.saveButton.disabled = isSaving;
        el.saveButton.textContent = isSaving
            ? "Saving Your Profile..."
            : "Save Profile & Continue";
    }

    async function loadProfile() {

        const { data: authData, error: authError } =
            await db.auth.getUser();

        if (authError) throw authError;

        if (!authData || !authData.user) {
            window.location.replace("index.html");
            return;
        }

        currentUser = authData.user;

        const { data: profile, error: profileError } =
            await db
                .from("general_profiles")
                .select(
                    "user_id, full_name, country, state, city, profile_picture_url, avatar_style"
                )
                .eq("user_id", currentUser.id)
                .maybeSingle();

        if (profileError) throw profileError;

        if (profile) {

            el.fullName.value = profile.full_name || "";
            el.country.value = profile.country || "";
            el.state.value = profile.state || "";
            el.city.value = profile.city || "";
            el.pictureUrl.value =
                profile.profile_picture_url || "";

            el.avatarStyle.value =
                normalizeAvatar(profile.avatar_style);

        } else {

            const metadata = currentUser.user_metadata || {};

            el.fullName.value =
                metadata.full_name ||
                metadata.name ||
                "";

            el.avatarStyle.value = "male";
        }

        updateAvatarPreview();
    }

    async function saveProfile(event) {

        event.preventDefault();

        if (!currentUser) {
            showMessage(
                "Your session has expired. Please sign in again.",
                "error"
            );
            return;
        }

        const fullName = el.fullName.value.trim();

        const pictureUrl = el.pictureUrl
            ? el.pictureUrl.value.trim()
            : "";

        if (!fullName) {
            showMessage("Please enter your full name.", "error");
            el.fullName.focus();
            return;
        }

        if (pictureUrl) {
            try {
                const parsed = new URL(pictureUrl);

                if (
                    parsed.protocol !== "https:" &&
                    parsed.protocol !== "http:"
                ) {
                    throw new Error("Invalid image URL.");
                }

            } catch (error) {
                showMessage(
                    "Please enter a valid HTTP or HTTPS profile picture URL.",
                    "error"
                );

                el.pictureUrl.focus();
                return;
            }
        }

        // Always send only values accepted by the database.
        const avatarStyle = normalizeAvatar(el.avatarStyle.value);

        const profileData = {
            user_id: currentUser.id,
            full_name: fullName,
            country: el.country.value.trim() || null,
            state: el.state.value.trim() || null,
            city: el.city.value.trim() || null,
            profile_picture_url: pictureUrl || null,
            avatar_style: avatarStyle,
            updated_at: new Date().toISOString()
        };

        setSaving(true);

        try {

            const { error } = await db
                .from("general_profiles")
                .upsert(profileData, {
                    onConflict: "user_id"
                });

            if (error) throw error;

            showMessage(
                "Your profile has been saved successfully. Opening MUFAD...",
                "success"
            );

            setTimeout(function () {
                window.location.replace("dashboard.html");
            }, 1000);

        } catch (error) {

            console.error("MUFAD profile save failed:", error);

            showMessage(
                "Your profile could not be saved: " +
                getErrorMessage(error),
                "error"
            );

            setSaving(false);
        }
    }

    if (
        !el.form ||
        !el.fullName ||
        !el.country ||
        !el.state ||
        !el.city ||
        !el.avatarStyle ||
        !el.message ||
        !el.saveButton
    ) {
        console.error(
            "MUFAD profile setup: One or more required HTML elements are missing."
        );
        return;
    }

    el.avatarStyle.addEventListener("change", updateAvatarPreview);

    if (el.pictureUrl) {
        el.pictureUrl.addEventListener("input", updateAvatarPreview);
    }

    el.form.addEventListener("submit", saveProfile);

    try {
        await loadProfile();
    } catch (error) {
        console.error("MUFAD profile loading failed:", error);

        showMessage(
            "We could not load your profile: " +
            getErrorMessage(error),
            "error"
        );
    }

});
