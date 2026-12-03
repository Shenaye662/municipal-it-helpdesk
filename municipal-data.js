// JavaScript source code

const MUNICIPAL_API = "http://localhost:5065/api/municipaldata";

const MunicipalDataManager = {

    endpoints: {
        requesters: "requesters",
        technicians: "technicians",
        departments: "departments",
        supportGroups: "supportgroups"
    },

    getEndpoint(section) {
        const endpoint = this.endpoints[section];

        if (!endpoint) {
            throw new Error("Unknown municipal data section: " + section);
        }

        return `${MUNICIPAL_API}/${endpoint}`;
    },

    async getAll(section) {
        try {
            const response = await fetch(this.getEndpoint(section));

            if (!response.ok) {
                throw new Error("Could not retrieve records.");
            }

            return await response.json();

        } catch (error) {
            console.error(error);
            alert("Could not load " + section + " from the database.");
            return [];
        }
    },

    async create(section, data) {
        try {
            const response = await fetch(this.getEndpoint(section), {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(data)
            });

            if (!response.ok) {
                throw new Error("Could not save record.");
            }

            return await response.json();

        } catch (error) {
            console.error(error);
            alert("Could not save the record.");
            return null;
        }
    },

    async update(section, id, data) {
        try {
            const response = await fetch(
                `${this.getEndpoint(section)}/${encodeURIComponent(id)}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(data)
                }
            );

            if (!response.ok) {
                throw new Error("Could not update record.");
            }

            return await response.json();

        } catch (error) {
            console.error(error);
            alert("Could not update the record.");
            return null;
        }
    },

    async delete(section, id) {
        try {
            const response = await fetch(
                `${this.getEndpoint(section)}/${encodeURIComponent(id)}`,
                {
                    method: "DELETE"
                }
            );

            if (!response.ok) {
                throw new Error("Could not delete record.");
            }

            return true;

        } catch (error) {
            console.error(error);
            alert("Could not delete the record.");
            return false;
        }
    }
};
