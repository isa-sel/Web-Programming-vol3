/*
 * Users page (admins only): CRUD for users and roles.
 * app.js keeps other roles out of this view; the backend answers 403 to them anyway.
 */
const UsersPage = {
    users: [],
    roles: [],

    init: function () {
        UsersPage.load();

        $("#add-user-button").off("click").on("click", function () {
            $("#user-form")[0].reset();
            $("#user-form [name=id]").val("");
            $("#user-password-help").text("Najmanje 8 znakova, sa barem jednim slovom i jednim brojem.");
            $("#user-modal-title span").text("Dodaj korisnika");
            Utils.showModal("#user-modal");
        });
        $("#user-form").off("submit").on("submit", function (event) {
            event.preventDefault();
            UsersPage.saveUser(Utils.formData("#user-form"));
        });

        $("#add-role-button").off("click").on("click", function () {
            $("#role-form")[0].reset();
            $("#role-form [name=id]").val("");
            $("#role-modal-title span").text("Dodaj ulogu");
            Utils.showModal("#role-modal");
        });
        $("#role-form").off("submit").on("submit", function (event) {
            event.preventDefault();
            UsersPage.saveRole(Utils.formData("#role-form"));
        });

        $("#confirm-delete-account").off("click").on("click", UsersPage.remove);

        $("#users-table").off("click")
            .on("click", ".btn-edit", function () { UsersPage.openUserModal($(this).data("id")); })
            .on("click", ".btn-delete", function () { UsersPage.openDeleteModal("users", $(this).data("id")); });
        $("#roles-table").off("click")
            .on("click", ".btn-edit", function () { UsersPage.openRoleModal($(this).data("id")); })
            .on("click", ".btn-delete", function () { UsersPage.openDeleteModal("roles", $(this).data("id")); });
    },

    load: function () {
        RestClient.getAll({ users: "users", roles: "roles" }, function (data) {
            UsersPage.users = data.users;
            UsersPage.roles = data.roles;
            $("#user-role-select").html(Utils.options(data.roles, "id", r => Utils.label(Utils.ROLES, r.name), "Odaberi ulogu"));
            UsersPage.render();
        });
    },

    render: function () {
        const roles = Utils.indexById(UsersPage.roles);
        const me = Auth.getUser();

        Utils.datatable("users-table", [
            { data: null, title: "Ime i prezime", render: u => "<strong>" + Utils.escape(u.first_name + " " + u.last_name) + "</strong>" },
            { data: "email", title: "Email", render: Utils.escape },
            { data: "role_id", title: "Uloga", render: id => '<span class="badge badge-info">' + Utils.escape(roles[id] ? Utils.label(Utils.ROLES, roles[id].name) : "?") + "</span>" },
            { data: "is_active", title: "Status", render: active => Number(active) === 1 ? '<span class="badge badge-success">aktivan</span>' : '<span class="badge badge-secondary">deaktiviran</span>' },
            { data: "created_at", title: "Registrovan", render: Utils.formatDate },
            {
                data: "id", title: "", orderable: false, className: "text-right",
                render: id => `
                    <button class="btn btn-sm btn-outline-secondary btn-edit" data-id="${id}" title="Izmijeni"><i class="fas fa-edit"></i></button>
                    ${me && me.id === id ? "" : `<button class="btn btn-sm btn-outline-danger btn-delete" data-id="${id}" title="Obriši"><i class="fas fa-trash-alt"></i></button>`}`
            }
        ], UsersPage.users);

        Utils.datatable("roles-table", [
            { data: "name", title: "Naziv", render: name => "<code>" + Utils.escape(name) + "</code>" },
            { data: "description", title: "Opis", render: Utils.escape, defaultContent: "–" },
            { data: "id", title: "Korisnika", render: id => UsersPage.users.filter(u => u.role_id === id).length },
            {
                data: "id", title: "", orderable: false, className: "text-right",
                render: id => `
                    <button class="btn btn-sm btn-outline-secondary btn-edit" data-id="${id}" title="Izmijeni"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-outline-danger btn-delete" data-id="${id}" title="Obriši"><i class="fas fa-trash-alt"></i></button>`
            }
        ], UsersPage.roles);
    },

    openUserModal: function (id) {
        const u = UsersPage.users.find(user => user.id === id);
        Utils.fillForm("#user-form", {
            id: u.id, first_name: u.first_name, last_name: u.last_name, email: u.email,
            password: "", role_id: u.role_id, is_active: u.is_active
        });
        $("#user-password-help").text("Ostavite prazno da lozinka ostane ista.");
        $("#user-modal-title span").text("Izmijeni korisnika");
        Utils.showModal("#user-modal");
    },

    saveUser: function (user) {
        const done = function () {
            Utils.hideModal("#user-modal");
            toastr.success("Korisnik je sačuvan.");
            UsersPage.load();
        };
        if (user.id) {
            RestClient.put("users/" + user.id, user, done);
        } else {
            RestClient.post("users", user, done);
        }
    },

    openRoleModal: function (id) {
        const r = UsersPage.roles.find(role => role.id === id);
        Utils.fillForm("#role-form", { id: r.id, name: r.name, description: r.description });
        $("#role-modal-title span").text("Izmijeni ulogu");
        Utils.showModal("#role-modal");
    },

    saveRole: function (role) {
        const done = function () {
            Utils.hideModal("#role-modal");
            toastr.success("Uloga je sačuvana.");
            UsersPage.load();
        };
        if (role.id) {
            RestClient.put("roles/" + role.id, role, done);
        } else {
            RestClient.post("roles", role, done);
        }
    },

    /** One delete modal for users and roles; resource is "users" or "roles". */
    openDeleteModal: function (resource, id) {
        const name = resource === "users"
            ? (u => "korisnika " + u.first_name + " " + u.last_name)(UsersPage.users.find(user => user.id === id))
            : "ulogu " + UsersPage.roles.find(role => role.id === id).name;
        $("#delete-account-name").text(name);
        $("#confirm-delete-account").data({ resource: resource, id: id });
        Utils.showModal("#delete-account-modal");
    },

    remove: function () {
        const target = $("#confirm-delete-account").data();
        RestClient.delete(target.resource + "/" + target.id, function () {
            Utils.hideModal("#delete-account-modal");
            toastr.success("Obrisano.");
            UsersPage.load();
        }, function (message) {
            Utils.hideModal("#delete-account-modal");
            toastr.error(message); // e.g. a role that still has users
        });
    }
};
