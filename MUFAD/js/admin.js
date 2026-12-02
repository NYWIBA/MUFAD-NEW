
document.addEventListener("DOMContentLoaded", async function () {
    const supabaseClient = window.supabaseClient;

    if (!supabaseClient) {
        console.error("Supabase client is not initialized. Check script loading order.");
        alert("Connection error. Please refresh the page.");
        return;
    }

    const logoutButton = document.getElementById("adminLogoutButton");

    const announcementForm = document.getElementById("announcementForm");
    const announcementList = document.getElementById("announcementsList");
    const announcementMessage = document.getElementById("announcementMessage");
    const saveAnnouncementButton = document.getElementById("saveAnnouncementButton");

    const eventForm = document.getElementById("eventForm");
    const eventsList = document.getElementById("eventsList");
    const eventMessage = document.getElementById("eventMessage");
    const saveEventButton = document.getElementById("saveEventButton");

    const audioForm = document.getElementById("audioForm");
    const audioList = document.getElementById("audioList");
    const audioMessage = document.getElementById("audioMessage");
    const saveAudioButton = document.getElementById("saveAudioButton");

    // MEMBER MANAGEMENT ELEMENTS
    const adminMembersList = document.getElementById("adminMembersList");
    const adminMemberCount = document.getElementById("adminMemberCount");
    const adminMemberSearch = document.getElementById("adminMemberSearch");
    const adminMembersMessage = document.getElementById("adminMembersMessage");
    const refreshMembersButton = document.getElementById("refreshMembersButton");

    // MEMBERSHIP REQUEST ELEMENTS
    const pendingMembershipCount =
        document.getElementById("pendingMembershipCount");

    const membershipRequestsMessage =
        document.getElementById("membershipRequestsMessage");

    const membershipRequestsList =
        document.getElementById("membershipRequestsList");

    const refreshMembershipRequestsButton =
        document.getElementById("refreshMembershipRequestsButton");

    const AUDIO_BUCKET = "nyw-iba-audio";
    const MAX_AUDIO_SIZE = 50 * 1024 * 1024;

    const FALLBACK_IMAGE = "images/nasfat-iba-logo.png";

    const allowedAudioTypes = [
        "audio/mpeg",
        "audio/mp4",
        "audio/aac",
        "audio/ogg",
        "audio/wav",
        "audio/x-wav"
    ];

    let memberRecords = [];
    let membershipRequests = [];

    // AUTHENTICATION

    const {
        data: { user },
        error: authError
    } = await supabaseClient.auth.getUser();

    if (authError || !user) {
        window.location.replace("login.html");
        return;
    }

    // ADMINISTRATOR VERIFICATION

    const { data: admin, error: adminError } =
        await supabaseClient
            .from("admin_users")
            .select("role")
            .eq("user_id", user.id)
            .maybeSingle();

    if (adminError || !admin || admin.role !== "admin") {
        alert("Administrator access is required.");
        window.location.replace("dashboard.html");
        return;
    }

    // GENERAL HELPERS

    function showMessage(element, message, success = false) {
        if (!element) return;

        element.textContent = message;
        element.style.color = success ? "#168B4B" : "#d93025";
    }

    function formatDate(date) {
        const value = new Date(date);

        if (Number.isNaN(value.getTime())) {
            return "Date unavailable";
        }

        return value.toLocaleString("en-NG", {
            dateStyle: "medium",
            timeStyle: "short"
        });
    }

    function createElement(tag, className, content) {
        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (content !== undefined) {
            element.textContent = content;
        }

        return element;
    }

    // =========================================================
    // MEMBERSHIP REQUEST MANAGEMENT
    // =========================================================

    function displayMembershipRequests() {
        if (!membershipRequestsList) return;

        membershipRequestsList.replaceChildren();

        if (pendingMembershipCount) {
            pendingMembershipCount.textContent =
                membershipRequests.length;
        }

        if (membershipRequests.length === 0) {
            membershipRequestsList.appendChild(
                createElement(
                    "p",
                    "admin-message",
                    "There are currently no pending membership requests."
                )
            );

            return;
        }

        membershipRequests.forEach(function (request) {
            const card = createElement(
                "article",
                "admin-member-card"
            );

            const applicantName =
                request.full_name || "Name not available";

            const wingName =
                request.wing_name || "Youth Wing not available";

            card.appendChild(
                createElement("h3", "", applicantName)
            );

            card.appendChild(
                createElement(
                    "p",
                    "",
                    "Youth Wing: " + wingName
                )
            );

            card.appendChild(
                createElement(
                    "p",
                    "",
                    "Phone: " + (request.phone || "Not provided")
                )
            );

            card.appendChild(
                createElement(
                    "p",
                    "",
                    "Branch: " + (request.branch_name || "Not provided")
                )
            );

            card.appendChild(
                createElement(
                    "p",
                    "",
                    "Group: " + (request.group_name || "Not provided")
                )
            );

            card.appendChild(
                createElement(
                    "p",
                    "",
                    "Request date: " + formatDate(request.requested_at)
                )
            );

            const buttonContainer = createElement(
                "div",
                "membership-request-actions"
            );

            // APPROVE BUTTON

            const approveButton = createElement(
                "button",
                "admin-button",
                "Approve"
            );

            approveButton.type = "button";

            approveButton.addEventListener("click", async function () {
                const confirmed = window.confirm(
                    "Approve " + applicantName +
                    "'s membership request to " + wingName + "?"
                );

                if (!confirmed) return;

                approveButton.disabled = true;
                rejectButton.disabled = true;
                approveButton.textContent = "Approving...";

                try {
                    const { error } =
                        await supabaseClient.rpc(
                            "review_wing_membership",
                            {
                                p_membership_id: request.membership_id,
                                p_decision: "approved"
                            }
                        );

                    if (error) throw error;

                    alert("Membership request approved successfully.");

                    await loadMembershipRequests();

                } catch (error) {
                    console.error(
                        "Membership approval error:",
                        error
                    );

                    alert(
                        "The membership request could not be approved: " +
                        error.message
                    );

                    approveButton.disabled = false;
                    rejectButton.disabled = false;
                    approveButton.textContent = "Approve";
                }
            });

            // REJECT BUTTON

            const rejectButton = createElement(
                "button",
                "admin-button admin-delete-button",
                "Reject"
            );

            rejectButton.type = "button";

            rejectButton.addEventListener("click", async function () {
                const confirmed = window.confirm(
                    "Are you sure you want to reject " +
                    applicantName + "'s membership request?"
                );

                if (!confirmed) return;

                approveButton.disabled = true;
                rejectButton.disabled = true;
                rejectButton.textContent = "Rejecting...";

                try {
                    const { error } =
                        await supabaseClient.rpc(
                            "review_wing_membership",
                            {
                                p_membership_id: request.membership_id,
                                p_decision: "rejected"
                            }
                        );

                    if (error) throw error;

                    alert("Membership request rejected successfully.");

                    await loadMembershipRequests();

                } catch (error) {
                    console.error(
                        "Membership rejection error:",
                        error
                    );

                    alert(
                        "The membership request could not be rejected: " +
                        error.message
                    );

                    approveButton.disabled = false;
                    rejectButton.disabled = false;
                    rejectButton.textContent = "Reject";
                }
            });

            buttonContainer.append(
                approveButton,
                rejectButton
            );

            card.appendChild(buttonContainer);

            membershipRequestsList.appendChild(card);
        });
    }

    async function loadMembershipRequests() {
        if (membershipRequestsMessage) {
            membershipRequestsMessage.textContent =
                "Loading membership requests...";

            membershipRequestsMessage.style.color = "";
        }

        if (membershipRequestsList) {
            membershipRequestsList.replaceChildren();
        }

        if (pendingMembershipCount) {
            pendingMembershipCount.textContent = "Loading...";
        }

        try {
            const { data, error } =
                await supabaseClient.rpc(
                    "get_pending_membership_requests"
                );

            if (error) throw error;

            membershipRequests = data || [];

            if (pendingMembershipCount) {
                pendingMembershipCount.textContent =
                    membershipRequests.length;
            }

            if (membershipRequestsMessage) {
                membershipRequestsMessage.textContent =
                    membershipRequests.length === 1
                        ? "1 pending membership request."
                        : membershipRequests.length +
                          " pending membership requests.";

                membershipRequestsMessage.style.color = "#168B4B";
            }

            displayMembershipRequests();

        } catch (error) {
            console.error(
                "Membership requests loading error:",
                error
            );

            membershipRequests = [];

            if (pendingMembershipCount) {
                pendingMembershipCount.textContent = "Unavailable";
            }

            if (membershipRequestsMessage) {
                showMessage(
                    membershipRequestsMessage,
                    "Unable to load membership requests. Please refresh."
                );
            }

            if (membershipRequestsList) {
                membershipRequestsList.replaceChildren();

                membershipRequestsList.appendChild(
                    createElement(
                        "p",
                        "admin-message",
                        "Membership requests could not be loaded."
                    )
                );
            }
        }
    }

    if (refreshMembershipRequestsButton) {
        refreshMembershipRequestsButton.addEventListener(
            "click",
            async function () {
                refreshMembershipRequestsButton.disabled = true;

                refreshMembershipRequestsButton.textContent =
                    "Refreshing...";

                await loadMembershipRequests();

                refreshMembershipRequestsButton.disabled = false;

                refreshMembershipRequestsButton.textContent =
                    "Refresh Requests";
            }
        );
    }

    // =========================================================
    // MEMBER MANAGEMENT
    // =========================================================

    function displayMembers() {
        if (!adminMembersList) return;

        adminMembersList.replaceChildren();

        const searchTerm = adminMemberSearch
            ? adminMemberSearch.value.trim().toLowerCase()
            : "";

        const filteredMembers = memberRecords.filter(function (member) {
            const searchableText = [
                member.full_name,
                member.profession,
                member.educational_level,
                member.institution,
                member.skills,
                member.state,
                member.city
            ].join(" ").toLowerCase();

            return searchableText.includes(searchTerm);
        });

        if (adminMemberCount) {
            adminMemberCount.textContent =
                memberRecords.length +
                (memberRecords.length === 1
                    ? " registered member"
                    : " registered members");
        }

        if (filteredMembers.length === 0) {
            adminMembersList.appendChild(
                createElement(
                    "p",
                    "admin-message",
                    memberRecords.length === 0
                        ? "No member records are available yet."
                        : "No members match your search."
                )
            );

            return;
        }

        filteredMembers.forEach(function (member) {
            const card = createElement(
                "article",
                "admin-member-card"
            );

            const photo = document.createElement("img");

            photo.src = member.profile_picture_url || FALLBACK_IMAGE;
            photo.alt = member.full_name + "'s profile picture";

            photo.onerror = function () {
                photo.onerror = null;
                photo.src = FALLBACK_IMAGE;
            };

            const name = createElement("h4", "", member.full_name);

            const profession = createElement(
                "p", "", "Profession: " + (member.profession || "Not provided")
            );

            const education = createElement(
                "p", "", "Education: " + (member.educational_level || "Not provided")
            );

            const institution = createElement(
                "p", "", "Institution: " + (member.institution || "Not provided")
            );

            const location = createElement(
                "p",
                "",
                "Location: " +
                [member.city, member.state].filter(Boolean).join(", ")
            );

            const skills = createElement(
                "p", "", "Skills: " + (member.skills || "Not provided")
            );

            card.append(
                photo,
                name,
                profession,
                education,
                institution,
                location,
                skills
            );

            if (member.age !== null && member.age !== undefined) {
                card.appendChild(
                    createElement("p", "", "Age: " + member.age)
                );
            }

            // DELETE PROFILE BUTTON

            const deleteProfileButton = document.createElement("button");

            deleteProfileButton.type = "button";
            deleteProfileButton.className = "admin-button admin-delete-button";
            deleteProfileButton.textContent = "Delete Profile";

            deleteProfileButton.addEventListener("click", async function () {
                const confirmed = window.confirm(
                    "Delete " + member.full_name +
                    "'s profile?\n\nTheir Google login account will remain active."
                );

                if (!confirmed) return;

                deleteProfileButton.disabled = true;
                deleteProfileButton.textContent = "Deleting...";

                try {
                    const { data: pictureURL, error } =
                        await supabaseClient.rpc(
                            "delete_member_profile",
                            {
                                target_user_id: member.user_id
                            }
                        );

                    if (error) throw error;

                    // Remove the member's stored profile picture.

                    if (pictureURL) {
                        try {
                            const marker = "/member-avatars/";
                            const position = pictureURL.indexOf(marker);

                            if (position !== -1) {
                                const filePath = decodeURIComponent(
                                    pictureURL.substring(
                                        position + marker.length
                                    ).split("?")[0]
                                );

                                if (filePath.startsWith(member.user_id + "/")) {
                                    const { error: storageError } =
                                        await supabaseClient.storage
                                            .from("member-avatars")
                                            .remove([filePath]);

                                    if (storageError) {
                                        console.error(
                                            "Profile picture cleanup failed:",
                                            storageError
                                        );
                                    }
                                }
                            }
                        } catch (pictureError) {
                            console.error(
                                "Profile picture cleanup failed:",
                                pictureError
                            );
                        }
                    }

                    const memberIndex = memberRecords.findIndex(
                        item => item.user_id === member.user_id
                    );

                    if (memberIndex !== -1) {
                        memberRecords.splice(memberIndex, 1);
                    }

                    displayMembers();

                    alert("Member profile deleted successfully.");

                } catch (error) {
                    console.error("Profile deletion error:", error);

                    alert(
                        "The profile could not be deleted. Please try again."
                    );

                    deleteProfileButton.disabled = false;
                    deleteProfileButton.textContent = "Delete Profile";
                }
            });

            card.appendChild(deleteProfileButton);

            // PERMANENT ACCOUNT DELETION BUTTON

            const deleteAccountButton = document.createElement("button");

            deleteAccountButton.type = "button";
            deleteAccountButton.className = "admin-button admin-delete-button";
            deleteAccountButton.textContent = "Delete Account Permanently";

            deleteAccountButton.addEventListener("click", async function () {
                const confirmed = window.confirm(
                    "WARNING!\n\nPermanently delete " +
                    member.full_name +
                    "'s profile AND Google login account?\n\n" +
                    "This action cannot be undone."
                );

                if (!confirmed) return;

                const secondConfirmation = window.confirm(
                    "Are you absolutely sure? The member will no longer be able to sign in with this account."
                );

                if (!secondConfirmation) return;

                deleteAccountButton.disabled = true;
                deleteAccountButton.textContent = "Deleting Account...";

                try {
                    const { data, error } =
                        await supabaseClient.functions.invoke(
                            "delete-member-account",
                            {
                                body: {
                                    target_user_id: member.user_id
                                }
                            }
                        );

                    if (error) throw error;

                    if (!data || !data.success) {
                        throw new Error(
                            data?.error || "Account deletion failed."
                        );
                    }

                    const memberIndex = memberRecords.findIndex(
                        item => item.user_id === member.user_id
                    );

                    if (memberIndex !== -1) {
                        memberRecords.splice(memberIndex, 1);
                    }

                    displayMembers();

                    alert(
                        data.avatarCleanupWarning
                            ? "The login account and profile were deleted, but the profile picture could not be removed."
                            : "The member's profile and login account have been permanently deleted."
                    );

                } catch (error) {
                    console.error("Permanent account deletion error:", error);

                    alert(
                        "The account could not be deleted. Please try again."
                    );

                    deleteAccountButton.disabled = false;
                    deleteAccountButton.textContent =
                        "Delete Account Permanently";
                }
            });

            card.appendChild(deleteAccountButton);

            adminMembersList.appendChild(card);
        });
    }

    async function loadMemberDirectory() {
        if (adminMembersMessage) {
            adminMembersMessage.textContent =
                "Loading membership records...";
        }

        if (adminMembersList) {
            adminMembersList.replaceChildren();
        }

        if (adminMemberCount) {
            adminMemberCount.textContent = "Loading...";
        }

        const { data, error } =
            await supabaseClient.rpc("get_member_directory");

        if (error) {
            console.error("Member directory error:", error);

            memberRecords = [];

            if (adminMemberCount) {
                adminMemberCount.textContent = "Unavailable";
            }

            showMessage(
                adminMembersMessage,
                "Unable to load member records. Please try again."
            );

            return;
        }

        memberRecords = data || [];

        const countElement =
            document.getElementById("totalMembers");

        if (countElement) {
            countElement.textContent = memberRecords.length;
        }

        if (adminMembersMessage) {
            adminMembersMessage.textContent =
                memberRecords.length + " member records loaded.";

            adminMembersMessage.style.color = "#168B4B";
        }

        displayMembers();
    }

    if (adminMemberSearch) {
        adminMemberSearch.addEventListener("input", function () {
            displayMembers();
        });
    }

    if (refreshMembersButton) {
        refreshMembersButton.addEventListener("click", async function () {
            refreshMembersButton.disabled = true;
            refreshMembersButton.textContent = "Refreshing...";

            await loadMemberDirectory();

            refreshMembersButton.disabled = false;
            refreshMembersButton.textContent = "Refresh Members";
        });
    }

    // =========================================================
    // ANNOUNCEMENTS
    // =========================================================

    async function loadAnnouncements() {
        if (!announcementList) return;

        announcementList.textContent = "Loading announcements...";

        const { data, error } =
            await supabaseClient
                .from("announcements")
                .select("id, title, content, is_published, created_at")
                .order("created_at", { ascending: false });

        if (error) {
            console.error("Announcement loading error:", error);

            announcementList.textContent =
                "Unable to load announcements.";

            return;
        }

        const announcements = data || [];

        const countElement =
            document.getElementById("totalAnnouncements");

        if (countElement) {
            countElement.textContent = announcements.length;
        }

        announcementList.replaceChildren();

        if (announcements.length === 0) {
            announcementList.textContent =
                "No announcements have been created yet.";

            return;
        }

        announcements.forEach(function (announcement) {
            const item = createElement(
                "article",
                "admin-announcement-item"
            );

            item.append(
                createElement("h3", "", announcement.title),
                createElement("p", "", announcement.content),
                createElement(
                    "small",
                    "",
                    "Created: " + formatDate(announcement.created_at)
                ),
                createElement(
                    "p",
                    "",
                    announcement.is_published ? "Published" : "Draft"
                )
            );

            const deleteButton = createElement(
                "button",
                "",
                "Delete"
            );

            deleteButton.type = "button";

            deleteButton.addEventListener("click", async function () {
                if (!confirm("Delete this announcement?")) return;

                deleteButton.disabled = true;

                const { error: deleteError } =
                    await supabaseClient
                        .from("announcements")
                        .delete()
                        .eq("id", announcement.id);

                if (deleteError) {
                    console.error(deleteError);
                    alert("Announcement could not be deleted.");

                    deleteButton.disabled = false;
                    return;
                }

                await loadAnnouncements();
            });

            item.appendChild(deleteButton);
            announcementList.appendChild(item);
        });
    }

    if (announcementForm) {
        announcementForm.addEventListener("submit", async function (event) {
            event.preventDefault();

            const title =
                document.getElementById("announcementTitle").value.trim();

            const content =
                document.getElementById("announcementContent").value.trim();

            const publish =
                document.getElementById("publishAnnouncement").checked;

            if (!title || !content) {
                showMessage(
                    announcementMessage,
                    "Please enter a title and announcement."
                );

                return;
            }

            saveAnnouncementButton.disabled = true;
            saveAnnouncementButton.textContent = "Saving...";

            const { error } =
                await supabaseClient
                    .from("announcements")
                    .insert({
                        title: title,
                        content: content,
                        created_by: user.id,
                        is_published: publish
                    });

            if (error) {
                console.error("ANNOUNCEMENT SAVE ERROR:", error);

                showMessage(
                    announcementMessage,
                    "Announcement could not be saved: " + error.message
                );

            } else {
                announcementForm.reset();

                showMessage(
                    announcementMessage,
                    publish
                        ? "Announcement published successfully."
                        : "Announcement saved as a draft.",
                    true
                );

                await loadAnnouncements();
            }

            saveAnnouncementButton.disabled = false;
            saveAnnouncementButton.textContent = "Save Announcement";
        });
    }

    // =========================================================
    // EVENTS
    // =========================================================

    async function loadEvents() {
        if (!eventsList) return;

        eventsList.textContent = "Loading events...";

        const { data, error } =
            await supabaseClient
                .from("events")
                .select("*")
                .order("starts_at", { ascending: true });

        if (error) {
            console.error("Events loading error:", error);

            eventsList.textContent = "Unable to load events.";

            return;
        }

        const events = data || [];

        const countElement = document.getElementById("totalEvents");

        if (countElement) {
            countElement.textContent = events.length;
        }

        eventsList.replaceChildren();

        if (events.length === 0) {
            eventsList.textContent = "No events have been created yet.";

            return;
        }

        events.forEach(function (eventItem) {
            const item = createElement(
                "article",
                "admin-announcement-item"
            );

            item.append(
                createElement("h3", "", eventItem.title),
                createElement("p", "", eventItem.description),
                createElement("p", "", "Location: " + eventItem.location),
                createElement(
                    "p",
                    "",
                    "Starts: " + formatDate(eventItem.starts_at)
                ),
                createElement(
                    "p",
                    "",
                    eventItem.is_published ? "Published" : "Draft"
                )
            );

            if (eventItem.ends_at) {
                item.appendChild(
                    createElement(
                        "p",
                        "",
                        "Ends: " + formatDate(eventItem.ends_at)
                    )
                );
            }

            const deleteButton = createElement("button", "", "Delete");
            deleteButton.type = "button";

            deleteButton.addEventListener("click", async function () {
                if (!confirm("Delete this event?")) return;

                deleteButton.disabled = true;

                const { error: deleteError } =
                    await supabaseClient
                        .from("events")
                        .delete()
                        .eq("id", eventItem.id);

                if (deleteError) {
                    console.error(deleteError);
                    alert("Event could not be deleted.");

                    deleteButton.disabled = false;
                    return;
                }

                await loadEvents();
            });

            item.appendChild(deleteButton);
            eventsList.appendChild(item);
        });
    }

    if (eventForm) {
        eventForm.addEventListener("submit", async function (event) {
            event.preventDefault();

            const title =
                document.getElementById("eventTitle").value.trim();

            const description =
                document.getElementById("eventDescription").value.trim();

            const location =
                document.getElementById("eventLocation").value.trim();

            const startValue =
                document.getElementById("eventStart").value;

            const endValue =
                document.getElementById("eventEnd").value;

            const publish =
                document.getElementById("publishEvent").checked;

            if (!title || !description || !location || !startValue) {
                showMessage(
                    eventMessage,
                    "Please complete all required event details."
                );

                return;
            }

            const startDate = new Date(startValue);
            const endDate = endValue ? new Date(endValue) : null;

            if (
                Number.isNaN(startDate.getTime()) ||
                (endDate && Number.isNaN(endDate.getTime()))
            ) {
                showMessage(eventMessage, "Please enter valid event dates.");
                return;
            }

            if (endDate && endDate <= startDate) {
                showMessage(
                    eventMessage,
                    "The ending time must be after the starting time."
                );

                return;
            }

            saveEventButton.disabled = true;
            saveEventButton.textContent = "Saving...";

            const { error } =
                await supabaseClient
                    .from("events")
                    .insert({
                        title: title,
                        description: description,
                        location: location,
                        starts_at: startDate.toISOString(),
                        ends_at: endDate ? endDate.toISOString() : null,
                        created_by: user.id,
                        is_published: publish
                    });

            if (error) {
                console.error("EVENT SAVE ERROR:", error);

                showMessage(
                    eventMessage,
                    "Event could not be saved: " + error.message
                );

            } else {
                eventForm.reset();

                showMessage(
                    eventMessage,
                    publish
                        ? "Event published successfully."
                        : "Event saved as a draft.",
                    true
                );

                await loadEvents();
            }

            saveEventButton.disabled = false;
            saveEventButton.textContent = "Save Event";
        });
    }

    // =========================================================
    // AUDIO LIBRARY
    // =========================================================

    async function loadAudio() {
        if (!audioList) return;

        audioList.textContent = "Loading audio library...";

        const { data, error } =
            await supabaseClient
                .from("audio_library")
                .select("*")
                .order("created_at", { ascending: false });

        if (error) {
            console.error("Audio loading error:", error);

            audioList.textContent = "Unable to load audio library.";

            return;
        }

        const audioRecords = data || [];

        const countElement = document.getElementById("totalAudio");

        if (countElement) {
            countElement.textContent = audioRecords.length;
        }

        audioList.replaceChildren();

        if (audioRecords.length === 0) {
            audioList.textContent = "No audio has been uploaded yet.";

            return;
        }

        for (const audioItem of audioRecords) {
            const item = createElement(
                "article",
                "admin-announcement-item"
            );

            item.append(
                createElement("h3", "", audioItem.title),
                createElement("p", "", audioItem.category),
                createElement("p", "", audioItem.description || ""),
                createElement(
                    "p",
                    "",
                    audioItem.is_published ? "Published" : "Draft"
                )
            );

            const { data: signedData, error: signedError } =
                await supabaseClient.storage
                    .from(AUDIO_BUCKET)
                    .createSignedUrl(audioItem.audio_url, 3600);

            if (signedError) {
                console.error("Audio playback link error:", signedError);

                item.appendChild(
                    createElement("p", "", "Playback link unavailable.")
                );

            } else {
                const player = document.createElement("audio");

                player.controls = true;
                player.preload = "none";
                player.src = signedData.signedUrl;

                item.appendChild(player);
            }

            const deleteButton = createElement("button", "", "Delete Audio");
            deleteButton.type = "button";

            deleteButton.addEventListener("click", async function () {
                if (!confirm("Delete this audio and its stored file?")) {
                    return;
                }

                deleteButton.disabled = true;

                const { error: recordError } =
                    await supabaseClient
                        .from("audio_library")
                        .delete()
                        .eq("id", audioItem.id);

                if (recordError) {
                    console.error(recordError);

                    alert("Audio record could not be deleted.");

                    deleteButton.disabled = false;
                    return;
                }

                const { error: fileError } =
                    await supabaseClient.storage
                        .from(AUDIO_BUCKET)
                        .remove([audioItem.audio_url]);

                if (fileError) {
                    console.error("Audio file cleanup error:", fileError);

                    alert(
                        "The audio record was deleted, but its storage file could not be removed."
                    );
                }

                await loadAudio();
            });

            item.appendChild(deleteButton);
            audioList.appendChild(item);
        }
    }

    // =========================================================
    // UPLOAD AUDIO
    // =========================================================

    if (audioForm) {
        audioForm.addEventListener("submit", async function (event) {
            event.preventDefault();

            const title =
                document.getElementById("audioTitle").value.trim();

            const description =
                document.getElementById("audioDescription").value.trim();

            const category =
                document.getElementById("audioCategory").value;

            const fileInput =
                document.getElementById("audioFile");

            const file = fileInput.files[0];

            const durationValue =
                document.getElementById("audioDuration").value;

            const publish =
                document.getElementById("publishAudio").checked;

            if (!title || !category || !file) {
                showMessage(
                    audioMessage,
                    "Please enter a title, category and audio file."
                );

                return;
            }

            if (!allowedAudioTypes.includes(file.type)) {
                showMessage(
                    audioMessage,
                    "Unsupported audio format. Please choose an accepted audio file."
                );

                return;
            }

            if (file.size > MAX_AUDIO_SIZE) {
                showMessage(
                    audioMessage,
                    "The audio file exceeds the 50 MB limit."
                );

                return;
            }

            if (
                durationValue &&
                (!Number.isInteger(Number(durationValue)) ||
                 Number(durationValue) < 1)
            ) {
                showMessage(
                    audioMessage,
                    "Please enter a valid duration in seconds."
                );

                return;
            }

            saveAudioButton.disabled = true;
            saveAudioButton.textContent = "Uploading...";

            showMessage(audioMessage, "Uploading audio...", true);

            const safeFileName = file.name
                .replace(/[^a-zA-Z0-9._-]/g, "_");

            const filePath =
                user.id + "/" + Date.now() + "-" + safeFileName;

            const { error: uploadError } =
                await supabaseClient.storage
                    .from(AUDIO_BUCKET)
                    .upload(filePath, file, {
                        contentType: file.type,
                        upsert: false
                    });

            if (uploadError) {
                console.error("Audio upload error:", uploadError);

                showMessage(
                    audioMessage,
                    "Audio upload failed. Please try again."
                );

                saveAudioButton.disabled = false;
                saveAudioButton.textContent = "Upload Audio";

                return;
            }

            const { error: recordError } =
                await supabaseClient
                    .from("audio_library")
                    .insert({
                        title: title,
                        description: description || null,
                        category: category,
                        audio_url: filePath,
                        duration_seconds: durationValue
                            ? Number(durationValue)
                            : null,
                        uploaded_by: user.id,
                        is_published: publish
                    });

            if (recordError) {
                console.error("Audio record error:", recordError);

                const { error: cleanupError } =
                    await supabaseClient.storage
                        .from(AUDIO_BUCKET)
                        .remove([filePath]);

                if (cleanupError) {
                    console.error("Audio cleanup error:", cleanupError);
                }

                showMessage(
                    audioMessage,
                    "The file uploaded, but its library record could not be saved."
                );

            } else {
                audioForm.reset();

                showMessage(
                    audioMessage,
                    publish
                        ? "Audio uploaded and published successfully."
                        : "Audio uploaded and saved as a draft.",
                    true
                );

                await loadAudio();
            }

            saveAudioButton.disabled = false;
            saveAudioButton.textContent = "Upload Audio";
        });
    }

    // =========================================================
    // LOGOUT
    // =========================================================

    if (logoutButton) {
        logoutButton.addEventListener("click", async function () {
            logoutButton.disabled = true;
            logoutButton.textContent = "Logging out...";

            const { error } =
                await supabaseClient.auth.signOut();

            if (error) {
                console.error(error);

                alert("Unable to log out. Please try again.");

                logoutButton.disabled = false;
                logoutButton.textContent = "Log Out";

                return;
            }

            window.location.replace("login.html");
        });
    }

    // =========================================================
    // LOAD ADMIN DASHBOARD INFORMATION
    // =========================================================

    await Promise.all([
        loadMembershipRequests(),
        loadMemberDirectory(),
        loadAnnouncements(),
        loadEvents(),
        loadAudio()
    ]);

});
