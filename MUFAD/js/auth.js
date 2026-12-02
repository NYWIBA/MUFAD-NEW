"use strict";

// ======================================================
// MUFAD — GOOGLE AUTHENTICATION
// Supports the premium MUFAD welcome page and retained
// NASFAT IBA login/signup entry points.
// ======================================================

document.addEventListener("DOMContentLoaded", function () {
    const db = window.supabaseClient;
    const AUTH_INTENT_KEY = "mufad_auth_intent";
    const ACCOUNT_TYPE_KEY = "mufad_pending_account_type";

    function showMessage(text, target) {
        if (target) {
            target.textContent = text;
            target.classList.add("show");
        } else {
            alert(text);
        }
    }

    async function beginGoogleSignIn(button, selectedType, targetMessage) {
        if (!db) {
            showMessage("Authentication is not ready. Please refresh and try again.", targetMessage);
            return;
        }

        const originalText = button.textContent;
        button.disabled = true;
        button.textContent = "Connecting to Google...";

        try {
            localStorage.setItem(AUTH_INTENT_KEY, "google");

            if (selectedType) {
                localStorage.setItem(ACCOUNT_TYPE_KEY, selectedType);
            } else {
                localStorage.removeItem(ACCOUNT_TYPE_KEY);
            }

            const callbackURL = new URL("auth-callback.html", window.location.href).href;
            const { error } = await db.auth.signInWithOAuth({
                provider: "google",
                options: {
                    redirectTo: callbackURL,
                    queryParams: { prompt: "select_account" }
                }
            });

            if (error) throw error;
        } catch (error) {
            console.error("MUFAD Google authentication error:", error);
            localStorage.removeItem(AUTH_INTENT_KEY);
            localStorage.removeItem(ACCOUNT_TYPE_KEY);
            showMessage(
                "Google sign-in could not start. Check your connection and try again.",
                targetMessage
            );
            button.disabled = false;
            button.textContent = originalText;
        }
    }

    const mainButton = document.getElementById("googleSignIn");
    const message = document.getElementById("message");

    if (mainButton) {
        mainButton.addEventListener("click", function () {
            beginGoogleSignIn(mainButton, null, message);
        });
    }

    const loginButton = document.getElementById("googleLogin");
    if (loginButton) {
        loginButton.addEventListener("click", function () {
            beginGoogleSignIn(loginButton, null, null);
        });
    }

    const signupButton = document.getElementById("googleSignup");
    if (signupButton) {
        signupButton.addEventListener("click", function () {
            const selected = document.querySelector('input[name="accountType"]:checked');
            if (!selected) {
                showMessage("Please select an account category before continuing.");
                return;
            }

            const allowed = ["nasfat_member", "general_muslim", "wing_registration"];
            if (!allowed.includes(selected.value)) {
                showMessage("Please select a valid account category.");
                return;
            }

            beginGoogleSignIn(signupButton, selected.value, null);
        });
    }
});
