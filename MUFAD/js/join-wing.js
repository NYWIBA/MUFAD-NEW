
document.addEventListener("DOMContentLoaded", async function () {

    "use strict";

    const form = document.getElementById("joinWingForm");
    const wingSelect = document.getElementById("wingSelect");
    const branchSelect = document.getElementById("branchSelect");
    const groupSelect = document.getElementById("groupSelect");
    const joinButton = document.getElementById("joinWingButton");
    const message = document.getElementById("joinMessage");

    let currentUser = null;

    // =====================================================
    // MESSAGE DISPLAY
    // =====================================================

    function showMessage(text, success = false) {

        message.textContent = text;

        message.style.color = success
            ? "#168B4B"
            : "#c62828";
    }

    // =====================================================
    // COMMUNITY SELECTION CONTROLS
    // =====================================================

    function updateSelectionControls() {

        if (branchSelect.value) {
            groupSelect.disabled = true;
        } else {
            groupSelect.disabled = false;
        }

        if (groupSelect.value) {
            branchSelect.disabled = true;
        } else {
            branchSelect.disabled = false;
        }
    }

    branchSelect.addEventListener(
        "change",
        updateSelectionControls
    );

    groupSelect.addEventListener(
        "change",
        updateSelectionControls
    );

    // =====================================================
    // DISABLE FORM CONTROLS
    // =====================================================

    function disableAllControls() {

        wingSelect.disabled = true;
        branchSelect.disabled = true;
        groupSelect.disabled = true;
        joinButton.disabled = true;
    }

    function enableAllControls() {

        wingSelect.disabled = false;
        branchSelect.disabled = false;
        groupSelect.disabled = false;
        joinButton.disabled = false;

        updateSelectionControls();
    }

    // =====================================================
    // MEMBERSHIP INFORMATION
    // =====================================================

    async function getWingName(wingId) {

        const { data: wing, error } =
            await supabaseClient
                .from("youth_wings")
                .select("wing_name")
                .eq("id", wingId)
                .maybeSingle();

        if (error) throw error;

        return wing?.wing_name || "Youth Wing";
    }

    async function showPendingMembership(membership) {

        const wingName = await getWingName(
            membership.wing_id
        );

        const community = membership.branch_name
            ? "Branch: " + membership.branch_name
            : "Group: " + membership.group_name;

        showMessage(
            "MEMBERSHIP REQUEST PENDING\n\n" +
            "Youth Wing: " + wingName + "\n" +
            community + "\n\n" +
            "Your membership request has been received. " +
            "Please wait for your Youth Wing administrator " +
            "to review and approve your application.",
            true
        );

        disableAllControls();
    }

    // =====================================================
    // INITIALIZE PAGE
    // =====================================================

    async function initializePage() {

        try {

            const {
                data: sessionData,
                error: sessionError
            } = await supabaseClient.auth.getSession();

            if (sessionError) throw sessionError;

            currentUser = sessionData.session?.user;

            if (!currentUser) {

                window.location.href = "login.html";
                return;
            }

            // -------------------------------------------------
            // VERIFY ACCOUNT CATEGORY
            // -------------------------------------------------

            const {
                data: account,
                error: accountError
            } = await supabaseClient
                .from("account_types")
                .select("account_type")
                .eq("user_id", currentUser.id)
                .maybeSingle();

            if (accountError) throw accountError;

            if (
                !account ||
                account.account_type !== "nasfat_member"
            ) {

                showMessage(
                    "This page is only available to NASFAT Youth Member accounts."
                );

                disableAllControls();
                return;
            }

            // -------------------------------------------------
            // LOAD MEMBER'S OWN MEMBERSHIPS
            // -------------------------------------------------

            const {
                data: existingMemberships,
                error: membershipError
            } = await supabaseClient
                .from("wing_memberships")
                .select(
                    "id, wing_id, membership_status, branch_name, group_name"
                )
                .eq("user_id", currentUser.id);

            if (membershipError) throw membershipError;

            const memberships = existingMemberships || [];

            // -------------------------------------------------
            // PENDING MEMBERSHIP
            // -------------------------------------------------

            const pendingMembership = memberships.find(
                item => item.membership_status === "pending"
            );

            if (pendingMembership) {

                await showPendingMembership(
                    pendingMembership
                );

                return;
            }

            // -------------------------------------------------
            // SUSPENDED MEMBERSHIP
            // -------------------------------------------------

            const suspendedMembership = memberships.find(
                item => item.membership_status === "suspended"
            );

            if (suspendedMembership) {

                const wingName = await getWingName(
                    suspendedMembership.wing_id
                );

                showMessage(
                    "YOUR MEMBERSHIP IS SUSPENDED\n\n" +
                    "Youth Wing: " + wingName + "\n\n" +
                    "Your membership is currently suspended. " +
                    "Please contact your Youth Wing administrator " +
                    "for assistance."
                );

                disableAllControls();
                return;
            }

            // -------------------------------------------------
            // APPROVED MEMBERSHIP
            // -------------------------------------------------

            const approvedMembership = memberships.find(
                item => item.membership_status === "approved"
            );

            if (approvedMembership) {

                const {
                    data: profile,
                    error: profileError
                } = await supabaseClient
                    .from("member_profiles")
                    .select("user_id, wing_id")
                    .eq("user_id", currentUser.id)
                    .maybeSingle();

                if (profileError) throw profileError;

                if (
                    profile &&
                    profile.wing_id === approvedMembership.wing_id
                ) {

                    window.location.replace("dashboard.html");
                    return;
                }

                showMessage(
                    "Your Youth Wing membership has been approved. " +
                    "Please complete your member profile to continue.",
                    true
                );

                disableAllControls();

                setTimeout(function () {

                    window.location.replace(
                        "profile-setup.html"
                    );

                }, 1500);

                return;
            }

            // -------------------------------------------------
            // NO ACTIVE MEMBERSHIP
            // -------------------------------------------------

            // Rejected membership requests do not prevent
            // members from submitting a new request.

            await loadYouthWings();

            enableAllControls();

        } catch (error) {

            console.error(
                "Join Wing initialization error:",
                error
            );

            showMessage(
                error.message ||
                "Unable to load the membership page."
            );
        }
    }

    // =====================================================
    // LOAD APPROVED YOUTH WINGS
    // =====================================================

    async function loadYouthWings() {

        const {
            data: wings,
            error
        } = await supabaseClient
            .from("youth_wings")
            .select(
                "id, wing_name, country, state, city, branch_name"
            )
            .eq("registration_status", "approved")
            .order("wing_name", {
                ascending: true
            });

        if (error) throw error;

        wingSelect.innerHTML =
            '<option value="">Choose your Youth Wing</option>';

        if (!wings || wings.length === 0) {

            wingSelect.innerHTML =
                '<option value="">No approved Youth Wings available</option>';

            showMessage(
                "There are currently no approved Youth Wings available for membership requests."
            );

            disableAllControls();
            return;
        }

        wings.forEach(function (wing) {

            const option = document.createElement("option");

            option.value = wing.id;

            const location = [
                wing.city,
                wing.state,
                wing.country
            ].filter(Boolean).join(", ");

            option.textContent =
                wing.wing_name +
                (wing.branch_name
                    ? " — " + wing.branch_name
                    : "") +
                (location
                    ? " (" + location + ")"
                    : "");

            wingSelect.appendChild(option);
        });
    }

    // =====================================================
    // SUBMIT MEMBERSHIP REQUEST
    // =====================================================

    if (form) {

        form.addEventListener(
            "submit",
            async function (event) {

                event.preventDefault();

                if (!currentUser) {
                    showMessage(
                        "Please sign in before submitting your request."
                    );
                    return;
                }

                const selectedWing = wingSelect.value;
                const selectedBranch = branchSelect.value;
                const selectedGroup = groupSelect.value;

                if (!selectedWing) {

                    showMessage(
                        "Please select a Youth Wing."
                    );

                    return;
                }

                if (!selectedBranch && !selectedGroup) {

                    showMessage(
                        "Please select either your Branch or your Group."
                    );

                    return;
                }

                if (selectedBranch && selectedGroup) {

                    showMessage(
                        "You can only select a Branch or a Group, not both."
                    );

                    return;
                }

                try {

                    joinButton.disabled = true;
                    joinButton.textContent = "Submitting...";

                    showMessage("");

                    const { error } =
                        await supabaseClient.rpc(
                            "request_wing_membership",
                            {
                                p_wing_id: selectedWing,
                                p_branch_name: selectedBranch || null,
                                p_group_name: selectedGroup || null
                            }
                        );

                    if (error) throw error;

                    // -------------------------------------------------
                    // DISPLAY THE SUBMITTED REQUEST
                    // -------------------------------------------------

                    const wingName = await getWingName(
                        selectedWing
                    );

                    const community = selectedBranch
                        ? "Branch: " + selectedBranch
                        : "Group: " + selectedGroup;

                    showMessage(
                        "MEMBERSHIP REQUEST SUBMITTED\n\n" +
                        "Youth Wing: " + wingName + "\n" +
                        community + "\n\n" +
                        "Your request has been submitted successfully. " +
                        "Please wait for your Youth Wing administrator " +
                        "to review your application.",
                        true
                    );

                    disableAllControls();

                    joinButton.textContent =
                        "Request Submitted";

                } catch (error) {

                    console.error(
                        "Membership request error:",
                        error
                    );

                    showMessage(
                        error.message ||
                        "Unable to submit your membership request."
                    );

                    joinButton.disabled = false;

                    joinButton.textContent =
                        "Submit Membership Request";
                }
            }
        );
    }

    // =====================================================
    // START PAGE
    // =====================================================

    await initializePage();

});
