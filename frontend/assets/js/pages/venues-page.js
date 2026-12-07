/*
 * Venues page: cards with filters, the matches of a venue, and add/edit/delete for admins.
 */
const VenuesPage = {
    venues: [],
    matches: [],
    teams: [],

    init: function () {
        VenuesPage.load();

        $("#venues-search, #venues-city-filter").off("input change").on("input change", VenuesPage.render);

        $("#add-venue-button").off("click").on("click", function () {
            $("#venue-form")[0].reset();
            $("#venue-form [name=id]").val("");
            $("#venue-modal-title span").text("Dodaj dvoranu");
            Utils.showModal("#venue-modal");
        });
        $("#venue-form").off("submit").on("submit", function (event) {
            event.preventDefault();
            VenuesPage.save(Utils.formData("#venue-form"));
        });
        $("#confirm-delete-venue").off("click").on("click", VenuesPage.remove);

        $("#venues-list").off("click")
            .on("click", ".btn-details", function () { VenuesPage.openDetails($(this).data("id")); })
            .on("click", ".btn-edit", function () { VenuesPage.openEditModal($(this).data("id")); })
            .on("click", ".btn-delete", function () { VenuesPage.openDeleteModal($(this).data("id")); });
    },

    load: function () {
        RestClient.getAll({ venues: "venues", matches: "matches", teams: "teams" }, function (data) {
            VenuesPage.venues = data.venues;
            VenuesPage.matches = data.matches;
            VenuesPage.teams = data.teams;

            const selected = $("#venues-city-filter").val();
            const cities = [...new Set(data.venues.map(v => v.city))].sort();
            $("#venues-city-filter").html('<option value="">Svi gradovi</option>'
                + cities.map(c => '<option value="' + Utils.escape(c) + '">' + Utils.escape(c) + "</option>").join(""));
            if (selected && cities.includes(selected)) $("#venues-city-filter").val(selected);
            VenuesPage.render();
        });
    },

    render: function () {
        const venues = VenuesPage.venues;
        $("#venues-total").text(venues.length);
        $("#venues-capacity").text(venues.reduce((sum, v) => sum + v.capacity, 0).toLocaleString("de-DE"));
        $("#venues-largest").text(venues.length ? Math.max(...venues.map(v => v.capacity)).toLocaleString("de-DE") : "–");
        $("#venues-cities").text(new Set(venues.map(v => v.city)).size);

        const search = $("#venues-search").val().toLowerCase();
        const city = $("#venues-city-filter").val();
        const visible = venues.filter(v => (!city || v.city === city)
            && (v.name + " " + v.address).toLowerCase().includes(search));

        if (visible.length === 0) {
            $("#venues-list").html('<div class="col-12">' + Utils.emptyState("Nema dvorana za prikaz.") + "</div>");
            return;
        }

        const isAdmin = Auth.isAdmin();
        $("#venues-list").html(visible.map(v => {
            const matchCount = VenuesPage.matches.filter(m => m.venue_id === v.id).length;
            return `
            <div class="col-lg-4 col-md-6 mb-4">
              <div class="card h-100 venue-card">
                <div class="venue-image">
                  <div class="venue-image-placeholder bg-light d-flex align-items-center justify-content-center py-5">
                    <i class="fas fa-landmark fa-4x text-info opacity-50"></i>
                  </div>
                  <div class="venue-capacity">
                    <span class="badge badge-pill badge-info"><i class="fas fa-users mr-1"></i> ${v.capacity.toLocaleString("de-DE")} mjesta</span>
                  </div>
                </div>
                <div class="card-body">
                  <h5 class="card-title">${Utils.escape(v.name)}</h5>
                  <p class="card-text">
                    <i class="fas fa-map-marker-alt text-muted mr-2"></i> <strong>Lokacija:</strong> ${Utils.escape(v.city)}<br>
                    <i class="fas fa-map-marked-alt text-muted mr-2"></i> <strong>Adresa:</strong> ${Utils.escape(v.address)}<br>
                    <i class="fas fa-calendar-alt text-muted mr-2"></i> <strong>Utakmice:</strong> ${matchCount}
                  </p>
                </div>
                <div class="card-footer bg-transparent">
                  <div class="btn-group btn-block">
                    <button class="btn btn-outline-info btn-details" data-id="${v.id}"><i class="fas fa-eye mr-1"></i> Pregled</button>
                    ${isAdmin ? `
                    <button class="btn btn-outline-secondary btn-edit" data-id="${v.id}"><i class="fas fa-edit mr-1"></i> Izmijeni</button>
                    <button class="btn btn-outline-danger btn-delete" data-id="${v.id}"><i class="fas fa-trash-alt mr-1"></i> Obriši</button>` : ""}
                  </div>
                </div>
              </div>
            </div>`;
        }).join(""));
    },

    /** The matches of the venue, from the data that is already loaded. */
    openDetails: function (id) {
        const venue = VenuesPage.venues.find(v => v.id === id);
        const teams = Utils.indexById(VenuesPage.teams);
        const matches = VenuesPage.matches.filter(m => m.venue_id === id)
            .sort((a, b) => b.match_date.localeCompare(a.match_date));

        $("#venue-details-name").text(venue.name);
        $("#venue-details-address").text(venue.address + " · " + venue.capacity.toLocaleString("de-DE") + " mjesta");
        $("#venue-details-matches").html(matches.length === 0
            ? '<li class="list-group-item text-muted">U ovoj dvorani još nema utakmica.</li>'
            : matches.map(m => `
                <li class="list-group-item d-flex justify-content-between align-items-center flex-wrap">
                  <span><span class="badge badge-light mr-2">${Utils.formatDate(m.match_date)}</span>
                    ${Utils.escape(teams[m.home_team_id] ? teams[m.home_team_id].name : "?")} –
                    ${Utils.escape(teams[m.away_team_id] ? teams[m.away_team_id].name : "?")}</span>
                  <span>${m.status === "completed" ? "<strong>" + m.home_score + " : " + m.away_score + "</strong>" : Utils.statusBadge(m.status)}</span>
                </li>`).join(""));
        Utils.showModal("#venue-details-modal");
    },

    openEditModal: function (id) {
        const v = VenuesPage.venues.find(venue => venue.id === id);
        Utils.fillForm("#venue-form", { id: v.id, name: v.name, city: v.city, address: v.address, capacity: v.capacity });
        $("#venue-modal-title span").text("Izmijeni dvoranu");
        Utils.showModal("#venue-modal");
    },

    save: function (venue) {
        const done = function () {
            Utils.hideModal("#venue-modal");
            toastr.success("Dvorana je sačuvana.");
            VenuesPage.load();
        };
        if (venue.id) {
            RestClient.put("venues/" + venue.id, venue, done);
        } else {
            RestClient.post("venues", venue, done);
        }
    },

    openDeleteModal: function (id) {
        const v = VenuesPage.venues.find(venue => venue.id === id);
        $("#delete-venue-name").text(v.name);
        $("#confirm-delete-venue").data("id", id);
        Utils.showModal("#delete-venue-modal");
    },

    remove: function () {
        RestClient.delete("venues/" + $("#confirm-delete-venue").data("id"), function () {
            Utils.hideModal("#delete-venue-modal");
            toastr.success("Dvorana je obrisana.");
            VenuesPage.load();
        }, function (message) {
            Utils.hideModal("#delete-venue-modal");
            toastr.error(message); // e.g. the venue still hosts matches
        });
    }
};
