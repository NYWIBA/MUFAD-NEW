"use strict";

document.addEventListener("DOMContentLoaded", async function () {
    const db = window.supabaseClient;
    const $ = id => document.getElementById(id);
    const messagesBox = $("chatMessages");
    const form = $("chatForm");
    const input = $("chatInput");
    const sendButton = $("sendChatButton");
    const status = $("chatMessage");
    const counter = $("chatCharacterCount");
    const reportsPanel = $("chatReportsPanel");
    const reportsList = $("chatReportsList");
    let user = null;
    let isAdmin = false;
    let channel = null;
    let loading = false;
    let pollTimer = null;

    function setStatus(text, type) {
        status.textContent = text || "";
        status.className = "tool-message" + (type ? " " + type : "");
    }

    function formatTime(value) {
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? "" :
            new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short" }).format(date);
    }

    function make(tag, className, text) {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (text !== undefined && text !== null) element.textContent = String(text);
        return element;
    }

    async function deleteMessage(id, button, reportId) {
        if (!window.confirm("Delete this message from General Chat?")) return;
        button.disabled = true;
        const { error } = await db.from("general_chat_messages").delete().eq("id", id);
        if (error) {
            setStatus(error.message || "Unable to delete this message.", "error");
            button.disabled = false;
            return;
        }
        const node = messagesBox.querySelector(`[data-message-id="${CSS.escape(id)}"]`);
        if (node) node.remove();
        if (!messagesBox.children.length) renderMessages([]);
        if (reportId) {
            const reportNode = reportsList.querySelector(`[data-report-id="${CSS.escape(reportId)}"]`);
            if (reportNode) reportNode.remove();
        }
        setStatus("Message deleted successfully.", "success");
    }

    async function reportMessage(record, button) {
        if (!window.confirm("Submit this message to MUFAD administrators for review?")) return;
        button.disabled = true;
        try {
            // The installed report policy requires message_id and reported_by.
            const { error } = await db.from("general_chat_reports").insert({
                message_id: record.id,
                reported_by: user.id
            });
            if (error) throw error;
            button.textContent = "Reported";
            setStatus("Your report has been submitted for administrator review.", "success");
        } catch (error) {
            button.disabled = false;
            setStatus(error.message || "Unable to submit this report.", "error");
        }
    }

    function appendMessage(record) {
        const empty = messagesBox.querySelector(".tool-empty");
        if (empty) empty.remove();
        const bubble = make("article", "chat-bubble" + (record.user_id === user.id ? " mine" : ""));
        bubble.dataset.messageId = record.id;
        const header = make("div", "chat-bubble-head");
        header.append(make("strong", "", record.user_id === user.id ? "You" : (record.author_name || "MUFAD Member")));
        const time = make("time", "", formatTime(record.created_at));
        time.dateTime = record.created_at || "";
        header.appendChild(time);
        const body = make("p", "", record.message);
        bubble.append(header, body);
        if (record.user_id !== user.id) {
            const report = make("button", "chat-report", "Report message");
            report.type = "button";
            report.addEventListener("click", () => reportMessage(record, report));
            bubble.appendChild(report);
        }
        if (record.user_id === user.id || isAdmin) {
            const remove = make("button", "chat-delete", "Delete message");
            remove.type = "button";
            remove.addEventListener("click", () => deleteMessage(record.id, remove));
            bubble.appendChild(remove);
        }
        messagesBox.appendChild(bubble);
    }

    function renderMessages(records) {
        messagesBox.replaceChildren();
        if (!records || !records.length) {
            messagesBox.appendChild(make("div", "tool-empty", "No messages yet. Start the conversation with a helpful greeting."));
            return;
        }
        records.forEach(appendMessage);
        messagesBox.scrollTop = messagesBox.scrollHeight;
    }

    async function loadMessages() {
        if (loading) return;
        loading = true;
        const { data, error } = await db.from("general_chat_messages")
            .select("id, user_id, author_name, message, created_at")
            .order("created_at", { ascending: true })
            .limit(150);
        loading = false;
        if (error) {
            console.error("Chat load error:", error);
            setStatus(error.message || "Chat messages could not be loaded.", "error");
            return;
        }
        renderMessages(data || []);
    }

    async function loadReports() {
        if (!isAdmin) return;
        reportsList.replaceChildren(make("div", "tool-empty", "Loading reports…"));
        const { data: reports, error } = await db.from("general_chat_reports")
            .select("id, message_id, reported_by")
            .order("id", { ascending: false })
            .limit(100);
        if (error) {
            reportsList.replaceChildren(make("div", "tool-empty", "Reports could not be loaded: " + error.message));
            return;
        }
        reportsList.replaceChildren();
        if (!reports || !reports.length) {
            reportsList.appendChild(make("div", "tool-empty", "There are no outstanding message reports."));
            return;
        }
        const messageIds = [...new Set(reports.map(row => row.message_id).filter(Boolean))];
        let messageMap = new Map();
        if (messageIds.length) {
            const { data: messages } = await db.from("general_chat_messages")
                .select("id, user_id, author_name, message")
                .in("id", messageIds);
            (messages || []).forEach(row => messageMap.set(row.id, row));
        }
        reports.forEach(report => {
            const item = make("article", "report-item");
            item.dataset.reportId = report.id;
            const reported = messageMap.get(report.message_id);
            item.appendChild(make("strong", "", "Report " + String(report.id).slice(0, 8) + " · Reporter " + String(report.reported_by || "unknown").slice(0, 8)));
            item.appendChild(make("p", "", reported ? `${reported.author_name || "MUFAD Member"}: ${reported.message}` : "The reported message is no longer available."));
            if (reported) {
                const remove = make("button", "", "Remove reported message");
                remove.type = "button";
                remove.addEventListener("click", () => deleteMessage(reported.id, remove, report.id));
                item.appendChild(remove);
            }
            reportsList.appendChild(item);
        });
    }

    input.addEventListener("input", () => {
        counter.textContent = `${input.value.length} / 2000`;
    });

    form.addEventListener("submit", async event => {
        event.preventDefault();
        const text = input.value.trim();
        if (!text) return;
        if (text.length > 2000) {
            setStatus("Messages must be 2,000 characters or fewer.", "error");
            return;
        }
        sendButton.disabled = true;
        sendButton.textContent = "Sending…";
        const { error } = await db.from("general_chat_messages").insert({ user_id: user.id, message: text });
        sendButton.disabled = false;
        sendButton.innerHTML = 'Send message <span aria-hidden="true">→</span>';
        if (error) {
            setStatus(error.message || "Your message could not be sent.", "error");
            return;
        }
        input.value = "";
        counter.textContent = "0 / 2000";
        setStatus("Message sent.", "success");
        await loadMessages();
    });

    $("refreshChatReports")?.addEventListener("click", loadReports);

    try {
        if (!db) throw new Error("MUFAD's database connection is unavailable.");
        const { data, error } = await db.auth.getSession();
        if (error) throw error;
        user = data.session?.user;
        if (!user) {
            window.location.replace("index.html");
            return;
        }
        const { data: allowed, error: accessError } = await db.rpc("mufad_can_use_general_chat");
        if (accessError) throw accessError;
        if (allowed !== true) {
            form.hidden = true;
            throw new Error("Your current MUFAD account does not have permission to use General Chat.");
        }
        const { data: admin, error: adminError } = await db.rpc("is_platform_admin");
        if (adminError) throw adminError;
        isAdmin = admin === true;
        if (isAdmin) {
            reportsPanel.hidden = false;
            await loadReports();
        }
        await loadMessages();
        if (db.channel) {
            channel = db.channel("mufad-general-chat")
                .on("postgres_changes", { event: "*", schema: "public", table: "general_chat_messages" }, loadMessages)
                .subscribe(subscriptionStatus => {
                    if (["CHANNEL_ERROR", "TIMED_OUT", "CLOSED"].includes(subscriptionStatus) && !pollTimer) {
                        pollTimer = window.setInterval(loadMessages, 20000);
                    }
                });
        } else {
            pollTimer = window.setInterval(loadMessages, 20000);
        }
        setStatus("You are connected. Keep the conversation respectful and beneficial.", "success");
    } catch (error) {
        console.error("MUFAD chat initialisation error:", error);
        setStatus(error.message || "The community chat could not be opened.", "error");
        if (!user) messagesBox.replaceChildren(make("div", "tool-empty", "Chat is unavailable until your account and database are ready."));
    }

    window.addEventListener("beforeunload", () => {
        if (pollTimer) window.clearInterval(pollTimer);
        if (channel && db.removeChannel) db.removeChannel(channel);
    });
});
