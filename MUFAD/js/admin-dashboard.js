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