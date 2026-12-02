
(() => {
    "use strict";

    const db = window.supabaseClient;

    const $ = id => document.getElementById(id);

    const state = {
        user: null,
        accountType: null,
        memberships: [],
        activeMembership: null,
        isAdmin: false,
        isCoordinator: false
    };

    function showMessage(message, type = "") {
        const element = $("dashboardMessage");
        element.textContent = message;
        element.className = "message" + (type ? " " + type : "");
    }

    function showSection(id, visible) {
        $(id).classList.toggle("hidden", !visible);
    }

    function normalise(value) {
        return String(value || "")
            .trim()
            .toLowerCase();
    }

    function displayAccountType(type) {
        const labels = {
            nasfat_member: "NASFAT Member",
            general_muslim: "General Muslim",
            wing_registration: "Legacy Wing Registration"
        };

        $("accountType").textContent =
            labels[type] || "MUFAD User";
    }

    function displayMembershipStatus(status) {
        const element = $("membershipStatus");

        element.textContent = status || "Unknown";
        element.className =
            "status-pill " + normalise(status);
    }

    async function getAccountType(userId) {
        const { data, error } = await db
            .from("account_types")
            .select("account_type")
            .eq("user_id", userId)
            .maybeSingle();

        if (error) throw error;

        return data?.account_type || null;
    }

    async function getMemberships(userId) {
        const { data, error } = await db
            .from("community_unit_memberships")
            .select(`
                id,
                unit_id,
                membership_status,
                joined_at,
                community_units (
                    id,
                    unit_name,
                    unit_type,
                    country,
                    state,
                    city,
                    registration_status
                )
            `)
            .eq("user_id", userId)
            .order("joined_at", { ascending: false });

        if (error) throw error;

        return data || [];
    }

    async function checkPlatformAdmin() {
        const { data, error } = await db.rpc("is_platform_admin");

        if (error) throw error;

        return data === true;
    }

    async function checkCoordinator(unitId) {
        const { data, error } = await db.rpc(
            "is_community_unit_coordinator",
            { p_unit_id: unitId }
        );

        if (error) throw error;

        return data === true;
    }

    function selectActiveMembership() {
        const active = state.memberships.filter(membership => {
            const unit = membership.community_units;

            return (
                membership.membership_status === "approved" &&
                unit &&
                unit.registration_status === "approved"
            );
        });

        if (active.length > 1) {
            throw new Error(
                "Your account has more than one approved community membership. Please contact the platform administrator."
            );
        }

        state.activeMembership = active[0] || null;
    }

    async function loadCoordinatorPermission() {
        if (!state.activeMembership) return false;

        return await checkCoordinator(
            state.activeMembership.unit_id
        );
    }

    function renderCommunity() {
        const membership = state.activeMembership;

        if (!membership) return;

        const unit = membership.community_units;

        $("communityName").textContent =
            unit.unit_name || "Your Community";

        $("communityLocation").textContent = [
            unit.city,
            unit.state,
            unit.country
        ].filter(Boolean).join(", ");

        displayMembershipStatus(membership.membership_status);

        showSection("communitySection", true);
    }

    function renderAccess() {
        const isGeneralMuslim =
            state.accountType === "general_muslim";

        const isNasfatMember =
            state.accountType === "nasfat_member" ||
            state.accountType === "wing_registration";

        const hasApprovedMembership =
            Boolean(state.activeMembership);

        showSection("islamicSection", true);

        // Community information is shown only for an approved membership.
        showSection(
            "communitySection",
            hasApprovedMembership
        );

        // Community member tools require approved membership.
        showSection(
            "memberSection",
            hasApprovedMembership
        );

        // Coordinator tools require verified coordinator permission.
        showSection(
            "coordinatorSection",
            hasApprovedMembership && state.isCoordinator
        );

        // Central administration requires the platform admin check.
        showSection(
            "adminSection",
            state.isAdmin
        );

        // A NASFAT member without approved membership needs to apply.
        showSection(
            "pendingSection",
            isNasfatMember && !hasApprovedMembership && !state.isAdmin
        );

        if (state.isAdmin) {
            showMessage(
                "Central administrator access verified.",
                "success"
            );
            return;
        }

        if (hasApprovedMembership && state.isCoordinator) {
            showMessage(
                "Your approved community membership and coordinator permissions are verified.",
                "success"
            );
            return;
        }

        if (hasApprovedMembership) {
            showMessage(
                "Your approved community membership is verified.",
                "success"
            );
            return;
        }

        if (isGeneralMuslim) {
            showMessage(
                "Your General Muslim account is active. Islamic Centre features are available to you.",
                "success"
            );
            return;
        }

        if (isNasfatMember) {
            const pending = state.memberships.find(
                membership => membership.membership_status === "pending"
            );

            const rejected = state.memberships.find(
                membership => membership.membership_status === "rejected"
            );

            const suspended = state.memberships.find(
                membership => membership.membership_status === "suspended"
            );

            if (pending) {
                showMessage(
                    "Your community membership request is awaiting approval."
                );
            } else if (rejected) {
                showMessage(
                    "Your previous community membership request was rejected. You may contact the community administrator."
                );
            } else if (suspended) {
                showMessage(
                    "Your community membership is suspended. Please contact the community administrator.",
                    "error"
                );
            } else {
                showMessage(
                    "Your account is active. Select a community to request membership."
                );
            }

            return;
        }

        showMessage(
            "Your account type could not be identified. Please contact the platform administrator.",
            "error"
        );
    }

    async function initialise() {
        if (!db) {
            showMessage(
                "Database connection unavailable. Check js/supabase.js.",
                "error"
            );
            return;
        }

        try {
            const { data: sessionData, error: sessionError } =
                await db.auth.getSession();

            if (sessionError) throw sessionError;

            const session = sessionData?.session;

            if (!session?.user) {
                window.location.href = "index.html";
                return;
            }

            state.user = session.user;

            $("userEmail").textContent =
                state.user.email || "";

            $("userName").textContent =
                state.user.user_metadata?.full_name ||
                state.user.user_metadata?.name ||
                state.user.email?.split("@")[0] ||
                "MUFAD User";

            showMessage("Verifying your account and permissions...");

            // Load the user's account type, membership records and
            // central administrator permission.
            const results = await Promise.all([
                getAccountType(state.user.id),
                getMemberships(state.user.id),
                checkPlatformAdmin()
            ]);

            state.accountType = results[0];
            state.memberships = results[1];
            state.isAdmin = results[2];

            if (!state.accountType && !state.isAdmin) {
                throw new Error(
                    "No registered account type was found for this user."
                );
            }

            displayAccountType(state.accountType);

            selectActiveMembership();

            // Coordinator permissions are checked only for the user's
            // approved community membership.
            if (state.activeMembership && !state.isAdmin) {
                state.isCoordinator =
                    await loadCoordinatorPermission();
            }

            renderCommunity();
            renderAccess();

        } catch (error) {
            console.error("MUFAD dashboard error:", error);

            showMessage(
                error.message ||
                "Unable to verify your dashboard permissions.",
                "error"
            );

            // Fail closed: do not display privileged sections when
            // account or permission verification fails.
            showSection("memberSection", false);
            showSection("coordinatorSection", false);
            showSection("adminSection", false);
            showSection("communitySection", false);
        }
    }

    $("membershipButton").addEventListener("click", () => {
        window.location.href = "community-membership.html";
    });

    $("findCommunityButton").addEventListener("click", () => {
        window.location.href = "community-membership.html";
    });

    $("adminMembershipButton").addEventListener("click", () => {
        window.location.href = "community-membership.html";
    });

    $("adminDashboardButton").addEventListener("click", () => {
        window.location.href = "admin-dashboard.html";
    });

    $("logoutButton").addEventListener("click", async () => {
        const confirmed = window.confirm(
            "Are you sure you want to log out?"
        );

        if (!confirmed) return;

        const { error } = await db.auth.signOut();

        if (error) {
            alert(error.message || "Unable to log out.");
            return;
        }

        window.location.href = "index.html";
    });

    initialise();
})();
