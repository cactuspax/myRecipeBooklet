/*
Name: Paxton Robertson
Desc: Switches the single-page views from the main nav.
*/

$(function () {
    function showView(viewName) {
        $("[data-view-panel]").each(function () {
            this.hidden = this.getAttribute("data-view-panel") !== viewName;
        });

        $("nav [data-view]").each(function () {
            if (this.getAttribute("data-view") === viewName) {
                this.setAttribute("aria-current", "page");
            } else {
                this.removeAttribute("aria-current");
            }
        });
    }

    $("nav [data-view]").on("click", function () {
        showView(this.getAttribute("data-view"));
    });

    $("#recipeCreation").on("submit", function (event) {
        event.preventDefault();
    });

    showView("vault");
});
