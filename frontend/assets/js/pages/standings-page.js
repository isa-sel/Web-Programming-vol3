/*
 * Standings page: the table of one season, the form of each team (from the matches)
 * and add/edit/delete for admins. "played" and "points" are always calculated by the server.
 */
const StandingsPage = {
    standings: [],
    teams: [],
    matches: [],

    init: function () {
        StandingsPage.load();

        $("#standings-season").off("change").on("change", StandingsPage.render);

        $("#add-standing-button").off("click").on("click", function () {
            $("#standing-form")[0].reset();
            $("#standing-form [name=id]").val("");
            $("#standing-season-input").val($("#standings-season").val());
            $("#standing-modal-title span").text("Dodaj red tabele");
            Utils.showModal("#standing-modal");
        });
        $("#standing-form").off("submit").on("submit", function (event) {
            event.preventDefault();
            StandingsPage.save(Utils.formData("#standing-form"));
        });
        $("#confirm-delete-standing").off("click").on("click", StandingsPage.remove);

        $("#standings-body").off("click")
            .on("click", ".btn-edit", function () { StandingsPage.openEditModal($(this).data("id")); })
            .on("click", ".btn-delete", function () { StandingsPage.openDeleteModal($(this).data("id")); });
    },

    load: function () {
        RestClient.getAll({ standings: "standings", teams: "teams", matches: "matches" }, function (data) {
            StandingsPage.standings = data.standings;
            StandingsPage.teams = data.teams;
            StandingsPage.matches = data.matches;

            // Seasons from the data, newest first; keep the chosen one
            const selected = $("#standings-season").val();
            const seasons = [...new Set(data.standings.map(s => s.season))].sort().reverse();
            $("#standings-season").html(seasons.map(s => '<option value="' + Utils.escape(s) + '">' + Utils.escape(s) + "</option>").join(""));
            if (selected && seasons.includes(selected)) $("#standings-season").val(selected);
            $("#standing-team").html(Utils.options(data.teams, "id", t => t.name, "Odaberi tim"));
            StandingsPage.render();
        });
    },

    teamName: function (id) {
        const team = StandingsPage.teams.find(t => t.id === id);
        return team ? team.name : "?";
    },

    /** The last 5 completed matches of a team: P (win), N (draw), I (loss). */
    form: function (teamId) {
        return StandingsPage.matches
            .filter(m => m.status === "completed" && (m.home_team_id === teamId || m.away_team_id === teamId))
            .sort((a, b) => b.match_date.localeCompare(a.match_date))
            .slice(0, 5)
            .map(m => {
                const own = m.home_team_id === teamId ? m.home_score : m.away_score;
                const other = m.home_team_id === teamId ? m.away_score : m.home_score;
                if (own > other) return '<span class="badge badge-success">P</span>';
                if (own === other) return '<span class="badge badge-secondary">N</span>';
                return '<span class="badge badge-danger">I</span>';
            }).join(" ") || '<span class="text-muted">–</span>';
    },

    render: function () {
        const season = $("#standings-season").val();
        const rows = StandingsPage.standings.filter(s => s.season === season).sort((a, b) => a.position - b.position);

        $("#standings-title").text(season ? "- sezona " + season : "");
        $("#standings-teams").text(rows.length);
        $("#standings-goals").text(rows.reduce((sum, s) => sum + s.goals_for, 0));
        $("#standings-draws").text(rows.reduce((sum, s) => sum + s.draws, 0));
        $("#standings-leader").text(rows.length ? StandingsPage.teamName(rows[0].team_id) : "–");

        if (rows.length === 0) {
            $("#standings-body").html('<tr><td colspan="12">' + Utils.emptyState("Tabela je prazna.") + "</td></tr>");
            return;
        }

        const isAdmin = Auth.isAdmin();
        $("#standings-body").html(rows.map((s, index) => {
            const zone = index === 0 ? "promotion-zone" : (index === rows.length - 1 && rows.length > 2 ? "relegation-zone" : "");
            const difference = s.goals_for - s.goals_against;
            return `
                <tr class="${zone}">
                  <td class="text-center font-weight-bold">${s.position}</td>
                  <td>${Utils.escape(StandingsPage.teamName(s.team_id))}</td>
                  <td class="text-center">${s.played}</td>
                  <td class="text-center">${s.wins}</td>
                  <td class="text-center">${s.draws}</td>
                  <td class="text-center">${s.losses}</td>
                  <td class="text-center">${s.goals_for}</td>
                  <td class="text-center">${s.goals_against}</td>
                  <td class="text-center">${difference > 0 ? "+" + difference : difference}</td>
                  <td class="text-center font-weight-bold">${s.points}</td>
                  <td class="text-center text-nowrap">${StandingsPage.form(s.team_id)}</td>
                  <td class="text-right text-nowrap admin-only">${isAdmin ? `
                    <button class="btn btn-sm btn-outline-secondary btn-edit" data-id="${s.id}" title="Izmijeni"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-outline-danger btn-delete" data-id="${s.id}" title="Obriši"><i class="fas fa-trash-alt"></i></button>` : ""}
                  </td>
                </tr>`;
        }).join(""));
    },

    openEditModal: function (id) {
        const s = StandingsPage.standings.find(row => row.id === id);
        Utils.fillForm("#standing-form", {
            id: s.id, team_id: s.team_id, season: s.season, position: s.position, wins: s.wins,
            draws: s.draws, losses: s.losses, goals_for: s.goals_for, goals_against: s.goals_against
        });
        $("#standing-modal-title span").text("Izmijeni red tabele");
        Utils.showModal("#standing-modal");
    },

    save: function (standing) {
        const done = function () {
            Utils.hideModal("#standing-modal");
            toastr.success("Tabela je sačuvana.");
            $("#standings-season").val(standing.season);
            StandingsPage.load();
        };
        if (standing.id) {
            RestClient.put("standings/" + standing.id, standing, done);
        } else {
            RestClient.post("standings", standing, done);
        }
    },

    openDeleteModal: function (id) {
        const s = StandingsPage.standings.find(row => row.id === id);
        $("#delete-standing-name").text(StandingsPage.teamName(s.team_id) + " (" + s.season + ")");
        $("#confirm-delete-standing").data("id", id);
        Utils.showModal("#delete-standing-modal");
    },

    remove: function () {
        RestClient.delete("standings/" + $("#confirm-delete-standing").data("id"), function () {
            Utils.hideModal("#delete-standing-modal");
            toastr.success("Red tabele je obrisan.");
            StandingsPage.load();
        }, function (message) {
            Utils.hideModal("#delete-standing-modal");
            toastr.error(message);
        });
    }
};
