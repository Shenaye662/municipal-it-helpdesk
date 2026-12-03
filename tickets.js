
const API_URL = "http://localhost:5065/api/tickets";

const TicketManager = {
    tickets: [],
    currentFilters: {},
    initialised: false,

    getAll() {
        return this.tickets;
    },

    async loadFromAPI() {
        try {
            const response = await fetch(API_URL);

            if (!response.ok) {
                throw new Error("Could not load tickets.");
            }

            const data = await response.json();

            this.tickets = data.map(t => ({
                id: t.ticketId,
                subject: t.subject || "",
                requester: t.requester || "",
                department: t.department || "",
                priority: (t.priority || "MEDIUM").toUpperCase(),
                status: (t.status || "OPEN").toUpperCase(),
                technician: t.technician || "Unassigned",
                category: "",
                description: "",
                createdAt: t.createdAt || "",
                updatedAt: ""
            }));

            return this.tickets;
        } catch (error) {
            console.error(error);
            this.notify("Could not load tickets from database.", "error");
            return [];
        }
    },

    generateId() {
        const numbers = this.tickets.map(ticket => {
            const match = ticket.id.match(/TKT-(\d+)/);
            return match ? Number(match[1]) : 0;
        });

        return `TKT-${String(Math.max(0, ...numbers) + 1).padStart(4, "0")}`;
    },

    async create(data) {
        try {
            const ticketId = this.generateId();

            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    ticketId,
                    subject: data.subject.trim(),
                    requester: data.requester.trim(),
                    department: data.department,
                    priority: data.priority,
                    status: data.status,
                    technician: data.technician || "Unassigned"
                })
            });

            if (!response.ok) {
                throw new Error("Database could not save ticket.");
            }

            await this.loadFromAPI();
            this.notify("Ticket saved successfully!");
            return true;

        } catch (error) {
            console.error(error);
            this.notify("Could not save ticket.", "error");
            return false;
        }
    },

    async update(id, data) {
        try {
            const response = await fetch(
                `${API_URL}/${encodeURIComponent(id)}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        ticketId: id,
                        subject: data.subject.trim(),
                        requester: data.requester.trim(),
                        department: data.department,
                        priority: data.priority,
                        status: data.status,
                        technician: data.technician || "Unassigned"
                    })
                }
            );

            if (!response.ok) {
                throw new Error("Ticket update failed.");
            }

            await this.loadFromAPI();
            this.notify("Ticket updated successfully!");
            return true;

        } catch (error) {
            console.error(error);
            this.notify("Could not update ticket.", "error");
            return false;
        }
    },

    async delete(id) {
        try {
            const response = await fetch(
                `${API_URL}/${encodeURIComponent(id)}`,
                {
                    method: "DELETE"
                }
            );

            if (!response.ok) {
                throw new Error("Ticket deletion failed.");
            }

            await this.loadFromAPI();
            this.notify("Ticket deleted successfully!");
            return true;

        } catch (error) {
            console.error(error);
            this.notify("Could not delete ticket.", "error");
            return false;
        }
    },

    escapeHTML(value) {
        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return String(value ?? "").replace(/[&<>"']/g, c => characters[c]);
    },

    getTechnicianOptions(selected = "") {
        const technicians = StorageManager.getTechnicians();

        return `
            <option value="">Unassigned</option>
            ${technicians.map(technician => {
                const name = technician.name || technician.fullName || "Technician";

                return `
                    <option value="${this.escapeHTML(name)}"
                        ${name === selected ? "selected" : ""}>
                        ${this.escapeHTML(name)}
                    </option>
                `;
            }).join("")}
        `;
    },

    openModal(ticket = null) {
        const modal = document.getElementById("ticketModal");
        const form = document.getElementById("ticketForm");

        if (!modal || !form) {
            this.notify("Ticket form could not be found.", "error");
            return;
        }

        form.reset();

        document.getElementById("ticketId").value = ticket?.id || "";
        document.getElementById("ticketSubject").value = ticket?.subject || "";
        document.getElementById("ticketRequester").value = ticket?.requester || "";
        document.getElementById("ticketDepartment").value = ticket?.department || "";
        document.getElementById("ticketCategory").value = ticket?.category || "";
        document.getElementById("ticketPriority").value = ticket?.priority || "MEDIUM";
        document.getElementById("ticketStatus").value = ticket?.status || "OPEN";
        document.getElementById("ticketDescription").value = ticket?.description || "";

        const technicianField = document.getElementById("ticketTechnician");

        if (technicianField) {
            technicianField.innerHTML = this.getTechnicianOptions(
                ticket?.technician || ""
            );
        }

        const heading = modal.querySelector("h2, .modal-title");

        if (heading) {
            heading.textContent = ticket ? "Edit IT Ticket" : "Create New Ticket";
        }

        modal.classList.remove("hidden");
        modal.style.display = "flex";
    },

    closeModal() {
        const modal = document.getElementById("ticketModal");

        if (modal) {
            modal.classList.add("hidden");
            modal.style.display = "none";
        }
    },

    notify(message, type = "success") {
        if (typeof showToast === "function") {
            showToast(message, type);
        } else {
            console.log(message);
        }
    },

    async render(filters = {}) {
        const page = document.getElementById("pageContent");
        if (!page) return;

        await this.loadFromAPI();

        const search = (filters.search || "").toLowerCase();
        const status = filters.status || "";
        const priority = filters.priority || "";

        const tickets = this.tickets.filter(ticket => {
            const searchable = [
                ticket.id,
                ticket.subject,
                ticket.requester,
                ticket.department,
                ticket.technician
            ].join(" ").toLowerCase();

            return searchable.includes(search) &&
                (!status || ticket.status === status) &&
                (!priority || ticket.priority === priority);
        });

        page.innerHTML = `
            <div class="page-heading">
                <div>
                    <h1>IT Tickets</h1>
                    <p>Manage, track and resolve municipal IT support requests.</p>
                </div>

                <button class="btn-primary" id="createTicketButton">
                    <i class="fas fa-plus"></i> Create Ticket
                </button>
            </div>

            <div class="toolbar">
                <input
                    type="search"
                    id="ticketSearch"
                    class="search-input"
                    placeholder="Search tickets..."
                    value="${this.escapeHTML(filters.search || "")}"
                >

                <select id="ticketStatusFilter" class="filter-select">
                    <option value="">All Statuses</option>
                    ${["OPEN", "IN PROGRESS", "RESOLVED", "CLOSED"].map(v => `
                        <option value="${v}" ${status === v ? "selected" : ""}>
                            ${v}
                        </option>
                    `).join("")}
                </select>

                <select id="ticketPriorityFilter" class="filter-select">
                    <option value="">All Priorities</option>
                    ${["LOW", "MEDIUM", "HIGH", "CRITICAL"].map(v => `
                        <option value="${v}" ${priority === v ? "selected" : ""}>
                            ${v}
                        </option>
                    `).join("")}
                </select>
            </div>

            <div class="table-container">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Ticket ID</th>
                            <th>Subject</th>
                            <th>Requester</th>
                            <th>Department</th>
                            <th>Priority</th>
                            <th>Status</th>
                            <th>Technician</th>
                            <th>Actions</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${tickets.length ? tickets.map(ticket => `
                            <tr>
                                <td><strong>${this.escapeHTML(ticket.id)}</strong></td>
                                <td>${this.escapeHTML(ticket.subject)}</td>
                                <td>${this.escapeHTML(ticket.requester)}</td>
                                <td>${this.escapeHTML(ticket.department)}</td>
                                <td>
                                    <span class="badge badge-${ticket.priority.toLowerCase()}">
                                        ${this.escapeHTML(ticket.priority)}
                                    </span>
                                </td>
                                <td>
                                    <span class="badge badge-${ticket.status.toLowerCase().replace(/\s+/g, "-")}">
                                        ${this.escapeHTML(ticket.status)}
                                    </span>
                                </td>
                                <td>${this.escapeHTML(ticket.technician)}</td>
                                <td>
                                    <button class="action-button"
                                        data-action="edit"
                                        data-id="${this.escapeHTML(ticket.id)}">
                                        <i class="fas fa-edit"></i>
                                    </button>

                                    <button class="action-button"
                                        data-action="delete"
                                        data-id="${this.escapeHTML(ticket.id)}">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </td>
                            </tr>
                        `).join("") : `
                            <tr>
                                <td colspan="8">No tickets found.</td>
                            </tr>
                        `}
                    </tbody>
                </table>
            </div>

            <p class="results-count">
                Showing ${tickets.length} ticket(s)
            </p>
        `;

        this.currentFilters = {
            search: filters.search || "",
            status,
            priority
        };
    },

    init() {
        const page = document.getElementById("pageContent");
        const form = document.getElementById("ticketForm");

        if (this.initialised) return;
        this.initialised = true;

        if (page) {
            page.addEventListener("click", async event => {
                const button = event.target.closest("button");
                if (!button) return;

                if (button.id === "createTicketButton") {
                    this.openModal();
                    return;
                }

                const action = button.dataset.action;
                const id = button.dataset.id;

                if (!action || !id) return;

                if (action === "edit") {
                    const ticket = this.tickets.find(t => t.id === id);

                    if (ticket) {
                        this.openModal(ticket);
                    }
                }

                if (action === "delete") {
                    if (confirm(`Delete ticket ${id}?`)) {
                        const deleted = await this.delete(id);

                        if (deleted) {
                            await this.render(this.currentFilters);
                        }
                    }
                }
            });

            const updateFilters = () => {
                this.render({
                    search: document.getElementById("ticketSearch")?.value || "",
                    status: document.getElementById("ticketStatusFilter")?.value || "",
                    priority: document.getElementById("ticketPriorityFilter")?.value || ""
                });
            };

            page.addEventListener("input", event => {
                if (event.target.id === "ticketSearch") {
                    updateFilters();
                }
            });

            page.addEventListener("change", event => {
                if ([
                    "ticketStatusFilter",
                    "ticketPriorityFilter"
                ].includes(event.target.id)) {
                    updateFilters();
                }
            });
        }

        if (form) {
            form.addEventListener("submit", async event => {
                event.preventDefault();

                const data = {
                    subject: document.getElementById("ticketSubject").value,
                    requester: document.getElementById("ticketRequester").value,
                    department: document.getElementById("ticketDepartment").value,
                    category: document.getElementById("ticketCategory").value,
                    priority: document.getElementById("ticketPriority").value,
                    status: document.getElementById("ticketStatus").value,
                    technician: document.getElementById("ticketTechnician").value,
                    description: document.getElementById("ticketDescription").value
                };

                const id = document.getElementById("ticketId").value;

                let saved;

                if (id) {
                    saved = await this.update(id, data);
                } else {
                    saved = await this.create(data);
                }

                if (!saved) return;

                this.closeModal();
                await this.render(this.currentFilters);
            });
        }

        document.getElementById("closeTicketModal")
            ?.addEventListener("click", () => this.closeModal());

        document.getElementById("cancelTicketButton")
            ?.addEventListener("click", () => this.closeModal());
    }
};
