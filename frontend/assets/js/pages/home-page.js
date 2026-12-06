/*
 * Home page - a dashboard built from the API: counts, upcoming matches,
 * the top of the latest season's table and the latest results.
 */
const HomePage = {
    init: function () {
        const user = Auth.getUser();
        $("#home-user-name").text(user ? user.first_name : "");
        HomePage.load();
    },

    load: function () {
        RestClient.getAll({
            teams: "teams",
            venues: "venues",
            matches: "matches",
            players: "players",
            standings: "standings"
        }, HomePage.render);
    },

    render: function (data) {
        const teams = Utils.indexById(data.teams);
        const venues = Utils.indexById(data.venues);
        const teamName = id => teams[id] ? teams[id].name : "?";

        const upcoming = data.matches
            .filter(m => m.status === "scheduled" && Utils.isFuture(m.match_date))
            .sort((a, b) => a.match_date.localeCompare(b.match_date));
        const results = data.matches
            .filter(m => m.status === "completed")
            .sort((a, b) => b.match_date.localeCompare(a.match_date));

        $("#home-team-count").text(data.teams.length);
        $("#home-upcoming-count").text(upcoming.length);
        $("#home-player-count").text(data.players.length);

        // Upcoming matches
        $("#home-upcoming").html(upcoming.length === 0 ? Utils.emptyState("Nema zakazanih utakmica.") : upcoming.slice(0, 5).map(m => `
            <li class="list-group-item d-flex justify-content-between align-items-center flex-wrap">
              <div>
                <span class="badge badge-info mr-2">${Utils.formatDate(m.match_date)}</span>
                ${Utils.escape(teamName(m.home_team_id))} vs ${Utils.escape(teamName(m.away_team_id))}
              </div>
              <small>${Utils.formatTime(m.match_date)}, ${Utils.escape(venues[m.venue_id] ? venues[m.venue_id].name : "")}</small>
            </li>`).join(""));

        // Top 3 of the latest season
        const seasons = [...new Set(data.standings.map(s => s.season))].sort();
        const season = seasons[seasons.length - 1];
        const table = data.standings.filter(s => s.season === season).sort((a, b) => a.position - b.position);
        $("#home-season").text(season ? "(" + season + ")" : "");
        $("#home-leaders").html(table.length === 0 ? Utils.emptyState("Tabela je prazna.") : table.slice(0, 3).map(s => `
            <li class="list-group-item d-flex justify-content-between align-items-center">
              <div>
                <span class="font-weight-bold">${s.position}. ${Utils.escape(teamName(s.team_id))}</span>
                <small class="d-block text-muted">${s.wins} pobjeda, ${s.draws} neriješeno, ${s.losses} poraza</small>
              </div>
              <span class="badge badge-pill badge-info">${s.points} bodova</span>
            </li>`).join(""));

        // Latest results
        $("#home-results").html(results.length === 0 ? Utils.emptyState("Još nema odigranih utakmica.") : results.slice(0, 5).map(m => `
            <li class="list-group-item d-flex justify-content-between align-items-center flex-wrap">
              <div>
                <span class="badge badge-light mr-2">${Utils.formatDate(m.match_date)}</span>
                ${Utils.escape(teamName(m.home_team_id))} – ${Utils.escape(teamName(m.away_team_id))}
              </div>
              <span class="font-weight-bold">${m.home_score} : ${m.away_score}</span>
            </li>`).join(""));
    }
};
