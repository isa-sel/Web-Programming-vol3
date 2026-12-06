/*
 * Login page - POST /auth/login, then keep the JWT in localStorage.
 */
const LoginPage = {
    init: function () {
        $("#login-form").off("submit").on("submit", function (event) {
            event.preventDefault(); // no page reload - otherwise the password would land in the URL
            const credentials = Utils.formData("#login-form");

            Utils.block();
            RestClient.post("auth/login", credentials, function (response) {
                Utils.unblock();
                Auth.saveToken(response.token);
                $("#login-form")[0].reset();
                toastr.success("Dobrodošli, " + response.user.first_name + "!");
                window.location.hash = "#home";
            }, function (message) {
                toastr.error(message); // "Invalid email or password."
            });
        });
    }
};
