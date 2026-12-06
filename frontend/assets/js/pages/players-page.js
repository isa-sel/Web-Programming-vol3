/*
 * Players page: DataTable with filters; add/edit/delete for admins only.
 */
const PlayersPage = {
    players: [],
    teams: [],

    init: function () {
        $("#player-position").html(Utils.labelOptions(Utils.POSITIONS, "Odaberi poziciju"));
        $("#players-position-filter").html(Utils.labelOptions(Utils.POSITIONS, "Sve pozicije"));
        PlayersPage.load();

        $("#players-team-filter, #players-position-filter").off("change").on("change", PlayersPage.render);

        $("#add-player-button").off("click").on("click", function () {
            $("#player-form")[0].reset();
            $("#player-form [name=id]").val("");
            $("#player-modal-title span").text("Dodaj igrača");
            Utils.showModal("#player-modal");
        });
        $("#player-form").off("submit").on("submit", function (event) {
            event.preventDefault();
            PlayersPage.save(Utils.formData("#player-form"));
        });
        $("#confirm-delete-player").off("click").on("click", PlayersPage.remove);

        $("#players-table").off("click")
            .on("click", ".btn-edit", function () { PlayersPage.openEditModal($(this).data("id")); })
            .on("click", ".btn-delete", function () { PlayersPage.openDeleteModal($(this).data("id")); });
    },

    load: function () {
        RestClient.getAll({ players: "players", teams: "teams" }, function (data) {
            PlayersPage.players = data.players;
            PlayersPage.teams = data.teams;

            // Keep the chosen team filter when the list is loaded again
            const selected = $("#players-team-filter").val();
            $("#players-team-filter").html(Utils.options(data.teams, "id", t => t.name, "Svi timovi")).val(selected || "");
            $("#player-team").html(Utils.options(data.teams, "id", t => t.name + " (" + t.city + ")", "Odaberi tim"));
            PlayersPage.render();
        });
    },

    render: function () {
        const players = PlayersPage.players;
        const teams = Utils.indexById(PlayersPage.teams);
        const ages = players.map(p => Utils.age(p.birth_date)).filter(a => a !== null);

        $("#players-total").text(players.length);
        $("#players-goalkeepers").text(players.filter(p => p.position === "Goalkeeper").length);
        $("#players-teams").text(new Set(players.map(p => p.team_id)).size);
        $("#players-age").text(ages.length ? Math.round(ages.reduce((a, b) => a + b, 0) / ages.length) : "–");

        const teamId = $("#players-team-filter").val();
        const position = $("#players-position-filter").val();
        const visible = players.filter(p => (!teamId || p.team_id === Number(teamId)) && (!position || p.position === position));

        const isAdmin = Auth.isAdmin();
        Utils.datatable("players-table", [
            { data: "jersey_number", title: "#" },
            { data: null, title: "Igrač", render: p => "<strong>" + Utils.escape(p.first_name + " " + p.last_name) + "</strong>" },
            { data: "position", title: "Pozicija", render: value => Utils.escape(Utils.label(Utils.POSITIONS, value)) },
            { data: "team_id", title: "Tim", render: id => Utils.escape(teams[id] ? teams[id].name : "?") },
            { data: "birth_date", title: "Godine", render: value => Utils.age(value) ?? "–" },
            {
                data: "id", title: "", orderable: false, className: "text-right",
                render: id => isAdmin ? `
                    <button class="btn btn-sm btn-outline-secondary btn-edit" data-id="${id}" title="Izmijeni"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-outline-danger btn-delete" data-id="${id}" title="Obriši"><i class="fas fa-trash-alt"></i></button>` : ""
            }
        ], visible);
    },

    openEditModal: function (id) {
        const p = PlayersPage.players.find(player => player.id === id);
        Utils.fillForm("#player-form", {
            id: p.id, first_name: p.first_name, last_name: p.last_name, birth_date: p.birth_date,
            jersey_number: p.jersey_number, team_id: p.team_id, position: p.position
        });
        $("#player-modal-title span").text("Izmijeni igrača");
        Utils.showModal("#player-modal");
    },

    save: function (player) {
        const done = function () {
            Utils.hideModal("#player-modal");
            toastr.success("Igrač je sačuvan.");
            PlayersPage.load();
        };
        if (player.id) {
            RestClient.put("players/" + player.id, player, done);
        } else {
            RestClient.post("players", player, done);
        }
    },

    openDeleteModal: function (id) {
        const p = PlayersPage.players.find(player => player.id === id);
        $("#delete-player-name").text(p.first_name + " " + p.last_name);
        $("#confirm-delete-player").data("id", id);
        Utils.showModal("#delete-player-modal");
    },

    remove: function () {
        RestClient.delete("players/" + $("#confirm-delete-player").data("id"), function () {
            Utils.hideModal("#delete-player-modal");
            toastr.success("Igrač je obrisan.");
            PlayersPage.load();
        }, function (message) {
            Utils.hideModal("#delete-player-modal");
            toastr.error(message);
        });
    }
};
