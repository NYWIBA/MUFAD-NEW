
document.addEventListener("DOMContentLoaded", async function () {

    const form = document.getElementById("wingRegistrationForm");
    const button = document.getElementById("wingRegistrationButton");
    const message = document.getElementById("wingRegistrationMessage");

    let currentUser = null;

    function showMessage(text, success = false) {
        message.textContent = text;
        message.style.color = success ? "#168B4B" : "#c62828";
    }

    async function initializePage() {

        try {

            const { data: sessionData, error: sessionError } =
                await supabaseClient.auth.getSession();

            if (sessionError) throw sessionError;

            currentUser = sessionData.session?.user;

            if (!currentUser) {
                window.location.replace("login.html");
                return;
            }

            const { data: account, error: accountError } =
                await supabaseClient
                    .from("account_types")
                    .select("account_type")
                    .eq("user_id", currentUser.id)
                    .maybeSingle();

            if (accountError) throw accountError;

            if (!account || account.account_type !== "wing_registration") {

                showMessage(
                    "This page is only available to Youth Wing registration accounts."
                );

                form.querySelectorAll("input, button").forEach(function (item) {
                    item.disabled = true;
                });

            }

        } catch (error) {

            console.error("Wing registration initialization error:", error);

            showMessage(
                error.message || "Unable to load the registration page."
            );

            button.disabled = true;
        }
    }

    form.addEventListener("submit", async function (event) {

        event.preventDefault();

        if (!currentUser) {
            showMessage("Please sign in again.");
            return;
        }

        const wingName =
            document.getElementById("wingName").value.trim();

        const country =
            document.getElementById("wingCountry").value.trim();

        const state =
            document.getElementById("wingState").value.trim();

        const city =
            document.getElementById("wingCity").value.trim();

        const branchName =
            document.getElementById("wingBranchName").value.trim();

        if (!wingName || !country || !branchName) {
            showMessage(
                "Please provide the Youth Wing name, country and branch name."
            );
            return;
        }

        try {

            button.disabled = true;
            button.textContent = "Submitting...";

            showMessage("");

            const { data, error } = await supabaseClient.rpc(
                "submit_youth_wing_registration",
                {
                    p_wing_name: wingName,
                    p_country: country,
                    p_state: state || null,
                    p_city: city || null,
                    p_branch_name: branchName
                }
            );

            if (error) throw error;

            showMessage(
                "Your Youth Wing registration has been submitted successfully. It is now awaiting administrator review. You will receive access to manage your Wing after approval.",
                true
            );

            form.querySelectorAll("input").forEach(function (input) {
                input.disabled = true;
            });

            button.textContent = "Registration Submitted";

        } catch (error) {

            console.error("Wing registration submission error:", error);

            showMessage(
                error.message || "Unable to submit your registration."
            );

            button.disabled = false;
            button.textContent = "Submit Wing Registration";
        }
    });

    await initializePage();

});
