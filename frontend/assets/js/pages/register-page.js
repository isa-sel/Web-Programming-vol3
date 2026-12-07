/*
 * Register page - POST /auth/register. The answer has the same shape as login,
 * so the new user is logged in right away.
 */
const RegisterPage = {
    init: function () {
        $("#register-form").off("submit").on("submit", function (event) {
            event.preventDefault();
            const data = Utils.formData("#register-form");

            Utils.block();
            RestClient.post("auth/register", data, function (response) {
                Utils.unblock();
                Auth.saveToken(response.token);
                $("#register-form")[0].reset();
                toastr.success("Račun je kreiran. Dobrodošli, " + response.user.first_name + "!");
                window.location.hash = "#home";
            }, function (message) {
                toastr.error(message); // e.g. "An account with this e-mail address already exists."
            });
        });
    }
};
