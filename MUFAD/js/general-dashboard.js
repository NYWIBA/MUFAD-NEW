
document.addEventListener("DOMContentLoaded", async function () {

    const welcomeName = document.getElementById("generalWelcomeName");
    const avatarContainer = document.getElementById("dashboardAvatar");
    const message = document.getElementById("generalDashboardMessage");
    const logoutButton = document.getElementById("generalLogoutButton");

    function showMessage(text) {
        message.textContent = text;
    }

    function avatarSVG(style) {

        if (style === "female") {
            return `
                <svg viewBox="0 0 160 160" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="80" cy="80" r="78" fill="#E8F5EC"/>
                    <path d="M25 145 Q28 76 80 62 Q132 76 135 145Z"
                        fill="#075C35"/>
                    <path d="M35 90 Q24 28 80 19 Q136 28 125 90
                        Q116 130 80 139 Q44 130 35 90Z"
                        fill="#168B4B"/>
                    <path d="M49 71 Q80 48 111 71 L119 125
                        Q80 153 41 125Z"
                        fill="#FFFFFF"/>
                </svg>
            `;
        }

        return `
            <svg viewBox="0 0 160 160" xmlns="http://www.w3.org/2000/svg">
                <circle cx="80" cy="80" r="78" fill="#E8F5EC"/>
                <path d="M25 145 Q28 95 80 91 Q132 95 135 145Z"
                    fill="#075C35"/>
                <path d="M48 79 Q48 48 80 48 Q112 48 112 79
                    L112 105 Q80 128 48 105Z"
                    fill="#A66B45"/>
                <path d="M43 52 Q42 15 80 17 Q118 15 117 52
                    Q108 42 80 43 Q52 42 43 52Z"
                    fill="#FFFFFF" stroke="#D8D8D8" stroke-width="2"/>
            </svg>
        `;
    }

    async function loadDashboard() {

        try {

            const { data: sessionData, error: sessionError } =
                await supabaseClient.auth.getSession();

            if (sessionError) throw sessionError;

            const user = sessionData.session?.user;

            if (!user) {
                window.location.replace("login.html");
                return;
            }

            const { data: account, error: accountError } =
                await supabaseClient
                    .from("account_types")
                    .select("account_type")
                    .eq("user_id", user.id)
                    .maybeSingle();

            if (accountError) throw accountError;

            if (!account || account.account_type !== "general_muslim") {
                window.location.replace("auth-callback.html");
                return;
            }

            const { data: profile, error: profileError } =
                await supabaseClient
                    .from("general_profiles")
                    .select("full_name, avatar_style")
                    .eq("user_id", user.id)
                    .maybeSingle();

            if (profileError) throw profileError;

            if (!profile) {
                window.location.replace("general-profile-setup.html");
                return;
            }

            welcomeName.textContent =
                "Assalamu Alaikum, " + profile.full_name;

            avatarContainer.innerHTML =
                avatarSVG(profile.avatar_style || "male");

        } catch (error) {

            console.error("General dashboard error:", error);

            showMessage(
                error.message || "Unable to load your dashboard."
            );
        }
    }

    logoutButton.addEventListener("click", async function () {

        logoutButton.disabled = true;
        logoutButton.textContent = "Signing out...";

        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            showMessage(error.message);
            logoutButton.disabled = false;
            logoutButton.textContent = "Sign Out";
            return;
        }

        window.location.replace("login.html");
    });

    await loadDashboard();

});
