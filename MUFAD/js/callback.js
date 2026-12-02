
"use strict";

// ======================================================
// MUFAD — GOOGLE AUTHENTICATION CALLBACK
// Supports MUFAD community accounts and appointed
// Youth Wing administrators.
// Preserves existing NYW IBA database records.
// ======================================================

document.addEventListener("DOMContentLoaded", async function () {

    const ACCOUNT_TYPE_KEY = "mufad_pending_account_type";
    const AUTH_INTENT_KEY = "mufad_auth_intent";

    const db = window.supabaseClient;

    // --------------------------------------------------
    // PAGE DISPLAY
    // --------------------------------------------------

    function showMessage(heading, description) {

        document.body.innerHTML = "";

        const main = document.createElement("main");

        main.style.cssText = `
            min-height:100vh;
            display:grid;
            place-items:center;
            padding:25px;
            background:#F7F5ED;
            font-family:"Segoe UI",Arial,sans-serif;
        `;

        const card = document.createElement("section");

        card.style.cssText = `
            width:100%;
            max-width:420px;
            padding:35px 25px;
            border-radius:22px;
            background:#FFFFFF;
            text-align:center;
            box-shadow:0 12px 40px rgba(7,92,53,.09);
        `;

        const emblem = document.createElement("div");
        emblem.textContent = "M";

        emblem.style.cssText = `
            width:65px;
            height:65px;
            display:grid;
            place-items:center;
            margin:0 auto 20px;
            border-radius:19px;
            background:#075C35;
            color:#F7F5ED;
            font-size:28px;
            font-weight:800;
        `;

        const title = document.createElement("h2");
        title.textContent = heading;

        title.style.cssText = `
            margin-bottom:13px;
            color:#075C35;
            font-size:23px;
        `;

        const paragraph = document.createElement("p");
        paragraph.textContent = description;

        paragraph.style.cssText = `
            color:#718078;
            font-size:14px;
            line-height:1.8;
        `;

        const link = document.createElement("a");
        link.href = "index.html";
        link.textContent = "Return to MUFAD";

        link.style.cssText = `
            display:inline-block;
            margin-top:24px;
            padding:13px 22px;
            border-radius:12px;
            background:#075C35;
            color:white;
            font-size:14px;
            font-weight:700;
            text-decoration:none;
        `;

        card.append(emblem, title, paragraph, link);
        main.appendChild(card);
        document.body.appendChild(main);
    }

    function goTo(page) {
        window.location.replace(page);
    }

    function clearPendingRegistration() {
        localStorage.removeItem(ACCOUNT_TYPE_KEY);
        localStorage.removeItem(AUTH_INTENT_KEY);
    }

    // --------------------------------------------------
    // VERIFY YOUTH WING ADMINISTRATOR
    // --------------------------------------------------

    async function verifyYouthWingAdministrator(userId) {

        const {
            data: appointments,
            error: appointmentError
        } = await db
            .from("wing_admins")
            .select("wing_id, role")
            .eq("user_id", userId);

        if (appointmentError) throw appointmentError;

        if (!appointments || appointments.length === 0) {
            return false;
        }

        if (appointments.length > 1) {
            throw new Error(
                "Multiple Youth Wing administrator appointments were found for this account. Please contact the platform administrator."
            );
        }

        const appointment = appointments[0];

        // Verify the appointment against the database permission
        // function for this exact Youth Wing.
        const {
            data: hasPermission,
            error: permissionError
        } = await db.rpc("is_wing_admin", {
            target_wing_id: appointment.wing_id
        });

        if (permissionError) throw permissionError;

        if (hasPermission !== true) {
            throw new Error(
                "Your Youth Wing administrator permission could not be verified. Please contact the platform administrator."
            );
        }

        // Confirm that the appointed Youth Wing is approved.
        const {
            data: wing,
            error: wingError
        } = await db
            .from("youth_wings")
            .select("id, registration_status")
            .eq("id", appointment.wing_id)
            .maybeSingle();

        if (wingError) throw wingError;

        if (
            !wing ||
            wing.registration_status !== "approved"
        ) {
            throw new Error(
                "Your appointed Youth Wing is not currently approved for management."
            );
        }

        return true;
    }

    // --------------------------------------------------
    // MAIN AUTHENTICATION FLOW
    // --------------------------------------------------

    try {

        if (!db) {
            throw new Error(
                "MUFAD could not connect to its authentication service. Please refresh the page."
            );
        }

        const authIntent =
            localStorage.getItem(AUTH_INTENT_KEY);

        const requestedType =
            localStorage.getItem(ACCOUNT_TYPE_KEY);

        // Retrieve the authenticated Google session.
        const {
            data: sessionData,
            error: sessionError
        } = await db.auth.getSession();

        if (sessionError) throw sessionError;

        const user = sessionData.session?.user;

        if (!user) {
            clearPendingRegistration();
            goTo("index.html");
            return;
        }

        // --------------------------------------------------
        // CHECK PLATFORM ADMINISTRATOR
        // --------------------------------------------------

        const {
            data: adminRecord,
            error: adminError
        } = await db
            .from("admin_users")
            .select("role")
            .eq("user_id", user.id)
            .maybeSingle();

        if (adminError) throw adminError;

        if (adminRecord?.role === "admin") {
            clearPendingRegistration();
            goTo("admin-dashboard.html");
            return;
        }

        // --------------------------------------------------
        // CHECK PLATFORM OWNER
        // --------------------------------------------------

        const {
            data: ownerRecord,
            error: ownerError
        } = await db
            .from("application_owners")
            .select("user_id")
            .eq("user_id", user.id)
            .maybeSingle();

        if (ownerError) throw ownerError;

        if (ownerRecord) {
            clearPendingRegistration();
            goTo("admin-dashboard.html");
            return;
        }

        // --------------------------------------------------
        // CHECK YOUTH WING ADMINISTRATOR APPOINTMENT
        // --------------------------------------------------

        const isYouthWingAdministrator =
            await verifyYouthWingAdministrator(user.id);

        if (isYouthWingAdministrator) {
            clearPendingRegistration();
            goTo("youth-wing-admin.html");
            return;
        }

        // --------------------------------------------------
        // CHECK EXISTING ACCOUNT CATEGORY
        // --------------------------------------------------

        const {
            data: existingAccount,
            error: accountError
        } = await db
            .from("account_types")
            .select("account_type")
            .eq("user_id", user.id)
            .maybeSingle();

        if (accountError) throw accountError;

        let account = existingAccount;

        // --------------------------------------------------
        // NEW ACCOUNT REGISTRATION
        // --------------------------------------------------

        if (!account) {

            if (authIntent !== "google") {

                clearPendingRegistration();

                showMessage(
                    "Account not found",
                    "No registered MUFAD account category was found for this Google account. Please start again from MUFAD."
                );

                return;
            }

            if (!requestedType) {
                goTo("account-type.html");
                return;
            }

            // Only the two current account categories
            // are available for new registrations.
            const allowedTypes = [
                "nasfat_member",
                "general_muslim",
                "wing_registration"
            ];

            if (!allowedTypes.includes(requestedType)) {

                localStorage.removeItem(ACCOUNT_TYPE_KEY);

                showMessage(
                    "Category not recognised",
                    "Your selected account category could not be verified. Return to MUFAD and start again."
                );

                return;
            }

            // Register through the existing database function.
            const {
                error: registerError
            } = await db.rpc(
                "register_account_type",
                {
                    requested_type: requestedType
                }
            );

            if (registerError) {

                // Check if the account was registered
                // by another request.
                const {
                    data: accountAfterAttempt,
                    error: checkError
                } = await db
                    .from("account_types")
                    .select("account_type")
                    .eq("user_id", user.id)
                    .maybeSingle();

                if (checkError) throw checkError;

                if (!accountAfterAttempt) {
                    throw registerError;
                }

                if (
                    accountAfterAttempt.account_type !==
                    requestedType
                ) {
                    throw new Error(
                        "This Google account already has a different account category. Please sign in using its existing category."
                    );
                }

                account = accountAfterAttempt;

            } else {

                account = {
                    account_type: requestedType
                };

            }
        }

        clearPendingRegistration();

        // --------------------------------------------------
        // DETERMINE SAVED ACCOUNT CATEGORY
        // --------------------------------------------------

        const accountType = account.account_type;

        // --------------------------------------------------
        // GENERAL MUSLIM
        // --------------------------------------------------

        if (accountType === "general_muslim") {
            goTo("general-profile-setup.html");
            return;
        }

        // --------------------------------------------------
        // LEGACY WING REGISTRATION
        // An account without a verified administrator
        // appointment must not enter the management centre.
        // --------------------------------------------------

        if (accountType === "wing_registration") {

            showMessage(
                "Youth Wing access not verified",
                "This legacy account does not currently have a verified Youth Wing administrator appointment. Please contact the platform administrator."
            );

            return;
        }

        // --------------------------------------------------
        // LEGACY YOUTH WING REGISTRATION
        // Retained for existing NASFAT IBA registration flow.
        // --------------------------------------------------

        if (accountType === "wing_registration") {
            goTo("register-wing.html");
            return;
        }

        // --------------------------------------------------
        // NASFAT MEMBER
        // Use MUFAD's independent community system.
        // --------------------------------------------------

        if (accountType === "nasfat_member") {

            const {
                data: memberships,
                error: membershipError
            } = await db
                .from("community_unit_memberships")
                .select(`
                    id,
                    unit_id,
                    membership_status
                `)
                .eq("user_id", user.id)
                .in(
                    "membership_status",
                    [
                        "pending",
                        "approved",
                        "rejected",
                        "suspended"
                    ]
                );

            if (membershipError) throw membershipError;

            const memberRecords = memberships || [];

            // A member should not have multiple active
            // community memberships.
            const activeMemberships = memberRecords.filter(
                function (membership) {
                    return [
                        "pending",
                        "approved",
                        "suspended"
                    ].includes(membership.membership_status);
                }
            );

            if (activeMemberships.length > 1) {

                showMessage(
                    "Membership verification required",
                    "More than one active MUFAD community membership was found for this account. Please contact the platform administrator."
                );

                return;
            }

            // If no MUFAD community membership exists, preserve access
            // for members already approved in the original NYW IBA tables.
            if (activeMemberships.length === 0) {
                const {
                    data: legacyMemberships,
                    error: legacyMembershipError
                } = await db
                    .from("wing_memberships")
                    .select("wing_id, membership_status")
                    .eq("user_id", user.id)
                    .in("membership_status", ["pending", "approved", "rejected"]);

                if (legacyMembershipError) throw legacyMembershipError;

                const legacyApproved = (legacyMemberships || []).filter(
                    item => item.membership_status === "approved"
                );
                const legacyPending = (legacyMemberships || []).filter(
                    item => item.membership_status === "pending"
                );

                if (legacyApproved.length > 1) {
                    showMessage(
                        "Membership verification required",
                        "More than one approved legacy NASFAT membership was found. Please contact the platform administrator."
                    );
                    return;
                }

                if (legacyApproved.length === 1) {
                    const { data: legacyWing, error: legacyWingError } = await db
                        .from("youth_wings")
                        .select("id, registration_status")
                        .eq("id", legacyApproved[0].wing_id)
                        .maybeSingle();

                    if (legacyWingError) throw legacyWingError;

                    if (legacyWing && legacyWing.registration_status === "approved") {
                        goTo("legacy-member-dashboard.html");
                        return;
                    }
                }

                if (legacyPending.length > 0) {
                    goTo("join-wing.html");
                    return;
                }

                goTo("community-membership.html");
                return;
            }

            const membership = activeMemberships[0];

            // The unit must exist and be approved.
            const {
                data: unit,
                error: unitError
            } = await db
                .from("community_units")
                .select(`
                    id,
                    unit_name,
                    unit_type,
                    registration_status
                `)
                .eq("id", membership.unit_id)
                .maybeSingle();

            if (unitError) throw unitError;

            if (
                !unit ||
                unit.registration_status !== "approved"
            ) {

                showMessage(
                    "Community verification required",
                    "Your community unit could not be verified as approved. Please contact MUFAD administration."
                );

                return;
            }

            if (
                membership.membership_status === "pending" ||
                membership.membership_status === "suspended"
            ) {

                goTo("community-membership.html");
                return;
            }

            if (membership.membership_status === "approved") {

                goTo("dashboard.html");
                return;
            }

        }

        // --------------------------------------------------
        // UNKNOWN ACCOUNT CATEGORY
        // --------------------------------------------------

        showMessage(
            "Account verification required",
            "This account has an unrecognised category. Please contact the platform administrator."
        );

    } catch (error) {

        console.error(
            "MUFAD authentication callback error:",
            error
        );

        showMessage(
            "Unable to verify your account",
            error.message ||
            "Something went wrong while preparing your account. Please try again."
        );

    }

});
