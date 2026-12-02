
document.addEventListener("DOMContentLoaded", async function () {

    "use strict";

    const form = document.getElementById("memberProfileForm");
    const message = document.getElementById("profileMessage");
    const saveButton = document.getElementById("saveProfileButton");
    const pageTitle = document.getElementById("profilePageTitle");

    const avatarPreview = document.getElementById("avatarPreview");
    const avatarPreviewName = document.getElementById("avatarPreviewName");

    const avatarOptions = document.querySelectorAll(
        'input[name="avatarStyle"]'
    );

    let currentUser = null;
    let existingProfile = null;
    let membership = null;
    let assignedWingId = null;

    // =====================================================
    // OFFICIAL BRANCHES AND GROUPS
    // =====================================================

    const VALID_BRANCHES = [
        "AMUWO ODOFIN",
        "AJEROMI IFELODUN",
        "IGANMU COKER AGUDA",
        "SARI IGANMU",
        "APAPA",
        "OJO",
        "OTTO IJANIKIN",
        "OKO AFO",
        "BADAGRY",
        "SHIBIRI EKUNPA",
        "KIRIKIRI NAVYTOWN BR.",
        "IBA"
    ];

    const VALID_GROUPS = [
        "IDORA BADIA GROUP",
        "IMEKE GROUP",
        "JEODODO GROUP",
        "ABULE ERA GROUP",
        "MEBAMU GROUP",
        "SNAKE ISLAND GROUP",
        "ISASHI GROUP"
    ];

    // =====================================================
    // MESSAGE DISPLAY
    // =====================================================

    function showMessage(text, type = "error") {

        if (!message) return;

        message.textContent = text;

        message.style.color =
            type === "success" ? "#168B4B" : "#c62828";
    }

    // =====================================================
    // GENERATED AVATARS
    // =====================================================

    function avatarSVG(style) {

        if (style === "female") {

            return `
                <svg viewBox="0 0 160 160" width="100%" height="100%"
                    xmlns="http://www.w3.org/2000/svg">
                    <circle cx="80" cy="80" r="78" fill="#E8F5EC"/>
                    <path d="M25 145 Q28 76 80 62 Q132 76 135 145Z"
                        fill="#075C35"/>
                    <path d="M35 90 Q24 28 80 19 Q136 28 125 90
                        Q116 130 80 139 Q44 130 35 90Z"
                        fill="#168B4B"/>
                    <path d="M49 71 Q80 48 111 71 L119 125
                        Q80 153 41 125Z"
                        fill="#FFFFFF"/>
                    <path d="M55 76 Q80 56 105 76"
                        fill="none" stroke="#DCEFE2" stroke-width="5"/>
                    <path d="M48 125 Q80 145 112 125"
                        fill="none" stroke="#DCEFE2" stroke-width="3"/>
                </svg>
            `;
        }

        return `
            <svg viewBox="0 0 160 160" width="100%" height="100%"
                xmlns="http://www.w3.org/2000/svg">
                <circle cx="80" cy="80" r="78" fill="#E8F5EC"/>
                <path d="M25 145 Q28 95 80 91 Q132 95 135 145Z"
                    fill="#075C35"/>
                <path d="M48 79 Q48 48 80 48 Q112 48 112 79
                    L112 105 Q80 128 48 105Z"
                    fill="#A66B45"/>
                <path d="M43 52 Q42 15 80 17 Q118 15 117 52
                    Q108 42 80 43 Q52 42 43 52Z"
                    fill="#FFFFFF" stroke="#D8D8D8" stroke-width="2"/>
                <path d="M52 84 Q80 96 108 84"
                    fill="none" stroke="#8A5336" stroke-width="3"/>
                <path d="M43 145 L52 108 L108 108 L117 145Z"
                    fill="#FFFFFF"/>
            </svg>
        `;
    }

    function updateAvatarPreview(style) {

        if (!avatarPreview) return;

        avatarPreview.innerHTML = avatarSVG(style);

        if (avatarPreviewName) {

            avatarPreviewName.textContent =
                style === "female"
                    ? "Female Avatar"
                    : "Male Avatar";
        }
    }

    avatarOptions.forEach(function (option) {

        option.addEventListener("change", function () {

            if (this.checked) {
                updateAvatarPreview(this.value);
            }
        });
    });

    function getSelectedAvatar() {

        const selected = document.querySelector(
            'input[name="avatarStyle"]:checked'
        );

        return selected ? selected.value : null;
    }

    // =====================================================
    // DATE AND AGE
    // =====================================================

    function getLocalDateString() {

        const today = new Date();

        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, "0");
        const day = String(today.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function calculateAge(dateOfBirth) {

        const birthDate = new Date(
            dateOfBirth + "T00:00:00"
        );

        const today = new Date();

        let age =
            today.getFullYear() - birthDate.getFullYear();

        const monthDifference =
            today.getMonth() - birthDate.getMonth();

        if (
            monthDifference < 0 ||
            (
                monthDifference === 0 &&
                today.getDate() < birthDate.getDate()
            )
        ) {
            age--;
        }

        return age;
    }

    // =====================================================
    // VALIDATE MEMBERSHIP COMMUNITY ASSIGNMENT
    // =====================================================

    function validateCommunityAssignment(record) {

        const branchName =
            typeof record.branch_name === "string"
                ? record.branch_name.trim()
                : "";

        const groupName =
            typeof record.group_name === "string"
                ? record.group_name.trim()
                : "";

        const hasBranch = branchName.length > 0;
        const hasGroup = groupName.length > 0;

        if (hasBranch === hasGroup) {

            throw new Error(
                "Your membership must have exactly one branch or group assignment. Please contact your Youth Wing administrator to correct your assignment."
            );
        }

        if (hasBranch && !VALID_BRANCHES.includes(branchName)) {

            throw new Error(
                "Your assigned branch is not recognised. Please contact your Youth Wing administrator."
            );
        }

        if (hasGroup && !VALID_GROUPS.includes(groupName)) {

            throw new Error(
                "Your assigned group is not recognised. Please contact your Youth Wing administrator."
            );
        }

        return true;
    }

    // =====================================================
    // FILL EXISTING PROFILE
    // =====================================================

    function fillProfile(profile) {

        document.getElementById("fullName").value =
            profile.full_name || "";

        document.getElementById("phone").value =
            profile.phone || "";

        document.getElementById("dateOfBirth").value =
            profile.date_of_birth || "";

        document.getElementById("education").value =
            profile.educational_level || "";

        document.getElementById("institution").value =
            profile.institution || "";

        document.getElementById("profession").value =
            profile.profession || "";

        document.getElementById("skills").value =
            profile.skills || "";

        document.getElementById("state").value =
            profile.state || "";

        document.getElementById("city").value =
            profile.city || "";

        document.getElementById("contribution").value =
            profile.contribution || "";

        document.getElementById("showAge").checked =
            profile.show_age === true;

        if (
            profile.avatar_style === "male" ||
            profile.avatar_style === "female"
        ) {

            const selectedAvatar = document.querySelector(
                `input[name="avatarStyle"][value="${profile.avatar_style}"]`
            );

            if (selectedAvatar) {

                selectedAvatar.checked = true;

                updateAvatarPreview(profile.avatar_style);
            }
        }
    }

    // =====================================================
    // LOAD AND VERIFY MEMBERSHIP
    // =====================================================

    async function loadMembership() {

        const {
            data: memberships,
            error
        } = await supabaseClient
            .from("wing_memberships")
            .select(
                "id, wing_id, membership_status, branch_name, group_name"
            )
            .eq("user_id", currentUser.id)
            .in(
                "membership_status",
                ["pending", "approved", "suspended"]
            );

        if (error) throw error;

        const records = memberships || [];

        if (records.length === 0) {

            throw new Error(
                "No active Youth Wing membership request was found. Please return to the membership registration page."
            );
        }

        if (records.length > 1) {

            throw new Error(
                "Your account has multiple active membership records. Please contact the administrator."
            );
        }

        membership = records[0];

        if (membership.membership_status === "suspended") {

            throw new Error(
                "Your NASFAT Youth membership is suspended. Please contact your Youth Wing administrator."
            );
        }

        if (
            membership.membership_status !== "pending" &&
            membership.membership_status !== "approved"
        ) {

            throw new Error(
                "Your membership status does not permit profile setup."
            );
        }

        // -------------------------------------------------
        // VERIFY EXACTLY ONE VALID COMMUNITY ASSIGNMENT
        // -------------------------------------------------

        validateCommunityAssignment(membership);

        // -------------------------------------------------
        // VERIFY YOUTH WING APPROVAL
        // -------------------------------------------------

        const {
            data: wing,
            error: wingError
        } = await supabaseClient
            .from("youth_wings")
            .select("id, wing_name, registration_status")
            .eq("id", membership.wing_id)
            .maybeSingle();

        if (wingError) throw wingError;

        if (
            !wing ||
            wing.registration_status !== "approved"
        ) {

            throw new Error(
                "Your Youth Wing is not currently approved. Please contact the administrator."
            );
        }

        assignedWingId = membership.wing_id;

        return wing;
    }

    // =====================================================
    // INITIALIZE PROFILE PAGE
    // =====================================================

    async function initializeProfile() {

        try {

            const {
                data: sessionData,
                error: sessionError
            } = await supabaseClient.auth.getSession();

            if (sessionError) throw sessionError;

            currentUser = sessionData.session?.user;

            if (!currentUser) {

                window.location.replace("login.html");
                return;
            }

            // -------------------------------------------------
            // VERIFY ACCOUNT CATEGORY
            // -------------------------------------------------

            const {
                data: account,
                error: accountError
            } = await supabaseClient
                .from("account_types")
                .select("account_type")
                .eq("user_id", currentUser.id)
                .maybeSingle();

            if (accountError) throw accountError;

            if (
                !account ||
                account.account_type !== "nasfat_member"
            ) {

                throw new Error(
                    "This profile page is only available to NASFAT Youth Member accounts."
                );
            }

            // -------------------------------------------------
            // VERIFY MEMBERSHIP AND COMMUNITY
            // -------------------------------------------------

            await loadMembership();

            // -------------------------------------------------
            // DATE OF BIRTH LIMIT
            // -------------------------------------------------

            const dobInput =
                document.getElementById("dateOfBirth");

            if (dobInput) {
                dobInput.max = getLocalDateString();
            }

            // -------------------------------------------------
            // LOAD EXISTING PROFILE
            // -------------------------------------------------

            const {
                data: profile,
                error: profileError
            } = await supabaseClient
                .from("member_profiles")
                .select("*")
                .eq("user_id", currentUser.id)
                .maybeSingle();

            if (profileError) throw profileError;

            existingProfile = profile;

            if (existingProfile) {

                if (
                    existingProfile.wing_id !== assignedWingId
                ) {

                    throw new Error(
                        "Your existing profile does not match your current Youth Wing assignment. Please contact the administrator."
                    );
                }

                fillProfile(existingProfile);

                if (pageTitle) {
                    pageTitle.textContent = "Update Your Profile";
                }

                if (saveButton) {
                    saveButton.textContent = "Save Changes";
                }

            } else {

                const googleName =
                    currentUser.user_metadata?.full_name ||
                    currentUser.user_metadata?.name ||
                    "";

                document.getElementById("fullName").value =
                    googleName;

                if (pageTitle) {
                    pageTitle.textContent = "Complete Your Profile";
                }

                if (saveButton) {
                    saveButton.textContent = "Save Profile";
                }

                const defaultAvatar = getSelectedAvatar();

                if (defaultAvatar) {
                    updateAvatarPreview(defaultAvatar);
                }
            }

            showMessage(
                membership.membership_status === "pending"
                    ? "Your membership request is pending approval. You can complete your profile while you wait."
                    : "Your Youth Wing membership is approved. You can complete or update your profile.",
                "success"
            );

        } catch (error) {

            console.error(
                "Profile initialization error:",
                error
            );

            showMessage(
                error.message ||
                "Unable to load your profile."
            );

            if (saveButton) {
                saveButton.disabled = true;
            }
        }
    }

    // =====================================================
    // SAVE PROFILE
    // =====================================================

    if (form) {

        form.addEventListener(
            "submit",
            async function (event) {

                event.preventDefault();

                if (!currentUser || !membership || !assignedWingId) {

                    showMessage(
                        "Your account or membership could not be verified. Please reload the page."
                    );

                    return;
                }

                // -------------------------------------------------
                // RECHECK COMMUNITY ASSIGNMENT BEFORE SAVING
                // -------------------------------------------------

                try {

                    validateCommunityAssignment(membership);

                } catch (error) {

                    showMessage(error.message);
                    return;
                }

                const avatarStyle = getSelectedAvatar();

                if (
                    avatarStyle !== "male" &&
                    avatarStyle !== "female"
                ) {

                    showMessage(
                        "Please select a male or female avatar."
                    );

                    return;
                }

                const fullName =
                    document.getElementById("fullName").value.trim();

                const dateOfBirth =
                    document.getElementById("dateOfBirth").value;

                if (!fullName) {

                    showMessage(
                        "Please enter your full name."
                    );

                    return;
                }

                if (dateOfBirth) {

                    if (dateOfBirth > getLocalDateString()) {

                        showMessage(
                            "Date of birth cannot be in the future."
                        );

                        return;
                    }

                    const age = calculateAge(dateOfBirth);

                    if (age < 10 || age > 120) {

                        showMessage(
                            "Please enter a valid date of birth."
                        );

                        return;
                    }
                }

                // -------------------------------------------------
                // PROTECT EXISTING WING ASSIGNMENT
                // -------------------------------------------------

                if (
                    existingProfile &&
                    existingProfile.wing_id !== assignedWingId
                ) {

                    showMessage(
                        "Your profile's Youth Wing assignment does not match your membership record. Please contact the administrator."
                    );

                    return;
                }

                const profileData = {

                    user_id: currentUser.id,

                    wing_id: assignedWingId,

                    full_name: fullName,

                    phone:
                        document.getElementById("phone").value.trim(),

                    date_of_birth:
                        dateOfBirth || null,

                    educational_level:
                        document.getElementById("education").value,

                    institution:
                        document.getElementById("institution").value.trim(),

                    profession:
                        document.getElementById("profession").value.trim(),

                    skills:
                        document.getElementById("skills").value.trim(),

                    state:
                        document.getElementById("state").value.trim(),

                    city:
                        document.getElementById("city").value.trim(),

                    contribution:
                        document.getElementById("contribution").value.trim(),

                    show_age:
                        document.getElementById("showAge").checked,

                    avatar_style: avatarStyle,

                    updated_at: new Date().toISOString()
                };

                try {

                    if (saveButton) {
                        saveButton.disabled = true;
                        saveButton.textContent = "Saving...";
                    }

                    showMessage("");

                    const {
                        data,
                        error
                    } = await supabaseClient
                        .from("member_profiles")
                        .upsert(profileData, {
                            onConflict: "user_id"
                        })
                        .select()
                        .single();

                    if (error) throw error;

                    existingProfile = data;

                    showMessage(
                        "Your profile has been saved successfully.",
                        "success"
                    );

                    if (pageTitle) {
                        pageTitle.textContent = "Update Your Profile";
                    }

                    if (saveButton) {
                        saveButton.textContent = "Saved";
                    }

                    // -------------------------------------------------
                    // PENDING MEMBERS RETURN TO STATUS PAGE
                    // -------------------------------------------------

                    if (
                        membership.membership_status === "pending"
                    ) {

                        setTimeout(function () {

                            window.location.replace(
                                "join-wing.html"
                            );

                        }, 1200);

                        return;
                    }

                    // -------------------------------------------------
                    // APPROVED MEMBERS ENTER THEIR DASHBOARD
                    // -------------------------------------------------

                    setTimeout(function () {

                        window.location.replace(
                            "dashboard.html"
                        );

                    }, 1200);

                } catch (error) {

                    console.error(
                        "Profile save error:",
                        error
                    );

                    showMessage(
                        error.message ||
                        "Unable to save your profile."
                    );

                    if (saveButton) {

                        saveButton.disabled = false;

                        saveButton.textContent =
                            existingProfile
                                ? "Save Changes"
                                : "Save Profile";
                    }
                }
            }
        );
    }

    await initializeProfile();

});
