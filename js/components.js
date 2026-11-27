import { escapeHtml } from "./formatters.js";

/* Réutilise les variantes autorisées sans recréer de Set à chaque badge. */
const BADGE_VARIANTS = new Set(["neutral", "positive", "warning", "negative", "accent"]);
const BANNER_TONES = new Set(["ok", "warn", "block", "error", "success"]);
const KPI_VALUE_CLASSES = Object.freeze({ positive: "pos", negative: "neg" });

/* Construit un badge accessible avec un libellé échappé et une variante CSS explicite. */
export function createBadge(label, variant = "neutral") {
    const safeVariant = BADGE_VARIANTS.has(variant) ? variant : "neutral";
    return `<span class="badge badge--${safeVariant}">${escapeHtml(label)}</span>`;
}

/* Produit une carte KPI cohérente sans dépendre d'un composant ou framework externe. */
export function renderKpiCard(label, value, variant = "neutral") {
    const valueClass = KPI_VALUE_CLASSES[variant] ?? "";

    return `
        <div class="kpi-card">
            <span>${escapeHtml(label)}</span>
            <strong class="${valueClass}">${escapeHtml(value)}</strong>
        </div>
    `;
}

/* Met à jour une bannière guidée réutilisable en annonçant son état aux lecteurs d'écran. */
export function setGuidedBanner(element, message, tone = "ok") {
    const safeTone = BANNER_TONES.has(tone) ? tone : "ok";
    element.className = safeTone === "error" || safeTone === "success"
        ? `app-notice is-${safeTone}`
        : `gate-banner gate-${safeTone}`;
    element.textContent = message;
    element.hidden = false;
}
