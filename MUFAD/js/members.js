
document.addEventListener("DOMContentLoaded", async function () {

    "use strict";

    const membersGrid = document.getElementById("membersGrid");
    const memberCount = document.getElementById("memberCount");
    const membersMessage = document.getElementById("membersMessage");
    const searchInput = document.getElementById("memberSearch");
    const refreshButton = document.getElementById("refreshMembers");

    const backLink = document.querySelector(".back-link");
    const pageParams = new URLSearchParams(window.location.search);

    let allMembers = [];
    let currentUser = null;
    let isAdminView = false;

    // =====================================================
    // NAVIGATION
    // =====================================================

    if (
        pageParams.get("from") === "admin" &&
        backLink
    ) {

        backLink.href = "admin-dashboard.html";
        backLink.textContent = "← Admin Dashboard";

        isAdminView = true;
    }

    // =====================================================
    // MESSAGE DISPLAY
    // =====================================================

    function showMessage(text, success = false) {

        if (!membersMessage) return;

        membersMessage.textContent = text;

        membersMessage.style.color = success
            ? "#168B4B"
            : "#c62828";
    }

    // =====================================================
    // SAFE TEXT HELPERS
    // =====================================================

    function createTextElement(tag, className, text) {

        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        element.textContent = text || "";

        return element;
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

    function displayAvatar(member) {

        const photo = document.createElement("img");

        const style =
            member.avatar_style === "female"
                ? "female"
                : "male";

        photo.src =
            "data:image/svg+xml;charset=utf-8," +
            encodeURIComponent(avatarSVG(style));

        photo.alt =
            style === "female"
                ? "Generated female member avatar"
                : "Generated male member avatar";

        return photo;
    }

    // =====================================================
    // AUTHENTICATION
    // =====================================================

    async function verifyAccess() {

        const {
            data: sessionData,
            error: sessionError
        } = await supabaseClient.auth.getSession();

        if (sessionError) throw sessionError;

        currentUser = sessionData.session?.user;

        if (!currentUser) {

            window.location.replace("login.html");
            return false;
        }

        const {
            data: account,
            error: accountError
        } = await supabaseClient
            .from("account_types")
            .select("account_type")
            .eq("user_id", currentUser.id)
            .maybeSingle();

        if (accountError) throw accountError;

        if (!account) {

            window.location.replace("login.html");
            return false;
        }

        // -------------------------------------------------
        // ADMIN DIRECTORY VIEW
        // -------------------------------------------------

        if (isAdminView) {

            const {
                data: admin,
                error: adminError
            } = await supabaseClient
                .from("admin_users")
                .select("role")
                .eq("user_id", currentUser.id)
                .maybeSingle();

            if (adminError) throw adminError;

            if (admin?.role !== "admin") {

                window.location.replace("dashboard.html");
                return false;
            }

            return true;
        }

        // -------------------------------------------------
        // GENERAL MUSLIM RESTRICTION
        // -------------------------------------------------

        if (account.account_type === "general_muslim") {

            window.location.replace(
                "general-dashboard.html"
            );

            return false;
        }

        if (account.account_type !== "nasfat_member") {

            window.location.replace("login.html");
            return false;
        }

        // -------------------------------------------------
        // VERIFY MEMBERSHIP
        // -------------------------------------------------

        const {
            data: memberships,
            error: membershipError
        } = await supabaseClient
            .from("wing_memberships")
            .select("wing_id, membership_status")
            .eq("user_id", currentUser.id)
            .in(
                "membership_status",
                ["pending", "approved", "suspended"]
            );

        if (membershipError) throw membershipError;

        const records = memberships || [];

        if (records.length !== 1) {

            if (records.length === 0) {

                window.location.replace("join-wing.html");
                return false;
            }

            throw new Error(
                "Your account has multiple active membership records. Please contact the administrator."
            );
        }

        if (records[0].membership_status === "pending") {

            window.location.replace("join-wing.html");
            return false;
        }

        if (records[0].membership_status === "suspended") {

            window.location.replace("join-wing.html");
            return false;
        }

        if (records[0].membership_status !== "approved") {

            window.location.replace("join-wing.html");
            return false;
        }

        const {
            data: wing,
            error: wingError
        } = await supabaseClient
            .from("youth_wings")
            .select("id, registration_status")
            .eq("id", records[0].wing_id)
            .maybeSingle();

        if (wingError) throw wingError;

        if (
            !wing ||
            wing.registration_status !== "approved"
        ) {

            throw new Error(
                "Your Youth Wing is not currently approved."
            );
        }

        return true;
    }

    // =====================================================
    // LOAD MEMBER DIRECTORY
    // =====================================================

    async function loadMembers() {

        if (!membersGrid) return;

        membersGrid.replaceChildren(
            createTextElement(
                "div",
                "members-loading",
                "Loading members..."
            )
        );

        showMessage("");

        const {
            data,
            error
        } = await supabaseClient.rpc(
            "get_member_directory"
        );

        if (error) {

            console.error(
                "Member directory error:",
                error
            );

            membersGrid.replaceChildren();

            showMessage(
                "Unable to load the member directory. Your membership permissions may need to be checked."
            );

            if (memberCount) {
                memberCount.textContent = "Unavailable";
            }

            return;
        }

        allMembers = data || [];

        displayMembers(allMembers);
    }

    // =====================================================
    // MEMBER DETAIL
    // =====================================================

    function addDetail(container, label, value) {

        if (
            value === null ||
            value === undefined ||
            value === ""
        ) {
            return;
        }

        const paragraph = document.createElement("p");

        const strong = document.createElement("strong");

        strong.textContent = label + ": ";

        paragraph.appendChild(strong);

        paragraph.appendChild(
            document.createTextNode(String(value))
        );

        container.appendChild(paragraph);
    }

    // =====================================================
    // DISPLAY MEMBERS
    // =====================================================

    function displayMembers(members) {

        if (!membersGrid) return;

        membersGrid.replaceChildren();

        if (membersMessage) {
            membersMessage.textContent = "";
        }

        if (memberCount) {

            memberCount.textContent =
                members.length +
                (members.length === 1
                    ? " member"
                    : " members");
        }

        if (members.length === 0) {

            const emptyMessage = document.createElement("div");

            emptyMessage.className = "members-empty";

            emptyMessage.textContent =
                searchInput?.value.trim()
                    ? "No members match your search. Try another name, skill or location."
                    : "No approved members are currently available in this community.";

            membersGrid.appendChild(emptyMessage);

            return;
        }

        members.forEach(function (member) {

            const card = document.createElement("article");

            card.className = "member-card";

            const photo = displayAvatar(member);

            const name = createTextElement(
                "h4",
                "",
                member.full_name || "NYW IBA Member"
            );

            const profession = createTextElement(
                "p",
                "member-profession",
                member.profession || "Not specified"
            );

            const location = createTextElement(
                "p",
                "member-location",
                [
                    member.city,
                    member.state
                ].filter(Boolean).join(", ") ||
                "Location not specified"
            );

            const details = document.createElement("div");

            details.className = "member-details";

            addDetail(
                details,
                "Education",
                member.educational_level
            );

            addDetail(
                details,
                "Institution",
                member.institution
            );

            addDetail(
                details,
                "Skills",
                member.skills
            );

            addDetail(
                details,
                "Contribution",
                member.contribution
            );

            addDetail(
                details,
                "Branch",
                member.branch_name
            );

            addDetail(
                details,
                "Group",
                member.group_name
            );

            if (
                member.show_age === true &&
                member.age !== null &&
                member.age !== undefined
            ) {

                addDetail(
                    details,
                    "Age",
                    member.age + " years"
                );
            }

            card.appendChild(photo);
            card.appendChild(name);
            card.appendChild(profession);
            card.appendChild(location);
            card.appendChild(details);

            membersGrid.appendChild(card);
        });
    }

    // =====================================================
    // SEARCH MEMBERS
    // =====================================================

    if (searchInput) {

        searchInput.addEventListener(
            "input",
            function () {

                const searchTerm = searchInput.value
                    .trim()
                    .toLowerCase();

                const filteredMembers = allMembers.filter(
                    function (member) {

                        const searchableText = [
                            member.full_name,
                            member.profession,
                            member.educational_level,
                            member.institution,
                            member.skills,
                            member.state,
                            member.city,
                            member.branch_name,
                            member.group_name
                        ]
                        .filter(Boolean)
                        .join(" ")
                        .toLowerCase();

                        return searchableText.includes(
                            searchTerm
                        );
                    }
                );

                displayMembers(filteredMembers);
            }
        );
    }

    // =====================================================
    // REFRESH DIRECTORY
    // =====================================================

    if (refreshButton) {

        refreshButton.addEventListener(
            "click",
            async function () {

                refreshButton.disabled = true;

                refreshButton.textContent =
                    "Refreshing...";

                try {

                    await loadMembers();

                } catch (error) {

                    console.error(
                        "Member refresh error:",
                        error
                    );

                    showMessage(
                        "Unable to refresh the member directory."
                    );

                } finally {

                    refreshButton.disabled = false;

                    refreshButton.textContent =
                        "↻ Refresh";
                }
            }
        );
    }

    // =====================================================
    // START DIRECTORY
    // =====================================================

    try {

        const allowed = await verifyAccess();

        if (!allowed) return;

        await loadMembers();

    } catch (error) {

        console.error(
            "Member directory initialization error:",
            error
        );

        showMessage(
            error.message ||
            "Unable to open the member directory."
        );

        if (membersGrid) {
            membersGrid.replaceChildren();
        }

        if (memberCount) {
            memberCount.textContent = "Unavailable";
        }
    }

});
