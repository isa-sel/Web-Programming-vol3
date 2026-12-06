/*
 * RestClient - the ONLY place in the frontend that calls $.ajax.
 *
 *   RestClient.get("teams", function (teams) { ... });
 *   RestClient.post("teams", { name: "..." }, function (team) { ... }, function (message) { ... });
 *
 * - sends and receives JSON
 * - adds "Authorization: Bearer <token>" to every request
 * - 401 -> the token is missing, invalid or expired -> back to the login page
 * - 403 -> a friendly "no permission" message
 * - everything else -> the page's onError(message), or a toast with the backend's message
 */
const RestClient = {
    request: function (method, url, data, onSuccess, onError) {
        $.ajax({
            url: Constants.API_BASE_URL + url,
            type: method,
            contentType: "application/json",
            dataType: "json",
            data: data ? JSON.stringify(data) : undefined,
            beforeSend: function (xhr) {
                const token = Auth.getToken();
                if (token) {
                    xhr.setRequestHeader("Authorization", "Bearer " + token);
                }
            },
            success: function (response) {
                if (onSuccess) onSuccess(response);
            },
            error: function (xhr) {
                RestClient.handleError(xhr, url, onError);
            }
        });
    },

    get: function (url, onSuccess, onError) {
        RestClient.request("GET", url, null, onSuccess, onError);
    },
    post: function (url, data, onSuccess, onError) {
        RestClient.request("POST", url, data, onSuccess, onError);
    },
    put: function (url, data, onSuccess, onError) {
        RestClient.request("PUT", url, data, onSuccess, onError);
    },
    delete: function (url, onSuccess, onError) {
        RestClient.request("DELETE", url, null, onSuccess, onError);
    },

    /**
     * Several GET requests at once; onSuccess runs when ALL answers are there.
     *   RestClient.getAll({ teams: "teams", venues: "venues" }, function (data) { data.teams, data.venues });
     */
    getAll: function (urls, onSuccess) {
        const keys = Object.keys(urls);
        const results = {};
        let remaining = keys.length;
        keys.forEach(function (key) {
            RestClient.get(urls[key], function (response) {
                results[key] = response;
                remaining--;
                if (remaining === 0) onSuccess(results);
            });
        });
    },

    handleError: function (xhr, url, onError) {
        Utils.unblock();
        const message = (xhr.responseJSON && xhr.responseJSON.error)
            || (xhr.status === 0 ? "Server nije dostupan. Da li je backend pokrenut?" : "Neočekivana greška (" + xhr.status + ").");

        // 401 on a normal request = the session is over. (On the login form itself it means "wrong password".)
        if (xhr.status === 401 && url !== "auth/login") {
            Auth.clear();
            toastr.warning("Sesija je istekla. Prijavite se ponovo.");
            window.location.hash = "#login";
            return;
        }
        if (xhr.status === 403) {
            toastr.error("Nemate dozvolu za ovu akciju.");
            return;
        }
        if (onError) {
            onError(message, xhr);
        } else {
            toastr.error(message);
        }
    }
};
