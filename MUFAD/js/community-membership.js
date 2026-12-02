
(() => {
    "use strict";

    const db = window.supabaseClient;

    const $ = (id) => document.getElementById(id);

    const state = {
        user: null,
        units: [],
        memberships: [],
        nasfatUnit: null,
        loading: false
    };

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, (character) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }

    function showMessage(elementId, message, type = "") {
        const element = $(elementId);
        if (!element) return;

        element.textContent = message;
        element.className = "message" + (type ? " " + type : "");
    }

    function setButton(buttonId, text, disabled) {
        const button = $(buttonId);
        if (!button) return;

        button.textContent = text;
        button.disabled = disabled;
    }

    function normalise(value) {
        return String(value ?? "").trim().toLowerCase().replace(/\s+/g, " ");
    }

    function findMembership(unitId) {
        return state.memberships.find(
            membership => membership.unit_id === unitId
        );
    }

    function statusLabel(status) {
        const safeStatus = escapeHTML(status || "unknown");
        return `<span class="status ${safeStatus}">${safeStatus}</span>`;
    }

    function membershipButton(unit) {
        const membership = findMembership(unit.id);

        if (membership) {
            if (membership.membership_status === "approved") {
                return `<button class="button secondary" disabled>Already a member</button>`;
            }

            if (membership.membership_status === "pending") {
                return `<button class="button secondary" disabled>Request pending</button>`;
            }

            if (membership.membership_status === "suspended") {
                return `<button class="button secondary" disabled>Membership suspended</button>`;
            }
        }

        return `
            <button
                class="button join-unit-button"
                data-unit-id="${escapeHTML(unit.id)}"
                type="button"
            >
                ${membership?.membership_status === "rejected" ? "Request Again" : "Join This Community"}
            </button>
        `;
    }

    async function loadMemberships() {
        const { data, error } = await db
            .from("community_unit_memberships")
            .select(`
                id,
                unit_id,
                user_id,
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
            .eq("user_id", state.user.id)
            .order("joined_at", { ascending: false });

        if (error) throw error;

        state.memberships = data || [];
    }

    async function loadUnits() {
        const { data, error } = await db
            .from("community_units")
            .select(`
                id,
                unit_type,
                unit_name,
                country,
                state,
                city,
                description
            `)
            .eq("registration_status", "approved")
            .order("unit_name", { ascending: true });

        if (error) throw error;

        state.units = data || [];

        state.nasfatUnit = state.units.find(unit =>
            normalise(unit.unit_name) === "nasfat iba" &&
            normalise(unit.country) === "nigeria" &&
            normalise(unit.state) === "lagos" &&
            normalise(unit.city) === "iba"
        ) || null;
    }

    function renderNasfat() {
        const button = $("joinNasfatButton");
        const message = $("nasfatMessage");

        if (!state.nasfatUnit) {
            button.disabled = true;
            button.textContent = "Currently Unavailable";
            message.textContent =
                "The NASFAT IBA community could not be found in the approved community directory. Please contact the platform administrator.";
            return;
        }

        const membership = findMembership(state.nasfatUnit.id);

        if (membership?.membership_status === "approved") {
            button.disabled = true;
            button.textContent = "Already a Member";
            message.textContent =
                "Your NASFAT IBA membership is already approved.";
            message.className = "message success";
            return;
        }

        if (membership?.membership_status === "pending") {
            button.disabled = true;
            button.textContent = "Request Pending";
            message.textContent =
                "Your NASFAT IBA membership request is awaiting review.";
            return;
        }

        if (membership?.membership_status === "suspended") {
            button.disabled = true;
            button.textContent = "Membership Suspended";
            message.textContent =
                "Your membership is currently suspended. Please contact your community administrator.";
            return;
        }

        button.disabled = false;
        button.textContent =
            membership?.membership_status === "rejected"
                ? "Request NASFAT IBA Membership Again"
                : "Join NASFAT IBA";

        message.textContent =
            "Your request will be sent for membership approval.";
    }

    function renderDirectory() {
        const searchTerm = normalise($("communitySearch").value);
        const typeFilter = $("communityTypeFilter").value;

        const filteredUnits = state.units.filter(unit => {
            // NASFAT IBA has its own dedicated joining section.
            if (state.nasfatUnit && unit.id === state.nasfatUnit.id) {
                return false;
            }

            if (typeFilter !== "all" && unit.unit_type !== typeFilter) {
                return false;
            }

            const searchable = normalise([
                unit.unit_name,
                unit.country,
                unit.state,
                unit.city,
                unit.description
            ].join(" "));

            return searchable.includes(searchTerm);
        });

        const list = $("communityList");

        if (!filteredUnits.length) {
            list.innerHTML = `
                <div class="empty-state">
                    No matching approved communities were found.
                    If your community is not registered, you can submit
                    a registration application below.
                </div>
            `;
            return;
        }

        list.innerHTML = filteredUnits.map(unit => `
            <article class="unit-card">
                <h3>${escapeHTML(unit.unit_name)}</h3>

                <div class="unit-meta">
                    <span class="tag">${escapeHTML(unit.unit_type)}</span>
                    <span class="tag">
                        ${escapeHTML(unit.city)}, ${escapeHTML(unit.state)}
                    </span>
                    <span class="tag">${escapeHTML(unit.country)}</span>
                </div>

                ${unit.description
                    ? `<p>${escapeHTML(unit.description)}</p>`
                    : ""
                }

                <div style="margin-top:13px">
                    ${membershipButton(unit)}
                </div>
            </article>
        `).join("");
    }

    function renderMyMemberships() {
        const list = $("myMembershipList");

        if (!state.memberships.length) {
            list.innerHTML = `
                <div class="empty-state">
                    You have not submitted a community membership request yet.
                </div>
            `;
            showMessage("myMembershipMessage", "No membership records found.");
            return;
        }

        showMessage(
            "myMembershipMessage",
            `${state.memberships.length} membership record(s) found.`
        );

        list.innerHTML = state.memberships.map(membership => {
            const unit = membership.community_units || {};
            const approved = membership.membership_status === "approved";

            return `
                <article class="unit-card">
                    <h3>${escapeHTML(unit.unit_name || "Community")}</h3>

                    <p>
                        ${escapeHTML(unit.city || "")}
                        ${unit.state ? ", " + escapeHTML(unit.state) : ""}
                        ${unit.country ? ", " + escapeHTML(unit.country) : ""}
                    </p>

                    <div class="unit-meta">
                        ${statusLabel(membership.membership_status)}
                        <span class="tag">
                            ${escapeHTML(unit.unit_type || "Community")}
                        </span>
                    </div>

                    ${membership.membership_status === "pending"
                        ? "<p>Your membership request is awaiting review.</p>"
                        : ""
                    }

                    ${membership.membership_status === "rejected"
                        ? "<p>Your previous request was rejected. You may submit another request if appropriate.</p>"
                        : ""
                    }

                    ${membership.membership_status === "suspended"
                        ? "<p>This membership is suspended. Contact the community administrator for assistance.</p>"
                        : ""
                    }

                    ${approved
                        ? `<button class="button secondary open-dashboard-button" type="button">Open Dashboard</button>`
                        : ""
                    }
                </article>
            `;
        }).join("");
    }

    async function requestMembership(unitId, isNasfat = false) {
        if (state.loading) return;

        const unit = state.units.find(item => item.id === unitId);

        if (!unit) {
            showMessage(
                isNasfat ? "nasfatMessage" : "directoryMessage",
                "This community is not available.",
                "error"
            );
            return;
        }

        const existing = findMembership(unitId);

        if (existing && existing.membership_status !== "rejected") {
            showMessage(
                isNasfat ? "nasfatMessage" : "directoryMessage",
                "A membership request or membership already exists for this community.",
                "error"
            );
            return;
        }

        const confirmed = window.confirm(
            `Submit a membership request to ${unit.unit_name}?`
        );

        if (!confirmed) return;

        state.loading = true;

        if (isNasfat) {
            setButton("joinNasfatButton", "Submitting...", true);
        }

        try {
            const { data, error } = await db.rpc(
                "request_community_unit_membership",
                { p_unit_id: unitId }
            );

            if (error) throw error;

            await loadMemberships();

            renderNasfat();
            renderDirectory();
            renderMyMemberships();

            showMessage(
                isNasfat ? "nasfatMessage" : "directoryMessage",
                "Your membership request has been submitted successfully. It is awaiting approval.",
                "success"
            );

        } catch (error) {
            console.error("Membership request error:", error);

            showMessage(
                isNasfat ? "nasfatMessage" : "directoryMessage",
                error.message || "Unable to submit your membership request.",
                "error"
            );

            renderNasfat();

        } finally {
            state.loading = false;
        }
    }

    async function registerCommunity(event) {
        event.preventDefault();

        if (state.loading) return;

        const unitType = $("unitType").value;
        const unitName = $("unitName").value.trim();
        const country = $("country").value.trim();
        const stateName = $("state").value.trim();
        const city = $("city").value.trim();
        const description = $("description").value.trim();

        if (!unitType || !unitName || !country || !stateName || !city) {
            showMessage(
                "registrationMessage",
                "Please complete all required fields.",
                "error"
            );
            return;
        }

        if (
            normalise(unitName) === "nasfat iba" &&
            normalise(country) === "nigeria" &&
            normalise(stateName) === "lagos" &&
            normalise(city) === "iba"
        ) {
            showMessage(
                "registrationMessage",
                "NASFAT IBA is already registered. Please use the dedicated NASFAT IBA membership option above.",
                "error"
            );
            return;
        }

        const duplicate = state.units.find(unit =>
            unit.unit_type === unitType &&
            normalise(unit.unit_name) === normalise(unitName) &&
            normalise(unit.country) === normalise(country) &&
            normalise(unit.state) === normalise(stateName) &&
            normalise(unit.city) === normalise(city)
        );

        if (duplicate) {
            showMessage(
                "registrationMessage",
                "This community is already registered and approved. Please use the community directory to request membership.",
                "error"
            );
            return;
        }

        const confirmed = window.confirm(
            `Submit "${unitName}" as a new ${unitType} for administrator review?`
        );

        if (!confirmed) return;

        state.loading = true;
        setButton("registerButton", "Submitting...", true);
        showMessage("registrationMessage", "Submitting your application...");

        try {
            const { data, error } = await db.rpc(
                "register_community_unit",
                {
                    p_unit_type: unitType,
                    p_unit_name: unitName,
                    p_country: country,
                    p_state: stateName,
                    p_city: city,
                    p_description: description || null
                }
            );

            if (error) throw error;

            $("registrationForm").reset();
            $("country").value = "Nigeria";

            showMessage(
                "registrationMessage",
                "Your community registration application has been submitted. It will remain pending until reviewed by the platform administrator.",
                "success"
            );

        } catch (error) {
            console.error("Community registration error:", error);

            showMessage(
                "registrationMessage",
                error.message || "Unable to submit the registration application. Check whether this community is already registered.",
                "error"
            );

        } finally {
            state.loading = false;
            setButton("registerButton", "Submit Registration", false);
        }
    }

    async function initialise() {
        if (!db) {
            showMessage(
                "pageMessage",
                "The MUFAD database connection could not be loaded. Please check js/supabase.js.",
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

            showMessage("pageMessage", "Loading your community information...");

            await Promise.all([
                loadUnits(),
                loadMemberships()
            ]);

            renderNasfat();
            renderDirectory();
            renderMyMemberships();

            showMessage(
                "pageMessage",
                "Your community membership centre is ready.",
                "success"
            );

            showMessage(
                "directoryMessage",
                `${state.units.length} approved community record(s) available.`
            );

        } catch (error) {
            console.error("Membership centre initialisation error:", error);

            showMessage(
                "pageMessage",
                error.message || "Unable to load the membership centre. Please refresh the page.",
                "error"
            );

            showMessage(
                "directoryMessage",
                "The community directory could not be loaded.",
                "error"
            );
        }
    }

    $("joinNasfatButton").addEventListener("click", () => {
        if (state.nasfatUnit) {
            requestMembership(state.nasfatUnit.id, true);
        }
    });

    $("communitySearch").addEventListener("input", renderDirectory);
    $("communityTypeFilter").addEventListener("change", renderDirectory);

    $("communityList").addEventListener("click", event => {
        const button = event.target.closest(".join-unit-button");
        if (!button) return;

        requestMembership(button.dataset.unitId);
    });

    $("myMembershipList").addEventListener("click", event => {
        const button = event.target.closest(".open-dashboard-button");
        if (!button) return;

        window.location.href = "dashboard.html";
    });

    $("registrationForm").addEventListener("submit", registerCommunity);

    $("backButton").addEventListener("click", () => {
        window.location.href = "dashboard.html";
    });

    $("logoutButton").addEventListener("click", async () => {
        const confirmed = window.confirm("Are you sure you want to log out?");
        if (!confirmed) return;

        const { error } = await db.auth.signOut();

        if (error) {
            alert(error.message || "Unable to log out.");
            return;
        }

        window.location.href = "index.html";
    });

    $("clearFormButton").addEventListener("click", () => {
        setTimeout(() => {
            $("country").value = "Nigeria";
            showMessage("registrationMessage", "");
        }, 0);
    });

    initialise();
})();
