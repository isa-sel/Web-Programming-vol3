/*
 * Frontend configuration.
 *
 * The backend folder lives next to the frontend folder:
 *   http://localhost/Web-Programming-vol-3/frontend/  ->  http://localhost/Web-Programming-vol-3/backend/
 * so the API URL is calculated from the current page - no editing needed after deployment.
 */
const Constants = {
    API_BASE_URL: window.location.origin + window.location.pathname.replace(/frontend(\/.*)?$/, "backend/"),
    ADMIN_ROLE: "admin",
    MANAGER_ROLE: "manager",
    USER_ROLE: "user",
    TOKEN_KEY: "rukometni_centar_token"
};
