/* Réutilise les options de formatage pour éviter de recréer Intl.NumberFormat à chaque ligne. */
const PNL_FORMATTER = new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});

/* Options partagées pour afficher les dates du journal selon les conventions françaises. */
const FRENCH_DATE_OPTIONS = Object.freeze({
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
});

/* Échappe toutes les valeurs dynamiques insérées dans les fragments HTML. */
export function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

/* Normalise les nombres de risque avec virgule ou point, avec ou sans suffixe R. */
export function normalizeRiskLabel(rawRisk) {
    const value = String(rawRisk ?? "").trim().replace(/\s+/g, "");
    if (!value) return "0.5R";

    const numericRisk = value.match(/^([+-]?\d+(?:[.,]\d+)?)R?$/i);
    if (!numericRisk) return value.toUpperCase();

    const amount = Number(numericRisk[1].replace(",", "."));
    if (!Number.isFinite(amount)) return value.toUpperCase();

    return `${Number.isInteger(amount) ? amount : amount.toString()}R`;
}

/* Formate un résultat monétaire en français avec un signe explicite pour les gains. */
export function formatPnl(value, currency = "$") {
    const amount = Number(value);
    const safeAmount = Number.isFinite(amount) ? amount : 0;
    const sign = safeAmount > 0 ? "+" : safeAmount < 0 ? "−" : "";
    const formatted = PNL_FORMATTER.format(Math.abs(safeAmount));

    return `${sign}${formatted} ${currency}`.trim();
}

/* Retourne la date locale actuelle selon les conventions françaises. */
export function formatNowFr(date = new Date()) {
    return date.toLocaleString("fr-FR", FRENCH_DATE_OPTIONS);
}

/* Détecte le séparateur CSV le plus probable sur la première ligne hors guillemets. */
function detectCsvDelimiter(csvText) {
    const candidates = [",", ";", "\t"];
    const counts = new Map(candidates.map((delimiter) => [delimiter, 0]));
    let inQuotes = false;

    for (let index = 0; index < csvText.length; index += 1) {
        const character = csvText[index];
        if (character === '"' && csvText[index + 1] === '"' && inQuotes) {
            index += 1;
        } else if (character === '"') {
            inQuotes = !inQuotes;
        } else if (!inQuotes && (character === "\n" || character === "\r")) {
            break;
        } else if (!inQuotes && counts.has(character)) {
            counts.set(character, counts.get(character) + 1);
        }
    }

    return candidates.reduce((best, candidate) =>
        counts.get(candidate) > counts.get(best) ? candidate : best
    );
}

/* Parse un CSV avec champs cités, guillemets échappés et retours à la ligne internes. */
export function parseNotionCsv(csvText, delimiter = detectCsvDelimiter(String(csvText ?? ""))) {
    const text = String(csvText ?? "").replace(/^\uFEFF/, "");
    if (!text.trim()) return [];

    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;

    for (let index = 0; index < text.length; index += 1) {
        const character = text[index];

        if (character === '"' && inQuotes && text[index + 1] === '"') {
            field += '"';
            index += 1;
        } else if (character === '"') {
            inQuotes = !inQuotes;
        } else if (!inQuotes && character === delimiter) {
            row.push(field);
            field = "";
        } else if (!inQuotes && (character === "\n" || character === "\r")) {
            if (character === "\r" && text[index + 1] === "\n") index += 1;
            row.push(field);
            rows.push(row);
            row = [];
            field = "";
        } else {
            field += character;
        }
    }

    if (inQuotes) {
        throw new SyntaxError("Le CSV contient un champ entre guillemets non terminé.");
    }

    if (field.length > 0 || row.length > 0) {
        row.push(field);
        rows.push(row);
    }

    const headers = rows.shift()?.map((header) => header.trim()) ?? [];
    return rows
        .filter((values) => values.some((value) => value.trim() !== ""))
        .map((values) => Object.fromEntries(
            headers.map((header, index) => [header, values[index] ?? ""])
        ));
}
