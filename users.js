
const UserManager = {
    currentFilters: { search: "" },
    initialised: false,
    apiUrl: "http://localhost:5065/api/municipaldata/requesters",
    users: [],

    async getAll() {
        try {
            const response = await fetch(this.apiUrl);
            if (!response.ok) throw new Error("Could not load requesters");

            const records = await response.json();

            this.users = records.map(item => ({
                id: String(item.requesterId),
                name: item.requesterName || ""
            }));

            return this.users;
        } catch (error) {
            console.error(error);
            this.notify("Could not load requesters from PostgreSQL.", "error");
            return [];
        }
    },

    escapeHTML(value) {
        const characters = {
            "&": "&amp;", "<": "&lt;", ">": "&gt;",
            '"': "&quot;", "'": "&#039;"
        };
        return String(value ?? "").replace(/[&<>"']/g, c => characters[c]);
    },

    notify(message, type = "success") {
        if (typeof showToast === "function") {
            showToast(message, type);
        } else {
            alert(message);
        }
    },

    async create(data) {
        const name = data.name.trim();

        if (!name) {
            this.notify("Please enter the requester's name.", "error");
            return false;
        }

        try {
            const response = await fetch(this.apiUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ requesterName: name })
            });

            if (!response.ok) throw new Error(await response.text());
            return true;
        } catch (error) {
            console.error(error);
            this.notify("Could not add requester.", "error");
            return false;
        }
    },

    async update(id, data) {
        const name = data.name.trim();

        if (!name) {
            this.notify("Please enter the requester's name.", "error");
            return false;
        }

        try {
            const response = await fetch(
                `${this.apiUrl}/${encodeURIComponent(id)}`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ requesterName: name })
                }
            );

            if (!response.ok) throw new Error(await response.text());
            return true;
        } catch (error) {
            console.error(error);
            this.notify("Could not update requester.", "error");
            return false;
        }
    },

    async delete(id) {
        try {
            const response = await fetch(
                `${this.apiUrl}/${encodeURIComponent(id)}`,
                { method: "DELETE" }
            );

            if (!response.ok) throw new Error(await response.text());
            return true;
        } catch (error) {
            console.error(error);
            this.notify("Could not delete requester. They may be linked to existing tickets.", "error");
            return false;
        }
    },

    openModal(user = null) {
        const modal = document.getElementById("userModal");
        const form = document.getElementById("userForm");

        if (!modal || !form) {
            this.notify("Requester form could not be found.", "error");
            return;
        }

        form.reset();

        document.getElementById("userId").value = user?.id || "";
        document.getElementById("userName").value = user?.name || "";

        const heading = modal.querySelector("h2, .modal-title");
        if (heading) heading.textContent = user ? "Edit Requester" : "Add Requester";

        modal.classList.remove("hidden");
        modal.style.display = "flex";
    },

    closeModal() {
        const modal = document.getElementById("userModal");
        if (modal) {
            modal.classList.add("hidden");
            modal.style.display = "none";
        }
    },

    getFormData() {
        return {
            name: document.getElementById("userName").value
        };
    },

    async render(filters = this.currentFilters) {
        const page = document.getElementById("pageContent");
        if (!page) return;

        const allUsers = await this.getAll();
        const search = String(filters.search || "").toLowerCase();

        const users = allUsers.filter(user =>
            `${user.id} ${user.name}`.toLowerCase().includes(search)
        );

        page.innerHTML = `
            <div class="page-heading">
                <div>
                    <h1>Requester Management</h1>
                    <p>Manage municipal IT helpdesk requesters.</p>
                </div>

                <button class="btn-primary" id="addUserButton">
                    <i class="fas fa-user-plus"></i> Add Requester
                </button>
            </div>

            <div class="toolbar">
                <input
                    type="search"
                    id="userSearch"
                    class="search-input"
                    placeholder="Search requesters..."
                    value="${this.escapeHTML(filters.search || "")}"
                >
            </div>

            <div class="table-container">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Requester ID</th>
                            <th>Full Name</th>
                            <th>Actions</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${users.length ? users.map(user => `
                            <tr>
                                <td><strong>${this.escapeHTML(user.id)}</strong></td>
                                <td>${this.escapeHTML(user.name)}</td>
                                <td>
                                    <button class="action-button"
                                        data-action="edit-user"
                                        data-id="${this.escapeHTML(user.id)}"
                                        title="Edit requester">
                                        <i class="fas fa-edit"></i>
                                    </button>

                                    <button class="action-button"
                                        data-action="delete-user"
                                        data-id="${this.escapeHTML(user.id)}"
                                        title="Delete requester">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </td>
                            </tr>
                        `).join("") : `
                            <tr>
                                <td colspan="3">
                                    <div class="empty-state">
                                        <i class="fas fa-users"></i>
                                        <h3>No requesters found</h3>
                                    </div>
                                </td>
                            </tr>
                        `}
                    </tbody>
                </table>
            </div>

            <p class="results-count">
                Showing ${users.length} of ${allUsers.length} requester(s)
            </p>
        `;

        this.currentFilters = { search: filters.search || "" };
    },

    updateFilters() {
        const search = document.getElementById("userSearch")?.value || "";
        this.render({ search });
    },

    init() {
        if (this.initialised) return;
        this.initialised = true;

        const page = document.getElementById("pageContent");
        const form = document.getElementById("userForm");

        if (page) {
            page.addEventListener("click", async event => {
                const button = event.target.closest("button");
                if (!button) return;

                if (button.id === "addUserButton") {
                    this.openModal();
                    return;
                }

                const { action, id } = button.dataset;
                if (!id) return;

                if (action === "edit-user") {
                    const users = await this.getAll();
                    const user = users.find(item => item.id === id);
                    if (user) this.openModal(user);
                }

                if (action === "delete-user" &&
                    confirm("Delete this requester?")) {
                    if (await this.delete(id)) {
                        await this.render(this.currentFilters);
                        this.notify("Requester deleted successfully.");
                    }
                }
            });

            page.addEventListener("input", event => {
                if (event.target.id === "userSearch") {
                    this.updateFilters();
                }
            });
        }

        if (form) {
            form.addEventListener("submit", async event => {
                event.preventDefault();

                const data = this.getFormData();
                const id = document.getElementById("userId").value;

                const success = id
                    ? await this.update(id, data)
                    : await this.create(data);

                if (success) {
                    this.closeModal();
                    await this.render(this.currentFilters);
                    this.notify(id ? "Requester updated." : "Requester added.");
                }
            });
        }

        document.getElementById("closeUserModal")
            ?.addEventListener("click", () => this.closeModal());

        document.getElementById("cancelUserButton")
            ?.addEventListener("click", () => this.closeModal());
    }
};
