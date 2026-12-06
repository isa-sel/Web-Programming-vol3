/*
 * Teams page: cards + details, and add/edit/delete for admins and managers.
 *
 *   load()   GET /teams and GET /players -> keep the data
 *   render() filter the loaded data and build the cards (no new request)
 *   save()   POST /teams or PUT /teams/{id}, then load() again
 *   remove() DELETE /teams/{id}, then load() again
 */
const TeamsPage = {
    teams: [],
    players: [],

    init: function () {
        $("#team-category").html(Utils.labelOptions(Utils.CATEGORIES, "Odaberi kategoriju"));
        $("#teams-category-filter").html(Utils.labelOptions(Utils.CATEGORIES, "Sve kategorije"));
        TeamsPage.load();

        $("#teams-search, #teams-category-filter").off("input change").on("input change", TeamsPage.render);

        $("#add-team-button").off("click").on("click", function () {
            $("#team-form")[0].reset();
            $("#team-form [name=id]").val("");
            $("#team-modal-title span").text("Dodaj novi tim");
            Utils.showModal("#team-modal");
        });
        $("#team-form").off("submit").on("submit", function (event) {
            event.preventDefault();
            TeamsPage.save(Utils.formData("#team-form"));
        });
        $("#confirm-delete-team").off("click").on("click", TeamsPage.remove);

        // The buttons are created later in render(), so the click is caught on the container
        $("#teams-list").off("click")
            .on("click", ".btn-details", function () { TeamsPage.openDetails($(this).data("id")); })
            .on("click", ".btn-edit", function () { TeamsPage.openEditModal($(this).data("id")); })
            .on("click", ".btn-delete", function () { TeamsPage.openDeleteModal($(this).data("id")); });
    },

    load: function () {
        RestClient.getAll({ teams: "teams", players: "players" }, function (data) {
            TeamsPage.teams = data.teams;
            TeamsPage.players = data.players;
            TeamsPage.render();
        });
    },

    render: function () {
        const teams = TeamsPage.teams;
        $("#teams-total").text(teams.length);
        $("#teams-senior").text(teams.filter(t => t.category.startsWith("Senior")).length);
        $("#teams-women").text(teams.filter(t => t.category.endsWith("Women")).length);
        $("#teams-junior").text(teams.filter(t => t.category.startsWith("Junior")).length);

        const search = $("#teams-search").val().toLowerCase();
        const category = $("#teams-category-filter").val();
        const visible = teams.filter(t =>
            (!category || t.category === category)
            && (t.name.toLowerCase().includes(search) || t.city.toLowerCase().includes(search)));

        if (visible.length === 0) {
            $("#teams-list").html('<div class="col-12">' + Utils.emptyState("Nema timova za prikaz.") + "</div>");
            return;
        }

        const canManage = Auth.canManage();
        $("#teams-list").html(visible.map(t => {
            const playerCount = TeamsPage.players.filter(p => p.team_id === t.id).length;
            return `
            <div class="col-md-4 col-sm-6 mb-4">
              <div class="card h-100 team-card">
                <div class="card-header bg-light text-center py-3">
                  <h5 class="card-title mb-0">${Utils.escape(t.name)}</h5>
                </div>
                <div class="card-body">
                  <div class="text-center mb-4">
                    <div class="team-logo mb-3"><i class="fas fa-shield-alt fa-3x text-info"></i></div>
                    <span class="badge badge-info mb-2">${Utils.escape(Utils.label(Utils.CATEGORIES, t.category))}</span>
                  </div>
                  <p class="card-text">
                    <i class="fas fa-map-marker-alt text-muted mr-2"></i> <strong>Lokacija:</strong> ${Utils.escape(t.city)}<br>
                    <i class="fas fa-calendar-alt text-muted mr-2"></i> <strong>Osnovan:</strong> ${t.founded_year || "–"}<br>
                    <i class="fas fa-users text-muted mr-2"></i> <strong>Igrači:</strong> ${playerCount}
                  </p>
                </div>
                <div class="card-footer bg-transparent">
                  <div class="btn-group btn-block">
                    <button class="btn btn-outline-info btn-details" data-id="${t.id}"><i class="fas fa-eye mr-1"></i> Pregled</button>
                    ${canManage ? `
                    <button class="btn btn-outline-secondary btn-edit" data-id="${t.id}"><i class="fas fa-edit mr-1"></i> Izmijeni</button>
                    <button class="btn btn-outline-danger btn-delete" data-id="${t.id}"><i class="fas fa-trash-alt mr-1"></i> Obriši</button>` : ""}
                  </div>
                </div>
              </div>
            </div>`;
        }).join(""));
    },

    /** GET /teams/{id}/players and GET /teams/{id}/matches */
    openDetails: function (id) {
        const team = TeamsPage.teams.find(t => t.id === id);
        $("#team-details-name").text(team.name);
        $("#team-details-players").html("");
        $("#team-details-matches").html("");
        Utils.showModal("#team-details-modal");

        RestClient.getAll({
            players: "teams/" + id + "/players",
            matches: "teams/" + id + "/matches"
        }, function (data) {
            const teams = Utils.indexById(TeamsPage.teams);
            $("#team-details-players").html(data.players.length === 0
                ? '<tr><td colspan="3" class="text-muted">Tim nema igrača.</td></tr>'
                : data.players.map(p => `
                    <tr><td>${p.jersey_number}</td>
                        <td>${Utils.escape(p.first_name + " " + p.last_name)}</td>
                        <td>${Utils.escape(Utils.label(Utils.POSITIONS, p.position))}</td></tr>`).join(""));
            $("#team-details-matches").html(data.matches.length === 0
                ? '<li class="list-group-item text-muted">Tim nema utakmica.</li>'
                : data.matches.map(m => `
                    <li class="list-group-item d-flex justify-content-between align-items-center flex-wrap">
                      <span><span class="badge badge-light mr-2">${Utils.formatDate(m.match_date)}</span>
                        ${Utils.escape(teams[m.home_team_id] ? teams[m.home_team_id].name : "?")} –
                        ${Utils.escape(teams[m.away_team_id] ? teams[m.away_team_id].name : "?")}</span>
                      <span>${m.status === "completed" ? "<strong>" + m.home_score + " : " + m.away_score + "</strong>" : Utils.statusBadge(m.status)}</span>
                    </li>`).join(""));
        });
    },

    openEditModal: function (id) {
        const team = TeamsPage.teams.find(t => t.id === id);
        Utils.fillForm("#team-form", { id: team.id, name: team.name, city: team.city, founded_year: team.founded_year, category: team.category });
        $("#team-modal-title span").text("Izmijeni tim");
        Utils.showModal("#team-modal");
    },

    save: function (team) {
        const done = function () {
            Utils.hideModal("#team-modal");
            toastr.success("Tim je sačuvan.");
            TeamsPage.load();
        };
        if (team.id) {
            RestClient.put("teams/" + team.id, team, done);
        } else {
            RestClient.post("teams", team, done);
        }
    },

    openDeleteModal: function (id) {
        const team = TeamsPage.teams.find(t => t.id === id);
        $("#delete-team-name").text(team.name);
        $("#confirm-delete-team").data("id", id);
        Utils.showModal("#delete-team-modal");
    },

    remove: function () {
        RestClient.delete("teams/" + $("#confirm-delete-team").data("id"), function () {
            Utils.hideModal("#delete-team-modal");
            toastr.success("Tim je obrisan.");
            TeamsPage.load();
        }, function (message) {
            Utils.hideModal("#delete-team-modal");
            toastr.error(message); // e.g. the team still has players or matches
        });
    }
};
