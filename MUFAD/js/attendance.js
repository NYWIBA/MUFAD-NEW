"use strict";

document.addEventListener("DOMContentLoaded", async function () {
    const db = window.supabaseClient;
    const $ = id => document.getElementById(id);
    const message = $("attendanceMessage");
    const eventsBox = $("attendanceEvents");
    const historyBox = $("myAttendanceHistory");
    const refreshButton = $("refreshAttendanceButton");
    let user = null;
    let isAdmin = false;
    const coordinatorUnits = new Map();
    let events = [];

    function status(text, type) {
        message.textContent = text || "";
        message.className = "tool-message" + (type ? " " + type : "");
    }

    function dateTime(value) {
        if (!value) return "Not scheduled";
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? "Time unavailable" :
            new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(date);
    }

    function node(tag, className, text) {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (text !== undefined && text !== null) element.textContent = String(text);
        return element;
    }

    function empty(container, text) {
        container.replaceChildren(node("div", "tool-empty", text));
    }

    function canManage(event) {
        return isAdmin || coordinatorUnits.has(event.unit_id);
    }

    function checkInOpen(event) {
        const now = Date.now();
        const start = event.starts_at ? new Date(event.starts_at).getTime() : NaN;
        const end = event.ends_at ? new Date(event.ends_at).getTime() : NaN;
        return event.event_status === "published" && Number.isFinite(start) &&
            Number.isFinite(end) && now >= start && now <= end;
    }

    async function loadAccess() {
        const { data: admin, error: adminError } = await db.rpc("is_platform_admin");
        if (adminError) throw adminError;
        isAdmin = admin === true;

        const { data: assignments, error: assignmentError } = await db
            .from("community_unit_coordinators")
            .select("unit_id")
            .eq("user_id", user.id);
        if (assignmentError && !isAdmin) throw assignmentError;

        coordinatorUnits.clear();
        (assignments || []).forEach(row => coordinatorUnits.set(row.unit_id, true));

        if (isAdmin) {
            const { data: units, error } = await db
                .from("community_units")
                .select("id, unit_name")
                .eq("registration_status", "approved");
            if (error) throw error;
            (units || []).forEach(unit => coordinatorUnits.set(unit.id, true));
        }
    }

    async function loadHistory() {
        const { data, error } = await db
            .from("community_unit_attendance")
            .select("id, event_id, attendance_status, marked_at, community_unit_events!attendance_event_unit_fk(title, event_type, location, starts_at)")
            .eq("user_id", user.id)
            .order("marked_at", { ascending: false })
            .limit(40);
        if (error) throw error;

        historyBox.replaceChildren();
        if (!data || !data.length) {
            empty(historyBox, "Your attendance history will appear here after your first event check-in.");
            return;
        }

        data.forEach(record => {
            const row = node("div", "attendance-history-row");
            const left = node("div");
            left.append(
                node("strong", "", record.community_unit_events?.title || "Community event"),
                node("span", "", [record.community_unit_events?.event_type, record.community_unit_events?.location].filter(Boolean).join(" · ") || "Community programme"),
                node("span", "", dateTime(record.community_unit_events?.starts_at))
            );
            const right = node("div", "attendance-history-status");
            right.append(node("strong", "", String(record.attendance_status || "recorded").toUpperCase()), node("span", "", dateTime(record.marked_at)));
            row.append(left, right);
            historyBox.appendChild(row);
        });
    }

    async function loadAttendees(event, container, button) {
        button.disabled = true;
        button.textContent = "Loading…";
        try {
            const { data, error } = await db
                .from("community_unit_attendance")
                .select("id, user_id, attendee_name, attendance_status, marked_at, notes")
                .eq("event_id", event.id)
                .order("marked_at", { ascending: false });
            if (error) throw error;

            const list = node("div", "attendee-list");
            if (!data || !data.length) {
                list.textContent = "No attendance records have been recorded for this event yet.";
            } else {
                data.forEach(record => {
                    const line = node("div", "", `${record.attendee_name || (record.user_id ? "Registered member · " + record.user_id.slice(0, 8) : "Guest")} — ${String(record.attendance_status).toUpperCase()}${record.notes ? " · " + record.notes : ""}`);
                    list.appendChild(line);
                });
            }
            const old = container.querySelector(".attendee-list");
            if (old) old.remove();
            container.appendChild(list);
        } catch (error) {
            status("Unable to load event attendance: " + (error.message || "Unknown error"), "error");
        } finally {
            button.disabled = false;
            button.textContent = "View attendance";
        }
    }

    async function recordAttendance(event, form, button) {
        const formData = new FormData(form);
        const userId = String(formData.get("user_id") || "").trim() || null;
        const attendeeName = String(formData.get("attendee_name") || "").trim() || null;
        const attendanceStatus = String(formData.get("attendance_status") || "present");
        const notes = String(formData.get("notes") || "").trim() || null;

        if (!userId && !attendeeName) {
            status("Enter a registered member's account ID or a guest attendee name.", "error");
            return;
        }
        button.disabled = true;
        button.textContent = "Saving…";
        try {
            const { error } = await db.rpc("record_community_unit_attendance", {
                p_unit_id: event.unit_id,
                p_event_id: event.id,
                p_user_id: userId,
                p_attendee_name: attendeeName,
                p_attendance_status: attendanceStatus,
                p_notes: notes
            });
            if (error) throw error;
            form.reset();
            status("Attendance successfully recorded.", "success");
            await loadAttendees(event, form.closest(".attendance-card"), form.closest(".attendance-card").querySelector("[data-view-attendance]"));
            await loadHistory();
        } catch (error) {
            status(error.message || "Unable to record attendance.", "error");
        } finally {
            button.disabled = false;
            button.textContent = "Save attendance";
        }
    }

    async function checkIn(event, button) {
        button.disabled = true;
        button.textContent = "Checking in…";
        try {
            const { error } = await db.rpc("mufad_check_in_community_event", { p_event_id: event.id });
            if (error) throw error;
            status("You have successfully checked in to this event.", "success");
            await Promise.all([loadHistory(), loadEvents()]);
        } catch (error) {
            status(error.message || "Check-in could not be completed.", "error");
            button.disabled = false;
            button.textContent = "Check in";
        }
    }

    function renderEvent(event, attendedIds) {
        const card = node("article", "attendance-card");
        const top = node("div", "attendance-card-top");
        top.append(node("span", "tool-eyebrow", event.event_type || "COMMUNITY EVENT"));
        top.append(node("span", "attendance-state", String(event.event_status || "unknown").toUpperCase()));
        const title = node("h3", "", event.title || "Community event");
        const meta = node("div", "attendance-meta");
        meta.append(
            node("span", "", "Community: " + (event.community_unit_name || "Approved community unit")),
            node("span", "", "Starts: " + dateTime(event.starts_at)),
            node("span", "", "Ends: " + dateTime(event.ends_at)),
            node("span", "", "Location: " + (event.location || "To be announced"))
        );
        card.append(top, title, meta);

        const actions = node("div", "attendance-actions");
        if (attendedIds.has(event.id)) {
            actions.appendChild(node("span", "tool-tag", "CHECKED IN"));
        } else if (checkInOpen(event)) {
            const button = node("button", "tool-button primary", "Check in");
            button.type = "button";
            button.addEventListener("click", () => checkIn(event, button));
            actions.appendChild(button);
        } else if (event.event_status === "published") {
            actions.appendChild(node("span", "attendance-note", "Check-in is available during the scheduled event."));
        }

        if (canManage(event)) {
            const viewButton = node("button", "tool-button secondary", "View attendance");
            viewButton.type = "button";
            viewButton.dataset.viewAttendance = "true";
            viewButton.addEventListener("click", () => loadAttendees(event, card, viewButton));
            actions.appendChild(viewButton);
        }
        card.appendChild(actions);

        if (canManage(event)) {
            const manager = node("div", "attendance-manager");
            manager.appendChild(node("h4", "", "Record attendance for this event"));
            const form = node("form", "attendance-manager-grid");
            form.innerHTML = `
                <input name="user_id" class="wide" type="text" inputmode="text" placeholder="Registered member account ID (optional if recording a guest)">
                <input name="attendee_name" type="text" maxlength="160" placeholder="Guest attendee name (optional if using account ID)">
                <select name="attendance_status" aria-label="Attendance status"><option value="present">Present</option><option value="registered">Registered</option><option value="absent">Absent</option><option value="excused">Excused</option></select>
                <input name="notes" class="wide" type="text" maxlength="500" placeholder="Optional attendance note">
                <button class="tool-button primary wide" type="submit">Save attendance</button>`;
            form.addEventListener("submit", eventSubmit => {
                eventSubmit.preventDefault();
                recordAttendance(event, form, form.querySelector("button[type=submit]"));
            });
            manager.appendChild(form);
            card.appendChild(manager);
        }
        return card;
    }

    async function loadEvents() {
        const columns = "id, unit_id, title, description, event_type, location, starts_at, ends_at, event_status";
        let query = db.from("community_unit_events").select(columns).order("starts_at", { ascending: false }).limit(60);
        if (!isAdmin) {
            const unitIds = Array.from(coordinatorUnits.keys());
            // Ordinary members see published events through the existing RLS policy.
            // Coordinators also receive their assigned-unit events through the same policy.
            if (unitIds.length) {
                query = query.or(`event_status.eq.published,unit_id.in.(${unitIds.join(",")})`);
            } else {
                query = query.eq("event_status", "published");
            }
        }
        const { data, error } = await query;
        if (error) throw error;
        events = data || [];
        const unitIds = [...new Set(events.map(event => event.unit_id).filter(Boolean))];
        const unitNames = new Map();
        if (unitIds.length) {
            const { data: units, error: unitError } = await db
                .from("community_units")
                .select("id, unit_name")
                .in("id", unitIds);
            if (unitError) throw unitError;
            (units || []).forEach(unit => unitNames.set(unit.id, unit.unit_name));
        }
        events.forEach(event => { event.community_unit_name = unitNames.get(event.unit_id) || "Approved community unit"; });

        const { data: myRows, error: myError } = await db
            .from("community_unit_attendance")
            .select("event_id")
            .eq("user_id", user.id);
        if (myError) throw myError;
        const attendedIds = new Set((myRows || []).map(row => row.event_id));

        eventsBox.replaceChildren();
        if (!events.length) {
            empty(eventsBox, "No published community events are currently available. Approved community programmes will appear here.");
            return;
        }
        events.forEach(event => eventsBox.appendChild(renderEvent(event, attendedIds)));
    }

    async function refresh() {
        refreshButton.disabled = true;
        refreshButton.textContent = "Refreshing…";
        try {
            await Promise.all([loadEvents(), loadHistory()]);
            status("Attendance information is up to date.", "success");
        } catch (error) {
            console.error("Attendance refresh error:", error);
            status(error.message || "Unable to refresh attendance information.", "error");
        } finally {
            refreshButton.disabled = false;
            refreshButton.textContent = "Refresh";
        }
    }

    try {
        if (!db) throw new Error("MUFAD's secure database connection is unavailable.");
        const { data: sessionData, error: sessionError } = await db.auth.getSession();
        if (sessionError) throw sessionError;
        user = sessionData.session?.user;
        if (!user) {
            window.location.replace("index.html");
            return;
        }
        await loadAccess();
        await refresh();
    } catch (error) {
        console.error("Attendance initialisation error:", error);
        status(error.message || "Attendance could not be loaded.", "error");
        empty(eventsBox, "Attendance is unavailable until your account permissions and community records can be verified.");
        empty(historyBox, "Your attendance history is currently unavailable.");
    }

    refreshButton.addEventListener("click", refresh);
});
