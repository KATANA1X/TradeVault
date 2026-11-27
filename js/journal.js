import { createBadge, renderKpiCard } from "./components.js";
import { escapeHtml, formatNowFr, formatPnl, normalizeRiskLabel } from "./formatters.js";

/* Calcule les KPIs à partir des trades qui correspondent aux filtres actifs. */
export function calculateJournalMetrics(trades) {
    let totalPnl = 0;
    let respectedCount = 0;
    for (const trade of trades) {
        const pnl = Number(trade.pnl);
        if (Number.isFinite(pnl)) totalPnl += pnl;
        if (trade.planRespected === "Oui") respectedCount += 1;
    }

    return {
        totalPnl,
        tradeCount: trades.length,
        planRate: trades.length ? Math.round((respectedCount / trades.length) * 100) : 0
    };
}

/* Classe les émotions pour que les badges restent lisibles à tous les états. */
function emotionBadgeVariant(emotion) {
    if (emotion === "Frustré" || emotion === "Pressé / Impatient") return "negative";
    if (emotion === "Angoissé face au gain" || emotion === "Culpabilité après retrait") return "warning";
    return "neutral";
}

/* Lit les trois critères directement depuis la barre de filtres du Journal. */
function readJournalFilters() {
    return {
        asset: document.getElementById("journalAssetFilter").value.trim().toLocaleLowerCase("fr"),
        emotion: document.getElementById("journalEmotionFilter").value,
        plan: document.getElementById("journalPlanFilter").value
    };
}

/* Filtre la collection sans la modifier et conserve l'index d'origine pour la suppression. */
function filterTrades(trades, filters) {
    const visibleTrades = [];
    for (let index = 0; index < trades.length; index += 1) {
        const trade = trades[index];
        const assetMatches = !filters.asset
            || String(trade.asset ?? "").toLocaleLowerCase("fr").includes(filters.asset);
        const emotionMatches = !filters.emotion
            || trade.emotionBefore === filters.emotion
            || trade.emotionAfter === filters.emotion;
        const planMatches = !filters.plan || trade.planRespected === filters.plan;

        if (assetMatches && emotionMatches && planMatches) {
            visibleTrades.push({ trade, index });
        }
    }
    return visibleTrades;
}

/* Affiche l'historique filtré et recalcule les KPIs avec les mêmes résultats. */
export function renderJournal(trades, filters = readJournalFilters()) {
    const tbody = document.querySelector("#journalTable tbody");
    const kpiStrip = document.getElementById("kpiStrip");
    const visibleTrades = filterTrades(trades, filters);
    const filteredRecords = visibleTrades.map(({ trade }) => trade);
    const metrics = calculateJournalMetrics(filteredRecords);
    const pnlVariant = metrics.totalPnl > 0 ? "positive" : metrics.totalPnl < 0 ? "negative" : "neutral";

    kpiStrip.innerHTML = [
        renderKpiCard("PNL total ($)", formatPnl(metrics.totalPnl), pnlVariant),
        renderKpiCard("Trades affichés", String(metrics.tradeCount)),
        renderKpiCard("Respect du plan", `${metrics.planRate}%`)
    ].join("");

    const resultCount = document.getElementById("journalResultsCount");
    resultCount.textContent = `${visibleTrades.length} sur ${trades.length} trade${trades.length === 1 ? "" : "s"} affiché${visibleTrades.length === 1 ? "" : "s"}`;

    if (visibleTrades.length === 0) {
        const message = trades.length
            ? "Aucun trade ne correspond à ces filtres."
            : "Le journal est vide. Enregistre un trade avec le formulaire ci-dessus.";
        tbody.innerHTML = `<tr><td class="empty-state" colspan="9">${message}</td></tr>`;
        return;
    }

    tbody.innerHTML = visibleTrades.map(({ trade, index }) => {
        const pnl = Number(trade.pnl);
        const pnlClass = pnl > 0 ? "pos" : pnl < 0 ? "neg" : "";

        return `
            <tr>
                <td>
                    <strong>${escapeHtml(trade.name)}</strong>
                    <div><small>${escapeHtml(trade.date)}</small></div>
                </td>
                <td>${escapeHtml(trade.asset)}</td>
                <td>${escapeHtml(trade.side)} · ${escapeHtml(normalizeRiskLabel(trade.risk))}</td>
                <td>${createBadge(trade.status, trade.status === "Gagné (TP)" ? "positive" : trade.status === "Perdu (SL)" ? "negative" : "neutral")}</td>
                <td class="${pnlClass}">${formatPnl(pnl)}</td>
                <td>
                    <div>Avant : ${createBadge(trade.emotionBefore, emotionBadgeVariant(trade.emotionBefore))}</div>
                    <div>Après : ${createBadge(trade.emotionAfter, emotionBadgeVariant(trade.emotionAfter))}</div>
                </td>
                <td>${createBadge(trade.planRespected, trade.planRespected === "Oui" ? "positive" : "negative")}</td>
                <td>${escapeHtml(trade.notes || "—")}</td>
                <td><button type="button" class="btn-mini" data-delete-trade="${index}" aria-label="Supprimer ${escapeHtml(trade.name)}">Supprimer</button></td>
            </tr>
        `;
    }).join("");
}

/* Préremplit les champs connus avec un brouillon reçu de la Watchlist. */
export function hydrateJournalForm(draft) {
    const fields = {
        trName: draft.name,
        trAsset: draft.asset,
        trStatus: draft.status,
        trSide: draft.side,
        trRisk: draft.risk,
        trPnl: draft.pnl,
        trEmotionBefore: draft.emotionBefore,
        trEmotionAfter: draft.emotionAfter,
        trPlanRespected: draft.planRespected,
        trNotes: draft.notes
    };

    Object.entries(fields).forEach(([id, value]) => {
        const field = document.getElementById(id);
        if (!field || value === undefined || value === null) return;
        if (field instanceof HTMLSelectElement && !Array.from(field.options).some((option) => option.value === String(value))) return;
        field.value = String(value);
    });

    document.getElementById("trName").focus();
}

/* Branche l'ajout, les filtres réactifs, leur remise à zéro et la suppression. */
export function bindJournal({ getTrades, setTrades, onChange }) {
    const form = document.getElementById("journalForm");
    const tbody = document.querySelector("#journalTable tbody");
    const filterFields = [
        document.getElementById("journalAssetFilter"),
        document.getElementById("journalEmotionFilter"),
        document.getElementById("journalPlanFilter")
    ];

    const refresh = () => renderJournal(getTrades(), readJournalFilters());
    filterFields[0].addEventListener("input", refresh);
    filterFields.slice(1).forEach((field) => field.addEventListener("change", refresh));

    document.getElementById("btnResetJournalFilters").addEventListener("click", () => {
        filterFields.forEach((field) => { field.value = ""; });
        refresh();
    });

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        const name = document.getElementById("trName").value.trim();
        const asset = document.getElementById("trAsset").value.trim();
        document.getElementById("trName").setCustomValidity(name ? "" : "Saisis un nom de trade.");
        document.getElementById("trAsset").setCustomValidity(asset ? "" : "Saisis un actif.");
        if (!form.reportValidity()) return;

        const trade = {
            id: typeof crypto !== "undefined" && crypto.randomUUID
                ? crypto.randomUUID()
                : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
            name,
            asset,
            status: document.getElementById("trStatus").value,
            side: document.getElementById("trSide").value,
            risk: normalizeRiskLabel(document.getElementById("trRisk").value),
            emotionBefore: document.getElementById("trEmotionBefore").value,
            emotionAfter: document.getElementById("trEmotionAfter").value,
            pnl: Number(document.getElementById("trPnl").value || 0),
            planRespected: document.getElementById("trPlanRespected").value,
            notes: document.getElementById("trNotes").value.trim(),
            date: formatNowFr()
        };
        const updatedTrades = [trade, ...getTrades()];

        setTrades(updatedTrades);
        onChange();
        form.reset();
        refresh();
    });

    tbody.addEventListener("click", (event) => {
        const button = event.target.closest("[data-delete-trade]");
        if (!button) return;

        const index = Number(button.dataset.deleteTrade);
        const trades = getTrades();
        if (!Number.isInteger(index) || index < 0 || index >= trades.length) return;

        const updatedTrades = trades.filter((_, tradeIndex) => tradeIndex !== index);
        setTrades(updatedTrades);
        onChange();
        refresh();
    });

    refresh();
}
