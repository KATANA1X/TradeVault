/* Oriente le chargement vers les seuls modules nécessaires à la page active. */
async function initApp() {
    if (document.body.classList.contains("home-page")) {
        const { initHomeAnimations } = await import("./homeAnimations.js");
        initHomeAnimations();
        return;
    }

    const page = document.body.dataset.page;
    if (page !== "watchlist" && page !== "journal") return;

    const pageModulePath = page === "watchlist" ? "./watchlist.js" : "./journal.js";
    const [dataApp, pageModule] = await Promise.all([
        import("./dataApp.js"),
        import(pageModulePath)
    ]);
    dataApp.initDataApp(pageModule);
}

/* Lance l'initialisation après la lecture du document sans bloquer son affichage. */
document.addEventListener("DOMContentLoaded", () => {
    void initApp();
}, { once: true });
