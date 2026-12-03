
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
    let canReviewReports = false;

    let channel = null;
    let loading = false;
    let pollTimer = null;


    // --------------------------------------------------
    // STATUS
    // --------------------------------------------------

    function setStatus(message, type) {

        status.textContent = message || "";

        status.className =
            "tool-message" + (type ? " " + type : "");
    }


    // --------------------------------------------------
    // DATE FORMATTING
    // --------------------------------------------------

    function formatTime(value) {

        const date = new Date(value);

        return Number.isNaN(date.getTime())
            ? ""
            : new Intl.DateTimeFormat("en-NG", {
                dateStyle: "medium",
                timeStyle: "short"
            }).format(date);
    }


    // --------------------------------------------------
    // SAFE ELEMENT CREATION
    // --------------------------------------------------

    function make(tag, className, text) {

        const node = document.createElement(tag);

        if (className) {
            node.className = className;
        }

        if (text !== undefined && text !== null) {
            node.textContent = String(text);
        }

        return node;
    }


    // --------------------------------------------------
    // ACTION BUTTON
    // --------------------------------------------------

    function actionButton(label, className, handler) {

        const button = make(
            "button",
            className || "",
            label
        );

        button.type = "button";

        button.addEventListener("click", handler);

        return button;
    }


    // --------------------------------------------------
    // HIDE AND RESTORE MESSAGES
    // --------------------------------------------------

    async function setMessageVisibility(record, hidden) {

        let reason = null;

        if (isAdmin) {

            reason = window.prompt(
                hidden
                    ? "Why are you hiding this message? (3–500 characters)"
                    : "Why are you restoring this message? (3–500 characters)",

                hidden
                    ? "Community guidelines violation"
                    : "Reviewed and approved for restoration"
            );

            if (reason === null) {
                return;
            }

            reason = reason.trim();

            if (reason.length < 3 || reason.length > 500) {

                setStatus(
                    "Please enter a reason between 3 and 500 characters.",
                    "error"
                );

                return;
            }

        } else if (
            !hidden ||
            !window.confirm(
                "Remove your message from the conversation? A platform administrator can still restore it."
            )
        ) {

            return;
        }


        const { error } = await db.rpc(
            "mufad_set_general_chat_message_visibility",
            {
                p_message_id: record.id,
                p_hidden: hidden,
                p_reason: reason
            }
        );


        if (error) {

            setStatus(
                error.message || "The message could not be updated.",
                "error"
            );

            return;
        }


        setStatus(
            hidden
                ? "Message hidden. Its content and report history have been retained."
                : "Message restored.",
            "success"
        );

        await loadMessages();

        if (canReviewReports) {
            await loadReports();
        }
    }


    // --------------------------------------------------
    // REPORT A MESSAGE
    // --------------------------------------------------

    async function reportMessage(record, button) {

        const reason = window.prompt(
            "Why are you reporting this message? Please provide at least 3 characters."
        );

        if (reason === null) {
            return;
        }

        const cleanReason = reason.trim();

        if (
            cleanReason.length < 3 ||
            cleanReason.length > 500
        ) {

            setStatus(
                "A report reason must contain between 3 and 500 characters.",
                "error"
            );

            return;
        }


        button.disabled = true;


        const { error } = await db
            .from("general_chat_reports")
            .insert({
                message_id: record.id,
                reported_by: user.id,
                reason: cleanReason
            });


        if (error) {

            button.disabled = false;

            setStatus(
                error.code === "23505"
                    ? "You have already reported this message."
                    : (error.message || "Unable to submit your report."),
                "error"
            );

            return;
        }


        button.textContent = "Reported";
        button.disabled = true;

        setStatus(
            "Your report has been submitted for review.",
            "success"
        );

        if (canReviewReports) {
            await loadReports();
        }
    }


    // --------------------------------------------------
    // DISPLAY MESSAGES
    // --------------------------------------------------

    function appendMessage(record) {

        const bubble = make(
            "article",
            "chat-bubble" +
            (record.user_id === user.id ? " mine" : "") +
            (record.is_hidden ? " chat-hidden-message" : "")
        );

        bubble.dataset.messageId = record.id;


        const header = make("div", "chat-bubble-head");

        header.append(
            make(
                "strong",
                "",
                record.user_id === user.id
                    ? "You"
                    : (record.author_name || "MUFAD Member")
            )
        );


        const time = make(
            "time",
            "",
            formatTime(record.created_at)
        );

        time.dateTime = record.created_at || "";

        header.appendChild(time);


        const body = make("p", "", record.message);

        bubble.append(header, body);


        // Hidden message notice

        if (record.is_hidden) {

            bubble.appendChild(
                make(
                    "p",
                    "chat-hidden-note",
                    "Hidden from ordinary members · visible to moderators"
                )
            );
        }


        // Report other users' visible messages

        if (
            record.user_id !== user.id &&
            !record.is_hidden
        ) {

            bubble.appendChild(
                actionButton(
                    "Report message",
                    "chat-report",
                    () => reportMessage(
                        record,
                        bubble.querySelector(".chat-report")
                    )
                )
            );
        }


        // Platform administrator controls

        if (isAdmin && record.is_hidden) {

            bubble.appendChild(
                actionButton(
                    "Restore message",
                    "chat-restore",
                    () => setMessageVisibility(record, false)
                )
            );

        } else if (isAdmin && !record.is_hidden) {

            bubble.appendChild(
                actionButton(
                    "Hide message",
                    "chat-delete",
                    () => setMessageVisibility(record, true)
                )
            );

        }

        // Ordinary users may hide only their own messages.

        else if (
            !isAdmin &&
            record.user_id === user.id &&
            !record.is_hidden
        ) {

            bubble.appendChild(
                actionButton(
                    "Remove my message",
                    "chat-delete",
                    () => setMessageVisibility(record, true)
                )
            );
        }


        messagesBox.appendChild(bubble);
    }


    // --------------------------------------------------
    // RENDER MESSAGES
    // --------------------------------------------------

    function renderMessages(records) {

        messagesBox.replaceChildren();

        if (!records || !records.length) {

            messagesBox.appendChild(
                make(
                    "div",
                    "tool-empty",
                    "No messages yet. Start the conversation with a helpful greeting."
                )
            );

            return;
        }


        records.forEach(appendMessage);

        messagesBox.scrollTop = messagesBox.scrollHeight;
    }


    // --------------------------------------------------
    // LOAD MESSAGES
    // --------------------------------------------------

    async function loadMessages() {

        if (loading) {
            return;
        }

        loading = true;

        try {

            const { data, error } = await db
                .from("general_chat_messages")
                .select(
                    "id,user_id,author_name,message,created_at,is_hidden,hidden_at,hidden_by,hidden_reason"
                )
                .order("created_at", {
                    ascending: false
                })
                .limit(150);


            if (error) {
                throw error;
            }

            renderMessages((data || []).reverse());

        } catch (error) {

            console.error(
                "General Chat load error:",
                error
            );

            setStatus(
                error.message || "Chat messages could not be loaded.",
                "error"
            );

        } finally {

            loading = false;
        }
    }


    // --------------------------------------------------
    // REVIEW A REPORT
    // --------------------------------------------------

    async function reviewReport(report, newStatus, button) {

        button.disabled = true;

        const { error } = await db.rpc(
            "mufad_review_general_chat_report",
            {
                p_report_id: report.id,
                p_status: newStatus
            }
        );


        if (error) {

            button.disabled = false;

            setStatus(
                error.message || "The report could not be updated.",
                "error"
            );

            return;
        }


        setStatus(
            "Report marked as " + newStatus + ".",
            "success"
        );

        await loadReports();
    }


    // --------------------------------------------------
    // LOAD REPORTS
    // --------------------------------------------------

    async function loadReports() {

        if (!canReviewReports) {
            return;
        }

        reportsList.replaceChildren(
            make("div", "tool-empty", "Loading reports…")
        );


        const { data: reports, error } = await db
            .from("general_chat_reports")
            .select(
                "id,message_id,reported_by,reason,report_status,created_at,reviewed_at"
            )
            .order("created_at", {
                ascending: false
            })
            .limit(100);


        if (error) {

            reportsList.replaceChildren(
                make(
                    "div",
                    "tool-empty",
                    "Reports could not be loaded: " + error.message
                )
            );

            return;
        }


        reportsList.replaceChildren();


        if (!reports || !reports.length) {

            reportsList.appendChild(
                make(
                    "div",
                    "tool-empty",
                    "There are no reports to review."
                )
            );

            return;
        }


        const ids = [
            ...new Set(
                reports
                    .map(row => row.message_id)
                    .filter(Boolean)
            )
        ];


        const messageMap = new Map();


        if (ids.length) {

            const { data: messages, error: messageError } = await db
                .from("general_chat_messages")
                .select(
                    "id,user_id,author_name,message,is_hidden"
                )
                .in("id", ids);


            if (!messageError) {

                (messages || []).forEach(row => {
                    messageMap.set(row.id, row);
                });
            }
        }


        reports.forEach(report => {

            const item = make("article", "report-item");

            item.dataset.reportId = report.id;

            const reported = messageMap.get(report.message_id);


            item.appendChild(
                make(
                    "strong",
                    "",
                    "Report " +
                    report.id.slice(0, 8) +
                    " · " +
                    report.report_status.toUpperCase()
                )
            );


            item.appendChild(
                make("p", "", "Reason: " + report.reason)
            );


            item.appendChild(
                make(
                    "p",
                    "",
                    reported
                        ? `${reported.author_name || "MUFAD Member"}: ${reported.message}`
                        : "The reported message is unavailable."
                )
            );


            item.appendChild(
                make(
                    "small",
                    "",
                    "Submitted " + formatTime(report.created_at)
                )
            );


            if (report.report_status === "pending") {

                item.appendChild(
                    actionButton(
                        "Mark reviewed",
                        "chat-review",
                        () => reviewReport(
                            report,
                            "reviewed",
                            item.querySelector(".chat-review")
                        )
                    )
                );


                item.appendChild(
                    actionButton(
                        "Dismiss report",
                        "chat-dismiss",
                        () => reviewReport(
                            report,
                            "dismissed",
                            item.querySelector(".chat-dismiss")
                        )
                    )
                );

            } else if (report.reviewed_at) {

                item.appendChild(
                    make(
                        "p",
                        "",
                        "Reviewed " + formatTime(report.reviewed_at)
                    )
                );
            }


            // Only platform administrators can hide or restore messages.

            if (isAdmin && reported) {

                if (reported.is_hidden) {

                    item.appendChild(
                        actionButton(
                            "Restore reported message",
                            "chat-restore",
                            () => setMessageVisibility(reported, false)
                        )
                    );

                } else {

                    item.appendChild(
                        actionButton(
                            "Hide reported message",
                            "chat-delete",
                            () => setMessageVisibility(reported, true)
                        )
                    );
                }
            }


            reportsList.appendChild(item);
        });
    }


    // --------------------------------------------------
    // CHARACTER COUNTER
    // --------------------------------------------------

    input.addEventListener("input", () => {

        counter.textContent =
            `${input.value.length} / 2000`;
    });


    // --------------------------------------------------
    // SEND MESSAGE
    // --------------------------------------------------

    form.addEventListener("submit", async event => {

        event.preventDefault();

        const message = input.value.trim();

        if (!message) {
            return;
        }

        if (message.length > 2000) {

            setStatus(
                "Messages must be 2,000 characters or fewer.",
                "error"
            );

            return;
        }


        sendButton.disabled = true;
        sendButton.textContent = "Sending…";


        try {

            const { error } = await db
                .from("general_chat_messages")
                .insert({
                    user_id: user.id,
                    message
                });


            if (error) {
                throw error;
            }


            input.value = "";

            counter.textContent = "0 / 2000";

            setStatus("Message sent.", "success");

            await loadMessages();

        } catch (error) {

            setStatus(
                error.message || "Your message could not be sent.",
                "error"
            );

        } finally {

            sendButton.disabled = false;
            sendButton.textContent = "Send message →";
        }
    });


    // --------------------------------------------------
    // REFRESH REPORTS
    // --------------------------------------------------

    $("refreshChatReports")?.addEventListener(
        "click",
        loadReports
    );


    // --------------------------------------------------
    // INITIALISE GENERAL CHAT
    // --------------------------------------------------

    try {

        if (!db) {

            throw new Error(
                "MUFAD's database connection is unavailable."
            );
        }


        const { data, error } =
            await db.auth.getSession();


        if (error) {
            throw error;
        }


        user = data.session?.user;


        if (!user) {

            window.location.replace("index.html");

            return;
        }


        // Check authenticated access.

        const {
            data: allowed,
            error: accessError
        } = await db.rpc(
            "mufad_can_use_general_chat"
        );


        if (accessError) {
            throw accessError;
        }

        if (allowed !== true) {

            throw new Error(
                "Your account cannot access General Chat."
            );
        }


        // Verify permissions directly from the database.

        const [
            { data: admin, error: adminError },
            { data: moderator, error: moderatorError }
        ] = await Promise.all([

            db.rpc("is_platform_admin"),

            db.rpc(
                "mufad_can_moderate_general_chat_reports"
            )

        ]);


        if (adminError) {
            throw adminError;
        }

        if (moderatorError) {
            throw moderatorError;
        }


        isAdmin = admin === true;

        canReviewReports = moderator === true;


        // Show reports panel only to authorised reviewers.

        if (canReviewReports) {

            reportsPanel.hidden = false;

            $("chatReportsDescription").textContent =
                isAdmin
                    ? "Review reports and use reversible message moderation. Every moderation action is logged."
                    : "Review reports across the shared community conversation. Message removal and restoration are reserved for platform administrators.";

            await loadReports();
        }


        await loadMessages();


        // --------------------------------------------------
        // REALTIME UPDATES
        // --------------------------------------------------

        if (db.channel) {

            channel = db
                .channel("mufad-general-chat")

                .on(
                    "postgres_changes",
                    {
                        event: "*",
                        schema: "public",
                        table: "general_chat_messages"
                    },
                    loadMessages
                )

                .on(
                    "postgres_changes",
                    {
                        event: "*",
                        schema: "public",
                        table: "general_chat_reports"
                    },
                    () => {
                        if (canReviewReports) {
                            loadReports();
                        }
                    }
                )

                .subscribe(subscriptionStatus => {

                    if (
                        [
                            "CHANNEL_ERROR",
                            "TIMED_OUT",
                            "CLOSED"
                        ].includes(subscriptionStatus) &&
                        !pollTimer
                    ) {

                        pollTimer = window.setInterval(
                            () => {

                                loadMessages();

                                if (canReviewReports) {
                                    loadReports();
                                }

                            },
                            20000
                        );
                    }
                });

        } else {

            pollTimer = window.setInterval(
                () => {

                    loadMessages();

                    if (canReviewReports) {
                        loadReports();
                    }

                },
                20000
            );
        }


        setStatus(
            "You are connected. Keep the conversation respectful and beneficial.",
            "success"
        );


    } catch (error) {

        console.error(
            "MUFAD General Chat initialisation error:",
            error
        );

        setStatus(
            error.message || "The community chat could not be opened.",
            "error"
        );

        if (!user) {

            messagesBox.replaceChildren(
                make(
                    "div",
                    "tool-empty",
                    "Chat is unavailable until your account and database are ready."
                )
            );
        }
    }


    // --------------------------------------------------
    // CLEAN UP
    // --------------------------------------------------

    window.addEventListener("beforeunload", () => {

        if (pollTimer) {
            window.clearInterval(pollTimer);
        }

        if (channel && db?.removeChannel) {
            db.removeChannel(channel);
        }
    });

});
