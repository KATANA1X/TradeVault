import { createBadge } from "./components.js";
import { escapeHtml, formatNowFr, normalizeRiskLabel } from "./formatters.js";

/* Affiche la watchlist et garde les valeurs saisies inoffensives dans le tableau. */
export function renderWatchlist(items) {
    const tbody = document.querySelector("#watchlistTable tbody");
    const count = document.getElementById("watchlistCount");
    count.textContent = `${items.length} actif${items.length === 1 ? "" : "s"}`;
    if (items.length === 0) {
        tbody.innerHTML = '<tr><td class="empty-state" colspan="8">Ta watchlist est vide. Ajoute un actif à surveiller avec le formulaire ci-dessus.</td></tr>';
        return;
    }

    tbody.innerHTML = items.map((item, index) => {
        const biasVariant = item.bias === "Haussier" ? "positive" : item.bias === "Baissier" ? "negative" : "neutral";
        const statusVariant = item.status === "Prêt / Setup valide"
            ? "positive"
            : item.status === "Ignoré / Invalide" ? "negative" : "neutral";

        return `
            <tr>
                <td><strong>${escapeHtml(item.asset)}</strong></td>
                <td>${escapeHtml(item.session)}</td>
                <td>${createBadge(item.bias, biasVariant)}</td>
                <td>
                    <div>${escapeHtml(item.zone)} · ${escapeHtml(normalizeRiskLabel(item.risk))}</div>
                    <small>${escapeHtml(item.rule)}</small>
                </td>
                <td>${createBadge(item.priority, item.priority === "Haute" ? "warning" : "neutral")}</td>
                <td>${createBadge(item.status, statusVariant)}</td>
                <td>${escapeHtml(item.preEmotion || "Non renseigné")}</td>
                <td>
                    <div class="table-actions">
                        <button type="button" class="btn-mini" data-transfer="${index}">Envoyer au Journal</button>
                        <button type="button" class="btn-mini" data-delete-watchlist="${index}" aria-label="Supprimer ${escapeHtml(item.asset)}">Supprimer</button>
                    </div>
                </td>
            </tr>
        `;
    }).join("");
}

/* Évalue l'état émotionnel et affiche un conseil sans décider à la place du trader. */
export function evaluateEmotionalGate() {
    const emotion = document.getElementById("preEmotion").value;
    const withdrawal = document.getElementById("recentWithdrawal").value;
    const riskInput = document.getElementById("wlRisk");
    const verdict = document.getElementById("gateVerdict");

    if (emotion === "Frustré" || emotion === "Pressé / Impatient") {
        verdict.className = "gate-banner gate-block";
        verdict.textContent = "Frustration ou impatience détectée. Fais une pause et relis ton plan avant de décider.";
        return;
    }

    if (withdrawal === "Oui - avec culpabilité" || emotion === "Culpabilité après retrait") {
        verdict.className = "gate-banner gate-warn";
        verdict.textContent = "Culpabilité après retrait détectée. Considère le retrait comme une gestion du capital et limite l'exposition à 0,5R.";
        riskInput.value = "0,5R";
        return;
    }

    if (emotion === "Angoissé face au gain") {
        verdict.className = "gate-banner gate-warn";
        verdict.textContent = "Angoisse face aux gains. Définis tes règles de gestion du trade avant de prendre une décision.";
        return;
    }

    verdict.className = "gate-banner gate-ok";
    verdict.textContent = "État enregistré. Attends que ta règle d'entrée soit validée avant de décider.";
}

/* Relie la saisie, le filtre pré-entrée, le transfert au journal et la suppression. */
export function bindWatchlist({ getItems, setItems, onChange, onTransfer }) {
    const form = document.getElementById("watchlistForm");
    const tbody = document.querySelector("#watchlistTable tbody");

    ["preEmotion", "recentWithdrawal"].forEach((id) => {
        document.getElementById(id).addEventListener("change", evaluateEmotionalGate);
    });

    form.addEventListener("submit", (event) => {
        event.preventDefault();

        const asset = document.getElementById("wlAsset").value.trim();
        const zone = document.getElementById("wlZone").value.trim();
        const rule = document.getElementById("wlRule").value.trim();
        [
            ["wlAsset", asset],
            ["wlZone", zone],
            ["wlRule", rule]
        ].forEach(([id, value]) => {
            document.getElementById(id).setCustomValidity(value ? "" : "Ce champ ne peut pas être vide.");
        });
        if (!form.reportValidity()) return;

        const entry = {
            asset,
            session: document.getElementById("wlSession").value,
            status: document.getElementById("wlStatus").value,
            bias: document.getElementById("wlBias").value,
            zone,
            risk: normalizeRiskLabel(document.getElementById("wlRisk").value),
            rule,
            priority: document.getElementById("wlPriority").value,
            preEmotion: document.getElementById("preEmotion").value,
            withdrawal: document.getElementById("recentWithdrawal").value,
            createdAt: formatNowFr()
        };
        const updatedItems = [entry, ...getItems()];

        setItems(updatedItems);
        renderWatchlist(updatedItems);
        onChange();
        form.reset();
        evaluateEmotionalGate();
    });

    tbody.addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (!button) return;

        const items = getItems();
        if (button.hasAttribute("data-transfer")) {
            const item = items[Number(button.dataset.transfer)];
            if (item) onTransfer(item);
            return;
        }

        if (button.hasAttribute("data-delete-watchlist")) {
            const index = Number(button.dataset.deleteWatchlist);
            if (!Number.isInteger(index) || index < 0 || index >= items.length) return;

            const updatedItems = items.filter((_, itemIndex) => itemIndex !== index);
            setItems(updatedItems);
            renderWatchlist(updatedItems);
            onChange();
        }
    });
}
