
/* =========================================
   MUNICIPAL IT TICKET MANAGEMENT SYSTEM
   MAIN APPLICATION CONTROLLER
========================================= */

function showToast(message, type = "success") {
    const container = document.getElementById("toastContainer");

    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3500);
}

const App = {

    currentUser: null,

    // =====================================
    // INITIALISE APPLICATION
    // =====================================

    init() {

        StorageManager.initialise();

        const savedUser = sessionStorage.getItem("municipalActiveUser");

        if (savedUser) {
            try {
                this.currentUser = JSON.parse(savedUser);
            } catch (error) {
                console.error("Session recovery error:", error);
                sessionStorage.removeItem("municipalActiveUser");
            }
        }

        this.bindEvents();

        if (this.currentUser) {
            this.showMainApp();
        } else {
            this.showLoginScreen();
        }
    },

    // =====================================
    // LOGIN SCREEN
    // =====================================

    showLoginScreen() {

        document.getElementById("loginScreen")
            ?.classList.remove("hidden");

        document.getElementById("mainApp")
            ?.classList.add("hidden");
    },

    // =====================================
    // MAIN APPLICATION
    // =====================================

    showMainApp() {

        document.getElementById("loginScreen")
            ?.classList.add("hidden");

        document.getElementById("mainApp")
            ?.classList.remove("hidden");

        if (this.currentUser) {

            const nameElement =
                document.getElementById("currentUserName");

            const roleElement =
                document.getElementById("currentUserRole");

            if (nameElement) {
                nameElement.textContent = this.currentUser.name;
            }

            if (roleElement) {
                roleElement.textContent = this.currentUser.role;
            }
        }

        // Initialise application modules.

        TicketManager.init();
        AssetManager.init();
        TechnicianManager.init();
        UserManager.init();

        this.loadPage("dashboard");
    },

    // =====================================
    // LOGIN AND LOGOUT EVENTS
    // =====================================

    bindEvents() {

        const loginForm =
            document.getElementById("loginForm");

        // LOGIN

        loginForm?.addEventListener("submit", event => {

            event.preventDefault();

            const email =
                document.getElementById("loginEmail")
                    .value.trim().toLowerCase();

            const password =
                document.getElementById("loginPassword")
                    .value;

            const ADMIN_EMAIL =
                "admin@municipality.local";

            const ADMIN_PASSWORD =
                "Admin123!";

            // Validate login details.

            if (
                email !== ADMIN_EMAIL ||
                password !== ADMIN_PASSWORD
            ) {

                showToast(
                    "Incorrect email or password.",
                    "error"
                );

                return;
            }

            // Retrieve saved users.

            let users = StorageManager.getUsers();

            if (!Array.isArray(users)) {
                users = [];
            }

            // Find administrator account.

            let admin = users.find(user =>
                user.email?.trim().toLowerCase() === ADMIN_EMAIL
            );

            // Restore administrator if missing.

            if (!admin) {

                admin = {
                    id: "USR-001",
                    name: "System Administrator",
                    email: ADMIN_EMAIL,
                    department: "ICT",
                    role: "ADMIN",
                    status: "Active"
                };

                users.push(admin);
            }

            // Ensure administrator is active.

            admin.status = "Active";

            StorageManager.saveUsers(users);

            // Create login session.

            this.currentUser = admin;

            sessionStorage.setItem(
                "municipalActiveUser",
                JSON.stringify(admin)
            );

            // Open application.

            this.showMainApp();

            showToast(
                "Welcome to the Municipal IT Helpdesk."
            );
        });

        // LOGOUT

        document.getElementById("logoutButton")
            ?.addEventListener("click", () => {

                sessionStorage.removeItem(
                    "municipalActiveUser"
                );

                this.currentUser = null;

                this.showLoginScreen();

                showToast("You have signed out.");
            });

        // SIDEBAR NAVIGATION

        document.querySelectorAll(
            ".sidebar-nav .nav-item"
        ).forEach(button => {

            button.addEventListener("click", () => {

                const page = button.dataset.page;

                document.querySelectorAll(
                    ".sidebar-nav .nav-item"
                ).forEach(item => {

                    item.classList.remove("active");

                });

                button.classList.add("active");

                this.loadPage(page);
            });
        });
    },

    // =====================================
    // PAGE NAVIGATION
    // =====================================

    loadPage(pageName) {

        const page =
            document.getElementById("pageContent");

        if (!page) return;

        switch (pageName) {

            case "dashboard":

                DashboardManager.render();

                break;

            case "tickets":

                TicketManager.render();

                break;

            case "assets":

                AssetManager.render();

                break;

            case "technicians":

                TechnicianManager.render();

                break;

            case "users":

                UserManager.render();

                break;

            case "reports":

                ReportManager.render();

                break;

            case "settings":

                this.renderSettings();

                break;

            default:

                page.innerHTML =
                    "<h2>Page not found</h2>";
        }
    },

    // =====================================
    // SYSTEM SETTINGS
    // =====================================

    renderSettings() {

        const settings =
            StorageManager.getSettings();

        const page =
            document.getElementById("pageContent");

        if (!page) return;

        page.innerHTML = `
            <div class="page-heading">
                <div>
                    <h1>System Settings</h1>
                    <p>Manage your helpdesk configuration.</p>
                </div>
            </div>

            <div class="panel">

                <h3>General Settings</h3>

                <form id="settingsForm">

                    <div class="form-group">

                        <label>System Name</label>

                        <input
                            id="systemName"
                            value="${String(settings.systemName || "")
                .replace(/&/g, "&amp;")
                .replace(/"/g, "&quot;")}"
                            required
                        >

                    </div>

                    <div class="form-group" style="margin-top:15px">

                        <label>

                            <input
                                type="checkbox"
                                id="emailNotifications"
                                ${settings.emailNotifications ? "checked" : ""}
                            >

                            Enable email notification setting

                        </label>

                    </div>

                    <div class="form-group" style="margin-top:15px">

                        <label>

                            <input
                                type="checkbox"
                                id="autoAssign"
                                ${settings.autoAssign ? "checked" : ""}
                            >

                            Enable automatic assignment setting

                        </label>

                    </div>

                    <div class="form-group" style="margin-top:15px">

                        <label>

                            <input
                                type="checkbox"
                                id="slaAlerts"
                                ${settings.slaAlerts ? "checked" : ""}
                            >

                            Enable SLA alert setting

                        </label>

                    </div>

                    <button
                        class="btn-primary"
                        type="submit"
                        style="margin-top:20px"
                    >

                        Save Settings

                    </button>

                </form>

            </div>
        `;

        // SAVE SETTINGS

        document.getElementById("settingsForm")
            .addEventListener("submit", event => {

                event.preventDefault();

                const updated = {

                    systemName:
                        document.getElementById("systemName")
                            .value.trim(),

                    emailNotifications:
                        document.getElementById("emailNotifications")
                            .checked,

                    autoAssign:
                        document.getElementById("autoAssign")
                            .checked,

                    slaAlerts:
                        document.getElementById("slaAlerts")
                            .checked
                };

                if (StorageManager.saveSettings(updated)) {

                    showToast(
                        "Settings saved successfully."
                    );

                } else {

                    showToast(
                        "Unable to save settings.",
                        "error"
                    );
                }
            });
    }
};

// =========================================
// START APPLICATION
// =========================================

document.addEventListener(
    "DOMContentLoaded",
    () => App.init()
);
