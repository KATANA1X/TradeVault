/* Clés partagées entre les trois pages afin de garder un état de navigation cohérent. */
export const STORAGE_KEYS = Object.freeze({
    watchlist: "tradevault_watchlist_v1",
    journal: "tradevault_journal_nov2026_v1",
    draftTrade: "tradevault_draft_trade_v1"
});

/* Rend les erreurs de stockage visibles dans la console et sur la page active. */
function reportStorageError(error, operation, key) {
    const detail = new Error(`Impossible de ${operation} les données TradeVault (${key}).`, {
        cause: error
    });
    console.error(detail);

    if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
        window.dispatchEvent(new CustomEvent("tradevault:storage-error", { detail }));
    }
}

/* Lit une valeur JSON en distinguant une clé absente d'une donnée mal formée. */
function readJson(key) {
    try {
        const raw = window.localStorage.getItem(key);
        return raw === null ? null : JSON.parse(raw);
    } catch (error) {
        reportStorageError(error, "lire", key);
        return null;
    }
}

/* Enregistre une valeur JSON et propage toute erreur après l'avoir signalée. */
function writeJson(key, value) {
    try {
        window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
        reportStorageError(error, "enregistrer", key);
        throw error;
    }
}

/* Charge une collection de watchlist ou de journal avec un état vide sûr. */
export function loadCollection(key) {
    const value = readJson(key);
    if (value === null) return [];

    if (!Array.isArray(value)) {
        reportStorageError(new TypeError("Le contenu enregistré n'est pas une collection."), "lire", key);
        return [];
    }

    return value;
}

/* Sauvegarde une collection TradeVault sous sa clé dédiée. */
export function saveCollection(key, collection) {
    if (!Array.isArray(collection)) {
        throw new TypeError("Une collection TradeVault doit être un tableau.");
    }

    writeJson(key, collection);
}

/* Enregistre un brouillon à transférer depuis la Watchlist vers le Journal. */
export function saveDraftTrade(draft) {
    writeJson(STORAGE_KEYS.draftTrade, draft);
}

/* Récupère un brouillon de transfert ou signale les données illisibles. */
export function readDraftTrade() {
    const value = readJson(STORAGE_KEYS.draftTrade);
    if (value === null) return null;

    if (typeof value !== "object" || Array.isArray(value)) {
        reportStorageError(new TypeError("Le brouillon enregistré n'est pas un objet."), "lire", STORAGE_KEYS.draftTrade);
        return null;
    }

    return value;
}

/* Efface le brouillon après son utilisation pour éviter de répéter le préremplissage. */
export function clearDraftTrade() {
    try {
        window.localStorage.removeItem(STORAGE_KEYS.draftTrade);
    } catch (error) {
        reportStorageError(error, "supprimer", STORAGE_KEYS.draftTrade);
        throw error;
    }
}

/* Nettoie uniquement les clés TradeVault, y compris un transfert en attente. */
export function clearCollections() {
    Object.values(STORAGE_KEYS).forEach((key) => {
        try {
            window.localStorage.removeItem(key);
        } catch (error) {
            reportStorageError(error, "supprimer", key);
            throw error;
        }
    });
}
