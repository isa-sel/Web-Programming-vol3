/*
 * Matches page: upcoming and played matches, the weather of a match (external API)
 * and add/edit/delete for admins and managers.
 */
const MatchesPage = {
    matches: [],
    teams: [],
    venues: [],

    init: function () {
        $("#match-status").html(Utils.labelOptions(Utils.STATUSES));
        $("#matches-status-filter").html(Utils.labelOptions(Utils.STATUSES, "Svi statusi"));
        MatchesPage.load();

        $("#matches-status-filter, #matches-team-filter, #matches-search").off("input change").on("input change", MatchesPage.render);

        $("#add-match-button").off("click").on("click", function () {
            $("#match-form")[0].reset();
            $("#match-form [name=id]").val("");
            $("#match-status").val("scheduled");
            $("#match-modal-title span").text("Dodaj utakmicu");
            Utils.showModal("#match-modal");
        });
        $("#match-form").off("submit").on("submit", function (event) {
            event.preventDefault();
            MatchesPage.save(Utils.formData("#match-form"));
        });
        $("#confirm-delete-match").off("click").on("click", MatchesPage.remove);

        $("#matches-upcoming, #matches-past").off("click")
            .on("click", ".btn-weather", function () { MatchesPage.showWeather($(this).data("id")); })
            .on("click", ".btn-edit", function () { MatchesPage.openEditModal($(this).data("id")); })
            .on("click", ".btn-delete", function () { MatchesPage.openDeleteModal($(this).data("id")); });
    },

    load: function () {
        RestClient.getAll({ matches: "matches", teams: "teams", venues: "venues" }, function (data) {
            MatchesPage.matches = data.matches;
            MatchesPage.teams = data.teams;
            MatchesPage.venues = data.venues;

            const selected = $("#matches-team-filter").val();
            $("#matches-team-filter").html(Utils.options(data.teams, "id", t => t.name, "Svi timovi")).val(selected || "");
            $("#match-home, #match-away").html(Utils.options(data.teams, "id", t => t.name, "Odaberi tim"));
            $("#match-venue").html(Utils.options(data.venues, "id", v => v.name + " (" + v.city + ")", "Odaberi dvoranu"));
            MatchesPage.render();
        });
    },

    teamName: function (id) {
        const team = MatchesPage.teams.find(t => t.id === id);
        return team ? team.name : "?";
    },

    venue: function (id) {
        return MatchesPage.venues.find(v => v.id === id) || { name: "?", city: "" };
    },

    render: function () {
        const matches = MatchesPage.matches;
        const completed = matches.filter(m => m.status === "completed");
        $("#matches-total").text(matches.length);
        $("#matches-scheduled").text(matches.filter(m => m.status === "scheduled").length);
        $("#matches-completed").text(completed.length);
        $("#matches-goals").text(completed.reduce((sum, m) => sum + m.home_score + m.away_score, 0));

        const status = $("#matches-status-filter").val();
        const teamId = Number($("#matches-team-filter").val());
        const search = $("#matches-search").val().toLowerCase();
        const visible = matches.filter(m => {
            const venue = MatchesPage.venue(m.venue_id);
            return (!status || m.status === status)
                && (!teamId || m.home_team_id === teamId || m.away_team_id === teamId)
                && (venue.name + " " + venue.city).toLowerCase().includes(search);
        });

        const upcoming = visible.filter(m => m.status === "scheduled" || m.status === "postponed")
            .sort((a, b) => a.match_date.localeCompare(b.match_date));
        const past = visible.filter(m => m.status === "completed" || m.status === "cancelled")
            .sort((a, b) => b.match_date.localeCompare(a.match_date));

        $("#matches-upcoming-count").text(upcoming.length + " utakmica");
        $("#matches-past-count").text(past.length + " utakmica");
        $("#matches-upcoming").html(upcoming.length ? upcoming.map(MatchesPage.matchItem).join("") : Utils.emptyState("Nema nadolazećih utakmica."));
        $("#matches-past").html(past.length ? past.map(MatchesPage.matchItem).join("") : Utils.emptyState("Nema odigranih utakmica."));
    },

    matchItem: function (m) {
        const venue = MatchesPage.venue(m.venue_id);
        const middle = m.status === "completed"
            ? `<span class="badge badge-info py-2 px-3">${m.home_score} : ${m.away_score}</span>`
            : '<span class="badge badge-secondary py-2 px-3">VS</span>';
        const manage = Auth.canManage() ? `
            <button class="btn btn-outline-secondary btn-edit" data-id="${m.id}" title="Izmijeni"><i class="fas fa-edit"></i></button>
            <button class="btn btn-outline-danger btn-delete" data-id="${m.id}" title="Obriši"><i class="fas fa-trash-alt"></i></button>` : "";
        return `
            <div class="match-item p-3 border-bottom">
              <div class="row align-items-center">
                <div class="col-md-2 text-center mb-3 mb-md-0">
                  <div class="text-info small">${Utils.formatDate(m.match_date)}</div>
                  <div class="badge badge-light">${Utils.formatTime(m.match_date)}</div>
                  <div class="mt-1">${Utils.statusBadge(m.status)}</div>
                </div>
                <div class="col-md-7 mb-3 mb-md-0">
                  <div class="d-flex align-items-center justify-content-center">
                    <div class="text-right team-name mr-2">
                      <strong>${Utils.escape(MatchesPage.teamName(m.home_team_id))}</strong>
                      <div class="text-muted small">Domaćin</div>
                    </div>
                    <div class="match-vs mx-3">${middle}</div>
                    <div class="text-left team-name ml-2">
                      <strong>${Utils.escape(MatchesPage.teamName(m.away_team_id))}</strong>
                      <div class="text-muted small">Gost</div>
                    </div>
                  </div>
                  <div class="text-center mt-2 location">
                    <i class="fas fa-map-marker-alt text-muted mr-1"></i>
                    <span class="small">${Utils.escape(venue.name)}, ${Utils.escape(venue.city)}</span>
                  </div>
                </div>
                <div class="col-md-3 text-center">
                  <div class="btn-group btn-group-sm">
                    <button class="btn btn-outline-info btn-weather" data-id="${m.id}" title="Vremenska prognoza"><i class="fas fa-cloud-sun"></i></button>
                    ${manage}
                  </div>
                </div>
              </div>
            </div>`;
    },

    /*
     * External API feature: GET /matches/{id}/weather.
     * The backend calls Open-Meteo with a timeout; if it is down the backend answers 503
     * and the page shows the message - the rest of the application keeps working.
     */
    showWeather: function (id) {
        const match = MatchesPage.matches.find(m => m.id === id);
        $("#weather-body").html('<div class="text-center py-4"><div class="spinner-border text-info" role="status"></div></div>');
        Utils.showModal("#weather-modal");

        RestClient.get("matches/" + id + "/weather", function (data) {
            const w = data.weather;
            const value = (number, unit) => number === null || number === undefined ? "–" : number + " " + unit;
            $("#weather-body").html(`
                <p class="text-center mb-1"><strong>${Utils.escape(MatchesPage.teamName(match.home_team_id))} – ${Utils.escape(MatchesPage.teamName(match.away_team_id))}</strong></p>
                <p class="text-center text-muted small mb-4">${Utils.formatDate(data.match_date)}, ${Utils.formatTime(data.match_date)} ·
                    ${Utils.escape(data.venue.name)}, ${Utils.escape(data.location.name)}</p>
                <div class="text-center mb-4">
                  <div class="weather-value text-info">${value(w.temperature_c, "°C")}</div>
                  <div class="mt-2">${Utils.escape(w.description)}</div>
                </div>
                <div class="row text-center">
                  <div class="col-4"><i class="fas fa-umbrella text-muted d-block mb-1"></i><small>Šansa za kišu</small><div>${value(w.precipitation_probability, "%")}</div></div>
                  <div class="col-4"><i class="fas fa-tint text-muted d-block mb-1"></i><small>Padavine</small><div>${value(w.precipitation_mm, "mm")}</div></div>
                  <div class="col-4"><i class="fas fa-wind text-muted d-block mb-1"></i><small>Vjetar</small><div>${value(w.wind_speed_kmh, "km/h")}</div></div>
                </div>
                <p class="text-muted small text-center mt-4 mb-0">Izvor: ${Utils.escape(data.source)}</p>`);
        }, function (message) {
            // 400 (date outside the forecast window) or 503 (Open-Meteo is not available)
            $("#weather-body").html(`
                <div class="text-center py-3">
                  <i class="fas fa-cloud fa-3x text-muted mb-3"></i>
                  <p class="mb-1">Vremenska prognoza trenutno nije dostupna.</p>
                  <p class="text-muted small mb-0">${Utils.escape(message)}</p>
                </div>`);
        });
    },

    openEditModal: function (id) {
        const m = MatchesPage.matches.find(match => match.id === id);
        Utils.fillForm("#match-form", {
            id: m.id, match_date: Utils.toInputDateTime(m.match_date), home_team_id: m.home_team_id,
            away_team_id: m.away_team_id, venue_id: m.venue_id, status: m.status,
            home_score: m.home_score, away_score: m.away_score
        });
        $("#match-modal-title span").text("Izmijeni utakmicu");
        Utils.showModal("#match-modal");
    },

    save: function (match) {
        const done = function () {
            Utils.hideModal("#match-modal");
            toastr.success("Utakmica je sačuvana.");
            MatchesPage.load();
        };
        if (match.id) {
            RestClient.put("matches/" + match.id, match, done);
        } else {
            RestClient.post("matches", match, done);
        }
    },

    openDeleteModal: function (id) {
        const m = MatchesPage.matches.find(match => match.id === id);
        $("#delete-match-name").text(MatchesPage.teamName(m.home_team_id) + " – " + MatchesPage.teamName(m.away_team_id));
        $("#confirm-delete-match").data("id", id);
        Utils.showModal("#delete-match-modal");
    },

    remove: function () {
        RestClient.delete("matches/" + $("#confirm-delete-match").data("id"), function () {
            Utils.hideModal("#delete-match-modal");
            toastr.success("Utakmica je obrisana.");
            MatchesPage.load();
        }, function (message) {
            Utils.hideModal("#delete-match-modal");
            toastr.error(message);
        });
    }
};
