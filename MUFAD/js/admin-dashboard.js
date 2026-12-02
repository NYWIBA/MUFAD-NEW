
"use strict";

/* =====================================================
   MUFAD — PREMIUM ADMINISTRATION CENTRE
   Existing Supabase backend and security functions retained.
===================================================== */

document.addEventListener("DOMContentLoaded", async function () {

    const db = window.supabaseClient;

    const el = {
        dashboardMessage: document.getElementById("dashboardMessage"),
        systemStatus: document.getElementById("systemStatus"),
        adminName: document.getElementById("adminName"),
        adminRole: document.getElementById("adminRole"),
        logout: document.getElementById("adminLogoutButton"),

        refreshOverview: document.getElementById("refreshDashboardButton"),

        totalMembers: document.getElementById("totalMembers"),
        pendingRequests: document.getElementById("pendingRequests"),
        totalAnnouncements: document.getElementById("totalAnnouncements"),
        totalEvents: document.getElementById("totalEvents"),
        totalAudio: document.getElementById("totalAudio"),

        membershipCount: document.getElementById("pendingMembershipCount"),
        membershipMessage: document.getElementById("membershipRequestsMessage"),
        membershipList: document.getElementById("membershipRequestsList"),
        refreshMembership: document.getElementById("refreshMembershipRequestsButton"),

        wingCount: document.getElementById("pendingWingRegistrationCount"),
        wingMessage: document.getElementById("wingRegistrationMessage"),
        wingList: document.getElementById("wingRegistrationList"),
        refreshWings: document.getElementById("refreshWingRegistrationsButton"),
        coordinatorWing: document.getElementById("coordinatorWingSelect"),
        coordinatorCandidate: document.getElementById("coordinatorCandidateSelect"),
        appointCoordinator: document.getElementById("appointWingCoordinatorButton"),
        coordinatorMessage: document.getElementById("coordinatorManagementMessage"),
        coordinatorList: document.getElementById("wingCoordinatorList")
    };

    function setText(element, value) {
        if (element) element.textContent = String(value);
    }

    function backendError(error) {
        if (!error) return "Unknown backend error.";

        return (
            error.message ||
            error.error_description ||
            "The server did not provide an error message."
        ) + (error.code ? " (Code: " + error.code + ")" : "");
    }

    function showAccessError(message) {
        document.body.replaceChildren();

        const main = document.createElement("main");
        main.style.cssText =
            "min-height:100vh;display:grid;place-items:center;padding:25px;background:#F7F5ED;font-family:Arial,sans-serif;";

        const panel = document.createElement("section");
        panel.style.cssText =
            "width:100%;max-width:430px;padding:30px;border-radius:18px;background:white;text-align:center;box-shadow:0 10px 35px rgba(0,0,0,.07);";

        const heading = document.createElement("h2");
        heading.textContent = "MUFAD Security Check";
        heading.style.color = "#075C35";

        const description = document.createElement("p");
        description.textContent = message;
        description.style.cssText =
            "color:#65736B;line-height:1.8;font-size:14px;";

        const link = document.createElement("a");
        link.href = "index.html";
        link.textContent = "Return to MUFAD";
        link.style.cssText =
            "display:inline-block;margin-top:15px;padding:12px 20px;border-radius:10px;background:#075C35;color:white;text-decoration:none;";

        panel.append(heading, description, link);
        main.appendChild(panel);
        document.body.appendChild(main);
    }

    if (!db) {
        showAccessError(
            "The secure Supabase connection could not be initialised. Please refresh the page."
        );
        return;
    }

    /* ================================================
       1. AUTHENTICATION
    ================================================ */

    let authResult;

    try {
        authResult = await db.auth.getUser();
    } catch (error) {
        console.error("Authentication verification error:", error);
        window.location.replace("index.html");
        return;
    }

    const user = authResult?.data?.user;

    if (!user || authResult.error) {
        window.location.replace("index.html");
        return;
    }

    /* ================================================
       2. ADMINISTRATOR VERIFICATION
       Only platform admins and application owners pass.
    ================================================ */

    let verifiedRole = null;

    const { data: adminRecord, error: adminError } = await db
        .from("admin_users")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();

    if (adminError) {
        console.error("Administrator verification error:", adminError);

        showAccessError(
            "We could not verify administrator permissions. Access has been restricted."
        );
        return;
    }

    if (adminRecord && adminRecord.role === "admin") {
        verifiedRole = "Platform Administrator";
    }

    if (!verifiedRole) {

        const { data: ownerRecord, error: ownerError } = await db
            .from("application_owners")
            .select("user_id")
            .eq("user_id", user.id)
            .maybeSingle();

        if (ownerError) {
            console.error("Platform owner verification error:", ownerError);

            showAccessError(
                "We could not verify platform ownership. Access has been restricted."
            );
            return;
        }

        if (ownerRecord) {
            verifiedRole = "Platform Owner";
        }
    }

    if (!verifiedRole) {
        showAccessError(
            "This account does not have permission to access the MUFAD Administration Centre."
        );
        return;
    }

    const metadata = user.user_metadata || {};

    setText(
        el.adminName,
        metadata.full_name ||
        metadata.name ||
        metadata.display_name ||
        "Administrator"
    );

    setText(el.adminRole, verifiedRole);

    setText(
        el.systemStatus,
        "Secure Supabase session established. Administrator access verified."
    );

    /* ================================================
       3. DISPLAY HELPERS
    ================================================ */

    function formatDate(value) {
        if (!value) return "Not available";

        const date = new Date(value);

        return Number.isNaN(date.getTime())
            ? "Not available"
            : date.toLocaleString();
    }

    function createDetail(label, value) {
        const wrapper = document.createElement("div");
        wrapper.className = "request-detail";

        const strong = document.createElement("strong");
        strong.textContent = label + ": ";

        const text = document.createElement("span");

        text.textContent =
            value === null ||
            value === undefined ||
            value === ""
                ? "Not provided"
                : String(value);

        wrapper.append(strong, text);

        return wrapper;
    }

    function createEmptyState(message) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = message;

        return empty;
    }

    function createActionButton(label, className) {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "membership-button " + className;
        button.textContent = label;

        return button;
    }

    function setLoading(button, loading, originalText) {
        if (!button) return;

        button.disabled = loading;
        button.textContent = loading
            ? "Refreshing..."
            : originalText;
    }

    /* ================================================
       4. MEMBERSHIP REQUEST DISPLAY
    ================================================ */

    function displayMembershipRequests(requests) {

        if (!el.membershipList) return;

        el.membershipList.replaceChildren();

        if (!requests.length) {
            el.membershipList.appendChild(
                createEmptyState(
                    "There are currently no pending membership applications."
                )
            );
            return;
        }

        requests.forEach(function (request) {

            const card = document.createElement("article");
            card.className = "request-card";

            const heading = document.createElement("h3");
            heading.textContent = request.full_name || "Applicant";

            const details = document.createElement("div");
            details.className = "request-details";

            details.append(
                createDetail("Membership/Wing", request.wing_name),
                createDetail("Phone", request.phone),
                createDetail("Branch", request.branch_name),
                createDetail("Group", request.group_name),
                createDetail(
                    "Application Date",
                    formatDate(request.requested_at)
                )
            );

            const actions = document.createElement("div");
            actions.className = "request-actions";

            const approve = createActionButton(
                "Approve",
                "approve-button"
            );

            const reject = createActionButton(
                "Reject",
                "reject-button"
            );

            async function reviewMembership(decision) {

                const action = decision === "approved"
                    ? "approve"
                    : "reject";

                const confirmed = window.confirm(
                    "Are you sure you want to " +
                    action +
                    " the application from " +
                    (request.full_name || "this applicant") +
                    "?"
                );

                if (!confirmed) return;

                approve.disabled = true;
                reject.disabled = true;

                approve.textContent = "Processing...";
                reject.textContent = "Please wait...";

                setText(
                    el.membershipMessage,
                    "Processing the membership decision..."
                );

                try {

                    const { error } = await db.rpc(
                        "review_wing_membership",
                        {
                            p_membership_id: request.membership_id,
                            p_decision: decision
                        }
                    );

                    if (error) throw error;

                    setText(
                        el.membershipMessage,
                        "The application decision was submitted successfully."
                    );

                    await Promise.all([
                        loadMembershipRequests(),
                        loadOverview()
                    ]);

                } catch (error) {

                    console.error(
                        "Membership review error:",
                        error
                    );

                    setText(
                        el.membershipMessage,
                        "The decision could not be completed: " +
                        backendError(error)
                    );

                    window.alert(
                        "Unable to " +
                        action +
                        " this application.\n\n" +
                        backendError(error)
                    );

                    approve.disabled = false;
                    reject.disabled = false;

                    approve.textContent = "Approve";
                    reject.textContent = "Reject";
                }
            }

            approve.addEventListener("click", function () {
                reviewMembership("approved");
            });

            reject.addEventListener("click", function () {
                reviewMembership("rejected");
            });

            actions.append(approve, reject);

            card.append(
                heading,
                details,
                actions
            );

            el.membershipList.appendChild(card);
        });
    }

    /* ================================================
       5. LOAD MEMBERSHIP REQUESTS
    ================================================ */

    async function loadMembershipRequests() {

        setText(
            el.membershipMessage,
            "Loading pending membership applications..."
        );

        if (el.membershipList) {
            el.membershipList.replaceChildren(
                createEmptyState(
                    "Loading membership applications..."
                )
            );
        }

        try {

            const { data, error } = await db.rpc(
                "get_pending_membership_requests"
            );

            if (error) throw error;

            const requests = Array.isArray(data) ? data : [];

            setText(el.membershipCount, requests.length);
            setText(el.pendingRequests, requests.length);

            setText(
                el.membershipMessage,
                requests.length +
                " pending application(s) found."
            );

            displayMembershipRequests(requests);

            return true;

        } catch (error) {

            console.error(
                "Membership requests loading error:",
                error
            );

            setText(el.membershipCount, "Unavailable");
            setText(el.pendingRequests, "Unavailable");

            setText(
                el.membershipMessage,
                "Membership applications could not be loaded: " +
                backendError(error)
            );

            if (el.membershipList) {
                el.membershipList.replaceChildren(
                    createEmptyState(
                        "Unable to retrieve membership applications."
                    )
                );
            }

            return false;
        }
    }

    /* ================================================
       6. YOUTH WING REGISTRATION DISPLAY
    ================================================ */

    function displayWingRegistrationRequests(requests) {

        if (!el.wingList) return;

        el.wingList.replaceChildren();

        if (!requests.length) {
            el.wingList.appendChild(
                createEmptyState(
                    "There are currently no pending Youth Wing registration applications."
                )
            );
            return;
        }

        requests.forEach(function (request) {

            const card = document.createElement("article");
            card.className = "request-card";

            const heading = document.createElement("h3");
            heading.textContent =
                request.wing_name || "Youth Wing application";

            const details = document.createElement("div");
            details.className = "request-details";

            details.append(
                createDetail("Country", request.country),
                createDetail("State", request.state),
                createDetail("City", request.city),
                createDetail("Branch", request.branch_name),
                createDetail("Applicant account ID", request.applicant_id),
                createDetail(
                    "Submission Date",
                    formatDate(request.submitted_at)
                )
            );

            const actions = document.createElement("div");
            actions.className = "request-actions";

            const approve = createActionButton(
                "Approve Wing",
                "approve-button"
            );

            const reject = createActionButton(
                "Reject Application",
                "reject-button"
            );

            async function reviewWingRegistration(decision) {

                const action = decision === "approved"
                    ? "approve"
                    : "reject";

                const confirmed = window.confirm(
                    "Are you sure you want to " +
                    action +
                    " the Youth Wing registration for " +
                    (request.wing_name || "this application") +
                    "?"
                );

                if (!confirmed) return;

                approve.disabled = true;
                reject.disabled = true;

                approve.textContent = "Processing...";
                reject.textContent = "Please wait...";

                setText(
                    el.wingMessage,
                    "Submitting the Youth Wing registration decision..."
                );

                try {

                    const { data, error } = await db.rpc(
                        "review_youth_wing_registration",
                        {
                            p_wing_id: request.wing_id,
                            p_decision: decision
                        }
                    );

                    if (error) throw error;

                    if (data !== true) {
                        throw new Error(
                            "The approval function returned an unexpected result. No success confirmation was received."
                        );
                    }

                    setText(
                        el.wingMessage,
                        "The registration decision was submitted successfully."
                    );

                    await Promise.all([
                        loadWingRegistrationRequests(),
                        loadOverview()
                    ]);

                } catch (error) {

                    console.error(
                        "Youth Wing registration review error:",
                        error
                    );

                    const message = backendError(error);

                    setText(
                        el.wingMessage,
                        "Registration decision failed: " + message
                    );

                    window.alert(
                        "Unable to " +
                        action +
                        " this Youth Wing registration.\n\n" +
                        message
                    );

                    approve.disabled = false;
                    reject.disabled = false;

                    approve.textContent = "Approve Wing";
                    reject.textContent = "Reject Application";
                }
            }

            approve.addEventListener("click", function () {
                reviewWingRegistration("approved");
            });

            reject.addEventListener("click", function () {
                reviewWingRegistration("rejected");
            });

            actions.append(approve, reject);

            card.append(
                heading,
                details,
                actions
            );

            el.wingList.appendChild(card);
        });
    }

    /* ================================================
       7. LOAD YOUTH WING REGISTRATION REQUESTS
    ================================================ */

    async function loadWingRegistrationRequests() {

        setText(
            el.wingMessage,
            "Loading pending Youth Wing registration applications..."
        );

        if (el.wingList) {
            el.wingList.replaceChildren(
                createEmptyState(
                    "Loading Youth Wing registrations..."
                )
            );
        }

        try {

            const { data, error } = await db.rpc(
                "get_pending_youth_wing_registrations"
            );

            if (error) throw error;

            const requests = Array.isArray(data) ? data : [];

            setText(el.wingCount, requests.length);

            setText(
                el.wingMessage,
                requests.length +
                " pending Youth Wing registration(s) found."
            );

            displayWingRegistrationRequests(requests);

            return true;

        } catch (error) {

            console.error(
                "Youth Wing registrations loading error:",
                error
            );

            setText(el.wingCount, "Unavailable");

            setText(
                el.wingMessage,
                "Youth Wing registrations could not be loaded: " +
                backendError(error)
            );

            if (el.wingList) {
                el.wingList.replaceChildren(
                    createEmptyState(
                        "Unable to retrieve pending Youth Wing registrations."
                    )
                );
            }

            return false;
        }
    }


    /* ================================================
       8. YOUTH WING COORDINATOR APPOINTMENTS
       All writes use the platform-admin-only database RPC.
    ================================================ */
    function setCoordinatorMessage(message, type) {
        if (!el.coordinatorMessage) return;
        el.coordinatorMessage.textContent = message;
        el.coordinatorMessage.style.color = type === "error" ? "#B52D36" : (type === "success" ? "#075C35" : "");
    }

    function coordinatorEmpty(message) {
        if (el.coordinatorList) el.coordinatorList.replaceChildren(createEmptyState(message));
    }

    async function loadCoordinatorCandidates(wingId) {
        el.coordinatorCandidate.replaceChildren(new Option("Loading eligible members…", ""));
        el.coordinatorCandidate.disabled = true;
        el.appointCoordinator.disabled = true;
        if (!wingId) {
            el.coordinatorCandidate.replaceChildren(new Option("Choose a Youth Wing first", ""));
            return;
        }
        const { data, error } = await db.rpc("mufad_admin_list_wing_coordinator_candidates", { p_wing_id: wingId });
        if (error) throw error;
        el.coordinatorCandidate.replaceChildren(new Option(
            data && data.length ? "Select an eligible approved member" : "No eligible members available", ""
        ));
        (data || []).forEach(person => {
            el.coordinatorCandidate.appendChild(new Option(
                `${person.full_name || "MUFAD Member"} · ${person.email || "Email unavailable"}`,
                person.user_id
            ));
        });
        el.coordinatorCandidate.disabled = !(data && data.length);
        el.appointCoordinator.disabled = true;
    }

    async function loadWingCoordinators(wingId) {
        coordinatorEmpty("Loading current Youth Wing coordinator appointments…");
        const { data, error } = await db.rpc("mufad_admin_list_wing_coordinators", { p_wing_id: wingId || null });
        if (error) throw error;
        el.coordinatorList.replaceChildren();
        if (!data || !data.length) {
            coordinatorEmpty("There are no coordinator appointments for this Youth Wing yet.");
            return;
        }
        data.forEach(person => {
            const row = document.createElement("article");
            row.className = "coordinator-row";
            const identity = document.createElement("div");
            const name = document.createElement("strong");
            name.textContent = person.full_name || "MUFAD Member";
            const detail = document.createElement("span");
            detail.textContent = `${person.email || "Email unavailable"} · ${person.wing_name || "Youth Wing"}${person.branch_name ? " · " + person.branch_name : ""}`;
            identity.append(name, detail);
            const revoke = createActionButton("Revoke appointment", "reject-button");
            revoke.classList.add("coordinator-revoke");
            revoke.addEventListener("click", async function () {
                if (!window.confirm(`Revoke the Youth Wing coordinator appointment for ${person.full_name || "this member"}?`)) return;
                revoke.disabled = true;
                revoke.textContent = "Revoking…";
                try {
                    const { data: result, error: actionError } = await db.rpc("mufad_admin_manage_wing_coordinator", {
                        p_wing_id: person.wing_id, p_user_id: person.user_id, p_action: "revoke"
                    });
                    if (actionError) throw actionError;
                    if (result !== true) throw new Error("The database did not confirm the revocation.");
                    setCoordinatorMessage("Coordinator appointment revoked successfully.", "success");
                    await Promise.all([loadWingCoordinators(el.coordinatorWing.value), loadCoordinatorCandidates(el.coordinatorWing.value)]);
                } catch (error) {
                    setCoordinatorMessage("Unable to revoke appointment: " + backendError(error), "error");
                    revoke.disabled = false;
                    revoke.textContent = "Revoke appointment";
                }
            });
            row.append(identity, revoke);
            el.coordinatorList.appendChild(row);
        });
    }

    async function loadCoordinatorManagement() {
        if (!el.coordinatorWing) return;
        setCoordinatorMessage("Loading approved Youth Wings and coordinator appointments…");
        const { data, error } = await db.rpc("mufad_admin_list_approved_youth_wings");
        if (error) throw error;
        el.coordinatorWing.replaceChildren();
        if (!data || !data.length) {
            el.coordinatorWing.appendChild(new Option("No approved Youth Wings available", ""));
            el.coordinatorCandidate.replaceChildren(new Option("No Youth Wing selected", ""));
            el.coordinatorCandidate.disabled = true;
            el.appointCoordinator.disabled = true;
            coordinatorEmpty("Approved Youth Wings will appear here when available.");
            setCoordinatorMessage("No approved Youth Wings are currently available.");
            return;
        }
        data.forEach(wing => {
            const location = [wing.city, wing.state, wing.country].filter(Boolean).join(", ");
            el.coordinatorWing.appendChild(new Option(
                `${wing.wing_name}${wing.branch_name ? " · " + wing.branch_name : ""}${location ? " — " + location : ""}`,
                wing.wing_id
            ));
        });
        await Promise.all([loadCoordinatorCandidates(el.coordinatorWing.value), loadWingCoordinators(el.coordinatorWing.value)]);
        setCoordinatorMessage("Coordinator appointments are ready. Only approved members of the selected approved Youth Wing can be appointed.");
    }

    async function appointSelectedCoordinator() {
        const wingId = el.coordinatorWing.value;
        const userId = el.coordinatorCandidate.value;
        if (!wingId || !userId) {
            setCoordinatorMessage("Select an approved Youth Wing and an eligible member first.", "error");
            return;
        }
        const personName = el.coordinatorCandidate.selectedOptions[0]?.textContent || "this member";
        if (!window.confirm(`Appoint ${personName} as a coordinator for the selected Youth Wing?`)) return;
        el.appointCoordinator.disabled = true;
        el.appointCoordinator.textContent = "Appointing…";
        try {
            const { data, error } = await db.rpc("mufad_admin_manage_wing_coordinator", {
                p_wing_id: wingId, p_user_id: userId, p_action: "appoint"
            });
            if (error) throw error;
            if (data !== true) throw new Error("The database did not confirm the appointment.");
            setCoordinatorMessage("Youth Wing coordinator appointed successfully.", "success");
            await Promise.all([loadCoordinatorCandidates(wingId), loadWingCoordinators(wingId)]);
        } catch (error) {
            setCoordinatorMessage("Unable to appoint coordinator: " + backendError(error), "error");
        } finally {
            el.appointCoordinator.textContent = "Appoint Coordinator";
            el.appointCoordinator.disabled = !el.coordinatorCandidate.value;
        }
    }

    /* ================================================
       9. PLATFORM OVERVIEW
    ================================================ */

    async function loadOverview() {

        setText(
            el.dashboardMessage,
            "Loading platform overview..."
        );

        [
            el.totalMembers,
            el.pendingRequests,
            el.totalAnnouncements,
            el.totalEvents,
            el.totalAudio
        ].forEach(function (node) {
            setText(node, "...");
        });

        const tasks = await Promise.allSettled([

            db.rpc("get_member_directory"),

            db.rpc("get_pending_membership_requests"),

            db.from("announcements")
                .select("id", {
                    count: "exact",
                    head: true
                }),

            db.from("events")
                .select("id", {
                    count: "exact",
                    head: true
                }),

            db.from("audio_library")
                .select("id", {
                    count: "exact",
                    head: true
                })

        ]);

        const labels = [
            "Member directory",
            "Membership requests",
            "Announcements",
            "Events",
            "Audio resources"
        ];

        const nodes = [
            el.totalMembers,
            el.pendingRequests,
            el.totalAnnouncements,
            el.totalEvents,
            el.totalAudio
        ];

        const failed = [];

        tasks.forEach(function (result, index) {

            if (
                result.status !== "fulfilled" ||
                result.value.error
            ) {

                const error = result.status === "fulfilled"
                    ? result.value.error
                    : result.reason;

                console.error(
                    labels[index] + " loading error:",
                    error
                );

                setText(nodes[index], "Unavailable");
                failed.push(labels[index]);

                return;
            }

            const response = result.value;

            const value = index < 2
                ? (
                    Array.isArray(response.data)
                        ? response.data.length
                        : 0
                )
                : (response.count ?? 0);

            setText(nodes[index], value);
        });

        if (failed.length) {

            setText(
                el.dashboardMessage,
                "Some overview figures could not be loaded: " +
                failed.join(", ") +
                ". Check the existing backend permissions."
            );

        } else {

            setText(
                el.dashboardMessage,
                "Platform overview successfully refreshed."
            );
        }
    }

    if (el.coordinatorWing) {
        el.coordinatorWing.addEventListener("change", async function () {
            try {
                await Promise.all([loadCoordinatorCandidates(el.coordinatorWing.value), loadWingCoordinators(el.coordinatorWing.value)]);
                setCoordinatorMessage("Coordinator list refreshed for the selected Youth Wing.");
            } catch (error) {
                setCoordinatorMessage("Unable to load coordinator records: " + backendError(error), "error");
            }
        });
    }
    if (el.coordinatorCandidate) {
        el.coordinatorCandidate.addEventListener("change", function () {
            el.appointCoordinator.disabled = !el.coordinatorCandidate.value;
        });
    }
    if (el.appointCoordinator) el.appointCoordinator.addEventListener("click", appointSelectedCoordinator);

    /* ================================================
       9. REFRESH CONTROLS
    ================================================ */

    if (el.refreshOverview) {

        el.refreshOverview.addEventListener(
            "click",
            async function () {

                setLoading(
                    el.refreshOverview,
                    true,
                    "Refresh Overview"
                );

                await loadOverview();

                setLoading(
                    el.refreshOverview,
                    false,
                    "Refresh Overview"
                );
            }
        );
    }

    if (el.refreshMembership) {

        el.refreshMembership.addEventListener(
            "click",
            async function () {

                setLoading(
                    el.refreshMembership,
                    true,
                    "Refresh Requests"
                );

                await loadMembershipRequests();

                setLoading(
                    el.refreshMembership,
                    false,
                    "Refresh Requests"
                );
            }
        );
    }

    if (el.refreshWings) {

        el.refreshWings.addEventListener(
            "click",
            async function () {

                setLoading(
                    el.refreshWings,
                    true,
                    "Refresh Wing Registrations"
                );

                await loadWingRegistrationRequests();

                setLoading(
                    el.refreshWings,
                    false,
                    "Refresh Wing Registrations"
                );
            }
        );
    }

    /* ================================================
       10. SECURE LOGOUT
    ================================================ */

    if (el.logout) {

        el.logout.addEventListener(
            "click",
            async function () {

                el.logout.disabled = true;
                el.logout.textContent = "Signing out...";

                try {

                    const { error } = await db.auth.signOut();

                    if (error) throw error;

                    window.location.replace("index.html");

                } catch (error) {

                    console.error("Logout error:", error);

                    el.logout.disabled = false;
                    el.logout.textContent = "Log Out";

                    window.alert(
                        "Unable to sign out. Please try again.\n\n" +
                        backendError(error)
                    );
                }
            }
        );
    }

    /* ================================================
       11. INITIAL DATA LOAD
    ================================================ */

    setText(
        el.dashboardMessage,
        "Administrator access verified. Loading platform records..."
    );

    const initialLoads = await Promise.allSettled([
        loadOverview(),
        loadMembershipRequests(),
        loadWingRegistrationRequests(),
        loadCoordinatorManagement()
    ]);
    if (initialLoads[3].status === "rejected") {
        console.error("Coordinator management loading error:", initialLoads[3].reason);
        setCoordinatorMessage("Coordinator management could not be loaded: " + backendError(initialLoads[3].reason), "error");
        coordinatorEmpty("Coordinator appointments are currently unavailable.");
    }

});
