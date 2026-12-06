/*
 * Application bootstrap.
 *
 * spapp shows one <section> per URL hash (#teams, #matches ...). Every view has a page object
 * with init(); onReady runs it EVERY time the view is shown, so the data is always fresh (Ajax).
 */
$(document).ready(function () {
    const PUBLIC_VIEWS = ["login", "register"]; // no login needed
    const ADMIN_VIEWS = ["users"];              // admins only

    // view id -> page object with an init() function
    const PAGES = {
        "login": LoginPage,
        "register": RegisterPage,
        "home": HomePage,
        "teams": TeamsPage,
        "players": PlayersPage,
        "matches": MatchesPage,
        "standings": StandingsPage,
        "venues": VenuesPage,
        "users": UsersPage,
        "profile": ProfilePage
    };

    toastr.options = { positionClass: "toast-bottom-right", timeOut: 3500 };

    const app = $.spapp({
        templateDir: "./",
        defaultView: "home",
        pageNotFound: "error_404"
    });

    /** May the current user open this view? If not, send them somewhere else. */
    function canOpen(view) {
        if (PUBLIC_VIEWS.includes(view)) {
            if (Auth.isLoggedIn()) { // already logged in -> no login page
                window.location.hash = "#home";
                return false;
            }
            return true;
        }
        if (!Auth.isLoggedIn()) {
            window.location.hash = "#login";
            return false;
        }
        if (ADMIN_VIEWS.includes(view) && !Auth.isAdmin()) {
            toastr.error("Ova stranica je dostupna samo administratorima.");
            window.location.hash = "#home";
            return false;
        }
        return true;
    }

    Object.keys(PAGES).forEach(function (view) {
        app.route({
            view: view,
            onReady: function () {
                if (canOpen(view)) PAGES[view].init();
            }
        });
    });

    /*
     * Menu and user chip depend on the logged-in user. The classes on <body> show or hide
     * .admin-only, .staff-only (admin + manager), .member-only and .guest-only elements (style.css).
     * Hiding a button is only user experience - the backend answers 403 anyway.
     */
    function updateLayout() {
        const view = location.hash.slice(1) || "home";
        const user = Auth.getUser();

        $("body")
            .toggleClass("logged-in", user !== null)
            .toggleClass("role-admin", user !== null && user.role === Constants.ADMIN_ROLE)
            .toggleClass("role-manager", user !== null && user.role === Constants.MANAGER_ROLE)
            .toggleClass("role-user", user !== null && user.role === Constants.USER_ROLE);

        if (user) {
            $("#user-initials").text(Utils.initials(user));
            $("#user-name").text(user.first_name + " " + user.last_name);
            $("#user-role").text(Utils.label(Utils.ROLES, user.role));
        }

        $("#main-nav .nav-link").removeClass("active").filter('[href="#' + view + '"]').addClass("active");
        $("#spapNavbar").collapse("hide");
        window.scrollTo(0, 0);
    }

    $("#logout-link").on("click", function (event) {
        event.preventDefault();
        Auth.logout();
    });

    window.addEventListener("hashchange", updateLayout);
    updateLayout();

    app.run();
});
