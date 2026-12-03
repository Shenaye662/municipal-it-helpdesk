
const AssetManager = {
    currentFilters: {
        search: "",
        status: "",
        category: ""
    },

    initialised: false,
    apiUrl: "http://localhost:5065/api/assets",
    assets: [],

    async getAll() {
        try {
            const response = await fetch(this.apiUrl);

            if (!response.ok) {
                throw new Error("Could not load assets.");
            }

            this.assets = await response.json();
            return this.assets;
        } catch (error) {
            console.error("Asset loading error:", error);
            this.notify("Could not load assets from PostgreSQL.", "error");
            return [];
        }
    },

    generateId() {
        const numbers = this.assets.map(asset => {
            const match = String(asset.assetId || "").match(/AST-(\d+)/);
            return match ? Number(match[1]) : 0;
        });

        return `AST-${String(Math.max(0, ...numbers) + 1).padStart(4, "0")}`;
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

    async create(data) {
        const assetTag = data.assetTag.trim();

        if (!assetTag) {
            this.notify("Please enter an asset tag.", "error");
            return false;
        }

        const duplicate = this.assets.some(asset =>
            (asset.assetTag || "").toLowerCase() === assetTag.toLowerCase()
        );

        if (duplicate) {
            this.notify("This asset tag already exists.", "error");
            return false;
        }

        const asset = {
            assetId: this.generateId(),
            assetTag,
            category: data.category,
            make: data.make.trim(),
            model: data.model.trim(),
            serialNumber: data.serial.trim(),
            assignedUser: data.user.trim(),
            department: data.department,
            location: data.location.trim(),
            status: data.status,
            warranty: data.warranty,
            comments: data.comments.trim()
        };

        try {
            const response = await fetch(this.apiUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(asset)
            });

            if (!response.ok) {
                throw new Error(await response.text());
            }

            return true;
        } catch (error) {
            console.error("Asset creation error:", error);
            this.notify("Could not save asset to PostgreSQL.", "error");
            return false;
        }
    },

    async update(id, data) {
        const assetTag = data.assetTag.trim();

        if (!assetTag) {
            this.notify("Please enter an asset tag.", "error");
            return false;
        }

        const duplicate = this.assets.some(asset =>
            asset.assetId !== id &&
            (asset.assetTag || "").toLowerCase() === assetTag.toLowerCase()
        );

        if (duplicate) {
            this.notify("Another asset already uses this asset tag.", "error");
            return false;
        }

        const asset = {
            assetId: id,
            assetTag,
            category: data.category,
            make: data.make.trim(),
            model: data.model.trim(),
            serialNumber: data.serial.trim(),
            assignedUser: data.user.trim(),
            department: data.department,
            location: data.location.trim(),
            status: data.status,
            warranty: data.warranty,
            comments: data.comments.trim()
        };

        try {
            const response = await fetch(
                `${this.apiUrl}/${encodeURIComponent(id)}`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(asset)
                }
            );

            if (!response.ok) {
                throw new Error(await response.text());
            }

            return true;
        } catch (error) {
            console.error("Asset update error:", error);
            this.notify("Could not update asset.", "error");
            return false;
        }
    },

    async delete(id) {
        try {
            const response = await fetch(
                `${this.apiUrl}/${encodeURIComponent(id)}`,
                { method: "DELETE" }
            );

            if (!response.ok) {
                throw new Error(await response.text());
            }

            return true;
        } catch (error) {
            console.error("Asset deletion error:", error);
            this.notify("Could not delete asset.", "error");
            return false;
        }
    },

    openModal(asset = null) {
        const modal = document.getElementById("assetModal");
        const form = document.getElementById("assetForm");

        if (!modal || !form) {
            this.notify("Asset form could not be found.", "error");
            return;
        }

        form.reset();

        document.getElementById("assetId").value = asset?.assetId || "";
        document.getElementById("assetTag").value = asset?.assetTag || "";
        document.getElementById("assetCategory").value = asset?.category || "";
        document.getElementById("assetMake").value = asset?.make || "";
        document.getElementById("assetModel").value = asset?.model || "";
        document.getElementById("assetSerial").value = asset?.serialNumber || "";
        document.getElementById("assetUser").value = asset?.assignedUser || "";
        document.getElementById("assetDepartment").value = asset?.department || "";
        document.getElementById("assetLocation").value = asset?.location || "";
        document.getElementById("assetStatus").value = asset?.status || "ACTIVE";
        document.getElementById("assetWarranty").value = asset?.warranty || "";
        document.getElementById("assetComments").value = asset?.comments || "";

        const heading = modal.querySelector("h2, .modal-title");

        if (heading) {
            heading.textContent = asset ? "Edit IT Asset" : "Register IT Asset";
        }

        modal.classList.remove("hidden");
        modal.style.display = "flex";
    },

    closeModal() {
        const modal = document.getElementById("assetModal");

        if (modal) {
            modal.classList.add("hidden");
            modal.style.display = "none";
        }
    },

    getFormData() {
        return {
            assetTag: document.getElementById("assetTag").value,
            category: document.getElementById("assetCategory").value,
            make: document.getElementById("assetMake").value,
            model: document.getElementById("assetModel").value,
            serial: document.getElementById("assetSerial").value,
            user: document.getElementById("assetUser").value,
            department: document.getElementById("assetDepartment").value,
            location: document.getElementById("assetLocation").value,
            status: document.getElementById("assetStatus").value,
            warranty: document.getElementById("assetWarranty").value,
            comments: document.getElementById("assetComments").value
        };
    },

    async render(filters = this.currentFilters) {
        const page = document.getElementById("pageContent");
        if (!page) return;

        const allAssets = await this.getAll();

        const search = (filters.search || "").toLowerCase();
        const status = filters.status || "";
        const category = filters.category || "";

        const assets = allAssets.filter(asset => {
            const searchable = [
                asset.assetId,
                asset.assetTag,
                asset.category,
                asset.make,
                asset.model,
                asset.serialNumber,
                asset.assignedUser,
                asset.department,
                asset.location
            ].join(" ").toLowerCase();

            return searchable.includes(search) &&
                (!status || asset.status === status) &&
                (!category || asset.category === category);
        });

        const categories = [
            ...new Set(allAssets.map(asset => asset.category).filter(Boolean))
        ];

        page.innerHTML = `
            <div class="page-heading">
                <div>
                    <h1>IT Asset Management</h1>
                    <p>Register and manage municipal IT equipment.</p>
                </div>

                <button class="btn-primary" id="addAssetButton">
                    <i class="fas fa-plus"></i> Register Asset
                </button>
            </div>

            <div class="toolbar">
                <input
                    type="search"
                    id="assetSearch"
                    class="search-input"
                    placeholder="Search assets..."
                    value="${this.escapeHTML(filters.search || "")}"
                >

                <select id="assetStatusFilter" class="filter-select">
                    <option value="">All Statuses</option>
                    ${["ACTIVE", "IN REPAIR", "DAMAGED", "RETIRED"].map(value => `
                        <option value="${value}" ${status === value ? "selected" : ""}>
                            ${value}
                        </option>
                    `).join("")}
                </select>

                <select id="assetCategoryFilter" class="filter-select">
                    <option value="">All Categories</option>
                    ${categories.map(value => `
                        <option value="${this.escapeHTML(value)}"
                            ${category === value ? "selected" : ""}>
                            ${this.escapeHTML(value)}
                        </option>
                    `).join("")}
                </select>
            </div>

            <div class="table-container">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Asset Tag</th>
                            <th>Category</th>
                            <th>Make / Model</th>
                            <th>Serial Number</th>
                            <th>Assigned User</th>
                            <th>Department</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${assets.length ? assets.map(asset => {
                            const badgeClass = String(asset.status || "ACTIVE")
                                .toLowerCase()
                                .replace(/\s+/g, "-");

                            return `
                                <tr>
                                    <td><strong>${this.escapeHTML(asset.assetTag)}</strong></td>
                                    <td>${this.escapeHTML(asset.category)}</td>
                                    <td>${this.escapeHTML(`${asset.make || ""} ${asset.model || ""}`)}</td>
                                    <td>${this.escapeHTML(asset.serialNumber)}</td>
                                    <td>${this.escapeHTML(asset.assignedUser)}</td>
                                    <td>${this.escapeHTML(asset.department)}</td>
                                    <td>
                                        <span class="badge badge-${badgeClass}">
                                            ${this.escapeHTML(asset.status)}
                                        </span>
                                    </td>
                                    <td>
                                        <button class="action-button"
                                            data-action="edit-asset"
                                            data-id="${this.escapeHTML(asset.assetId)}">
                                            <i class="fas fa-edit"></i>
                                        </button>

                                        <button class="action-button"
                                            data-action="delete-asset"
                                            data-id="${this.escapeHTML(asset.assetId)}">
                                            <i class="fas fa-trash"></i>
                                        </button>
                                    </td>
                                </tr>
                            `;
                        }).join("") : `
                            <tr>
                                <td colspan="8">
                                    <div class="empty-state">
                                        <i class="fas fa-laptop"></i>
                                        <h3>No assets found</h3>
                                        <p>Register an asset or change your search filters.</p>
                                    </div>
                                </td>
                            </tr>
                        `}
                    </tbody>
                </table>
            </div>

            <p class="results-count">
                Showing ${assets.length} of ${allAssets.length} asset(s)
            </p>
        `;

        this.currentFilters = { search: filters.search || "", status, category };
    },

    updateFilters() {
        const searchInput = document.getElementById("assetSearch");

        const filters = {
            search: searchInput?.value || "",
            status: document.getElementById("assetStatusFilter")?.value || "",
            category: document.getElementById("assetCategoryFilter")?.value || ""
        };

        this.render(filters);
    },

    init() {
        if (this.initialised) return;

        this.initialised = true;

        const page = document.getElementById("pageContent");
        const form = document.getElementById("assetForm");

        if (page) {
            page.addEventListener("click", async event => {
                const button = event.target.closest("button");
                if (!button) return;

                if (button.id === "addAssetButton") {
                    this.openModal();
                    return;
                }

                const { action, id } = button.dataset;
                if (!id) return;

                if (action === "edit-asset") {
                    const assets = await this.getAll();
                    const asset = assets.find(item => item.assetId === id);

                    if (asset) this.openModal(asset);
                }

                if (action === "delete-asset" &&
                    confirm(`Are you sure you want to delete asset ${id}?`)) {
                    if (await this.delete(id)) {
                        await this.render(this.currentFilters);
                        this.notify("Asset deleted successfully.");
                    }
                }
            });

            page.addEventListener("input", event => {
                if (event.target.id === "assetSearch") {
                    this.updateFilters();
                }
            });

            page.addEventListener("change", event => {
                if (
                    event.target.id === "assetStatusFilter" ||
                    event.target.id === "assetCategoryFilter"
                ) {
                    this.updateFilters();
                }
            });
        }

        if (form) {
            form.addEventListener("submit", async event => {
                event.preventDefault();

                const data = this.getFormData();
                const id = document.getElementById("assetId").value;

                const success = id
                    ? await this.update(id, data)
                    : await this.create(data);

                if (success) {
                    this.closeModal();
                    await this.render(this.currentFilters);

                    this.notify(
                        id ? "Asset updated successfully." : "Asset registered successfully."
                    );
                }
            });
        }

        document.getElementById("closeAssetModal")
            ?.addEventListener("click", () => this.closeModal());

        document.getElementById("cancelAssetButton")
            ?.addEventListener("click", () => this.closeModal());
    }
};
