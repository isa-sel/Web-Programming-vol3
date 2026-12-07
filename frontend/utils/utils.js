/*
 * Small helpers used by many pages: forms, modals, tables, dates and labels.
 */
const Utils = {
    /** Text from the API is always escaped before it is put into HTML. */
    escape: function (value) {
        if (value === null || value === undefined) return "";
        return String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    },

    /** (Re)create a DataTable with new data. */
    datatable: function (tableId, columns, data, pageLength = 10) {
        if ($.fn.dataTable.isDataTable("#" + tableId)) {
            $("#" + tableId).DataTable().destroy();
            $("#" + tableId).empty();
        }
        $("#" + tableId).DataTable({
            data: data,
            columns: columns,
            pageLength: pageLength,
            order: [],
            language: {
                search: "Pretraga:",
                lengthMenu: "Prikaži _MENU_",
                info: "_START_ - _END_ od _TOTAL_",
                infoEmpty: "Nema podataka",
                zeroRecords: "Nema rezultata",
                emptyTable: "Nema podataka",
                paginate: { previous: "‹", next: "›" }
            }
        });
    },

    /** Read all fields of a <form> into an object: { name: "...", city: "..." } */
    formData: function (formSelector) {
        return Object.fromEntries(new FormData($(formSelector)[0]).entries());
    },

    /** Put the values of an object into the fields of a form (by name). */
    fillForm: function (formSelector, data) {
        const form = $(formSelector);
        Object.keys(data).forEach(function (key) {
            form.find('[name="' + key + '"]').val(data[key] === null ? "" : data[key]);
        });
    },

    /** { 1: {id: 1, ...}, 2: {...} } - to find a team or venue by its id quickly */
    indexById: function (items) {
        const index = {};
        items.forEach(function (item) { index[item.id] = item; });
        return index;
    },

    /** <option> elements from a list, e.g. teams -> <option value="1">RK Bosna</option> */
    options: function (items, valueKey, labelFunction, placeholder) {
        let html = placeholder ? '<option value="">' + Utils.escape(placeholder) + "</option>" : "";
        items.forEach(function (item) {
            html += '<option value="' + Utils.escape(item[valueKey]) + '">' + Utils.escape(labelFunction(item)) + "</option>";
        });
        return html;
    },

    showModal: function (selector) {
        $(selector).modal("show");
    },

    hideModal: function (selector) {
        $(selector).modal("hide");
    },

    /** Grey overlay while a request is running. */
    block: function () {
        $.blockUI({
            message: '<div class="spinner-border text-light" role="status"></div>',
            css: { border: "none", background: "transparent" },
            baseZ: 2000
        });
    },

    unblock: function () {
        $.unblockUI();
    },

    /* ---------- Dates ---------- */

    MONTHS: ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"],

    /** MySQL "2026-10-24 18:00:00" -> JavaScript Date (local time). */
    toDate: function (value) {
        return new Date(String(value).replace(" ", "T"));
    },

    /** "24. okt 2026" */
    formatDate: function (value) {
        if (!value) return "–";
        const date = Utils.toDate(String(value).substring(0, 10) + "T00:00:00");
        return date.getDate() + ". " + Utils.MONTHS[date.getMonth()] + " " + date.getFullYear();
    },

    /** "18:00" */
    formatTime: function (value) {
        return String(value).substring(11, 16);
    },

    /** "2026-10-24 18:00:00" -> "2026-10-24T18:00" for <input type="datetime-local"> */
    toInputDateTime: function (value) {
        return value ? String(value).substring(0, 16).replace(" ", "T") : "";
    },

    isFuture: function (value) {
        return Utils.toDate(value) > new Date();
    },

    /** Whole years between a birth date and today. */
    age: function (birthDate) {
        if (!birthDate) return null;
        const birth = Utils.toDate(birthDate + "T00:00:00");
        const today = new Date();
        let age = today.getFullYear() - birth.getFullYear();
        if (today < new Date(today.getFullYear(), birth.getMonth(), birth.getDate())) age--;
        return age;
    },

    initials: function (user) {
        return ((user.first_name || "?")[0] + (user.last_name || "")[0]).toUpperCase();
    },

    /* ---------- Labels: the API stores English values, the UI shows Bosnian labels ---------- */

    CATEGORIES: {
        "Senior Men": "Seniori",
        "Senior Women": "Seniorke",
        "Junior Men": "Juniori",
        "Junior Women": "Juniorke"
    },

    POSITIONS: {
        "Goalkeeper": "Golman",
        "Left wing": "Lijevo krilo",
        "Right wing": "Desno krilo",
        "Left back": "Lijevi bek",
        "Right back": "Desni bek",
        "Centre back": "Srednji bek",
        "Pivot": "Pivot"
    },

    STATUSES: {
        "scheduled": "Zakazana",
        "completed": "Završena",
        "postponed": "Odgođena",
        "cancelled": "Otkazana"
    },

    ROLES: {
        "admin": "Administrator",
        "manager": "Menadžer",
        "user": "Korisnik"
    },

    label: function (map, value) {
        return map[value] || value;
    },

    /** <option>s from one of the label maps above. */
    labelOptions: function (map, placeholder) {
        let html = placeholder ? '<option value="">' + Utils.escape(placeholder) + "</option>" : "";
        Object.keys(map).forEach(function (value) {
            html += '<option value="' + Utils.escape(value) + '">' + Utils.escape(map[value]) + "</option>";
        });
        return html;
    },

    statusBadge: function (status) {
        const colors = { scheduled: "info", completed: "success", postponed: "warning", cancelled: "secondary" };
        return '<span class="badge badge-' + (colors[status] || "light") + '">' + Utils.escape(Utils.label(Utils.STATUSES, status)) + "</span>";
    },

    /** An empty list inside a card. */
    emptyState: function (text) {
        return '<div class="text-center text-muted py-4"><i class="fas fa-inbox fa-2x mb-2 d-block"></i>' + Utils.escape(text) + "</div>";
    }
};
