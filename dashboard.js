
const DashboardManager = {

    async render() {
        const page = document.getElementById("pageContent");
        if (!page) return;

        // Load tickets from PostgreSQL through the API
        const tickets = await TicketManager.loadFromAPI();

        const assets = StorageManager.getAssets();
        const technicians = StorageManager.getTechnicians();
        const users = StorageManager.getUsers();

        const total = tickets.length;

        const open = tickets.filter(t => t.status === "OPEN").length;
        const progress = tickets.filter(t => t.status === "IN PROGRESS").length;
        const resolved = tickets.filter(t => t.status === "RESOLVED").length;
        const closed = tickets.filter(t => t.status === "CLOSED").length;

        const critical = tickets.filter(t => t.priority === "CRITICAL").length;
        const high = tickets.filter(t => t.priority === "HIGH").length;
        const medium = tickets.filter(t => t.priority === "MEDIUM").length;
        const low = tickets.filter(t => t.priority === "LOW").length;

        const recentTickets = [...tickets]
            .sort((a, b) => b.id.localeCompare(a.id))
            .slice(0, 5);

        page.innerHTML = `
            <div class="page-heading">
                <div>
                    <h1>Dashboard</h1>
                    <p>Overview of municipal IT support operations.</p>
                </div>

                <button class="btn-primary" id="dashboardCreateTicket">
                    <i class="fas fa-plus"></i> New Ticket
                </button>
            </div>

            <div class="stats-grid">
                ${this.statCard("Total Tickets", total, "fa-ticket-alt")}
                ${this.statCard("Open Tickets", open, "fa-folder-open")}
                ${this.statCard("In Progress", progress, "fa-spinner")}
                ${this.statCard("Resolved Tickets", resolved + closed, "fa-check-circle")}
                ${this.statCard("Registered Assets", assets.length, "fa-desktop")}
                ${this.statCard("Technicians", technicians.length, "fa-user-gear")}
                ${this.statCard("Registered Users", users.length, "fa-users")}
                ${this.statCard("Critical Tickets", critical, "fa-exclamation-triangle")}
            </div>

            <div class="dashboard-grid">
                <section class="panel">
                    <div class="panel-header">
                        <h3>Ticket Status Overview</h3>
                    </div>

                    <div class="status-overview">
                        ${this.statusBar("Open", open, total)}
                        ${this.statusBar("In Progress", progress, total)}
                        ${this.statusBar("Resolved", resolved, total)}
                        ${this.statusBar("Closed", closed, total)}
                    </div>
                </section>

                <section class="panel">
                    <div class="panel-header">
                        <h3>Tickets by Priority</h3>
                    </div>

                    <div class="priority-overview">
                        ${this.priorityRow("Critical", critical)}
                        ${this.priorityRow("High", high)}
                        ${this.priorityRow("Medium", medium)}
                        ${this.priorityRow("Low", low)}
                    </div>
                </section>
            </div>

            <section class="panel recent-panel">
                <div class="panel-header">
                    <h3>Recent Tickets</h3>

                    <button class="btn-secondary" id="viewAllTickets">
                        View All
                    </button>
                </div>

                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Ticket ID</th>
                                <th>Subject</th>
                                <th>Requester</th>
                                <th>Priority</th>
                                <th>Status</th>
                                <th>Date Created</th>
                            </tr>
                        </thead>

                        <tbody>
                            ${recentTickets.length ? recentTickets.map(ticket => `
                                <tr>
                                    <td><strong>${TicketManager.escapeHTML(ticket.id)}</strong></td>
                                    <td>${TicketManager.escapeHTML(ticket.subject)}</td>
                                    <td>${TicketManager.escapeHTML(ticket.requester)}</td>
                                    <td>
                                        <span class="badge badge-${String(ticket.priority || "").toLowerCase()}">
                                            ${TicketManager.escapeHTML(ticket.priority)}
                                        </span>
                                    </td>
                                    <td>
                                        <span class="badge badge-${String(ticket.status || "").toLowerCase().replace(/\s+/g, "-")}">
                                            ${TicketManager.escapeHTML(ticket.status)}
                                        </span>
                                    </td>
                                    <td>
                                        ${ticket.createdAt
                                            ? new Date(ticket.createdAt).toLocaleDateString()
                                            : "N/A"}
                                    </td>
                                </tr>
                            `).join("") : `
                                <tr>
                                    <td colspan="6">
                                        <div class="empty-state">
                                            <i class="fas fa-ticket-alt"></i>
                                            <h3>No tickets yet</h3>
                                            <p>Create your first ticket to see dashboard statistics.</p>
                                        </div>
                                    </td>
                                </tr>
                            `}
                        </tbody>
                    </table>
                </div>
            </section>
        `;

        document.getElementById("dashboardCreateTicket")
            ?.addEventListener("click", () => TicketManager.openModal());

        document.getElementById("viewAllTickets")
            ?.addEventListener("click", () => {
                App.loadPage("tickets");

                document.querySelectorAll(".nav-item").forEach(item => {
                    item.classList.toggle("active", item.dataset.page === "tickets");
                });
            });
    },

    statCard(label, value, icon) {
        return `
            <div class="stat-card">
                <div class="stat-top">
                    <span>${label}</span>
                    <div class="stat-icon">
                        <i class="fas ${icon}"></i>
                    </div>
                </div>
                <h2>${value}</h2>
                <p>Current system records</p>
            </div>
        `;
    },

    statusBar(label, value, total) {
        const percentage = total === 0 ? 0 : Math.round((value / total) * 100);

        return `
            <div class="overview-row">
                <div class="overview-label">
                    <span>${label}</span>
                    <strong>${value}</strong>
                </div>
                <div class="progress-track">
                    <div class="progress-fill" style="width:${percentage}%"></div>
                </div>
            </div>
        `;
    },

    priorityRow(label, value) {
        return `
            <div class="priority-row">
                <span>${label}</span>
                <strong>${value}</strong>
            </div>
        `;
    }
};
