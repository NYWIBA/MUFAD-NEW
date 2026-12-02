
document.addEventListener("DOMContentLoaded", async function () {

    "use strict";

    const logoutButton = document.getElementById("logoutButton");

    const announcementsContainer =
        document.getElementById("memberAnnouncements");

    const eventsContainer =
        document.getElementById("memberEvents");

    const year = document.getElementById("year");

    if (year) {
        year.textContent = new Date().getFullYear();
    }

    // =====================================================
    // SAFE DISPLAY HELPERS
    // =====================================================

    function setText(id, value) {

        const element = document.getElementById(id);

        if (element) {
            element.textContent = value || "Not provided";
        }
    }

    function formatDate(dateValue) {

        if (!dateValue) {
            return "Not available";
        }

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return "Not available";
        }

        return date.toLocaleString("en-NG", {
            dateStyle: "long",
            timeStyle: "short"
        });
    }

    function formatDateOnly(dateValue) {

        if (!dateValue) {
            return "Not provided";
        }

        const date = new Date(dateValue + "T00:00:00");

        if (Number.isNaN(date.getTime())) {
            return "Not provided";
        }

        return date.toLocaleDateString("en-NG", {
            dateStyle: "long"
        });
    }

    function createTextElement(tag, className, content) {

        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        element.textContent = content || "";

        return element;
    }

    // =====================================================
    // DISPLAY ACTUAL YOUTH WING AND COMMUNITY
    // =====================================================

    function displayCommunity(wing, membership) {

        const brandTitle =
            document.querySelector(".dashboard-brand h2");

        const brandDescription =
            document.querySelector(".dashboard-brand p");

        const welcomeDescription =
            document.querySelector(".welcome-section > div > p:last-child");

        const statsCards =
            document.querySelectorAll(".dashboard-stats .dashboard-card");

        const wingName =
            wing.wing_name || "Youth Wing";

        const communityName = membership.branch_name
            ? "Branch: " + membership.branch_name
            : "Group: " + membership.group_name;

        if (brandTitle) {
            brandTitle.textContent = wingName;
        }

        if (brandDescription) {
            brandDescription.textContent = communityName;
        }

        if (welcomeDescription) {
            welcomeDescription.textContent =
                "Welcome to the " +
                wingName +
                " " +
                communityName +
                " community.";
        }

        if (statsCards.length >= 2) {

            const branchLabel =
                statsCards[1].querySelector("span");

            const branchValue =
                statsCards[1].querySelector("h3");

            if (branchLabel) {
                branchLabel.textContent =
                    membership.branch_name ? "Branch" : "Group";
            }

            if (branchValue) {
                branchValue.textContent =
                    membership.branch_name ||
                    membership.group_name ||
                    "Not assigned";
            }
        }
    }

    // =====================================================
    // GENERATED MEMBER AVATARS
    // =====================================================

    function avatarSVG(style) {

        if (style === "female") {

            return `
                <svg xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 160 160">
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
            <svg xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 160 160">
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

    function displayAvatar(profile) {

        const photo = document.getElementById("memberPhoto");

        if (!photo) return;

        const style =
            profile.avatar_style === "female"
                ? "female"
                : "male";

        const svg = avatarSVG(style);

        photo.src =
            "data:image/svg+xml;charset=utf-8," +
            encodeURIComponent(svg);

        photo.alt =
            style === "female"
                ? "Generated female member avatar"
                : "Generated male member avatar";
    }

    // =====================================================
    // LOAD ANNOUNCEMENTS
    // =====================================================

    async function loadAnnouncements() {

        if (!announcementsContainer) return;

        announcementsContainer.replaceChildren(
            createTextElement(
                "p",
                "",
                "Loading announcements..."
            )
        );

        const { data, error } = await supabaseClient
            .from("announcements")
            .select("id, title, content, created_at")
            .eq("is_published", true)
            .order("created_at", {
                ascending: false
            });

        if (error) {

            console.error(
                "Announcement loading error:",
                error
            );

            announcementsContainer.replaceChildren(
                createTextElement(
                    "p",
                    "",
                    "Unable to load announcements. Please refresh the page."
                )
            );

            return;
        }

        announcementsContainer.replaceChildren();

        if (!data || data.length === 0) {

            announcementsContainer.appendChild(
                createTextElement(
                    "p",
                    "empty-dashboard-card",
                    "There are no published announcements at the moment."
                )
            );

            return;
        }

        data.forEach(function (announcement) {

            const card = document.createElement("article");

            card.className = "member-update-card";

            card.appendChild(
                createTextElement(
                    "h3",
                    "member-update-title",
                    announcement.title
                )
            );

            card.appendChild(
                createTextElement(
                    "p",
                    "member-update-date",
                    "Published: " +
                    formatDate(announcement.created_at)
                )
            );

            card.appendChild(
                createTextElement(
                    "p",
                    "member-update-content",
                    announcement.content
                )
            );

            announcementsContainer.appendChild(card);
        });
    }

    // =====================================================
    // LOAD UPCOMING EVENTS
    // =====================================================

    async function loadEvents() {

        if (!eventsContainer) return;

        eventsContainer.replaceChildren(
            createTextElement(
                "p",
                "",
                "Loading upcoming events..."
            )
        );

        const now = new Date().toISOString();

        const { data, error } = await supabaseClient
            .from("events")
            .select(`
                id,
                title,
                description,
                location,
                starts_at,
                ends_at
            `)
            .eq("is_published", true)
            .gte("starts_at", now)
            .order("starts_at", {
                ascending: true
            });

        if (error) {

            console.error(
                "Event loading error:",
                error
            );

            eventsContainer.replaceChildren(
                createTextElement(
                    "p",
                    "",
                    "Unable to load events. Please refresh the page."
                )
            );

            return;
        }

        eventsContainer.replaceChildren();

        if (!data || data.length === 0) {

            eventsContainer.appendChild(
                createTextElement(
                    "p",
                    "empty-dashboard-card",
                    "There are no upcoming published events at the moment."
                )
            );

            return;
        }

        data.forEach(function (event) {

            const card = document.createElement("article");

            card.className = "member-update-card";

            card.appendChild(
                createTextElement(
                    "h3",
                    "member-update-title",
                    event.title
                )
            );

            card.appendChild(
                createTextElement(
                    "p",
                    "member-update-date",
                    "Starts: " + formatDate(event.starts_at)
                )
            );

            card.appendChild(
                createTextElement(
                    "p",
                    "member-update-location",
                    "Location: " + (event.location || "Not specified")
                )
            );

            if (event.ends_at) {

                card.appendChild(
                    createTextElement(
                        "p",
                        "member-update-date",
                        "Ends: " + formatDate(event.ends_at)
                    )
                );
            }

            card.appendChild(
                createTextElement(
                    "p",
                    "member-update-content",
                    event.description
                )
            );

            eventsContainer.appendChild(card);
        });
    }

    // =====================================================
    // AUTHENTICATION AND ACCOUNT VERIFICATION
    // =====================================================

    async function initializeDashboard() {

        const {
            data: sessionData,
            error: sessionError
        } = await supabaseClient.auth.getSession();

        if (sessionError) throw sessionError;

        const user = sessionData.session?.user;

        if (!user) {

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
            .eq("user_id", user.id)
            .maybeSingle();

        if (accountError) throw accountError;

        if (!account) {

            window.location.replace("login.html");
            return;
        }

        if (account.account_type === "general_muslim") {

            window.location.replace(
                "general-dashboard.html"
            );

            return;
        }

        if (account.account_type !== "nasfat_member") {

            window.location.replace("login.html");
            return;
        }

        // -------------------------------------------------
        // VERIFY MEMBERSHIP STATUS
        // -------------------------------------------------

        const {
            data: memberships,
            error: membershipError
        } = await supabaseClient
            .from("wing_memberships")
            .select(`
                id,
                wing_id,
                membership_status,
                branch_name,
                group_name
            `)
            .eq("user_id", user.id)
            .in(
                "membership_status",
                ["pending", "approved", "suspended"]
            );

        if (membershipError) throw membershipError;

        const records = memberships || [];

        if (records.length > 1) {

            throw new Error(
                "Your account has multiple active membership records. Please contact the administrator."
            );
        }

        if (records.length === 0) {

            window.location.replace("join-wing.html");
            return;
        }

        const membership = records[0];

        if (membership.membership_status === "pending") {

            window.location.replace("join-wing.html");
            return;
        }

        if (membership.membership_status === "suspended") {

            window.location.replace("join-wing.html");
            return;
        }

        if (membership.membership_status !== "approved") {

            window.location.replace("join-wing.html");
            return;
        }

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

        // -------------------------------------------------
        // VERIFY COMMUNITY ASSIGNMENT
        // -------------------------------------------------

        const hasBranch = Boolean(membership.branch_name);
        const hasGroup = Boolean(membership.group_name);

        if (hasBranch === hasGroup) {

            throw new Error(
                "Your membership does not have exactly one valid branch or group assignment. Please contact the administrator."
            );
        }

        // -------------------------------------------------
        // LOAD MEMBER PROFILE
        // -------------------------------------------------

        const {
            data: profile,
            error: profileError
        } = await supabaseClient
            .from("member_profiles")
            .select("*")
            .eq("user_id", user.id)
            .maybeSingle();

        if (profileError) throw profileError;

        if (!profile) {

            window.location.replace("profile-setup.html");
            return;
        }

        if (profile.wing_id !== membership.wing_id) {

            throw new Error(
                "Your member profile does not match your approved Youth Wing membership. Please contact the administrator."
            );
        }

        // -------------------------------------------------
        // DISPLAY VERIFIED MEMBER INFORMATION
        // -------------------------------------------------

        const fullName = profile.full_name || "";

        setText(
            "memberName",
            fullName.split(" ")[0]
        );

        setText(
            "profileFullName",
            fullName
        );

        setText(
            "profilePhone",
            profile.phone
        );

        setText(
            "profileDOB",
            formatDateOnly(profile.date_of_birth)
        );

        setText(
            "profileEducation",
            profile.educational_level
        );

        setText(
            "profileInstitution",
            profile.institution
        );

        setText(
            "profileProfession",
            profile.profession
        );

        setText(
            "profileSkills",
            profile.skills
        );

        const location = [
            profile.city,
            profile.state
        ].filter(Boolean).join(", ");

        setText(
            "profileLocation",
            location
        );

        setText(
            "profileContribution",
            profile.contribution
        );

        setText(
            "accountStatus",
            "Approved Member"
        );

        // -------------------------------------------------
        // DISPLAY ACTUAL YOUTH WING AND COMMUNITY
        // -------------------------------------------------

        displayCommunity(wing, membership);

        // -------------------------------------------------
        // DISPLAY GENERATED AVATAR
        // -------------------------------------------------

        displayAvatar(profile);

        // -------------------------------------------------
        // LOAD PRIVATE MEMBER UPDATES
        // -------------------------------------------------

        await Promise.all([
            loadAnnouncements(),
            loadEvents()
        ]);
    }

    // =====================================================
    // LOG OUT
    // =====================================================

    if (logoutButton) {

        logoutButton.addEventListener(
            "click",
            async function () {

                logoutButton.disabled = true;

                logoutButton.textContent =
                    "Logging out...";

                try {

                    const { error } =
                        await supabaseClient.auth.signOut({
                            scope: "local"
                        });

                    if (error) throw error;

                    window.location.replace("login.html");

                } catch (error) {

                    console.error(
                        "Logout error:",
                        error
                    );

                    alert(
                        "Unable to log out. Please try again."
                    );

                    logoutButton.disabled = false;

                    logoutButton.textContent = "Log Out";
                }
            }
        );
    }

    // =====================================================
    // START DASHBOARD
    // =====================================================

    try {

        await initializeDashboard();

    } catch (error) {

        console.error(
            "Dashboard initialization error:",
            error
        );

        alert(
            error.message ||
            "Something went wrong while loading your dashboard. Please refresh the page."
        );
    }

});
