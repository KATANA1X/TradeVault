/* Paramètres de simulation : règle ici la cadence, l'amplitude et la densité visuelle. */
const ANIMATION_CONFIG = Object.freeze({
    tickIntervalMs: 180,
    candleIntervalMs: 820,
    priceAmplitude: 0.026,
    maxFramesPerSecond: 30,
    tickCount: 34,
    volumeBarCount: 34,
    momentumBarCount: 22,
    maxDevicePixelRatio: 2,
    liquidityLevels: [
        { label: "Niveau haut", price: 0.76, intensity: 0.8 },
        { label: "Niveau actif", price: 0.53, intensity: 1 },
        { label: "Niveau bas", price: 0.29, intensity: 0.68 }
    ]
});

/* Limite une valeur numérique aux bornes de la scène de marché. */
function clamp(value, minimum, maximum) {
    return Math.min(maximum, Math.max(minimum, value));
}

/* Crée des barres décoratives réutilisables pour les widgets de volume et de momentum. */
function createBars(container, count, className) {
    if (!container) return [];

    const fragment = document.createDocumentFragment();
    const bars = [];
    for (let index = 0; index < count; index += 1) {
        const bar = document.createElement("span");
        bar.className = className;
        bar.style.setProperty("--bar-height", `${22 + Math.random() * 72}%`);
        bar.style.setProperty("--bar-delay", `${(index % 8) * -0.13}s`);
        fragment.appendChild(bar);
        bars.push(bar);
    }
    container.replaceChildren(fragment);
    return bars;
}

/* Prépare une bande de ticks neutres dont l'impulsion active avance avec chaque mise à jour. */
function createTickStream(container) {
    if (!container) return [];

    const fragment = document.createDocumentFragment();
    const ticks = [];
    for (let index = 0; index < ANIMATION_CONFIG.tickCount; index += 1) {
        const tick = document.createElement("span");
        tick.className = `tick-stream__bar ${index % 2 ? "is-down" : "is-up"}`;
        tick.style.setProperty("--tick-height", `${18 + Math.random() * 75}%`);
        fragment.appendChild(tick);
        ticks.push(tick);
    }
    container.replaceChildren(fragment);
    return ticks;
}

/* Génère des jauges de profondeur à partir des niveaux synthétiques configurés plus haut. */
function createLiquidityLevels(container) {
    if (!container) return [];

    const fragment = document.createDocumentFragment();
    const levelRows = ANIMATION_CONFIG.liquidityLevels.map((level) => {
        const row = document.createElement("div");
        row.className = "liquidity-level";
        const label = document.createElement("span");
        label.className = "liquidity-level__label";
        label.textContent = level.label;
        const track = document.createElement("span");
        track.className = "liquidity-level__track";
        const fill = document.createElement("span");
        fill.className = "liquidity-level__fill";
        track.appendChild(fill);
        row.append(label, track);
        fragment.appendChild(row);
        return { row, fill, level };
    });
    container.replaceChildren(fragment);
    return levelRows;
}

/* Produit une bougie initiale fictive autour d'une valeur comprise entre zéro et un. */
function createCandle(open, close) {
    const wick = 0.018 + Math.random() * 0.035;
    return {
        open,
        close,
        high: Math.min(0.96, Math.max(open, close) + wick),
        low: Math.max(0.04, Math.min(open, close) - wick)
    };
}

/* Met à jour l'intensité des bandes et des jauges selon la proximité du prix simulé. */
function updateLiquidity(levelRows, price, timestamp) {
    levelRows.forEach(({ row, fill, level }, index) => {
        const proximity = 1 - clamp(Math.abs(price - level.price) / 0.34, 0, 1);
        const pulse = 0.88 + Math.sin(timestamp / 260 + index) * 0.12;
        const intensity = level.intensity * (0.28 + proximity * 0.72) * pulse;
        fill.style.setProperty("--level-width", `${32 + intensity * 66}%`);
        fill.style.setProperty("--level-opacity", `${0.34 + intensity * 0.64}`);
        row.classList.toggle("is-near", proximity > 0.58);
    });
}

/* Initialise le canvas, les widgets animés et la boucle de rendu adaptée à la visibilité. */
export function initHomeAnimations() {
    const canvas = document.getElementById("marketCanvas");
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const volumeBars = createBars(document.getElementById("volumeBars"), ANIMATION_CONFIG.volumeBarCount, "volume-bar");
    const momentumBars = createBars(document.getElementById("momentumBars"), ANIMATION_CONFIG.momentumBarCount, "momentum-bar");
    const ticks = createTickStream(document.getElementById("tickStream"));
    const levelRows = createLiquidityLevels(document.getElementById("liquidityLevels"));
    const tickReadout = document.getElementById("tickReadout");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const palette = getComputedStyle(document.documentElement);
    const colors = {
        grid: palette.getPropertyValue("--chart-grid").trim(),
        up: palette.getPropertyValue("--chart-up").trim(),
        down: palette.getPropertyValue("--chart-down").trim(),
        line: palette.getPropertyValue("--chart-line").trim(),
        liquidity: palette.getPropertyValue("--chart-liquidity").trim()
    };

    const state = {
        width: 0,
        height: 0,
        pixelRatio: 1,
        candles: [],
        price: 0.52,
        tickCursor: -1,
        tickAccumulator: 0,
        candleAccumulator: 0,
        lastFrameTime: 0,
        lastDrawTime: 0,
        animationFrame: 0,
        isVisible: true,
        visibleCandleCount: 0
    };

    /* Remplit l'historique initial avec des chandeliers synthétiques variés. */
    function seedCandles(count) {
        state.candles = [];
        let previous = 0.52;
        for (let index = 0; index < count; index += 1) {
            const close = clamp(
                0.5 + Math.sin(index * 0.24) * 0.14 + Math.cos(index * 0.11) * 0.045 + (Math.random() - 0.5) * 0.035,
                0.12,
                0.88
            );
            state.candles.push(createCandle(previous, close));
            previous = close;
        }
        state.price = previous;
    }

    /* Dessine la grille et les bandes de profondeur, plus marquées près du prix courant. */
    function drawGridAndLiquidity(timestamp) {
        context.strokeStyle = colors.grid;
        context.lineWidth = 1;
        context.beginPath();
        for (let row = 1; row < 6; row += 1) {
            const y = (state.height * row) / 6;
            context.moveTo(0, y);
            context.lineTo(state.width, y);
        }
        for (let column = 1; column < 8; column += 1) {
            const x = (state.width * column) / 8;
            context.moveTo(x, 0);
            context.lineTo(x, state.height);
        }
        context.stroke();

        for (let index = 0; index < ANIMATION_CONFIG.liquidityLevels.length; index += 1) {
            const level = ANIMATION_CONFIG.liquidityLevels[index];
            const y = (1 - level.price) * state.height;
            const proximity = 1 - clamp(Math.abs(state.price - level.price) / 0.34, 0, 1);
            const pulse = 0.85 + Math.sin(timestamp / 300 + index) * 0.1;
            context.globalAlpha = (0.06 + proximity * 0.13) * level.intensity * pulse;
            context.fillStyle = colors.liquidity;
            context.fillRect(12, y - 8, Math.max(0, state.width - 24), 16);
            context.globalAlpha = 0.45 + proximity * 0.35;
            context.setLineDash([5, 7]);
            context.beginPath();
            context.moveTo(12, y);
            context.lineTo(state.width - 12, y);
            context.strokeStyle = colors.liquidity;
            context.stroke();
            context.setLineDash([]);
        }
        context.globalAlpha = 1;
    }

    /* Trace les bougies et relie leurs clôtures par une courbe de tendance lissée. */
    function drawCandlesAndTrend() {
        const candleCount = state.candles.length;
        if (!candleCount) return;

        const horizontalPadding = Math.min(26, state.width * 0.045);
        const plotWidth = Math.max(1, state.width - horizontalPadding * 2);
        const gap = plotWidth / candleCount;
        const candleWidth = Math.max(2, Math.min(9, gap * 0.58));
        for (let index = 0; index < candleCount; index += 1) {
            const candle = state.candles[index];
            const x = horizontalPadding + gap * (index + 0.5);
            const openY = (1 - candle.open) * state.height;
            const closeY = (1 - candle.close) * state.height;
            const highY = (1 - candle.high) * state.height;
            const lowY = (1 - candle.low) * state.height;
            const color = candle.close >= candle.open ? colors.up : colors.down;

            context.strokeStyle = color;
            context.fillStyle = color;
            context.globalAlpha = 0.96;
            context.beginPath();
            context.moveTo(x, highY);
            context.lineTo(x, lowY);
            context.stroke();
            context.fillRect(
                x - candleWidth / 2,
                Math.min(openY, closeY),
                candleWidth,
                Math.max(2, Math.abs(closeY - openY))
            );
            candle.x = x;
            candle.closeY = closeY;
        }

        context.globalAlpha = 1;
        context.beginPath();
        context.moveTo(state.candles[0].x, state.candles[0].closeY);
        for (let index = 1; index < candleCount; index += 1) {
            const previous = state.candles[index - 1];
            const current = state.candles[index];
            const midpointX = (previous.x + current.x) / 2;
            const midpointY = (previous.closeY + current.closeY) / 2;
            context.quadraticCurveTo(previous.x, previous.closeY, midpointX, midpointY);
        }
        const lastCandle = state.candles[candleCount - 1];
        context.lineTo(lastCandle.x, lastCandle.closeY);
        context.strokeStyle = colors.line;
        context.lineWidth = 2.4;
        context.stroke();
    }

    /* Affiche le niveau courant avec une ligne pointillée et un marqueur qui pulse. */
    function drawActivePrice(timestamp) {
        const y = (1 - state.price) * state.height;
        const pulse = 4 + (Math.sin(timestamp / 170) + 1) * 2;
        context.globalAlpha = 0.78;
        context.setLineDash([7, 6]);
        context.strokeStyle = colors.line;
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(0, y);
        context.lineTo(state.width, y);
        context.stroke();
        context.setLineDash([]);
        context.globalAlpha = 0.25;
        context.beginPath();
        context.arc(state.width - 12, y, pulse + 4, 0, Math.PI * 2);
        context.fillStyle = colors.line;
        context.fill();
        context.globalAlpha = 1;
        context.beginPath();
        context.arc(state.width - 12, y, pulse / 2, 0, Math.PI * 2);
        context.fillStyle = colors.line;
        context.fill();
    }

    /* Compose une frame complète du graphique en haute résolution. */
    function drawFrame(timestamp) {
        context.setTransform(state.pixelRatio, 0, 0, state.pixelRatio, 0, 0);
        context.clearRect(0, 0, state.width, state.height);
        drawGridAndLiquidity(timestamp);
        drawCandlesAndTrend();
        drawActivePrice(timestamp);
    }

    /* Ajuste le tampon du canvas à sa taille CSS et au facteur de densité de l'écran. */
    function resizeCanvas() {
        const bounds = canvas.getBoundingClientRect();
        state.width = Math.max(1, bounds.width);
        state.height = Math.max(1, bounds.height);
        state.pixelRatio = Math.min(window.devicePixelRatio || 1, ANIMATION_CONFIG.maxDevicePixelRatio);
        canvas.width = Math.round(state.width * state.pixelRatio);
        canvas.height = Math.round(state.height * state.pixelRatio);
        state.visibleCandleCount = Math.max(18, Math.floor(state.width / 12));

        if (!state.candles.length) {
            seedCandles(state.visibleCandleCount);
        } else if (state.candles.length > state.visibleCandleCount) {
            state.candles = state.candles.slice(-state.visibleCandleCount);
        }
        drawFrame(performance.now());
    }

    /* Fait avancer un tick, actualise la bougie courante et nourrit les jauges visuelles. */
    function advanceMarket(timestamp) {
        const impulse = (Math.random() - 0.5) * ANIMATION_CONFIG.priceAmplitude;
        state.price = clamp(state.price + impulse, 0.12, 0.88);

        const candle = state.candles[state.candles.length - 1];
        candle.close = state.price;
        candle.high = Math.max(candle.high, state.price);
        candle.low = Math.min(candle.low, state.price);
        const previousTick = ticks[state.tickCursor];
        if (previousTick) previousTick.classList.remove("is-active");
        state.tickCursor = ticks.length ? (state.tickCursor + 1) % ticks.length : 0;
        const activeTick = ticks[state.tickCursor];
        if (activeTick) {
            activeTick.classList.toggle("is-up", impulse >= 0);
            activeTick.classList.toggle("is-down", impulse < 0);
            activeTick.classList.add("is-active");
            activeTick.style.setProperty("--tick-height", `${35 + Math.random() * 65}%`);
        }

        if (tickReadout) {
            const sign = impulse >= 0 ? "+" : "−";
            const value = (Math.abs(impulse) * 100).toFixed(2).replace(".", ",");
            tickReadout.textContent = `Variation simulée ${sign} ${value}`;
        }

        const volumeBar = volumeBars[state.tickCursor % Math.max(1, volumeBars.length)];
        if (volumeBar) volumeBar.style.setProperty("--bar-height", `${25 + Math.random() * 72}%`);
        const momentumBar = momentumBars[state.tickCursor % Math.max(1, momentumBars.length)];
        if (momentumBar) momentumBar.style.setProperty("--bar-height", `${22 + Math.random() * 76}%`);
        updateLiquidity(levelRows, state.price, timestamp);

        state.candleAccumulator += ANIMATION_CONFIG.tickIntervalMs;
        if (state.candleAccumulator >= ANIMATION_CONFIG.candleIntervalMs) {
            state.candleAccumulator %= ANIMATION_CONFIG.candleIntervalMs;
            state.candles.push(createCandle(state.price, state.price));
            if (state.candles.length > state.visibleCandleCount) state.candles.shift();
        }
    }

    /* Cadence les ticks et dessine le graphique à chaque frame tant qu'il est visible. */
    function animate(timestamp) {
        state.animationFrame = 0;
        if (!state.isVisible || document.hidden) return;

        const elapsed = state.lastFrameTime ? Math.min(timestamp - state.lastFrameTime, 120) : 16;
        state.lastFrameTime = timestamp;
        state.tickAccumulator += elapsed;
        while (state.tickAccumulator >= ANIMATION_CONFIG.tickIntervalMs) {
            state.tickAccumulator -= ANIMATION_CONFIG.tickIntervalMs;
            advanceMarket(timestamp);
        }
        if (timestamp - state.lastDrawTime >= 1000 / ANIMATION_CONFIG.maxFramesPerSecond) {
            drawFrame(timestamp);
            state.lastDrawTime = timestamp;
        }
        state.animationFrame = window.requestAnimationFrame(animate);
    }

    /* Démarre ou suspend les animations selon la visibilité et la préférence de mouvement. */
    function updateAnimation() {
        if (state.animationFrame) window.cancelAnimationFrame(state.animationFrame);
        state.animationFrame = 0;
        state.lastFrameTime = 0;
        state.lastDrawTime = 0;

        if (reducedMotion.matches || !state.isVisible || document.hidden) {
            drawFrame(performance.now());
            updateLiquidity(levelRows, state.price, 0);
            return;
        }
        state.animationFrame = window.requestAnimationFrame(animate);
    }

    /* Branche le redimensionnement, l'état de l'onglet et l'observation de la zone animée. */
    resizeCanvas();
    updateLiquidity(levelRows, state.price, 0);
    window.addEventListener("resize", resizeCanvas, { passive: true });
    document.addEventListener("visibilitychange", updateAnimation);
    reducedMotion.addEventListener?.("change", updateAnimation);

    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(([entry]) => {
            state.isVisible = entry.isIntersecting;
            updateAnimation();
        });
        observer.observe(canvas);
    } else {
        updateAnimation();
    }
}
