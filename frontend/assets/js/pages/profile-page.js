/*
 * Profile page - GET /auth/me and PUT /auth/me.
 * The backend takes the user id from the token, so a user can only ever read and change their own account.
 */
const ProfilePage = {
    init: function () {
        ProfilePage.load();

        $("#profile-form").off("submit").on("submit", function (event) {
            event.preventDefault();
            ProfilePage.save(Utils.formData("#profile-form"));
        });
    },

    load: function () {
        RestClient.get("auth/me", function (user) {
            $("#profile-initials").text(Utils.initials(user));
            $("#profile-name").text(user.first_name + " " + user.last_name);
            $("#profile-email-text").text(user.email);
            $("#profile-role").text(Utils.label(Utils.ROLES, user.role));
            $("#profile-joined").text("Član od " + Utils.formatDate(user.created_at));
            $("#profile-first-name").val(user.first_name);
            $("#profile-last-name").val(user.last_name);
            $("#profile-email").val(user.email);
            $("#profile-password, #profile-password-confirm").val("");
        });
    },

    save: function (data) {
        RestClient.put("auth/me", data, function (result) {
            // The new token carries the new name, so the menu stays right after a reload too.
            Auth.saveToken(result.token);
            $("#user-initials").text(Utils.initials(result.user));
            $("#user-name").text(result.user.first_name + " " + result.user.last_name);
            toastr.success("Profil je sačuvan.");
            ProfilePage.load();
        });
    }
};
