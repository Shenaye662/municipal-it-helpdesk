
const ReportManager = {
    tickets: [],
    apiUrl: "http://localhost:5065/api/tickets",

    async getTickets() {
        try {
            const response = await fetch(this.apiUrl);

            if (!response.ok) {
                throw new Error("Could not load tickets.");
            }

            const records = await response.json();

            this.tickets = records.map(ticket => ({
                id: ticket.ticketId,
                subject: ticket.subject || "",
                requester: ticket.requester || "",
                department: ticket.department || "",
                priority: String(ticket.priority || "").toUpperCase(),
                status: String(ticket.status || "").toUpperCase(),
                technician: ticket.technician || ""
            }));

            return this.tickets;
        } catch (error) {
            console.error("Report loading error:", error);
            this.notify("Could not load report data from PostgreSQL.", "error");
            return [];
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

    notify(message, type = "success") {
        if (typeof showToast === "function") {
            showToast(message, type);
        } else {
            alert(message);
        }
    },

    async render() {
        const page = document.getElementById("pageContent");
        if (!page) return;

        page.innerHTML = "<p>Loading reports...</p>";

        const tickets = await this.getTickets();

        const total = tickets.length;

        const open = tickets.filter(t => t.status === "OPEN").length;
        const inProgress = tickets.filter(t => t.status === "IN PROGRESS").length;
        const resolved = tickets.filter(t => t.status === "RESOLVED").length;
        const closed = tickets.filter(t => t.status === "CLOSED").length;

        const critical = tickets.filter(t => t.priority === "CRITICAL").length;
        const high = tickets.filter(t => t.priority === "HIGH").length;
        const medium = tickets.filter(t => t.priority === "MEDIUM").length;
        const low = tickets.filter(t => t.priority === "LOW").length;

        page.innerHTML = `
            <div class="page-heading">
                <div>
                    <h1>Reports & Analytics</h1>
                    <p>Review IT support activity and ticket performance.</p>
                </div>

                <button class="btn-primary" id="exportTicketsButton">
                    <i class="fas fa-file-csv"></i> Export CSV
                </button>
            </div>

            <div class="stats-grid">
                ${this.statCard("Total Tickets", total, "fa-ticket-alt")}
                ${this.statCard("Open Tickets", open, "fa-folder-open")}
                ${this.statCard("In Progress", inProgress, "fa-spinner")}
                ${this.statCard("Resolved / Closed", resolved + closed, "fa-check-circle")}
            </div>

            <div class="dashboard-grid">
                <section class="panel">
                    <div class="panel-header">
                        <h3>Ticket Status Report</h3>
                    </div>

                    <div class="report-list">
                        ${this.reportRow("Open", open, total)}
                        ${this.reportRow("In Progress", inProgress, total)}
                        ${this.reportRow("Resolved", resolved, total)}
                        ${this.reportRow("Closed", closed, total)}
                    </div>
                </section>

                <section class="panel">
                    <div class="panel-header">
                        <h3>Ticket Priority Report</h3>
                    </div>

                    <div class="report-list">
                        ${this.reportRow("Critical", critical, total)}
                        ${this.reportRow("High", high, total)}
                        ${this.reportRow("Medium", medium, total)}
                        ${this.reportRow("Low", low, total)}
                    </div>
                </section>
            </div>

            <section class="panel">
                <div class="panel-header">
                    <h3>Ticket Records</h3>
                    <span>${total} total records</span>
                </div>

                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Ticket ID</th>
                                <th>Subject</th>
                                <th>Requester</th>
                                <th>Department</th>
                                <th>Technician</th>
                                <th>Priority</th>
                                <th>Status</th>
                            </tr>
                        </thead>

                        <tbody>
                            ${tickets.length ? tickets.map(ticket => `
                                <tr>
                                    <td><strong>${this.escapeHTML(ticket.id)}</strong></td>
                                    <td>${this.escapeHTML(ticket.subject)}</td>
                                    <td>${this.escapeHTML(ticket.requester)}</td>
                                    <td>${this.escapeHTML(ticket.department)}</td>
                                    <td>${this.escapeHTML(ticket.technician)}</td>
                                    <td>${this.escapeHTML(ticket.priority)}</td>
                                    <td>${this.escapeHTML(ticket.status)}</td>
                                </tr>
                            `).join("") : `
                                <tr>
                                    <td colspan="7">
                                        <div class="empty-state">
                                            <i class="fas fa-chart-bar"></i>
                                            <h3>No report data available</h3>
                                            <p>Tickets will appear here after they are created.</p>
                                        </div>
                                    </td>
                                </tr>
                            `}
                        </tbody>
                    </table>
                </div>
            </section>
        `;

        document.getElementById("exportTicketsButton")
            ?.addEventListener("click", () => this.exportCSV());
    },

    statCard(title, value, icon) {
        return `
            <div class="stat-card">
                <div class="stat-icon purple">
                    <i class="fas ${icon}"></i>
                </div>
                <div>
                    <p>${this.escapeHTML(title)}</p>
                    <h2>${value}</h2>
                </div>
            </div>
        `;
    },

    reportRow(label, value, total) {
        const percentage = total === 0
            ? 0
            : Math.round((value / total) * 100);

        return `
            <div class="overview-row">
                <div class="overview-label">
                    <span>${this.escapeHTML(label)}</span>
                    <strong>${value} (${percentage}%)</strong>
                </div>

                <div class="progress-track">
                    <div class="progress-fill"
                         style="width: ${percentage}%"></div>
                </div>
            </div>
        `;
    },

    exportCSV() {
        const tickets = this.tickets;

        if (!tickets.length) {
            this.notify("There are no tickets to export.", "error");
            return;
        }

        const headers = [
            "Ticket ID",
            "Subject",
            "Requester",
            "Department",
            "Technician",
            "Priority",
            "Status"
        ];

        const rows = tickets.map(ticket => [
            ticket.id,
            ticket.subject,
            ticket.requester,
            ticket.department,
            ticket.technician,
            ticket.priority,
            ticket.status
        ]);

        const escapeCSV = value => {
            let text = String(value ?? "");

            if (/^[\s]*[=+\-@]/.test(text)) {
                text = "'" + text;
            }

            return `"${text.replace(/"/g, '""')}"`;
        };

        const csv = [
            headers.map(escapeCSV).join(","),
            ...rows.map(row => row.map(escapeCSV).join(","))
        ].join("\r\n");

        const blob = new Blob(["\uFEFF" + csv], {
            type: "text/csv;charset=utf-8;"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "Municipal_IT_Ticket_Report.csv";

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);

        this.notify("Ticket report exported successfully.");
    }
};
