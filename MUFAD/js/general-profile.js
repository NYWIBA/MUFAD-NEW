
document.addEventListener("DOMContentLoaded", async function () {
    "use strict";

    const form = document.getElementById("generalProfileForm");
    const message = document.getElementById("generalProfileMessage");
    const saveButton = document.getElementById("generalSaveButton");
    const avatarPreview = document.getElementById("generalAvatarPreview");
    const avatarPreviewName = document.getElementById("generalAvatarPreviewName");

    if (!form || !message || !saveButton || !avatarPreview || !avatarPreviewName) {
        console.error("General profile page is missing required elements.");
        return;
    }

    if (!window.supabaseClient) {
        showMessage("The secure connection is unavailable. Please refresh and try again.");
        saveButton.disabled = true;
        return;
    }

    const db = window.supabaseClient;

    let currentUser = null;
    let existingProfile = null;
    let isSaving = false;

    function showMessage(text, success = false) {
        message.textContent = text;
        message.style.color = success ? "#168B4B" : "#c62828";
    }

    function setFormDisabled(disabled) {
        form.querySelectorAll("input, select, textarea, button").forEach(function (element) {
            element.disabled = disabled;
        });
    }

    function avatarSVG(style) {
        if (style === "female") {
            return `
                <svg viewBox="0 0 160 160" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Female avatar">
                    <circle cx="80" cy="80" r="78" fill="#E8F5EC"/>
                    <path d="M25 145 Q28 76 80 62 Q132 76 135 145Z" fill="#075C35"/>
                    <path d="M35 90 Q24 28 80 19 Q136 28 125 90 Q116 130 80 139 Q44 130 35 90Z" fill="#168B4B"/>
                    <path d="M49 71 Q80 48 111 71 L119 125 Q80 153 41 125Z" fill="#FFFFFF"/>
                </svg>
            `;
        }

        return `
            <svg viewBox="0 0 160 160" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Male avatar">
                <circle cx="80" cy="80" r="78" fill="#E8F5EC"/>
                <path d="M25 145 Q28 95 80 91 Q132 95 135 145Z" fill="#075C35"/>
                <path d="M48 79 Q48 48 80 48 Q112 48 112 79 L112 105 Q80 128 48 105Z" fill="#A66B45"/>
                <path d="M43 52 Q42 15 80 17 Q118 15 117 52 Q108 42 80 43 Q52 42 43 52Z" fill="#FFFFFF" stroke="#D8D8D8" stroke-width="2"/>
            </svg>
        `;
    }

    function updateAvatarPreview(style) {
        if (style !== "male" && style !== "female") return;

        avatarPreview.innerHTML = avatarSVG(style);

        avatarPreviewName.textContent =
            style === "female" ? "Female Avatar" : "Male Avatar";
    }

    function getSelectedAvatar() {
        const selected = form.querySelector(
            'input[name="generalAvatarStyle"]:checked'
        );

        return selected ? selected.value : null;
    }

    form.querySelectorAll(
        'input[name="generalAvatarStyle"]'
    ).forEach(function (radio) {

        radio.addEventListener("change", function () {
            if (this.checked) {
                updateAvatarPreview(this.value);
            }
        });

    });

    function fillProfile(profile) {
        document.getElementById("generalFullName").value =
            profile.full_name || "";

        document.getElementById("generalCountry").value =
            profile.country || "";

        document.getElementById("generalState").value =
            profile.state || "";

        document.getElementById("generalCity").value =
            profile.city || "";

        const avatarStyle =
            profile.avatar_style === "female" ? "female" : "male";

        const radio = form.querySelector(
            `input[name="generalAvatarStyle"][value="${avatarStyle}"]`
        );

        if (radio) {
            radio.checked = true;
        }

        updateAvatarPreview(avatarStyle);
    }

    async function initializePage() {
        try {
            const { data: sessionData, error: sessionError } =
                await db.auth.getSession();

            if (sessionError) throw sessionError;

            currentUser = sessionData.session?.user || null;

            if (!currentUser) {
                window.location.replace("login.html");
                return;
            }

            const { data: account, error: accountError } =
                await db
                    .from("account_types")
                    .select("account_type")
                    .eq("user_id", currentUser.id)
                    .maybeSingle();

            if (accountError) throw accountError;

            if (!account || account.account_type !== "general_muslim") {
                showMessage(
                    "This page is only available to General Muslim accounts."
                );

                setFormDisabled(true);
                return;
            }

            const { data: profile, error: profileError } =
                await db
                    .from("general_profiles")
                    .select("user_id, full_name, country, state, city, avatar_style")
                    .eq("user_id", currentUser.id)
                    .maybeSingle();

            if (profileError) throw profileError;

            existingProfile = profile || null;

            if (existingProfile) {
                fillProfile(existingProfile);
                saveButton.textContent = "Save Changes";
            } else {
                const googleName =
                    currentUser.user_metadata?.full_name ||
                    currentUser.user_metadata?.name ||
                    "";

                document.getElementById("generalFullName").value =
                    googleName;

                updateAvatarPreview("male");
            }

        } catch (error) {
            console.error("General profile loading error:", error);

            showMessage(
                error.message || "Unable to load your profile. Please try again."
            );

            saveButton.disabled = true;
        }
    }

    form.addEventListener("submit", async function (event) {
        event.preventDefault();

        if (isSaving) return;

        if (!currentUser) {
            showMessage(
                "Your sign-in session has expired. Please sign in again."
            );

            window.location.replace("login.html");
            return;
        }

        const avatarStyle = getSelectedAvatar();

        if (avatarStyle !== "male" && avatarStyle !== "female") {
            showMessage("Please select a male or female avatar.");
            return;
        }

        const fullName =
            document.getElementById("generalFullName").value.trim();

        const country =
            document.getElementById("generalCountry").value.trim();

        if (!fullName || !country) {
            showMessage("Please enter your full name and country.");
            return;
        }

        const profileData = {
            user_id: currentUser.id,
            full_name: fullName,
            country: country,
            state: document.getElementById("generalState").value.trim(),
            city: document.getElementById("generalCity").value.trim(),
            avatar_style: avatarStyle,
            updated_at: new Date().toISOString()
        };

        isSaving = true;
        setFormDisabled(true);

        saveButton.textContent = "Saving...";

        showMessage("Saving your profile securely. Please wait.");

        try {
            const { data, error } = await db
                .from("general_profiles")
                .upsert(profileData, {
                    onConflict: "user_id"
                })
                .select("user_id, full_name, country, state, city, avatar_style")
                .single();

            if (error) throw error;

            if (!data) {
                throw new Error(
                    "The profile was not returned after saving. Please try again."
                );
            }

            existingProfile = data;

            showMessage(
                "Your profile has been saved. Opening your dashboard...",
                true
            );

            saveButton.textContent = "Profile Saved";

            // Every successful save opens the General Muslim dashboard.
            window.location.replace("general-dashboard.html");

        } catch (error) {
            console.error("General profile saving error:", error);

            showMessage(
                error.message || "Unable to save your profile. Please try again."
            );

            saveButton.textContent =
                existingProfile ? "Save Changes" : "Save Profile";

            setFormDisabled(false);
            isSaving = false;
        }
    });

    await initializePage();
});
