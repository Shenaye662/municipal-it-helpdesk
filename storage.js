
const StorageManager = {

    get(key, fallback = []) {
        try {
            const data = localStorage.getItem(key);
            return data === null ? fallback : JSON.parse(data);
        } catch (error) {
            console.error("Storage retrieval error:", error);
            return fallback;
        }
    },

    save(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error("Storage saving error:", error);
            return false;
        }
    },

    remove(key) {
        localStorage.removeItem(key);
    },

    initialise() {
        const defaults = {
            municipalTickets: [],
            municipalAssets: [
                {
                    id: "AST-001",
                    tag: "AST-001",
                    category: "Laptop",
                    make: "Dell",
                    model: "Latitude",
                    serial: "DL2024001",
                    assignedTo: "John Smith",
                    department: "Finance",
                    location: "Finance Office",
                    status: "Active",
                    warranty: "",
                    comments: ""
                }
            ],
            municipalTechnicians: [
                {
                    id: "TECH-001",
                    name: "David Mthembu",
                    email: "david@municipality.local",
                    phone: "",
                    department: "ICT",
                    specialization: "Hardware",
                    status: "Available"
                },
                {
                    id: "TECH-002",
                    name: "Sarah Naidoo",
                    email: "sarah@municipality.local",
                    phone: "",
                    department: "ICT",
                    specialization: "Networking",
                    status: "Available"
                }
            ],
            municipalUsers: [
                {
                    id: "USR-001",
                    name: "System Administrator",
                    email: "admin@municipality.local",
                    department: "ICT",
                    role: "ADMIN",
                    status: "Active"
                },
                {
                    id: "USR-002",
                    name: "John Smith",
                    email: "john@municipality.local",
                    department: "Finance",
                    role: "USER",
                    status: "Active"
                }
            ],
            municipalSettings: {
                systemName: "Municipal IT Support",
                emailNotifications: false,
                autoAssign: false,
                slaAlerts: true
            }
        };

        Object.entries(defaults).forEach(([key, value]) => {
            if (localStorage.getItem(key) === null) {
                this.save(key, value);
            }
        });
    },

    getTickets() {
        return this.get("municipalTickets", []);
    },

    saveTickets(data) {
        return this.save("municipalTickets", data);
    },

    getAssets() {
        return this.get("municipalAssets", []);
    },

    saveAssets(data) {
        return this.save("municipalAssets", data);
    },

    getTechnicians() {
        return this.get("municipalTechnicians", []);
    },

    saveTechnicians(data) {
        return this.save("municipalTechnicians", data);
    },

    getUsers() {
        return this.get("municipalUsers", []);
    },

    saveUsers(data) {
        return this.save("municipalUsers", data);
    },

    getSettings() {
        return this.get("municipalSettings", {});
    },

    saveSettings(data) {
        return this.save("municipalSettings", data);
    }
};
