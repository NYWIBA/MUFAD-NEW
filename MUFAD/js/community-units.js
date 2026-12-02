
"use strict";

// ======================================================
// MUFAD — BRANCHES & GROUPS ADMINISTRATION
// Central Administrator Monitoring Centre
// Uses the existing NYW IBA Supabase backend.
// Community-unit records remain independent.
// ======================================================

document.addEventListener("DOMContentLoaded", async function () {
    const db = window.supabaseClient;

    const el = {
        dashboardMessage: document.getElementById("communityDashboardMessage"),

        logout: document.getElementById("communityLogoutButton"),
        back: document.getElementById("backToDashboardButton"),

        approvedCount: document.getElementById("totalApprovedUnits"),
        pendingCount: document.getElementById("totalPendingUnits"),
        memberCount: document.getElementById("totalCommunityMembers"),
        vacancyCount: document.getElementById("totalCoordinatorVacancies"),

        registrationMessage: document.getElementById("registrationMessage"),
        registrationList: document.getElementById("registrationList"),
        refreshRegistrations: document.getElementById("refreshRegistrationsButton"),

        branchMessage: document.getElementById("branchMessage"),
        branchList: document.getElementById("branchList"),
        branchSearch: document.getElementById("branchSearchInput"),
        refreshBranches: document.getElementById("refreshBranchesButton"),

        groupMessage: document.getElementById("groupMessage"),
        groupList: document.getElementById("groupList"),
        groupSearch: document.getElementById("groupSearchInput"),
        refreshGroups: document.getElementById("refreshGroupsButton"),

        selectedUnitMessage: document.getElementById("selectedUnitMessage"),
        selectedUnitDetails: document.getElementById("selectedUnitDetails"),

        coordinatorOne: document.getElementById("coordinatorOneSelect"),
        coordinatorTwo: document.getElementById("coordinatorTwoSelect"),
        appointOne: document.getElementById("appointCoordinatorOneButton"),
        appointTwo: document.getElementById("appointCoordinatorTwoButton"),
        coordinatorMessage: document.getElementById("coordinatorMessage"),

        membershipMessage: document.getElementById("unitMembershipMessage"),
        membershipList: document.getElementById("unitMembershipList"),
        refreshMemberships: document.getElementById("refreshUnitMembershipsButton"),

        // Central Administrator Monitoring Centre
        monitoringMessage: document.getElementById("unitMonitoringMessage"),
        monitoringContent: document.getElementById("unitMonitoringContent"),
        refreshMonitoring: document.getElementById("refreshUnitMonitoringButton"),

        monitorAnnouncements: document.getElementById("monitorAnnouncements"),
        monitorEvents: document.getElementById("monitorEvents"),
        monitorActivityReports: document.getElementById("monitorActivityReports"),
        monitorFinancialReports: document.getElementById("monitorFinancialReports"),
        monitorAttendance: document.getElementById("monitorAttendance"),
        monitorActivityLogs: document.getElementById("monitorActivityLogs")
    };

    let allUnits = [];
    let people = [];
    let selectedUnit = null;
    let currentCoordinators = [];
    let currentMemberships = [];
    let unitSelectionVersion = 0;
    let peopleLoadError = null;

    // --------------------------------------------------
    // BASIC HELPERS
    // --------------------------------------------------

    function setText(element, value) {
        if (element) element.textContent = String(value);
    }

    function showMessage(element, message, type) {
        if (!element) return;

        element.textContent = message;
        element.className = "message";

        if (type) element.classList.add(type);
    }

    function formatDate(value) {
        if (!value) return "Not available";

        const date = new Date(value);

        return Number.isNaN(date.getTime())
            ? "Not available"
            : date.toLocaleString();
    }

    function formatDateOnly(value) {
        if (!value) return "Not available";

        const date = new Date(value + "T00:00:00");

        return Number.isNaN(date.getTime())
            ? "Not available"
            : date.toLocaleDateString();
    }

    function createElement(tag, className, text) {
        const node = document.createElement(tag);

        if (className) node.className = className;

        if (text !== undefined && text !== null) {
            node.textContent = String(text);
        }

        return node;
    }

    function createDetail(label, value) {
        const wrapper = createElement("div", "detail");
        const strong = createElement("strong", "", label + ": ");

        const valueNode = createElement(
            "span",
            "",
            value === null || value === undefined || value === ""
                ? "Not provided"
                : value
        );

        wrapper.append(strong, valueNode);
        return wrapper;
    }

    function createEmptyState(message) {
        return createElement("div", "empty-state", message);
    }

    function createButton(label, className) {
        const button = createElement(
            "button",
            "button " + (className || ""),
            label
        );

        button.type = "button";
        return button;
    }

    function getPerson(userId) {
        return people.find(function (person) {
            return person.user_id === userId;
        }) || null;
    }

    function getPersonName(userId) {
        const person = getPerson(userId);
        return person ? person.full_name : "Registered user";
    }

    function getUnitName(unitId) {
        const unit = allUnits.find(function (item) {
            return item.id === unitId;
        });

        return unit ? unit.unit_name : "Unknown unit";
    }

    function getErrorMessage(error) {
        if (!error) return "An unexpected error occurred.";

        return error.message ||
            error.details ||
            "An unexpected error occurred.";
    }

    function setLoading(list, message) {
        if (!list) return;
        list.replaceChildren(createEmptyState(message));
    }

    function addMissingCoordinatorOption(select, userId) {
        if (!select || !userId) return;

        const exists = Array.from(select.options).some(function (option) {
            return option.value === userId;
        });

        if (!exists) {
            select.appendChild(
                new Option(
                    "Existing coordinator — profile unavailable",
                    userId
                )
            );
        }
    }

    function getStatusClass(status) {
        const allowed = [
            "pending",
            "approved",
            "rejected",
            "suspended",
            "published",
            "draft",
            "archived",
            "planned",
            "completed",
            "cancelled",
            "present",
            "absent",
            "excused",
            "registered"
        ];

        return allowed.includes(String(status || "").toLowerCase())
            ? String(status).toLowerCase()
            : "";
    }

    function createStatus(status) {
        return createElement(
            "span",
            "status " + getStatusClass(status),
            status || "Not specified"
        );
    }

    function formatCurrency(amount, currencyCode) {
        const value = Number(amount || 0);
        const currency = String(currencyCode || "NGN").toUpperCase();

        try {
            return new Intl.NumberFormat(undefined, {
                style: "currency",
                currency: currency
            }).format(value);
        } catch (error) {
            return currency + " " + value.toLocaleString();
        }
    }

    function createMonitoringCard(title, status, details, bodyText) {
        const card = createElement("article", "monitor-item");
        const heading = createElement("h4", "", title || "Untitled record");

        card.appendChild(heading);

        if (status) {
            card.appendChild(createStatus(status));
        }

        if (details && details.length) {
            const detailGrid = createElement("div", "details-grid");

            details.forEach(function (detail) {
                detailGrid.appendChild(
                    createDetail(detail.label, detail.value)
                );
            });

            card.appendChild(detailGrid);
        }

        if (bodyText) {
            const body = createElement("p", "", bodyText);
            card.appendChild(body);
        }

        return card;
    }

    function renderMonitoringItems(container, records, emptyMessage, renderer) {
        if (!container) return;

        container.replaceChildren();

        if (!records || !records.length) {
            container.appendChild(createEmptyState(emptyMessage));
            return;
        }

        records.forEach(function (record) {
            container.appendChild(renderer(record));
        });
    }

    // --------------------------------------------------
    // DATABASE CONNECTION CHECK
    // --------------------------------------------------

    if (!db) {
        document.body.replaceChildren();

        const panel = createElement("main", "");
        panel.style.cssText =
            "min-height:100vh;display:grid;place-items:center;padding:25px;background:#F7F5ED;font-family:Arial,sans-serif;";

        const box = createElement("section", "");
        box.style.cssText =
            "max-width:430px;background:white;padding:30px;border-radius:18px;text-align:center;";

        const heading = createElement("h2", "", "MUFAD Security Check");
        heading.style.color = "#075C35";

        const message = createElement(
            "p",
            "",
            "The secure Supabase connection could not be initialised. Please return to MUFAD and try again."
        );

        const link = createElement("a", "", "Return to MUFAD");
        link.href = "index.html";
        link.style.cssText =
            "display:inline-block;margin-top:15px;color:#075C35;font-weight:bold;";

        box.append(heading, message, link);
        panel.appendChild(box);
        document.body.appendChild(panel);

        return;
    }

    // --------------------------------------------------
    // AUTHENTICATION
    // --------------------------------------------------

    let authResult;

    try {
        authResult = await db.auth.getUser();
    } catch (error) {
        console.error("Authentication error:", error);
        window.location.replace("index.html");
        return;
    }

    const user = authResult && authResult.data
        ? authResult.data.user
        : null;

    if (!user || authResult.error) {
        window.location.replace("index.html");
        return;
    }

    // --------------------------------------------------
    // CENTRAL ADMINISTRATOR VERIFICATION
    // --------------------------------------------------

    let verifiedAdmin = false;

    try {
        const { data: adminRecord, error: adminError } = await db
            .from("admin_users")
            .select("role")
            .eq("user_id", user.id)
            .maybeSingle();

        if (adminError) throw adminError;

        if (adminRecord && adminRecord.role === "admin") {
            verifiedAdmin = true;
        }

        if (!verifiedAdmin) {
            const { data: ownerRecord, error: ownerError } = await db
                .from("application_owners")
                .select("user_id")
                .eq("user_id", user.id)
                .maybeSingle();

            if (ownerError) throw ownerError;

            if (ownerRecord) verifiedAdmin = true;
        }
    } catch (error) {
        console.error("Administrator verification error:", error);

        showMessage(
            el.dashboardMessage,
            "Administrator permissions could not be verified. Access has been restricted.",
            "error"
        );

        return;
    }

    if (!verifiedAdmin) {
        document.body.replaceChildren();

        const main = createElement("main", "");
        main.style.cssText =
            "min-height:100vh;display:grid;place-items:center;padding:25px;background:#F7F5ED;font-family:Arial,sans-serif;";

        const panel = createElement("section", "");
        panel.style.cssText =
            "max-width:430px;background:white;padding:30px;border-radius:18px;text-align:center;";

        const heading = createElement(
            "h2",
            "",
            "Administrator Access Required"
        );

        heading.style.color = "#075C35";

        const message = createElement(
            "p",
            "",
            "This account does not have permission to access MUFAD community administration."
        );

        const link = createElement("a", "", "Return to MUFAD");
        link.href = "index.html";

        panel.append(heading, message, link);
        main.appendChild(panel);
        document.body.appendChild(main);

        return;
    }

    showMessage(
        el.dashboardMessage,
        "Secure administrator session established. Loading community management data..."
    );

    // --------------------------------------------------
    // LOAD REGISTERED USERS FOR COORDINATOR APPOINTMENTS
    // --------------------------------------------------

    async function loadPeople() {
        peopleLoadError = null;

        try {
            const { data, error } = await db.rpc(
                "get_community_unit_admin_people"
            );

            if (error) throw error;

            people = Array.isArray(data) ? data : [];

            populateCoordinatorSelects();

            showMessage(
                el.coordinatorMessage,
                people.length +
                " registered user(s) available for coordinator appointments.",
                "success"
            );
        } catch (error) {
            console.error("People directory loading error:", error);

            people = [];
            peopleLoadError = getErrorMessage(error);

            populateCoordinatorSelects();

            showMessage(
                el.coordinatorMessage,
                "The registered-user directory could not be loaded: " +
                peopleLoadError,
                "error"
            );
        }
    }

    function populateCoordinatorSelects() {
        [el.coordinatorOne, el.coordinatorTwo].forEach(function (select) {
            if (!select) return;

            const previousValue = select.value;

            select.replaceChildren(
                new Option("Select a registered user", "")
            );

            people.forEach(function (person) {
                const option = new Option(
                    person.full_name + " — " + person.profile_type,
                    person.user_id
                );

                select.appendChild(option);
            });

            if (
                previousValue &&
                people.some(function (person) {
                    return person.user_id === previousValue;
                })
            ) {
                select.value = previousValue;
            }
        });

        updateCoordinatorSelectRestrictions();
    }

    function updateCoordinatorSelectRestrictions() {
        const one = el.coordinatorOne;
        const two = el.coordinatorTwo;

        if (!one || !two) return;

        Array.from(one.options).forEach(function (option) {
            option.disabled = Boolean(
                option.value && option.value === two.value
            );
        });

        Array.from(two.options).forEach(function (option) {
            option.disabled = Boolean(
                option.value && option.value === one.value
            );
        });
    }

    if (el.coordinatorOne) {
        el.coordinatorOne.addEventListener(
            "change",
            updateCoordinatorSelectRestrictions
        );
    }

    if (el.coordinatorTwo) {
        el.coordinatorTwo.addEventListener(
            "change",
            updateCoordinatorSelectRestrictions
        );
    }

    // --------------------------------------------------
    // LOAD COMMUNITY UNITS
    // --------------------------------------------------

    async function loadUnits() {
        showMessage(
            el.dashboardMessage,
            "Loading community branches and groups..."
        );

        const { data, error } = await db
            .from("community_units")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) throw error;

        allUnits = Array.isArray(data) ? data : [];

        renderRegistrationApplications();
        renderApprovedUnits("branch");
        renderApprovedUnits("group");

        await loadOverview();

        // Keep selected unit data in sync after a full refresh.
        if (selectedUnit) {
            const refreshedUnit = allUnits.find(function (unit) {
                return unit.id === selectedUnit.id;
            });

            if (refreshedUnit) {
                selectedUnit = refreshedUnit;
            }
        }
    }

    // --------------------------------------------------
    // OVERVIEW STATISTICS
    // --------------------------------------------------

    async function loadOverview() {
        const approved = allUnits.filter(function (unit) {
            return unit.registration_status === "approved";
        });

        const pending = allUnits.filter(function (unit) {
            return unit.registration_status === "pending";
        });

        const [
            membershipResult,
            coordinatorResult
        ] = await Promise.all([
            db.from("community_unit_memberships")
                .select("id", { count: "exact", head: true })
                .eq("membership_status", "approved"),

            db.from("community_unit_coordinators")
                .select("id, unit_id, coordinator_position")
        ]);

        setText(el.approvedCount, approved.length);
        setText(el.pendingCount, pending.length);

        if (membershipResult.error) {
            console.error(
                "Community member count error:",
                membershipResult.error
            );

            setText(el.memberCount, "Unavailable");
        } else {
            setText(el.memberCount, membershipResult.count ?? 0);
        }

        if (coordinatorResult.error) {
            console.error(
                "Coordinator count error:",
                coordinatorResult.error
            );

            setText(el.vacancyCount, "Unavailable");
        } else {
            const coordinatorRows = Array.isArray(coordinatorResult.data)
                ? coordinatorResult.data
                : [];

            let vacancies = 0;

            approved.forEach(function (unit) {
                const assigned = coordinatorRows.filter(function (row) {
                    return row.unit_id === unit.id;
                });

                vacancies += Math.max(0, 2 - assigned.length);
            });

            setText(el.vacancyCount, vacancies);
        }

        showMessage(
            el.dashboardMessage,
            "Community administration data refreshed successfully.",
            "success"
        );
    }

    // --------------------------------------------------
    // REGISTRATION APPLICATIONS
    // --------------------------------------------------

    function renderRegistrationApplications() {
        if (!el.registrationList) return;

        el.registrationList.replaceChildren();

        const requests = allUnits.filter(function (unit) {
            return unit.registration_status === "pending";
        });

        showMessage(
            el.registrationMessage,
            requests.length +
            " pending branch/group registration(s) found."
        );

        if (!requests.length) {
            el.registrationList.appendChild(
                createEmptyState(
                    "There are currently no pending registration applications."
                )
            );

            return;
        }

        requests.forEach(function (unit) {
            const card = createElement("article", "request-card");
            const heading = createElement("h3", "", unit.unit_name);

            const status = createElement(
                "span",
                "status pending",
                "Pending review"
            );

            const details = createElement("div", "details-grid");

            details.append(
                createDetail(
                    "Unit type",
                    unit.unit_type === "branch" ? "Branch" : "Group"
                ),
                createDetail("Country", unit.country),
                createDetail("State", unit.state),
                createDetail("City", unit.city),
                createDetail("Applicant", getPersonName(unit.submitted_by)),
                createDetail("Submitted", formatDate(unit.created_at))
            );

            if (unit.description) {
                details.append(
                    createDetail("Description", unit.description)
                );
            }

            const actions = createElement("div", "card-actions");
            const approve = createButton("Approve Registration");
            const reject = createButton("Reject", "danger");

            async function reviewRegistration(decision) {
                const action = decision === "approved"
                    ? "approve"
                    : "reject";

                if (!window.confirm(
                    "Are you sure you want to " + action +
                    " the registration for " + unit.unit_name + "?"
                )) {
                    return;
                }

                approve.disabled = true;
                reject.disabled = true;

                approve.textContent = "Processing...";
                reject.textContent = "Processing...";

                showMessage(
                    el.registrationMessage,
                    "Submitting registration decision..."
                );

                try {
                    const { error } = await db.rpc(
                        "review_community_unit_registration",
                        {
                            p_unit_id: unit.id,
                            p_decision: decision,
                            p_review_note: null
                        }
                    );

                    if (error) throw error;

                    showMessage(
                        el.registrationMessage,
                        "Registration decision submitted successfully.",
                        "success"
                    );

                    await loadUnits();

                    if (selectedUnit && selectedUnit.id === unit.id) {
                        await selectUnit(selectedUnit);
                    }
                } catch (error) {
                    console.error("Registration review error:", error);

                    showMessage(
                        el.registrationMessage,
                        "Registration decision failed: " +
                        getErrorMessage(error),
                        "error"
                    );

                    approve.disabled = false;
                    reject.disabled = false;

                    approve.textContent = "Approve Registration";
                    reject.textContent = "Reject";
                }
            }

            approve.addEventListener("click", function () {
                reviewRegistration("approved");
            });

            reject.addEventListener("click", function () {
                reviewRegistration("rejected");
            });

            actions.append(approve, reject);
            card.append(heading, status, details, actions);

            el.registrationList.appendChild(card);
        });
    }

    // --------------------------------------------------
    // APPROVED BRANCHES AND GROUPS
    // --------------------------------------------------

    function renderApprovedUnits(type) {
        const isBranch = type === "branch";

        const list = isBranch ? el.branchList : el.groupList;
        const message = isBranch ? el.branchMessage : el.groupMessage;
        const search = isBranch ? el.branchSearch : el.groupSearch;

        const pluralType = isBranch ? "branches" : "groups";

        if (!list) return;

        list.replaceChildren();

        const query = search
            ? search.value.trim().toLowerCase()
            : "";

        const units = allUnits.filter(function (unit) {
            return (
                unit.registration_status === "approved" &&
                unit.unit_type === type &&
                (
                    !query ||
                    String(unit.unit_name || "").toLowerCase().includes(query) ||
                    String(unit.city || "").toLowerCase().includes(query) ||
                    String(unit.state || "").toLowerCase().includes(query) ||
                    String(unit.country || "").toLowerCase().includes(query)
                )
            );
        });

        showMessage(
            message,
            units.length + " approved " +
            (isBranch ? "branch(es)" : "group(s)") +
            " displayed."
        );

        if (!units.length) {
            list.appendChild(
                createEmptyState(
                    query
                        ? "No matching " + pluralType + " found."
                        : "No approved " + pluralType + " are currently available."
                )
            );

            return;
        }

        units.forEach(function (unit) {
            const card = createElement("article", "unit-card");
            const heading = createElement("h3", "", unit.unit_name);

            const status = createElement(
                "span",
                "status approved",
                "Approved"
            );

            const details = createElement("div", "details-grid");

            details.append(
                createDetail("Country", unit.country),
                createDetail("State", unit.state),
                createDetail("City", unit.city),
                createDetail("Approved", formatDate(unit.reviewed_at))
            );

            const actions = createElement("div", "card-actions");
            const manage = createButton("Manage Unit", "blue");

            manage.addEventListener("click", function () {
                selectUnit(unit);

                const section = document.getElementById(
                    "unitManagementSection"
                );

                if (section) {
                    section.scrollIntoView({
                        behavior: "smooth",
                        block: "start"
                    });
                }
            });

            actions.appendChild(manage);
            card.append(heading, status, details, actions);

            list.appendChild(card);
        });
    }

    if (el.branchSearch) {
        el.branchSearch.addEventListener("input", function () {
            renderApprovedUnits("branch");
        });
    }

    if (el.groupSearch) {
        el.groupSearch.addEventListener("input", function () {
            renderApprovedUnits("group");
        });
    }

    // --------------------------------------------------
    // SELECT A UNIT FOR MANAGEMENT
    // --------------------------------------------------

    async function selectUnit(unit) {
        selectedUnit = unit;
        unitSelectionVersion += 1;

        currentCoordinators = [];
        currentMemberships = [];

        setText(
            el.selectedUnitMessage,
            "Selected " + unit.unit_type + ": " + unit.unit_name
        );

        if (el.selectedUnitDetails) {
            el.selectedUnitDetails.replaceChildren();

            const card = createElement("div", "unit-card");
            const heading = createElement("h3", "", unit.unit_name);
            const details = createElement("div", "details-grid");

            details.append(
                createDetail("Unit type", unit.unit_type),
                createDetail("Country", unit.country),
                createDetail("State", unit.state),
                createDetail("City", unit.city),
                createDetail(
                    "Registration status",
                    unit.registration_status
                )
            );

            card.append(heading, details);
            el.selectedUnitDetails.appendChild(card);
        }

        if (el.coordinatorOne) el.coordinatorOne.disabled = true;
        if (el.coordinatorTwo) el.coordinatorTwo.disabled = true;

        showMessage(
            el.monitoringMessage,
            "Loading monitoring records for " + unit.unit_name + "..."
        );

        await Promise.all([
            loadUnitCoordinators(),
            loadUnitMemberships()
        ]);

        await loadUnitMonitoring();
    }

    // --------------------------------------------------
    // COORDINATOR MANAGEMENT
    // --------------------------------------------------

    async function loadUnitCoordinators() {
        if (!selectedUnit) return;

        const unitId = selectedUnit.id;
        const selectionVersion = unitSelectionVersion;

        showMessage(
            el.coordinatorMessage,
            "Loading coordinator appointments..."
        );

        try {
            const { data, error } = await db
                .from("community_unit_coordinators")
                .select("*")
                .eq("unit_id", unitId)
                .order("coordinator_position", { ascending: true });

            if (error) throw error;

            if (selectionVersion !== unitSelectionVersion) return;

            currentCoordinators = Array.isArray(data) ? data : [];

            const one = currentCoordinators.find(function (item) {
                return item.coordinator_position === 1;
            });

            const two = currentCoordinators.find(function (item) {
                return item.coordinator_position === 2;
            });

            if (el.coordinatorOne) {
                if (one) {
                    addMissingCoordinatorOption(
                        el.coordinatorOne,
                        one.user_id
                    );
                }

                el.coordinatorOne.value = one ? one.user_id : "";
            }

            if (el.coordinatorTwo) {
                if (two) {
                    addMissingCoordinatorOption(
                        el.coordinatorTwo,
                        two.user_id
                    );
                }

                el.coordinatorTwo.value = two ? two.user_id : "";
            }

            updateCoordinatorSelectRestrictions();

            if (el.coordinatorOne) el.coordinatorOne.disabled = false;
            if (el.coordinatorTwo) el.coordinatorTwo.disabled = false;

            const count = currentCoordinators.length;

            const message = count +
                " of 2 coordinator position(s) filled for " +
                selectedUnit.unit_name + ".";

            showMessage(
                el.coordinatorMessage,
                peopleLoadError
                    ? message + " The user directory is unavailable, so new appointments cannot be selected."
                    : message,
                peopleLoadError ? "error" : ""
            );
        } catch (error) {
            if (selectionVersion !== unitSelectionVersion) return;

            console.error("Coordinator loading error:", error);

            showMessage(
                el.coordinatorMessage,
                "Coordinator appointments could not be loaded: " +
                getErrorMessage(error),
                "error"
            );

            if (el.coordinatorOne) el.coordinatorOne.disabled = false;
            if (el.coordinatorTwo) el.coordinatorTwo.disabled = false;
        }
    }

    async function appointCoordinator(position) {
        if (!selectedUnit) {
            window.alert("Please select an approved unit first.");
            return;
        }

        if (peopleLoadError) {
            window.alert(
                "The registered-user directory is unavailable. Refresh the page and try again."
            );
            return;
        }

        const select = position === 1
            ? el.coordinatorOne
            : el.coordinatorTwo;

        const button = position === 1
            ? el.appointOne
            : el.appointTwo;

        if (!select || !select.value) {
            window.alert("Please select a registered user.");
            return;
        }

        const userId = select.value;
        const otherPosition = position === 1 ? 2 : 1;

        const otherCoordinator = currentCoordinators.find(function (item) {
            return item.coordinator_position === otherPosition;
        });

        if (otherCoordinator && otherCoordinator.user_id === userId) {
            window.alert(
                "The same person cannot occupy both coordinator positions."
            );
            return;
        }

        const selectedPerson = getPerson(userId);

        const personName = selectedPerson
            ? selectedPerson.full_name
            : "this user";

        if (!window.confirm(
            "Appoint " + personName + " as Coordinator " +
            position + " for " + selectedUnit.unit_name + "?"
        )) {
            return;
        }

        if (button) {
            button.disabled = true;
            button.textContent = "Processing...";
        }

        showMessage(
            el.coordinatorMessage,
            "Submitting coordinator appointment..."
        );

        try {
            const { error } = await db.rpc(
                "appoint_community_unit_coordinator",
                {
                    p_unit_id: selectedUnit.id,
                    p_user_id: userId,
                    p_position: position
                }
            );

            if (error) throw error;

            showMessage(
                el.coordinatorMessage,
                personName + " was appointed as Coordinator " +
                position + ". Approved membership was also granted.",
                "success"
            );

            await Promise.all([
                loadUnitCoordinators(),
                loadUnitMemberships(),
                loadOverview()
            ]);

            await loadUnitMonitoring();
        } catch (error) {
            console.error("Coordinator appointment error:", error);

            showMessage(
                el.coordinatorMessage,
                "Appointment failed: " + getErrorMessage(error),
                "error"
            );
        } finally {
            if (button) {
                button.disabled = false;
                button.textContent = position === 1
                    ? "Appoint Coordinator 1"
                    : "Appoint Coordinator 2";
            }
        }
    }

    if (el.appointOne) {
        el.appointOne.addEventListener("click", function () {
            appointCoordinator(1);
        });
    }

    if (el.appointTwo) {
        el.appointTwo.addEventListener("click", function () {
            appointCoordinator(2);
        });
    }

    // --------------------------------------------------
    // UNIT MEMBERSHIP MANAGEMENT
    // --------------------------------------------------

    async function loadUnitMemberships() {
        if (!selectedUnit) {
            setLoading(
                el.membershipList,
                "Select an approved unit to view membership applications."
            );

            return;
        }

        const unitId = selectedUnit.id;
        const selectionVersion = unitSelectionVersion;

        showMessage(
            el.membershipMessage,
            "Loading unit memberships..."
        );

        setLoading(
            el.membershipList,
            "Loading membership records..."
        );

        try {
            const { data, error } = await db
                .from("community_unit_memberships")
                .select("*")
                .eq("unit_id", unitId)
                .order("joined_at", { ascending: false });

            if (error) throw error;

            if (selectionVersion !== unitSelectionVersion) return;

            currentMemberships = Array.isArray(data) ? data : [];

            renderUnitMemberships();
        } catch (error) {
            if (selectionVersion !== unitSelectionVersion) return;

            console.error("Unit memberships loading error:", error);

            showMessage(
                el.membershipMessage,
                "Membership records could not be loaded: " +
                getErrorMessage(error),
                "error"
            );

            setLoading(
                el.membershipList,
                "Unable to retrieve unit membership records."
            );
        }
    }

    function renderUnitMemberships() {
        if (!el.membershipList) return;

        el.membershipList.replaceChildren();

        const pending = currentMemberships.filter(function (item) {
            return item.membership_status === "pending";
        });

        showMessage(
            el.membershipMessage,
            currentMemberships.length +
            " membership record(s), including " +
            pending.length + " pending application(s)."
        );

        if (!currentMemberships.length) {
            el.membershipList.appendChild(
                createEmptyState(
                    "This unit does not have any membership records yet."
                )
            );

            return;
        }

        currentMemberships.forEach(function (membership) {
            const card = createElement("article", "request-card");

            const person = getPerson(membership.user_id);
            const name = person
                ? person.full_name
                : "Registered user";

            const heading = createElement("h3", "", name);

            const status = createElement(
                "span",
                "status " + getStatusClass(membership.membership_status),
                membership.membership_status
            );

            const details = createElement("div", "details-grid");

            details.append(
                createDetail(
                    "Account type",
                    person ? person.profile_type : "Profile unavailable"
                ),
                createDetail(
                    "Application date",
                    formatDate(membership.joined_at)
                ),
                createDetail(
                    "Last reviewed",
                    formatDate(membership.reviewed_at)
                )
            );

            const actions = createElement("div", "card-actions");

            if (membership.membership_status === "pending") {
                const approve = createButton("Approve Membership");
                const reject = createButton("Reject", "danger");

                async function reviewMembership(decision) {
                    const action = decision === "approved"
                        ? "approve"
                        : "reject";

                    if (!window.confirm(
                        "Are you sure you want to " + action +
                        " " + name + "'s membership application?"
                    )) {
                        return;
                    }

                    approve.disabled = true;
                    reject.disabled = true;

                    approve.textContent = "Processing...";
                    reject.textContent = "Processing...";

                    showMessage(
                        el.membershipMessage,
                        "Submitting membership decision..."
                    );

                    try {
                        const { error } = await db.rpc(
                            "review_community_unit_membership",
                            {
                                p_membership_id: membership.id,
                                p_decision: decision
                            }
                        );

                        if (error) throw error;

                        showMessage(
                            el.membershipMessage,
                            "Membership decision submitted successfully.",
                            "success"
                        );

                        await Promise.all([
                            loadUnitMemberships(),
                            loadOverview()
                        ]);

                        await loadUnitMonitoring();
                    } catch (error) {
                        console.error("Membership review error:", error);

                        showMessage(
                            el.membershipMessage,
                            "Membership decision failed: " +
                            getErrorMessage(error),
                            "error"
                        );

                        approve.disabled = false;
                        reject.disabled = false;

                        approve.textContent = "Approve Membership";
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
            }

            card.append(heading, status, details, actions);
            el.membershipList.appendChild(card);
        });
    }

    // --------------------------------------------------
    // CENTRAL ADMINISTRATOR MONITORING
    // --------------------------------------------------

    function renderMonitoringSummary(records) {
        if (!el.monitoringContent) return;

        let summary = el.monitoringContent.querySelector(
            ".monitoring-live-summary"
        );

        if (!summary) {
            summary = createElement("div", "monitoring-live-summary");
            el.monitoringContent.prepend(summary);
        }

        summary.replaceChildren();

        const announcements = records.announcements || [];
        const events = records.events || [];
        const activityReports = records.activityReports || [];
        const financialReports = records.financialReports || [];
        const attendance = records.attendance || [];

        const pendingMemberships = currentMemberships.filter(function (item) {
            return item.membership_status === "pending";
        }).length;

        const approvedMemberships = currentMemberships.filter(function (item) {
            return item.membership_status === "approved";
        }).length;

        const pendingActivity = activityReports.filter(function (item) {
            return item.report_status === "pending";
        }).length;

        const pendingFinancial = financialReports.filter(function (item) {
            return item.report_status === "pending";
        }).length;

        const publishedAnnouncements = announcements.filter(function (item) {
            return item.publication_status === "published";
        }).length;

        const filledCoordinatorSlots = currentCoordinators.length;

        const stats = [
            {
                label: "Approved members",
                value: approvedMemberships
            },
            {
                label: "Pending memberships",
                value: pendingMemberships
            },
            {
                label: "Coordinator positions",
                value: filledCoordinatorSlots + " / 2"
            },
            {
                label: "Announcements",
                value: publishedAnnouncements + " published"
            },
            {
                label: "Events / programmes",
                value: events.length
            },
            {
                label: "Attendance records",
                value: attendance.length
            },
            {
                label: "Pending activity reports",
                value: pendingActivity
            },
            {
                label: "Pending financial reports",
                value: pendingFinancial
            }
        ];

        const grid = createElement("div", "monitoring-stats");

        stats.forEach(function (stat) {
            const card = createElement("div", "monitor-stat");
            card.append(
                createElement("strong", "", stat.value),
                createElement("span", "", stat.label)
            );

            grid.appendChild(card);
        });

        summary.appendChild(grid);
    }

    function renderAnnouncements(records) {
        renderMonitoringItems(
            el.monitorAnnouncements,
            records,
            "No announcements have been recorded for this unit.",
            function (item) {
                return createMonitoringCard(
                    item.title,
                    item.publication_status,
                    [
                        {
                            label: "Created",
                            value: formatDate(item.created_at)
                        },
                        {
                            label: "Published",
                            value: formatDate(item.published_at)
                        },
                        {
                            label: "Created by",
                            value: getPersonName(item.created_by)
                        }
                    ],
                    item.content
                );
            }
        );
    }

    function renderEvents(records) {
        renderMonitoringItems(
            el.monitorEvents,
            records,
            "No events or programmes have been recorded for this unit.",
            function (item) {
                return createMonitoringCard(
                    item.title,
                    item.event_status,
                    [
                        {
                            label: "Type",
                            value: item.event_type
                        },
                        {
                            label: "Starts",
                            value: formatDate(item.starts_at)
                        },
                        {
                            label: "Ends",
                            value: formatDate(item.ends_at)
                        },
                        {
                            label: "Location",
                            value: item.location
                        },
                        {
                            label: "Created by",
                            value: getPersonName(item.created_by)
                        }
                    ],
                    item.description
                );
            }
        );
    }

    function renderActivityReports(records) {
        renderMonitoringItems(
            el.monitorActivityReports,
            records,
            "No activity reports have been submitted for this unit.",
            function (item) {
                return createMonitoringCard(
                    item.title,
                    item.report_status,
                    [
                        {
                            label: "Report type",
                            value: item.report_type
                        },
                        {
                            label: "Report date",
                            value: formatDateOnly(item.report_date)
                        },
                        {
                            label: "Submitted by",
                            value: getPersonName(item.submitted_by)
                        },
                        {
                            label: "Submitted",
                            value: formatDate(item.created_at)
                        },
                        {
                            label: "Reviewed",
                            value: formatDate(item.reviewed_at)
                        }
                    ],
                    item.report_content
                );
            }
        );
    }

    function renderFinancialReports(records) {
        renderMonitoringItems(
            el.monitorFinancialReports,
            records,
            "No financial reports have been submitted for this unit.",
            function (item) {
                const income = Number(item.total_income || 0);
                const expenses = Number(item.total_expenses || 0);
                const balance = income - expenses;

                const card = createMonitoringCard(
                    item.report_title,
                    item.report_status,
                    [
                        {
                            label: "Period begins",
                            value: formatDateOnly(item.period_start)
                        },
                        {
                            label: "Period ends",
                            value: formatDateOnly(item.period_end)
                        },
                        {
                            label: "Total income",
                            value: formatCurrency(
                                item.total_income,
                                item.currency_code
                            )
                        },
                        {
                            label: "Total expenses",
                            value: formatCurrency(
                                item.total_expenses,
                                item.currency_code
                            )
                        },
                        {
                            label: "Reported balance",
                            value: formatCurrency(
                                balance,
                                item.currency_code
                            )
                        },
                        {
                            label: "Submitted by",
                            value: getPersonName(item.submitted_by)
                        },
                        {
                            label: "Submitted",
                            value: formatDate(item.created_at)
                        },
                        {
                            label: "Reviewed",
                            value: formatDate(item.reviewed_at)
                        }
                    ],
                    item.report_notes
                );

                return card;
            }
        );
    }

    function renderAttendance(records, events) {
        if (!el.monitorAttendance) return;

        el.monitorAttendance.replaceChildren();

        if (!records || !records.length) {
            el.monitorAttendance.appendChild(
                createEmptyState(
                    "No attendance records have been recorded for this unit."
                )
            );

            return;
        }

        const wrapper = createElement("div", "monitor-table-wrap");
        const table = createElement("table", "monitor-table");
        const thead = createElement("thead");
        const headerRow = createElement("tr");

        [
            "Participant",
            "Event / Programme",
            "Attendance",
            "Marked at",
            "Notes"
        ].forEach(function (heading) {
            headerRow.appendChild(
                createElement("th", "", heading)
            );
        });

        thead.appendChild(headerRow);

        const tbody = createElement("tbody");

        records.forEach(function (item) {
            const row = createElement("tr");

            const event = events.find(function (eventItem) {
                return eventItem.id === item.event_id;
            });

            const participant = item.attendee_name ||
                getPersonName(item.user_id);

            const values = [
                participant,
                event ? event.title : "Event record",
                item.attendance_status || "Not specified",
                formatDate(item.marked_at),
                item.notes || "—"
            ];

            values.forEach(function (value, index) {
                const cell = createElement("td");

                if (index === 2) {
                    cell.appendChild(createStatus(value));
                } else {
                    cell.textContent = String(value);
                }

                row.appendChild(cell);
            });

            tbody.appendChild(row);
        });

        table.append(thead, tbody);
        wrapper.appendChild(table);
        el.monitorAttendance.appendChild(wrapper);
    }

    function renderActivityLogs(records) {
        renderMonitoringItems(
            el.monitorActivityLogs,
            records,
            "No activity history has been recorded for this unit.",
            function (item) {
                return createMonitoringCard(
                    item.action_type || "Activity recorded",
                    null,
                    [
                        {
                            label: "Actor",
                            value: getPersonName(item.actor_user_id)
                        },
                        {
                            label: "Record type",
                            value: item.entity_type
                        },
                        {
                            label: "Record ID",
                            value: item.entity_id
                        },
                        {
                            label: "Date",
                            value: formatDate(item.created_at)
                        }
                    ],
                    item.description
                );
            }
        );
    }

    async function loadUnitMonitoring() {
        if (!selectedUnit) {
            showMessage(
                el.monitoringMessage,
                "Select an approved branch or group to view its monitoring records."
            );

            [
                el.monitorAnnouncements,
                el.monitorEvents,
                el.monitorActivityReports,
                el.monitorFinancialReports,
                el.monitorAttendance,
                el.monitorActivityLogs
            ].forEach(function (container) {
                setLoading(
                    container,
                    "Select a unit to view these records."
                );
            });

            return;
        }

        const unitId = selectedUnit.id;
        const selectionVersion = unitSelectionVersion;
        const unitName = selectedUnit.unit_name;

        showMessage(
            el.monitoringMessage,
            "Retrieving monitoring records for " + unitName + "..."
        );

        const queries = [
            {
                key: "announcements",
                label: "Announcements",
                request: db.from("community_unit_announcements")
                    .select("*")
                    .eq("unit_id", unitId)
                    .order("created_at", { ascending: false })
                    .limit(20)
            },
            {
                key: "events",
                label: "Events",
                request: db.from("community_unit_events")
                    .select("*")
                    .eq("unit_id", unitId)
                    .order("starts_at", { ascending: false })
                    .limit(20)
            },
            {
                key: "activityReports",
                label: "Activity reports",
                request: db.from("community_unit_activity_reports")
                    .select("*")
                    .eq("unit_id", unitId)
                    .order("report_date", { ascending: false })
                    .limit(20)
            },
            {
                key: "financialReports",
                label: "Financial reports",
                request: db.from("community_unit_financial_reports")
                    .select("*")
                    .eq("unit_id", unitId)
                    .order("period_end", { ascending: false })
                    .limit(20)
            },
            {
                key: "attendance",
                label: "Attendance",
                request: db.from("community_unit_attendance")
                    .select("*")
                    .eq("unit_id", unitId)
                    .order("marked_at", { ascending: false })
                    .limit(50)
            },
            {
                key: "activityLogs",
                label: "Activity history",
                request: db.from("community_unit_activity_logs")
                    .select("*")
                    .eq("unit_id", unitId)
                    .order("created_at", { ascending: false })
                    .limit(30)
            }
        ];

        const results = await Promise.all(
            queries.map(async function (query) {
                try {
                    const { data, error } = await query.request;

                    if (error) throw error;

                    return {
                        key: query.key,
                        label: query.label,
                        data: Array.isArray(data) ? data : [],
                        error: null
                    };
                } catch (error) {
                    return {
                        key: query.key,
                        label: query.label,
                        data: [],
                        error: error
                    };
                }
            })
        );

        // Ignore results from a unit that is no longer selected.
        if (selectionVersion !== unitSelectionVersion) return;

        const records = {};
        const failures = [];

        results.forEach(function (result) {
            records[result.key] = result.data;

            if (result.error) {
                failures.push(
                    result.label + ": " + getErrorMessage(result.error)
                );

                console.error(
                    "Monitoring query failed for " + result.label + ":",
                    result.error
                );
            }
        });

        renderMonitoringSummary(records);
        renderAnnouncements(records.announcements);
        renderEvents(records.events);
        renderActivityReports(records.activityReports);
        renderFinancialReports(records.financialReports);
        renderAttendance(records.attendance, records.events);
        renderActivityLogs(records.activityLogs);

        if (failures.length) {
            showMessage(
                el.monitoringMessage,
                "Some monitoring sections could not be loaded. " +
                failures.join(" | "),
                "error"
            );
        } else {
            showMessage(
                el.monitoringMessage,
                "Monitoring records for " + unitName +
                " loaded successfully.",
                "success"
            );
        }
    }

    // --------------------------------------------------
    // REFRESH BUTTONS
    // --------------------------------------------------

    async function refreshButton(
        button,
        originalText,
        callback,
        messageElement
    ) {
        if (!button) return;

        button.disabled = true;
        button.textContent = "Refreshing...";

        try {
            await callback();
        } catch (error) {
            console.error("Refresh error:", error);

            showMessage(
                messageElement || el.dashboardMessage,
                "Refresh failed: " + getErrorMessage(error),
                "error"
            );
        } finally {
            button.disabled = false;
            button.textContent = originalText;
        }
    }

    if (el.refreshRegistrations) {
        el.refreshRegistrations.addEventListener("click", function () {
            refreshButton(
                el.refreshRegistrations,
                "Refresh",
                loadUnits,
                el.registrationMessage
            );
        });
    }

    if (el.refreshBranches) {
        el.refreshBranches.addEventListener("click", function () {
            refreshButton(
                el.refreshBranches,
                "Refresh",
                loadUnits,
                el.branchMessage
            );
        });
    }

    if (el.refreshGroups) {
        el.refreshGroups.addEventListener("click", function () {
            refreshButton(
                el.refreshGroups,
                "Refresh",
                loadUnits,
                el.groupMessage
            );
        });
    }

    if (el.refreshMemberships) {
        el.refreshMemberships.addEventListener("click", function () {
            refreshButton(
                el.refreshMemberships,
                "Refresh",
                loadUnitMemberships,
                el.membershipMessage
            );
        });
    }

    if (el.refreshMonitoring) {
        el.refreshMonitoring.addEventListener("click", function () {
            refreshButton(
                el.refreshMonitoring,
                "Refresh Monitoring",
                loadUnitMonitoring,
                el.monitoringMessage
            );
        });
    }

    // --------------------------------------------------
    // NAVIGATION
    // --------------------------------------------------

    if (el.back) {
        el.back.addEventListener("click", function () {
            window.location.href = "admin-dashboard.html";
        });
    }

    // --------------------------------------------------
    // SECURE LOGOUT
    // --------------------------------------------------

    if (el.logout) {
        el.logout.addEventListener("click", async function () {
            if (!window.confirm("Are you sure you want to log out?")) {
                return;
            }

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
                    "Unable to sign out. Please try again."
                );
            }
        });
    }

    // --------------------------------------------------
    // INITIAL PAGE LOAD
    // --------------------------------------------------

    try {
        showMessage(
            el.dashboardMessage,
            "Loading administrator directory..."
        );

        // A directory error should not block the other page modules.
        await loadPeople();

        await loadUnits();

        showMessage(
            el.dashboardMessage,
            "MUFAD community administration is ready.",
            "success"
        );
    } catch (error) {
        console.error(
            "Initial community administration loading error:",
            error
        );

        showMessage(
            el.dashboardMessage,
            "Community administration data could not be loaded: " +
            getErrorMessage(error),
            "error"
        );
    }
});
