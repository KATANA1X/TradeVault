import { setGuidedBanner } from "./components.js";
import { formatNowFr } from "./formatters.js";
import {
    clearCollections,
    clearDraftTrade,
    loadCollection,
    readDraftTrade,
    saveCollection,
    saveDraftTrade,
    STORAGE_KEYS
} from "./storage.js";

/* État partagé entre les modules actifs de la page et les actions globales. */
const state = {
    watchlist: [],
    journal: []
};

/* Affiche une confirmation ou une erreur dans la zone accessible de la page. */
function showNotice(message, tone = "success") {
    const notice = document.getElementById("appNotice");
    if (notice) setGuidedBanner(notice, message, tone);
}

/* Enregistre une collection et avertit l'utilisateur si le navigateur refuse l'écriture. */
function persistCollection(key, collection) {
    try {
        saveCollection(key, collection);
        return true;
    } catch {
        showNotice("La modification est visible ici, mais n'a pas pu être sauvegardée dans ce navigateur.", "error");
        return false;
    }
}

/* Crée des données d'exemple neutres pour présenter les fonctions sans imposer d'actif. */
function createDemoData() {
    const now = formatNowFr();
    return {
        watchlist: [
            {
                asset: "Actif A",
                session: "Londres",
                status: "En attente",
                bias: "Haussier",
                zone: "Zone clé session 1",
                risk: "1R",
                rule: "Condition de validation 1",
                priority: "Haute",
                preEmotion: "Calme / Focus",
                withdrawal: "Non",
                createdAt: now
            },
            {
                asset: "Actif B",
                session: "New York",
                status: "Prêt / Setup valide",
                bias: "Baissier",
                zone: "Zone clé session 2",
                risk: "1R",
                rule: "Condition de validation 2",
                priority: "Moyenne",
                preEmotion: "Neutre / Ennui",
                withdrawal: "Non",
                createdAt: now
            },
            {
                asset: "Actif C",
                session: "Asie",
                status: "Ignoré / Invalide",
                bias: "Neutre",
                zone: "Zone neutre",
                risk: "0,5R",
                rule: "Condition non remplie",
                priority: "Basse",
                preEmotion: "Calme / Focus",
                withdrawal: "Non",
                createdAt: now
            }
        ],
        journal: [
            {
                id: "demo-trade-a",
                name: "Trade exemple 1",
                asset: "Actif A",
                status: "Gagné (TP)",
                side: "Achat",
                risk: "1R",
                emotionBefore: "Calme / Focus",
                emotionAfter: "Confiant",
                pnl: 120,
                planRespected: "Oui",
                notes: "Exécution conforme au plan",
                date: now
            },
            {
                id: "demo-trade-b",
                name: "Trade exemple 2",
                asset: "Actif B",
                status: "Perdu (SL)",
                side: "Vente",
                risk: "1R",
                emotionBefore: "Pressé / Impatient",
                emotionAfter: "Frustré",
                pnl: -100,
                planRespected: "Non",
                notes: "Entrée précipitée",
                date: now
            },
            {
                id: "demo-trade-c",
                name: "Trade exemple 3",
                asset: "Actif C",
                status: "En cours",
                side: "Achat",
                risk: "0,5R",
                emotionBefore: "Neutre / Ennui",
                emotionAfter: "Angoissé face au gain",
                pnl: 0,
                planRespected: "Oui",
                notes: "Gestion de l'angoisse sur gain latent",
                date: now
            }
        ]
    };
}

/* Prépare un brouillon compatible avec le formulaire Journal à partir d'une ligne surveillée. */
function createTradeDraft(item) {
    return {
        name: `${item.asset} - ${item.session}`,
        asset: item.asset,
        status: "En cours",
        side: item.bias === "Baissier" ? "Vente" : "Achat",
        risk: item.risk,
        pnl: 0,
        emotionBefore: item.preEmotion || "Calme / Focus",
        emotionAfter: "Calme / Focus",
        planRespected: "Oui",
        notes: `Zone : ${item.zone} | Règle : ${item.rule}`
    };
}

/* Branche l'envoi du brouillon Watchlist → Journal et affiche le Journal actif. */
function initWatchlistPage(watchlist) {
    watchlist.bindWatchlist({
        getItems: () => state.watchlist,
        setItems: (items) => { state.watchlist = items; },
        onChange: () => persistCollection(STORAGE_KEYS.watchlist, state.watchlist),
        onTransfer: (item) => {
            try {
                saveDraftTrade(createTradeDraft(item));
                window.location.assign("./journal.html");
            } catch {
                showNotice("Le setup n'a pas pu être transmis. Vérifie que le stockage du navigateur est autorisé.", "error");
            }
        }
    });

    watchlist.evaluateEmotionalGate();
    watchlist.renderWatchlist(state.watchlist);
}

/* Charge le Journal et consomme un éventuel brouillon envoyé depuis la Watchlist. */
function initJournalPage(journal) {
    const draft = readDraftTrade();
    if (draft) {
        journal.hydrateJournalForm(draft);
        try {
            clearDraftTrade();
            showNotice("Le setup a prérempli le formulaire. Vérifie les informations puis enregistre le trade.");
        } catch {
            showNotice("Le formulaire est prérempli, mais le brouillon n'a pas pu être supprimé du stockage.", "error");
        }
    }

    journal.bindJournal({
        getTrades: () => state.journal,
        setTrades: (trades) => { state.journal = trades; },
        onChange: () => persistCollection(STORAGE_KEYS.journal, state.journal)
    });
}

/* Configure les actions disponibles sur les pages de données, sans les afficher sur l'accueil. */
function bindGlobalActions(renderActiveCollection) {
    const seedButton = document.getElementById("btnSeedDemo");
    if (seedButton) {
        seedButton.addEventListener("click", () => {
            if ((state.watchlist.length || state.journal.length)
                && !window.confirm("Remplacer la Watchlist et le Journal actuels par les exemples génériques ?")) return;

            const demo = createDemoData();
            state.watchlist = demo.watchlist;
            state.journal = demo.journal;
            const watchlistSaved = persistCollection(STORAGE_KEYS.watchlist, state.watchlist);
            const journalSaved = persistCollection(STORAGE_KEYS.journal, state.journal);

            renderActiveCollection();
            if (watchlistSaved && journalSaved) showNotice("Les exemples génériques ont remplacé les données précédentes.");
        });
    }

    const exportButton = document.getElementById("btnExportJson");
    if (exportButton) {
        exportButton.addEventListener("click", () => {
            const data = JSON.stringify({ watchlist: state.watchlist, journal: state.journal }, null, 2);
            const blob = new Blob([data], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const download = document.createElement("a");

            download.href = url;
            download.download = "tradevault-donnees.json";
            download.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 0);
            showNotice("L'export JSON a été téléchargé.");
        });
    }

    const clearButton = document.getElementById("btnClearStorage");
    if (clearButton) {
        clearButton.addEventListener("click", () => {
            if (!window.confirm("Effacer la Watchlist, le Journal et tout brouillon en attente ?")) return;

            try {
                clearCollections();
                state.watchlist = [];
                state.journal = [];
                renderActiveCollection();
                showNotice("La Watchlist, le Journal et le brouillon ont été effacés.");
            } catch {
                showNotice("Les données n'ont pas toutes pu être supprimées. Vérifie les permissions du navigateur.", "error");
            }
        });
    }
}

/* Initialise les actions partagées avec le module de page déjà chargé en parallèle. */
function initDataApp(pageModule) {
    window.addEventListener("tradevault:storage-error", (event) => {
        showNotice(event.detail.message, "error");
    });

    state.watchlist = loadCollection(STORAGE_KEYS.watchlist);
    state.journal = loadCollection(STORAGE_KEYS.journal);

    if (document.getElementById("watchlistForm")) {
        initWatchlistPage(pageModule);
        bindGlobalActions(() => pageModule.renderWatchlist(state.watchlist));
    } else if (document.getElementById("journalForm")) {
        initJournalPage(pageModule);
        bindGlobalActions(() => pageModule.renderJournal(state.journal));
    }
}

/* Expose l'initialisation des pages de données au point d'entrée commun. */
export { initDataApp };
