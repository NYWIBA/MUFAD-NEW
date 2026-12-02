
(() => {
    "use strict";

    const db = window.supabaseClient;

    const $ = id => document.getElementById(id);

    const state = {
        user: null,
        wing: null,
        administratorRole: null,
        members: [],
        loading: false
    };

    function showMessage(message, type = "") {
        const element = $("adminMessage");

        element.textContent = message;
        element.className = "message" + (type ? " " + type : "");
    }

    function setText(id, value) {
        const element = $(id);

        if (element) {
            element.textContent = value ?? "";
        }
    }

    function formatDate(value) {
        if (!value) return "Not available";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "Not available";
        }

        return new Intl.DateTimeFormat("en-NG", {
            day: "numeric",
            month: "short",
            year: "numeric"
        }).format(date);
    }

    function formatLocation(wing) {
        return [
            wing.city,
            wing.state,
            wing.country
        ].filter(Boolean).join(", ") || "Location not provided";
    }

    function updateStatistics() {
        const members = state.members;

        setText("totalMembers", members.length);

        setText(
            "approvedMembers",
            members.filter(m => m.membership_status === "approved").length
        );

        setText(
            "pendingMembers",
            members.filter(m => m.membership_status === "pending").length
        );

        setText(
            "rejectedMembers",
            members.filter(m => m.membership_status === "rejected").length
        );
    }

    function renderWing() {
        const wing = state.wing;

        setText("wingName", wing.wing_name);
        setText("wingLocation", formatLocation(wing));
        setText("wingStatus", wing.registration_status || "Unknown");
        setText("branchName", wing.branch_name || "Not specified");

        setText(
            "adminName",
            state.user.user_metadata?.full_name ||
            state.user.user_metadata?.name ||
            state.user.email?.split("@")[0] ||
            "MUFAD Administrator"
        );

        setText("adminEmail", state.user.email || "Not available");

        setText(
            "adminRole",
            state.administratorRole === "wing_admin"
                ? "Youth Wing Administrator"
                : state.administratorRole || "Administrator"
        );
    }

    function createCell(value, className = "") {
        const cell = document.createElement("td");
        cell.textContent = value || "—";

        if (className) {
            cell.className = className;
        }

        return cell;
    }

    function createStatus(status) {
        const element = document.createElement("span");

        element.className =
            "status-pill " + String(status || "").toLowerCase();

        element.textContent = status || "Unknown";

        return element;
    }

    function createActionButton(label, decision, membershipId) {
        const button = document.createElement("button");

        button.type = "button";
        button.className =
            "action-button " +
            (decision === "approved"
                ? "approve-button"
                : "reject-button");

        button.textContent = label;

        button.addEventListener("click", () => {
            reviewMembership(membershipId, decision, button);
        });

        return button;
    }

    function renderMembers() {
        const body = $("memberTableBody");

        body.replaceChildren();

        const search = $("memberSearch").value
            .trim()
            .toLowerCase();

        const filter = $("memberFilter").value;

        const visibleMembers = state.members.filter(member => {
            const matchesSearch =
                String(member.full_name || "")
                    .toLowerCase()
                    .includes(search);

            const matchesStatus =
                filter === "all" ||
                member.membership_status === filter;

            return matchesSearch && matchesStatus;
        });

        if (visibleMembers.length === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 6;
            cell.className = "empty-state";
            cell.textContent = state.members.length === 0
                ? "No membership records are available for this Youth Wing yet."
                : "No members match your search or selected filter.";

            row.appendChild(cell);
            body.appendChild(row);

            return;
        }

        visibleMembers.forEach(member => {
            const row = document.createElement("tr");

            const nameCell = document.createElement("td");

            const name = document.createElement("div");
            name.className = "member-name";
            name.textContent = member.full_name || "Name not available";

            const userId = document.createElement("div");
            userId.className = "member-meta";
            userId.textContent =
                "Member ID: " + String(member.member_user_id || "").slice(0, 8);

            nameCell.append(name, userId);

            row.appendChild(nameCell);

            row.appendChild(
                createCell(member.branch_name || "Not assigned")
            );

            row.appendChild(
                createCell(member.group_name || "Not assigned")
            );

            const statusCell = document.createElement("td");
            statusCell.appendChild(
                createStatus(member.membership_status)
            );

            row.appendChild(statusCell);

            row.appendChild(
                createCell(formatDate(member.joined_at))
            );

            const actionCell = document.createElement("td");
            const actions = document.createElement("div");

            actions.className = "action-group";

            if (member.membership_status === "pending") {
                actions.append(
                    createActionButton(
                        "Approve",
                        "approved",
                        member.membership_id
                    ),
                    createActionButton(
                        "Reject",
                        "rejected",
                        member.membership_id
                    )
                );
            } else {
                actions.textContent = "—";
            }

            actionCell.appendChild(actions);
            row.appendChild(actionCell);

            body.appendChild(row);
        });
    }

    async function verifyAdministrator(userId) {
        const { data, error } = await db
            .from("wing_admins")
            .select("wing_id, role")
            .eq("user_id", userId);

        if (error) throw error;

        if (!data || data.length === 0) {
            throw new Error(
                "No Youth Wing administrator appointment was found for this account."
            );
        }

        if (data.length > 1) {
            throw new Error(
                "This account has multiple Youth Wing appointments. Please contact the platform administrator."
            );
        }

        const appointment = data[0];

        const { data: permission, error: permissionError } =
            await db.rpc("is_wing_admin", {
                target_wing_id: appointment.wing_id
            });

        if (permissionError) throw permissionError;

        if (permission !== true) {
            throw new Error(
                "Your Youth Wing administrator permission could not be verified."
            );
        }

        return appointment;
    }

    async function loadWing(wingId) {
        const { data, error } = await db
            .from("youth_wings")
            .select(`
                id,
                wing_name,
                country,
                state,
                city,
                branch_name,
                registration_status,
                created_at
            `)
            .eq("id", wingId)
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            throw new Error(
                "Your approved Youth Wing could not be found."
            );
        }

        if (data.registration_status !== "approved") {
            throw new Error(
                "This Youth Wing is not currently approved for management."
            );
        }

        state.wing = data;
    }

    async function loadMembers() {
        const { data, error } = await db.rpc(
            "get_managed_wing_members",
            {
                p_wing_id: state.wing.id
            }
        );

        if (error) throw error;

        state.members = data || [];

        updateStatistics();
        renderMembers();
    }

    async function reviewMembership(membershipId, decision, button) {
        if (!membershipId || state.loading) return;

        const decisionLabel =
            decision === "approved" ? "approve" : "reject";

        const confirmed = window.confirm(
            "Are you sure you want to " +
            decisionLabel +
            " this Youth Wing membership request?"
        );

        if (!confirmed) return;

        button.disabled = true;

        try {
            showMessage(
                "Processing the membership decision..."
            );

            const { data, error } = await db.rpc(
                "review_wing_membership",
                {
                    p_membership_id: membershipId,
                    p_decision: decision
                }
            );

            if (error) throw error;

            if (data !== true) {
                throw new Error(
                    "The membership decision could not be confirmed."
                );
            }

            await loadMembers();

            showMessage(
                "Membership request successfully " +
                (decision === "approved" ? "approved." : "rejected."),
                "success"
            );

        } catch (error) {
            console.error("Membership review error:", error);

            showMessage(
                error.message ||
                "Unable to process this membership request.",
                "error"
            );

            button.disabled = false;
        }
    }

    async function refreshDashboard() {
        if (state.loading) return;

        state.loading = true;

        $("refreshButton").disabled = true;

        try {
            showMessage("Refreshing Youth Wing membership records...");

            await loadMembers();

            showMessage(
                "Your Youth Wing information is up to date.",
                "success"
            );

        } catch (error) {
            console.error("Dashboard refresh error:", error);

            showMessage(
                error.message || "Unable to refresh membership records.",
                "error"
            );

        } finally {
            state.loading = false;
            $("refreshButton").disabled = false;
        }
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
                window.location.replace("index.html");
                return;
            }

            state.user = session.user;

            showMessage(
                "Verifying your Youth Wing administrator appointment..."
            );

            const appointment = await verifyAdministrator(
                state.user.id
            );

            state.administratorRole = appointment.role;

            await loadWing(appointment.wing_id);

            renderWing();

            showMessage(
                "Your Youth Wing administrator access has been verified.",
                "success"
            );

            await loadMembers();

        } catch (error) {
            console.error("Youth Wing Management error:", error);

            showMessage(
                error.message ||
                "Unable to verify Youth Wing administrator access.",
                "error"
            );

            $("memberTableBody").innerHTML = `
                <tr>
                    <td colspan="6">
                        <div class="empty-state">
                            Access could not be verified.
                            Membership records are unavailable.
                        </div>
                    </td>
                </tr>
            `;

            document.querySelectorAll(".stats-grid .stat-number")
                .forEach(element => {
                    element.textContent = "—";
                });

            $("refreshButton").disabled = true;
        }
    }

    $("memberSearch").addEventListener("input", renderMembers);

    $("memberFilter").addEventListener("change", renderMembers);

    $("refreshButton").addEventListener("click", refreshDashboard);

    $("logoutButton").addEventListener("click", async () => {
        const confirmed = window.confirm(
            "Are you sure you want to log out of MUFAD?"
        );

        if (!confirmed) return;

        $("logoutButton").disabled = true;

        const { error } = await db.auth.signOut();

        if (error) {
            $("logoutButton").disabled = false;

            showMessage(
                error.message || "Unable to log out.",
                "error"
            );

            return;
        }

        window.location.replace("index.html");
    });

    initialise();
})();
