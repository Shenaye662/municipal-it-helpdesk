
const TechnicianManager = {
    currentFilters: { search: "", status: "" },
    initialised: false,
    technicians: [],
    apiUrl: "http://localhost:5065/api/municipaldata/technicians",

    async getAll() {
        try {
            const response = await fetch(this.apiUrl);
            if (!response.ok) throw new Error("Failed to load technicians");

            const records = await response.json();

            this.technicians = records.map(item => ({
                id: String(item.technicianId),
                name: item.technicianName || "",
                email: "",
                phone: "",
                department: item.groupId == null ? "" : String(item.groupId),
                specialization: "",
                status: "AVAILABLE",
                groupId: item.groupId
            }));

            return this.technicians;
        } catch (error) {
            console.error(error);
            this.notify("Could not load technicians from PostgreSQL.", "error");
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
            this.notify("Please enter the technician's name.", "error");
            return false;
        }

        const groupId = data.department ? Number(data.department) : null;

        try {
            const response = await fetch(this.apiUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    technicianName: name,
                    groupId: groupId
                })
            });

            if (!response.ok) {
                throw new Error(await response.text());
            }

            return true;
        } catch (error) {
            console.error(error);
            this.notify("Could not add technician. Check the support group ID.", "error");
            return false;
        }
    },

    async update(id, data) {
        const name = data.name.trim();
        if (!name) {
            this.notify("Please enter the technician's name.", "error");
            return false;
        }

        const groupId = data.department ? Number(data.department) : null;

        try {
            const response = await fetch(`${this.apiUrl}/${encodeURIComponent(id)}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    technicianName: name,
                    groupId: groupId
                })
            });

            if (!response.ok) throw new Error(await response.text());
            return true;
        } catch (error) {
            console.error(error);
            this.notify("Could not update technician.", "error");
            return false;
        }
    },

    async delete(id) {
        try {
            const response = await fetch(`${this.apiUrl}/${encodeURIComponent(id)}`, {
                method: "DELETE"
            });

            if (!response.ok) throw new Error(await response.text());
            return true;
        } catch (error) {
            console.error(error);
            this.notify("Could not delete technician. They may be assigned to existing tickets.", "error");
            return false;
        }
    },

    openModal(technician = null) {
        const modal = document.getElementById("technicianModal");
        const form = document.getElementById("technicianForm");

        if (!modal || !form) {
            this.notify("Technician form could not be found.", "error");
            return;
        }

        form.reset();

        document.getElementById("technicianId").value = technician?.id || "";
        document.getElementById("technicianName").value = technician?.name || "";
        document.getElementById("technicianEmail").value = technician?.email || "";
        document.getElementById("technicianPhone").value = technician?.phone || "";
        document.getElementById("technicianDepartment").value = technician?.department || "";
        document.getElementById("technicianSpecialization").value = technician?.specialization || "";
        document.getElementById("technicianStatus").value = technician?.status || "AVAILABLE";

        const heading = modal.querySelector("h2, .modal-title");
        if (heading) heading.textContent = technician ? "Edit Technician" : "Add Technician";

        modal.classList.remove("hidden");
        modal.style.display = "flex";
    },

    closeModal() {
        const modal = document.getElementById("technicianModal");
        if (modal) {
            modal.classList.add("hidden");
            modal.style.display = "none";
        }
    },

    getFormData() {
        return {
            name: document.getElementById("technicianName").value,
            department: document.getElementById("technicianDepartment").value
        };
    },

    async render(filters = this.currentFilters) {
        const page = document.getElementById("pageContent");
        if (!page) return;

        const allTechnicians = await this.getAll();
        const search = (filters.search || "").toLowerCase();
        const status = filters.status || "";

        const technicians = allTechnicians.filter(technician => {
            const searchable = [
                technician.id, technician.name, technician.department
            ].join(" ").toLowerCase();

            return searchable.includes(search) &&
                (!status || technician.status === status);
        });

        page.innerHTML = `
            <div class="page-heading">
                <div>
                    <h1>Technician Management</h1>
                    <p>Manage municipal IT support personnel and assignments.</p>
                </div>
                <button class="btn-primary" id="addTechnicianButton">
                    <i class="fas fa-user-plus"></i> Add Technician
                </button>
            </div>

            <div class="toolbar">
                <input type="search" id="technicianSearch"
                    class="search-input" placeholder="Search technicians..."
                    value="${this.escapeHTML(filters.search || "")}">

                <select id="technicianStatusFilter" class="filter-select">
                    <option value="">All Availability</option>
                    <option value="AVAILABLE" ${status === "AVAILABLE" ? "selected" : ""}>AVAILABLE</option>
                </select>
            </div>

            <div class="table-container">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Technician ID</th>
                            <th>Name</th>
                            <th>Support Group ID</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${technicians.length ? technicians.map(technician => `
                            <tr>
                                <td><strong>${this.escapeHTML(technician.id)}</strong></td>
                                <td>${this.escapeHTML(technician.name)}</td>
                                <td>${this.escapeHTML(technician.department || "Not assigned")}</td>
                                <td>
                                    <button class="action-button"
                                        data-action="edit-technician"
                                        data-id="${this.escapeHTML(technician.id)}"
                                        title="Edit technician">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                    <button class="action-button"
                                        data-action="delete-technician"
                                        data-id="${this.escapeHTML(technician.id)}"
                                        title="Delete technician">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </td>
                            </tr>
                        `).join("") : `
                            <tr><td colspan="4">
                                <div class="empty-state">
                                    <i class="fas fa-users"></i>
                                    <h3>No technicians found</h3>
                                </div>
                            </td></tr>
                        `}
                    </tbody>
                </table>
            </div>
            <p class="results-count">
                Showing ${technicians.length} of ${allTechnicians.length} technician(s)
            </p>
        `;

        this.currentFilters = { search: filters.search || "", status };
    },

    updateFilters() {
        const searchInput = document.getElementById("technicianSearch");
        const filters = {
            search: searchInput?.value || "",
            status: document.getElementById("technicianStatusFilter")?.value || ""
        };

        const position = searchInput?.selectionStart;
        this.render(filters).then(() => {
            const newInput = document.getElementById("technicianSearch");
            if (newInput) {
                newInput.focus();
                if (position != null) newInput.setSelectionRange(position, position);
            }
        });
    },

    init() {
        if (this.initialised) return;
        this.initialised = true;

        const page = document.getElementById("pageContent");
        const form = document.getElementById("technicianForm");

        if (page) {
            page.addEventListener("click", async event => {
                const button = event.target.closest("button");
                if (!button) return;

                if (button.id === "addTechnicianButton") {
                    this.openModal();
                    return;
                }

                const { action, id } = button.dataset;
                if (!id) return;

                if (action === "edit-technician") {
                    const technicians = await this.getAll();
                    const technician = technicians.find(item => item.id === id);
                    if (technician) this.openModal(technician);
                }

                if (action === "delete-technician" &&
                    confirm(`Are you sure you want to delete technician ${id}?`)) {
                    if (await this.delete(id)) {
                        await this.render(this.currentFilters);
                        this.notify("Technician deleted successfully.");
                    }
                }
            });

            page.addEventListener("input", event => {
                if (event.target.id === "technicianSearch") this.updateFilters();
            });

            page.addEventListener("change", event => {
                if (event.target.id === "technicianStatusFilter") this.updateFilters();
            });
        }

        if (form) {
            form.addEventListener("submit", async event => {
                event.preventDefault();

                const data = this.getFormData();
                const id = document.getElementById("technicianId").value;

                const success = id
                    ? await this.update(id, data)
                    : await this.create(data);

                if (success) {
                    this.closeModal();
                    await this.render(this.currentFilters);
                    this.notify(id ? "Technician updated successfully." : "Technician added successfully.");
                }
            });
        }

        document.getElementById("closeTechnicianModal")
            ?.addEventListener("click", () => this.closeModal());

        document.getElementById("cancelTechnicianButton")
            ?.addEventListener("click", () => this.closeModal());
    }
};
