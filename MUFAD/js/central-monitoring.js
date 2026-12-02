
document.addEventListener("DOMContentLoaded", async function () {
    "use strict";

    const db = window.supabaseClient;

    const elements = {
        accessStatus: document.getElementById("accessStatus"),
        pageMessage: document.getElementById("pageMessage"),
        refreshButton: document.getElementById("refreshButton"),
        logoutButton: document.getElementById("logoutButton"),

        approvedUnitsCount: document.getElementById("approvedUnitsCount"),
        pendingUnitsCount: document.getElementById("pendingUnitsCount"),
        suspendedUnitsCount: document.getElementById("suspendedUnitsCount"),
        approvedMembersCount: document.getElementById("approvedMembersCount"),
        pendingMembersCount: document.getElementById("pendingMembersCount"),
        coordinatorsCount: document.getElementById("coordinatorsCount"),
        pendingActivityReportsCount: document.getElementById("pendingActivityReportsCount"),
        pendingFinancialReportsCount: document.getElementById("pendingFinancialReportsCount"),
        eventsCount: document.getElementById("eventsCount"),

        nasfatAnnouncementsCount: document.getElementById("nasfatAnnouncementsCount"),
        nasfatEventsCount: document.getElementById("nasfatEventsCount"),

        pendingUnitsList: document.getElementById("pendingUnitsList"),
        pendingMembershipsList: document.getElementById("pendingMembershipsList"),
        pendingActivityReportsList: document.getElementById("pendingActivityReportsList"),
        pendingFinancialReportsList: document.getElementById("pendingFinancialReportsList"),
        recentActivityList: document.getElementById("recentActivityList"),

        nasfatAnnouncementsList: document.getElementById("nasfatAnnouncementsList"),
        nasfatEventsList: document.getElementById("nasfatEventsList")
    };

    let currentUser = null;
    let isRefreshing = false;
    let isReviewing = false;

    function setMessage(message) {
        elements.pageMessage.textContent = message;
    }

    function showAccessStatus(message) {
        elements.accessStatus.textContent = message;
    }

    function setCount(element, value) {
        if (!element) return;

        element.textContent =
            value === null || value === undefined
                ? "Unavailable"
                : String(value);
    }

    function showEmpty(container, message) {
        container.replaceChildren();

        const item = document.createElement("div");
        item.className = "empty-state";
        item.textContent = message;

        container.appendChild(item);
    }

    function createDataItem(container, title, details) {
        const item = document.createElement("div");
        item.className = "data-item";

        const heading = document.createElement("strong");
        heading.textContent = title || "Untitled record";

        const description = document.createElement("small");
        description.textContent =
            details || "No additional information.";

        item.appendChild(heading);
        item.appendChild(description);
        container.appendChild(item);

        return item;
    }

    function formatDate(value) {
        if (!value) return "Date unavailable";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "Date unavailable";
        }

        return date.toLocaleString("en-NG", {
            dateStyle: "medium",
            timeStyle: "short"
        });
    }

    function getUnitName(unitId, unitMap) {
        if (!unitId) return "Community not specified";

        const unit = unitMap.get(unitId);

        return unit ? unit.unit_name : "Community record";
    }

    function getErrorMessage(error) {
        if (!error) return "Unknown error";

        return error.message || error.details || String(error);
    }

    function createStatusTag(status) {
        const tag = document.createElement("span");
        const safeStatus = String(status || "unknown").toLowerCase();

        tag.className = "status-tag";

        if (
            safeStatus === "published" ||
            safeStatus === "approved"
        ) {
            tag.classList.add("published");
        }

        if (
            safeStatus === "cancelled" ||
            safeStatus === "archived"
        ) {
            tag.classList.add(safeStatus);
        }

        tag.textContent = safeStatus.replace(/_/g, " ");

        return tag;
    }

    function createSourceTag() {
        const tag = document.createElement("span");

        tag.className = "source-tag";
        tag.textContent = "NASFAT IBA • SYNCHRONIZED";

        return tag;
    }

    function createReviewButton(label, decision, membershipId) {
        const button = document.createElement("button");

        button.type = "button";
        button.textContent = label;
        button.dataset.membershipId = membershipId;
        button.dataset.decision = decision;
        button.className =
            decision === "approved"
                ? "membership-review-button approve-button"
                : "membership-review-button reject-button";

        button.style.cssText = [
            "border:0",
            "border-radius:7px",
            "padding:10px 14px",
            "font-weight:bold",
            "font-size:12px",
            "cursor:pointer",
            "color:white",
            "background:" +
                (decision === "approved" ? "#075c35" : "#b42318")
        ].join(";");

        button.addEventListener("click", function () {
            reviewMembership(
                membershipId,
                decision,
                button
            );
        });

        return button;
    }

    async function verifyAdministrator() {
        if (!db) {
            throw new Error(
                "MUFAD database connection was not found."
            );
        }

        const { data: sessionData, error: sessionError } =
            await db.auth.getSession();

        if (sessionError) throw sessionError;

        const session = sessionData && sessionData.session;

        if (!session || !session.user) {
            window.location.replace("index.html");
            return false;
        }

        currentUser = session.user;

        const { data: adminResult, error: adminError } =
            await db.rpc("is_platform_admin");

        if (adminError) {
            throw new Error(
                "Administrator verification failed: " +
                getErrorMessage(adminError)
            );
        }

        if (adminResult !== true) {
            showAccessStatus("Administrator access denied.");

            setMessage(
                "This page is restricted to authorised MUFAD platform administrators."
            );

            return false;
        }

        showAccessStatus(
            "Central administrator access verified."
        );

        return true;
    }

    async function fetchCount(table, statusColumn, statusValue) {
        let query = db
            .from(table)
            .select("id", { count: "exact", head: true });

        if (statusColumn && statusValue) {
            query = query.eq(statusColumn, statusValue);
        }

        const { count, error } = await query;

        if (error) throw error;

        return count || 0;
    }

    async function fetchRows(
        table,
        columns,
        statusColumn,
        statusValue,
        limit,
        orderColumn
    ) {
        const sortColumn = orderColumn || "created_at";

        let query = db
            .from(table)
            .select(columns)
            .order(sortColumn, { ascending: false })
            .limit(limit || 6);

        if (statusColumn && statusValue) {
            query = query.eq(statusColumn, statusValue);
        }

        const { data, error } = await query;

        if (error) throw error;

        return data || [];
    }

    async function loadUnitMap() {
        const { data, error } = await db
            .from("community_units")
            .select(
                "id, unit_name, unit_type, country, state, city"
            );

        if (error) throw error;

        const map = new Map();

        (data || []).forEach(function (unit) {
            map.set(unit.id, unit);
        });

        return map;
    }

    async function loadOverview() {
        const tasks = [
            {
                element: elements.approvedUnitsCount,
                table: "community_units",
                column: "registration_status",
                value: "approved"
            },
            {
                element: elements.pendingUnitsCount,
                table: "community_units",
                column: "registration_status",
                value: "pending"
            },
            {
                element: elements.suspendedUnitsCount,
                table: "community_units",
                column: "registration_status",
                value: "suspended"
            },
            {
                element: elements.approvedMembersCount,
                table: "community_unit_memberships",
                column: "membership_status",
                value: "approved"
            },
            {
                element: elements.pendingMembersCount,
                table: "community_unit_memberships",
                column: "membership_status",
                value: "pending"
            },
            {
                element: elements.coordinatorsCount,
                table: "community_unit_coordinators"
            },
            {
                element: elements.pendingActivityReportsCount,
                table: "community_unit_activity_reports",
                column: "report_status",
                value: "pending"
            },
            {
                element: elements.pendingFinancialReportsCount,
                table: "community_unit_financial_reports",
                column: "report_status",
                value: "pending"
            },
            {
                element: elements.eventsCount,
                table: "community_unit_events"
            }
        ];

        const results = await Promise.all(
            tasks.map(async function (task) {
                try {
                    const count = await fetchCount(
                        task.table,
                        task.column,
                        task.value
                    );

                    setCount(task.element, count);

                    return null;
                } catch (error) {
                    setCount(task.element, null);

                    console.error(
                        "MUFAD count error:",
                        task.table,
                        error
                    );

                    return (
                        task.table + ": " +
                        getErrorMessage(error)
                    );
                }
            })
        );

        return results.filter(Boolean);
    }

    async function loadNasfatAnnouncements() {
        const container = elements.nasfatAnnouncementsList;

        const { data, error } = await db.rpc(
            "get_nasfat_iba_synced_announcements"
        );

        if (error) {
            setCount(elements.nasfatAnnouncementsCount, null);
            showEmpty(
                container,
                "Unable to load NASFAT IBA announcements."
            );
            throw new Error(
                "NASFAT IBA announcements: " +
                getErrorMessage(error)
            );
        }

        const rows = data || [];

        setCount(elements.nasfatAnnouncementsCount, rows.length);

        if (!rows.length) {
            showEmpty(
                container,
                "No NASFAT IBA announcements have been synchronized yet."
            );
            return;
        }

        container.replaceChildren();

        rows.forEach(function (row) {
            const card = document.createElement("div");
            card.className = "data-item";

            card.appendChild(createSourceTag());

            const heading = document.createElement("strong");
            heading.textContent = row.title || "Untitled announcement";

            const content = document.createElement("small");
            content.textContent = row.content || "No announcement content.";

            const metadata = document.createElement("small");
            metadata.textContent =
                "Created: " + formatDate(row.created_at) +
                " • Updated: " + formatDate(row.updated_at);

            card.appendChild(heading);
            card.appendChild(content);
            card.appendChild(document.createElement("br"));
            card.appendChild(metadata);
            card.appendChild(document.createElement("br"));
            card.appendChild(createStatusTag(row.publication_status));

            container.appendChild(card);
        });
    }

    async function loadNasfatEvents() {
        const container = elements.nasfatEventsList;

        const { data, error } = await db.rpc(
            "get_nasfat_iba_synced_events"
        );

        if (error) {
            setCount(elements.nasfatEventsCount, null);
            showEmpty(
                container,
                "Unable to load NASFAT IBA events."
            );
            throw new Error(
                "NASFAT IBA events: " +
                getErrorMessage(error)
            );
        }

        const rows = data || [];

        setCount(elements.nasfatEventsCount, rows.length);

        if (!rows.length) {
            showEmpty(
                container,
                "No NASFAT IBA events have been synchronized yet."
            );
            return;
        }

        container.replaceChildren();

        rows.forEach(function (row) {
            const card = document.createElement("div");
            card.className = "data-item";

            card.appendChild(createSourceTag());

            const heading = document.createElement("strong");
            heading.textContent = row.title || "Untitled event";

            const description = document.createElement("small");
            description.textContent =
                row.description || "No event description.";

            const details = document.createElement("small");
            details.textContent = [
                "Location: " + (row.location || "Not specified"),
                "Starts: " + formatDate(row.starts_at),
                "Ends: " + formatDate(row.ends_at),
                "Created: " + formatDate(row.created_at)
            ].join(" • ");

            card.appendChild(heading);
            card.appendChild(description);
            card.appendChild(document.createElement("br"));
            card.appendChild(details);
            card.appendChild(document.createElement("br"));
            card.appendChild(createStatusTag(row.event_status));

            container.appendChild(card);
        });
    }

    async function loadPendingUnits() {
        const container = elements.pendingUnitsList;

        const rows = await fetchRows(
            "community_units",
            "id, unit_name, unit_type, country, state, city, created_at",
            "registration_status",
            "pending",
            6
        );

        if (!rows.length) {
            showEmpty(
                container,
                "There are no pending community registrations."
            );
            return;
        }

        container.replaceChildren();

        rows.forEach(function (row) {
            const location = [
                row.city,
                row.state,
                row.country
            ].filter(Boolean).join(", ");

            createDataItem(
                container,
                row.unit_name,
                (row.unit_type || "community") +
                " • " +
                (location || "Location unavailable") +
                " • Submitted " +
                formatDate(row.created_at)
            );
        });
    }

    async function loadPendingMemberships() {
        const container = elements.pendingMembershipsList;

        const { data, error } = await db.rpc(
            "get_pending_community_membership_reviews"
        );

        if (error) throw error;

        const rows = data || [];

        if (!rows.length) {
            showEmpty(
                container,
                "There are no pending membership requests."
            );
            return;
        }

        container.replaceChildren();

        rows.forEach(function (row) {
            const card = document.createElement("div");
            card.className = "data-item";

            const heading = document.createElement("strong");
            heading.textContent =
                row.applicant_name || "Name not provided";

            const details = document.createElement("small");

            const location = [
                row.city,
                row.state,
                row.country
            ].filter(Boolean).join(", ");

            details.textContent = [
                "Community: " + (row.unit_name || "Not specified"),
                "Email: " + (row.applicant_email || "Unavailable"),
                "Location: " + (location || "Not provided"),
                "Submitted: " + formatDate(row.joined_at)
            ].join(" • ");

            const actions = document.createElement("div");

            actions.style.cssText = [
                "display:flex",
                "flex-wrap:wrap",
                "gap:9px",
                "margin-top:12px"
            ].join(";");

            const approveButton = createReviewButton(
                "Approve",
                "approved",
                row.membership_id
            );

            const rejectButton = createReviewButton(
                "Reject",
                "rejected",
                row.membership_id
            );

            actions.appendChild(approveButton);
            actions.appendChild(rejectButton);

            card.appendChild(heading);
            card.appendChild(details);
            card.appendChild(actions);

            container.appendChild(card);
        });
    }

    async function reviewMembership(
        membershipId,
        decision,
        clickedButton
    ) {
        if (isReviewing) return;

        if (!membershipId || !currentUser) {
            setMessage(
                "Unable to identify the membership request."
            );
            return;
        }

        const decisionLabel =
            decision === "approved" ? "approve" : "reject";

        const confirmed = window.confirm(
            "Are you sure you want to " +
            decisionLabel +
            " this membership application?"
        );

        if (!confirmed) return;

        isReviewing = true;

        const card = clickedButton.closest(".data-item");
        const buttons = card
            ? card.querySelectorAll("button")
            : [clickedButton];

        buttons.forEach(function (button) {
            button.disabled = true;
            button.textContent =
                decision === "approved" && button.dataset.decision === "approved"
                    ? "Approving..."
                    : decision === "rejected" && button.dataset.decision === "rejected"
                        ? "Rejecting..."
                        : "Please wait...";
        });

        setMessage(
            "Submitting your membership review..."
        );

        try {
            const { data, error } = await db.rpc(
                "review_community_unit_membership",
                {
                    p_membership_id: membershipId,
                    p_decision: decision
                }
            );

            if (error) throw error;

            if (!data) {
                throw new Error(
                    "The database did not confirm the membership decision."
                );
            }

            setMessage(
                "Membership application successfully " +
                decisionLabel +
                "d. Refreshing the monitoring overview..."
            );

            await refreshDashboard();

        } catch (error) {
            console.error(
                "MUFAD membership review failed:",
                error
            );

            setMessage(
                "Membership review failed: " +
                getErrorMessage(error)
            );

            buttons.forEach(function (button) {
                button.disabled = false;
                button.textContent =
                    button.dataset.decision === "approved"
                        ? "Approve"
                        : "Reject";
            });

        } finally {
            isReviewing = false;
        }
    }

    async function loadPendingActivityReports(unitMap) {
        const container = elements.pendingActivityReportsList;

        const rows = await fetchRows(
            "community_unit_activity_reports",
            "id, unit_id, title, report_type, report_date, created_at",
            "report_status",
            "pending",
            6
        );

        if (!rows.length) {
            showEmpty(
                container,
                "There are no pending activity reports."
            );
            return;
        }

        container.replaceChildren();

        rows.forEach(function (row) {
            createDataItem(
                container,
                row.title,
                getUnitName(row.unit_id, unitMap) +
                " • " +
                (row.report_type || "Activity") +
                " • Submitted " +
                formatDate(row.created_at)
            );
        });
    }

    async function loadPendingFinancialReports(unitMap) {
        const container = elements.pendingFinancialReportsList;

        const rows = await fetchRows(
            "community_unit_financial_reports",
            "id, unit_id, report_title, period_start, period_end, currency_code, total_income, total_expenses, created_at",
            "report_status",
            "pending",
            6
        );

        if (!rows.length) {
            showEmpty(
                container,
                "There are no pending financial reports."
            );
            return;
        }

        container.replaceChildren();

        rows.forEach(function (row) {
            createDataItem(
                container,
                row.report_title,
                getUnitName(row.unit_id, unitMap) +
                " • " +
                (row.currency_code || "NGN") +
                " • Income: " +
                Number(row.total_income || 0).toLocaleString("en-NG") +
                " • Expenses: " +
                Number(row.total_expenses || 0).toLocaleString("en-NG") +
                " • Submitted " +
                formatDate(row.created_at)
            );
        });
    }

    async function loadRecentActivity(unitMap) {
        const container = elements.recentActivityList;

        const { data, error } = await db
            .from("community_unit_activity_logs")
            .select(
                "id, unit_id, action_type, entity_type, description, created_at"
            )
            .order("created_at", { ascending: false })
            .limit(10);

        if (error) throw error;

        const rows = data || [];

        if (!rows.length) {
            showEmpty(
                container,
                "No community activity has been recorded yet."
            );
            return;
        }

        container.replaceChildren();

        rows.forEach(function (row) {
            createDataItem(
                container,
                row.description ||
                row.action_type ||
                "Community activity",
                getUnitName(row.unit_id, unitMap) +
                " • " +
                (row.entity_type || "Record") +
                " • " +
                formatDate(row.created_at)
            );
        });
    }

    async function refreshDashboard() {
        if (isRefreshing) return;

        isRefreshing = true;

        elements.refreshButton.disabled = true;
        elements.refreshButton.textContent = "Refreshing...";

        setMessage(
            "Loading MUFAD and NASFAT IBA monitoring records..."
        );

        const errors = [];

        try {
            const unitMap = await loadUnitMap();

            const countErrors = await loadOverview();
            errors.push.apply(errors, countErrors);

            const listTasks = [
                loadPendingUnits(),
                loadPendingMemberships(),
                loadPendingActivityReports(unitMap),
                loadPendingFinancialReports(unitMap),
                loadRecentActivity(unitMap),
                loadNasfatAnnouncements(),
                loadNasfatEvents()
            ];

            const listResults = await Promise.allSettled(
                listTasks
            );

            listResults.forEach(function (result) {
                if (result.status === "rejected") {
                    errors.push(
                        getErrorMessage(result.reason)
                    );

                    console.error(
                        "MUFAD monitoring section error:",
                        result.reason
                    );
                }
            });

            if (errors.length) {
                console.error(
                    "MUFAD monitoring loading issues:",
                    errors
                );

                setMessage(
                    "Monitoring loaded with " +
                    errors.length +
                    " issue(s). Some records may be unavailable. " +
                    "Check the browser console or contact the platform developer."
                );
            } else {
                setMessage(
                    "MUFAD and NASFAT IBA monitoring overview successfully refreshed. " +
                    "Last updated: " +
                    new Date().toLocaleString("en-NG")
                );
            }

        } catch (error) {
            console.error(
                "MUFAD monitoring error:",
                error
            );

            setMessage(
                "Unable to load the monitoring overview: " +
                getErrorMessage(error)
            );

        } finally {
            isRefreshing = false;

            elements.refreshButton.disabled = false;
            elements.refreshButton.textContent =
                "Refresh Overview";
        }
    }

    async function logout() {
        const confirmed = window.confirm(
            "Are you sure you want to log out of MUFAD?"
        );

        if (!confirmed) return;

        const { error } = await db.auth.signOut();

        if (error) {
            alert(
                "Logout failed: " +
                getErrorMessage(error)
            );
            return;
        }

        window.location.replace("index.html");
    }

    elements.refreshButton.addEventListener(
        "click",
        refreshDashboard
    );

    elements.logoutButton.addEventListener(
        "click",
        logout
    );

    try {
        setMessage(
            "Verifying your administrator account..."
        );

        const authorised = await verifyAdministrator();

        if (!authorised) return;

        setMessage(
            "Administrator verified. Loading monitoring records..."
        );

        await refreshDashboard();

    } catch (error) {
        console.error(
            "MUFAD administrator verification error:",
            error
        );

        showAccessStatus(
            "Administrator verification failed."
        );

        setMessage(
            "Access could not be verified: " +
            getErrorMessage(error)
        );
    }
});
