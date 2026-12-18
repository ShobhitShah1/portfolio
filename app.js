const ASSET_BASE = document.documentElement.dataset.base || "";
const assetUrl = (path) => `${ASSET_BASE}${path}`;

const copyButton = document.querySelector(".copy-button");
const copyStatus = document.querySelector("#copy-status");
const emailLink = document.querySelector(".email-link");
const emailCell = document.querySelector(".contact-cell-email");
let resetCopyLabel;

if (navigator.clipboard?.writeText && copyButton && emailLink) {
    copyButton.hidden = false;

    copyButton.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(emailLink.getAttribute("href").slice("mailto:".length));
            copyButton.setAttribute("data-copied", "");
            if (emailCell) emailCell.setAttribute("data-copied", "");
            if (copyStatus) copyStatus.textContent = "Email address copied.";
        } catch {
            copyButton.removeAttribute("data-copied");
            if (emailCell) emailCell.removeAttribute("data-copied");
            if (copyStatus) copyStatus.textContent = "Could not copy the email address.";
        }

        clearTimeout(resetCopyLabel);
        resetCopyLabel = setTimeout(() => {
            copyButton.removeAttribute("data-copied");
            if (emailCell) emailCell.removeAttribute("data-copied");
            if (copyStatus) copyStatus.textContent = "";
        }, 2300);
    });
}

const pointerMotion = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
const shell = document.querySelector(".shell");

if (window.PixelRocket) {
    const {
        OrbitalBannerScene,
        ViewportLaunchScene,
        FooterGlobeScene,
    } = window.PixelRocket;

    const reduceMotionQuery = matchMedia("(prefers-reduced-motion: reduce)");
    const spaceStage = document.querySelector(".space-stage");
    const leftSky = document.querySelector(".side-sky-left");
    const rightSky = document.querySelector(".side-sky-right");
    const orbitalCanvas = document.querySelector(".orbital-rocket-canvas");
    const globeCanvas = document.querySelector(".footer-globe-canvas");

    const actors = [];
    let viewportStage = null;

    const playSignalChime = () => {
        if (reduceMotionQuery.matches) return;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        try {
            const audio = new AudioCtx();
            const now = audio.currentTime;
            const tone = (freq, start, dur) => {
                const osc = audio.createOscillator();
                const gain = audio.createGain();
                osc.type = "triangle";
                osc.frequency.setValueAtTime(freq, now + start);
                gain.gain.setValueAtTime(0.0001, now + start);
                gain.gain.linearRampToValueAtTime(0.045, now + start + 0.014);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
                osc.connect(gain);
                gain.connect(audio.destination);
                osc.start(now + start);
                osc.stop(now + start + dur + 0.02);
            };
            tone(523.25, 0, 0.085);
            tone(783.99, 0.065, 0.14);
            setTimeout(() => audio.close().catch(() => {}), 360);
        } catch {
            // AudioContext may be blocked by browser policy
        }
    };

    if (spaceStage) {
        const ctx = spaceStage.getContext("2d");
        const stage = new ViewportLaunchScene(660, 420, { loop: false });
        viewportStage = stage;

        const syncStage = () => {
            const rect = spaceStage.getBoundingClientRect();
            if (rect.width < 860 || rect.height < 200) return;
            const w = Math.max(240, Math.floor(rect.width / 2));
            const h = Math.max(200, Math.floor(rect.height / 2));
            if (spaceStage.width !== w || spaceStage.height !== h) {
                spaceStage.width = w;
                spaceStage.height = h;
                stage.resize(w, h);
            }
            if (shell) {
                const sb = shell.getBoundingClientRect();
                stage.setBounds(sb.left / 2, sb.right / 2);
            }
        };

        syncStage();
        if (typeof ResizeObserver === "function") {
            new ResizeObserver(syncStage).observe(spaceStage);
        } else {
            window.addEventListener("resize", syncStage, { passive: true });
        }

        const clearMarginConstellation = () => stage.clearPointer();

        const handleMarginPointer = (event) => {
            if (!pointerMotion.matches || event.pointerType === "touch") {
                stage.clearPointer();
                return;
            }
            if (shell) {
                const sb = shell.getBoundingClientRect();
                if (event.clientX >= sb.left && event.clientX <= sb.right) {
                    stage.clearPointer();
                    return;
                }
            }
            stage.setPointer(event.clientX / 2, event.clientY / 2);
        };

        window.addEventListener("pointermove", handleMarginPointer, { passive: true });
        document.addEventListener("pointerleave", clearMarginConstellation);
        window.addEventListener("blur", clearMarginConstellation);
        if (shell) shell.addEventListener("pointerenter", clearMarginConstellation);

        if (leftSky) {
            leftSky.addEventListener("click", (event) => {
                if (reduceMotionQuery.matches) return;
                stage.spawnSatellite(event.clientX / 2, event.clientY / 2);
            });
        }

        if (rightSky) {
            rightSky.addEventListener("click", (event) => {
                if (reduceMotionQuery.matches) return;
                stage.spawnSatellite(event.clientX / 2, event.clientY / 2);
            });
        }

        actors.push({
            update: (dt, rm) => stage.update(dt, rm),
            draw: (rm) => stage.draw(ctx, rm),
        });
    }

    if (orbitalCanvas) {
        const ctx = orbitalCanvas.getContext("2d");
        const scene = new OrbitalBannerScene(orbitalCanvas.width, orbitalCanvas.height);
        const orbitalWrap = orbitalCanvas.closest(".orbital-map");
        if (orbitalWrap) {
            orbitalWrap.addEventListener("pointermove", (event) => {
                if (!pointerMotion.matches || event.pointerType === "touch") return;
                const b = orbitalWrap.getBoundingClientRect();
                scene.setPointer((event.clientX - b.left) / b.width, (event.clientY - b.top) / b.height);
            });
            orbitalWrap.addEventListener("pointerleave", () => scene.clearPointer());
            orbitalWrap.addEventListener("click", (event) => {
                if (reduceMotionQuery.matches) return;
                const b = orbitalWrap.getBoundingClientRect();
                scene.spawnSatellite((event.clientX - b.left) / b.width, (event.clientY - b.top) / b.height);
            });
        }
        actors.push({
            update: (dt, rm) => scene.update(dt, rm),
            draw: (rm) => scene.draw(ctx, rm),
        });
    }

    if (globeCanvas) {
        const ctx = globeCanvas.getContext("2d");
        const globe = new FooterGlobeScene(globeCanvas.width, globeCanvas.height);
        const globeWrap = globeCanvas.closest(".footer-globe-wrap");

        const triggerPulseAndSatellite = () => {
            globe.triggerPulse();
            playSignalChime();
            if (viewportStage && spaceStage && !reduceMotionQuery.matches) {
                const cw = spaceStage.width;
                const ch = spaceStage.height;
                const sideX = Math.random() < 0.5 ? cw * 0.14 : cw * 0.86;
                viewportStage.spawnSatellite(sideX, ch * (0.68 + Math.random() * 0.18));
            }
        };

        if (globeWrap) {
            globeWrap.addEventListener("pointermove", (event) => {
                if (!pointerMotion.matches || event.pointerType === "touch") return;
                const b = globeWrap.getBoundingClientRect();
                globe.setPointer((event.clientX - b.left) / b.width);
            });
            globeWrap.addEventListener("pointerleave", () => globe.setPointer(0.5));
            globeWrap.addEventListener("click", (event) => {
                if (reduceMotionQuery.matches) return;
                const b = globeWrap.getBoundingClientRect();
                globe.triggerPulse();
                playSignalChime();
                globe.spawnSatellite((event.clientX - b.left) / b.width, (event.clientY - b.top) / b.height);
            });
        }

        window.addEventListener("portfolio:pulse", triggerPulseAndSatellite);

        actors.push({
            update: (dt, rm) => globe.update(dt, rm),
            draw: (rm) => globe.draw(ctx, rm),
        });
    }

    if (actors.length > 0) {
        let lastTime = performance.now();
        const frame = (now) => {
            const dt = document.hidden ? 0 : Math.min(0.05, (now - lastTime) / 1000);
            lastTime = now;
            const rm = reduceMotionQuery.matches;
            for (const actor of actors) {
                actor.update(dt, rm);
                actor.draw(rm);
            }
            requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
    }
}

// Hover Store Preview (Torn-Paper Zine Cutout + Spring Cursor Follow + Real Store Screenshots)
const hoverPointer = matchMedia("(hover: hover) and (pointer: fine)");
const workSection = document.querySelector("#work");
const projectRows = document.querySelectorAll("#work .project");

if (hoverPointer.matches && workSection && projectRows.length > 0) {
    const STORE_DATA = {
        play: {
            "app.anything.mobile": {
                name: "Anything",
                shots: ["store-assets/shots/play-anything-1.webp", "store-assets/shots/play-anything-2.webp", "store-assets/shots/play-anything-3.webp"],
            },
            "com.holdmint": {
                name: "EverySpend",
                shots: ["store-assets/shots/play-everyspend-1.webp", "store-assets/shots/play-everyspend-2.webp", "store-assets/shots/play-everyspend-3.webp"],
            },
            "com.championspirit.app": {
                name: "Champion Spirit",
                shots: ["store-assets/shots/play-championspirit-1.webp", "store-assets/shots/play-championspirit-2.webp", "store-assets/shots/play-championspirit-3.webp"],
            },
            "com.vinea": {
                name: "Vinea",
                shots: ["store-assets/shots/play-vinea-1.webp", "store-assets/shots/play-vinea-2.webp", "store-assets/shots/play-vinea-3.webp"],
            },
            "com.taskwave.dailysync": {
                name: "DailySync",
                shots: ["store-assets/shots/play-dailysync-1.webp", "store-assets/shots/play-dailysync-2.webp", "store-assets/shots/play-dailysync-3.webp"],
            },
            "com.gigglam": {
                name: "Photo Gigglam",
                shots: ["store-assets/shots/play-gigglam-1.webp", "store-assets/shots/play-gigglam-2.webp", "store-assets/shots/play-gigglam-3.webp"],
            },
            "com.photomontage.app": {
                name: "Photomontage",
                shots: ["store-assets/shots/play-photomontage-1.webp", "store-assets/shots/play-photomontage-2.webp", "store-assets/shots/play-photomontage-3.webp"],
            },
            "com.architram": {
                name: "ARDChitram",
                shots: ["store-assets/shots/play-architram-2.webp", "store-assets/shots/play-architram-3.webp", "store-assets/shots/play-architram-1.webp"],
            },
            "com.noiretv.app": {
                name: "NoireTV",
                shots: ["store-assets/shots/play-noiretv-1.webp", "store-assets/shots/play-noiretv-2.webp", "store-assets/shots/play-noiretv-3.webp"],
            },
            "com.roofpair": {
                name: "RoofPair",
                shots: ["store-assets/shots/play-roofpair-1.webp", "store-assets/shots/play-roofpair-2.webp", "store-assets/shots/play-roofpair-3.webp"],
            },
            "com.fetan.giftcard": {
                name: "Fetan Gift",
                shots: ["store-assets/shots/play-fetangift-1.webp", "store-assets/shots/play-fetangift-2.webp", "store-assets/shots/play-fetangift-3.webp"],
            },
        },
        app: {
            "id1315005130": {
                name: "Champion Spirit",
                shots: ["store-assets/shots/app-championspirit-1.webp", "store-assets/shots/app-championspirit-2.webp", "store-assets/shots/app-championspirit-3.webp"],
            },
            "id6670586858": {
                name: "Vinea.pro",
                shots: ["store-assets/shots/app-vinea-1.webp", "store-assets/shots/app-vinea-2.webp", "store-assets/shots/app-vinea-3.webp"],
            },
            "id6741769273": {
                name: "RoofPair",
                shots: ["store-assets/shots/app-roofpair-1.webp", "store-assets/shots/app-roofpair-2.webp", "store-assets/shots/app-roofpair-3.webp"],
            },
            "id6447110594": {
                name: "Fetan Gift",
                shots: ["store-assets/shots/app-fetangift-1.webp", "store-assets/shots/app-fetangift-2.webp", "store-assets/shots/app-fetangift-3.webp"],
            },
        },
    };

    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const preview = document.createElement("aside");
    preview.className = "store-preview";
    preview.setAttribute("aria-hidden", "true");
    preview.innerHTML = `
        <div class="sp-cutout">
            <div class="sp-grain" aria-hidden="true"></div>
            <div class="sp-media">
                <div class="sp-shots"></div>
                <div class="sp-media-grain" aria-hidden="true"></div>
            </div>
            <div class="sp-caption">
                <span class="sp-title"></span>
                <span class="sp-store">
                    <img class="sp-store-icon" src="${assetUrl("store-assets/play-store.svg")}" alt="" width="11" height="11">
                    <span class="sp-store-name">Google Play</span>
                </span>
            </div>
        </div>
    `;
    document.body.appendChild(preview);

    const els = {
        shots: preview.querySelector(".sp-shots"),
        title: preview.querySelector(".sp-title"),
        storeIcon: preview.querySelector(".sp-store-icon"),
        storeName: preview.querySelector(".sp-store-name"),
    };

    const spring = {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        tx: 0,
        ty: 0,
        initialized: false,
        rafId: 0,
        lastTime: 0,
    };

    let hideTimer = null;
    let activeKey = "";

    const extractStoreId = (href, store) => {
        if (store === "play") {
            const m = href.match(/[?&]id=([^&]+)/);
            return m ? m[1] : "Google Play";
        }
        const m = href.match(/\/id(\d+)/);
        return m ? `id${m[1]}` : "App Store";
    };

    const applyTransform = () => {
        preview.style.transform = `translate3d(${spring.x.toFixed(1)}px, ${spring.y.toFixed(1)}px, 0)`;
    };

    const tickSpring = (now) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - spring.lastTime) / 1000));
        spring.lastTime = now;
        const ax = (-260 * (spring.x - spring.tx) - 26 * spring.vx) / 0.6;
        const ay = (-260 * (spring.y - spring.ty) - 26 * spring.vy) / 0.6;
        spring.vx += ax * dt;
        spring.vy += ay * dt;
        spring.x += spring.vx * dt;
        spring.y += spring.vy * dt;
        applyTransform();

        const settled =
            Math.abs(spring.x - spring.tx) < 0.25 &&
            Math.abs(spring.y - spring.ty) < 0.25 &&
            Math.abs(spring.vx) < 0.5 &&
            Math.abs(spring.vy) < 0.5;

        if (settled) {
            spring.x = spring.tx;
            spring.y = spring.ty;
            spring.vx = 0;
            spring.vy = 0;
            applyTransform();
            spring.rafId = 0;
        } else {
            spring.rafId = requestAnimationFrame(tickSpring);
        }
    };

    const moveTarget = (tx, ty, snap = false) => {
        spring.tx = tx;
        spring.ty = ty;
        if (snap || !spring.initialized || reducedMotion.matches) {
            cancelAnimationFrame(spring.rafId);
            spring.rafId = 0;
            spring.x = tx;
            spring.y = ty;
            spring.vx = 0;
            spring.vy = 0;
            spring.initialized = true;
            applyTransform();
            return;
        }
        if (!spring.rafId) {
            spring.lastTime = performance.now();
            spring.rafId = requestAnimationFrame(tickSpring);
        }
    };

    const getCursorTarget = (clientX, clientY, anchorEl) => {
        const cardW = 300;
        const cardH = preview.offsetHeight || 220;
        if (typeof clientX !== "number" || typeof clientY !== "number") {
            const r = anchorEl.getBoundingClientRect();
            const flipX = r.right > window.innerWidth - cardW - 48;
            return {
                x: Math.round(flipX ? r.left - cardW - 16 : r.right + 16),
                y: Math.round(Math.max(16, Math.min(r.top, window.innerHeight - cardH - 24))),
            };
        }
        const flipX = clientX > window.innerWidth - cardW - 48;
        return {
            x: Math.round(Math.max(16, clientX + (flipX ? -cardW - 24 : 24))),
            y: Math.round(Math.max(16, Math.min(clientY - 110, window.innerHeight - cardH - 24))),
        };
    };

    const showPreview = (row, anchorEl, clientX, clientY) => {
        clearTimeout(hideTimer);
        const primary = row.querySelector(".project-link");
        if (!primary) return;

        const targetLink = anchorEl && anchorEl.classList.contains("store-link") ? anchorEl : primary;
        const href = targetLink.getAttribute("href") || "";
        const store = href.includes("apps.apple.com") ? "app" : "play";
        const storeId = extractStoreId(href, store);
        const info = STORE_DATA[store]?.[storeId];

        const fallbackTitle = primary.querySelector(".project-text strong")?.textContent?.trim() || "";
        const key = `${store}:${storeId}`;
        const opening = !preview.hasAttribute("data-open");

        if (key !== activeKey) {
            activeKey = key;
            preview.setAttribute("data-store", store);
            els.storeIcon.src = assetUrl(store === "app" ? "store-assets/app-store.svg" : "store-assets/play-store.svg");
            els.storeName.textContent = store === "app" ? "App Store" : "Google Play";
            els.title.textContent = info?.name || fallbackTitle;

            const shots = info?.shots || [];
            els.shots.innerHTML = "";
            for (const src of shots) {
                const img = document.createElement("img");
                img.className = "sp-shot";
                img.alt = "";
                img.decoding = "async";
                img.addEventListener("load", () => {
                    if (img.naturalWidth > img.naturalHeight) img.setAttribute("data-landscape", "");
                });
                img.src = assetUrl(src);
                if (img.complete && img.naturalWidth > img.naturalHeight) img.setAttribute("data-landscape", "");
                els.shots.appendChild(img);
            }
        }

        const pos = getCursorTarget(clientX, clientY, targetLink);
        moveTarget(pos.x, pos.y, opening);
        preview.setAttribute("data-open", "");
    };

    const hidePreview = () => {
        clearTimeout(hideTimer);
        preview.removeAttribute("data-open");
        hideTimer = setTimeout(() => {
            activeKey = "";
            spring.initialized = false;
        }, 180);
    };

    for (const row of projectRows) {
        const primary = row.querySelector(".project-link");
        const secondary = row.querySelector(".store-link");
        for (const link of [primary, secondary].filter(Boolean)) {
            link.addEventListener("pointerenter", (e) => {
                if (hoverPointer.matches && e.pointerType !== "touch") {
                    showPreview(row, link, e.clientX, e.clientY);
                }
            });
            link.addEventListener("pointermove", (e) => {
                if (hoverPointer.matches && e.pointerType !== "touch") {
                    showPreview(row, link, e.clientX, e.clientY);
                }
            });
            link.addEventListener("focus", () => {
                if (hoverPointer.matches) showPreview(row, link);
            });
        }
        row.addEventListener("pointerleave", hidePreview);
        row.addEventListener("focusout", hidePreview);
    }

    window.addEventListener("scroll", () => {
        if (preview.hasAttribute("data-open")) hidePreview();
    }, { passive: true });

    const preloadedShots = new Map();
    const preloadPreviewImages = () => {
        if (navigator.connection?.saveData) return;
        const urls = [assetUrl("store-assets/play-store.svg"), assetUrl("store-assets/app-store.svg")];
        for (const row of projectRows) {
            for (const link of row.querySelectorAll(".project-link, .store-link")) {
                const href = link.getAttribute("href") || "";
                const store = href.includes("apps.apple.com") ? "app" : "play";
                const info = STORE_DATA[store]?.[extractStoreId(href, store)];
                if (info?.shots) urls.push(...info.shots.map(assetUrl));
            }
        }
        const queue = [...new Set(urls)];
        let cursor = 0;
        const loadNext = () => {
            if (cursor >= queue.length) return;
            const src = queue[cursor++];
            const img = new Image();
            img.decoding = "async";
            img.src = src;
            preloadedShots.set(src, img);
            const finish = () => {
                img.decode?.().catch(() => {}).finally(loadNext);
            };
            if (img.complete) finish();
            else {
                img.addEventListener("load", finish, { once: true });
                img.addEventListener("error", loadNext, { once: true });
            }
        };
        const workers = Math.min(4, queue.length);
        for (let i = 0; i < workers; i++) loadNext();
    };

    const schedulePreload = () => {
        if ("requestIdleCallback" in window) {
            requestIdleCallback(preloadPreviewImages, { timeout: 1200 });
        } else {
            setTimeout(preloadPreviewImages, 250);
        }
    };

    if (document.readyState === "complete") schedulePreload();
    else window.addEventListener("load", schedulePreload, { once: true });
}

// Live Surat Time (IST · Asia/Kolkata) + Visitor Offset Tooltip
const initSuratClock = () => {
    const headerClock = document.querySelector("#local-time");
    const footerClock = document.querySelector("#footer-local-time");
    const tzTip = document.querySelector("#tz-tip");
    if (!headerClock && !footerClock && !tzTip) return;

    const formatter = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    });

    const formatOffsetDiff = () => {
        const now = new Date();
        const visitorOffsetMin = -now.getTimezoneOffset();
        const diffMin = 330 - visitorOffsetMin; // IST is UTC+5:30 (+330m)
        if (diffMin === 0) return "UTC+5:30 · Same time as you";
        const absMin = Math.abs(diffMin);
        const h = Math.floor(absMin / 60);
        const m = absMin % 60;
        const delta = m ? `${h}h ${m}m` : `${h}h`;
        return `UTC+5:30 · ${delta} ${diffMin > 0 ? "ahead of" : "behind"} you`;
    };

    const renderTime = () => {
        const label = `${formatter.format(new Date())} IST`;
        if (headerClock) headerClock.textContent = label;
        if (footerClock) footerClock.textContent = label;
        if (tzTip) tzTip.textContent = formatOffsetDiff();
    };

    renderTime();
    setInterval(renderTime, 15000);
};

// Keyboard-Only Newsprint Light / Pixel Dark Theme Toggle
const togglePortfolioTheme = () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    if (next === "light") document.documentElement.dataset.theme = "light";
    else delete document.documentElement.dataset.theme;
    try {
        localStorage.setItem("portfolio-theme", next);
    } catch {
        // Storage may be disabled in private browsing
    }
};

// Collapsible Work Folders (matches editorial folder rhythm)
const initWorkFolders = () => {
    const buttons = document.querySelectorAll(".project-group-btn");
    for (const btn of buttons) {
        const panelId = btn.getAttribute("aria-controls");
        const panel = panelId ? document.getElementById(panelId) : null;
        if (!panel) continue;

        btn.addEventListener("click", () => {
            const expanded = btn.getAttribute("aria-expanded") === "true";
            const next = !expanded;
            btn.setAttribute("aria-expanded", String(next));
            if (next) {
                panel.removeAttribute("data-collapsed");
                panel.removeAttribute("inert");
            } else {
                panel.setAttribute("data-collapsed", "");
                panel.setAttribute("inert", "");
                document.querySelector(".store-preview")?.removeAttribute("data-open");
            }
        });
    }
};

// Command Palette (Cmd+K / Ctrl+K / /)
const initCommandPalette = () => {
    const items = [
        {
            group: "Actions",
            title: "Copy email address",
            sub: "shobhitshah094@gmail.com",
            hint: "Copy",
            run: () => copyButton?.click(),
        },
        {
            group: "Actions",
            title: "Open Resume",
            sub: "ShobhitCV.pdf",
            hint: "PDF ↗",
            run: () => window.open(assetUrl("ShobhitCV.pdf"), "_blank", "noopener"),
        },
        ...(ASSET_BASE ? [{
            group: "Actions",
            title: "Visit Universal Labs",
            sub: "Company website & studio showcase",
            hint: "Home",
            run: () => { window.location.href = ASSET_BASE; },
        }] : []),
        {
            group: "Actions",
            title: "Launch orbital satellite",
            sub: "Pulse footer globe & sky satellite",
            hint: "Run",
            run: () => window.dispatchEvent(new CustomEvent("portfolio:pulse")),
        },
        {
            group: "Actions",
            title: "Toggle theme",
            sub: "Switch Newsprint Light / Pixel Dark",
            hint: "T",
            run: togglePortfolioTheme,
        },
        {
            group: "Actions",
            title: "Open GitHub",
            sub: "@ShobhitShah1",
            hint: "Link ↗",
            run: () => window.open("https://github.com/ShobhitShah1/", "_blank", "noopener"),
        },
        {
            group: "Actions",
            title: "Open LinkedIn",
            sub: "/in/shobhit-shah",
            hint: "Link ↗",
            run: () => window.open("https://www.linkedin.com/in/shobhit-shah-9445a321b/", "_blank", "noopener"),
        },
    ];

    for (const row of document.querySelectorAll("#work .project")) {
        const primary = row.querySelector(".project-link");
        const secondary = row.querySelector(".store-link");
        const name = primary?.querySelector(".project-text strong")?.textContent?.trim();
        const desc = primary?.querySelector(".project-text span")?.textContent?.trim() || "";
        const playUrl = primary?.getAttribute("href");
        const appUrl = secondary?.getAttribute("href");
        if (!name || !playUrl) continue;

        if (appUrl) {
            items.push(
                {
                    group: "Apps",
                    title: `${name} (Google Play)`,
                    sub: desc,
                    hint: "Android ↗",
                    run: () => window.open(playUrl, "_blank", "noopener"),
                },
                {
                    group: "Apps",
                    title: `${name} (App Store)`,
                    sub: desc,
                    hint: "iOS ↗",
                    run: () => window.open(appUrl, "_blank", "noopener"),
                }
            );
        } else {
            items.push({
                group: "Apps",
                title: name,
                sub: desc,
                hint: "Google Play ↗",
                run: () => window.open(playUrl, "_blank", "noopener"),
            });
        }
    }

    const backdrop = document.createElement("div");
    backdrop.className = "cmdk-backdrop";
    backdrop.setAttribute("aria-hidden", "true");
    backdrop.innerHTML = `
        <div class="cmdk-dialog" role="dialog" aria-modal="true" aria-label="Quick command menu">
            <div class="cmdk-head">
                <input class="cmdk-input" type="text" placeholder="Search apps or actions..." autocomplete="off" spellcheck="false">
                <span class="cmdk-esc">ESC</span>
            </div>
            <ul class="cmdk-list" role="listbox"></ul>
        </div>
    `;
    document.body.appendChild(backdrop);

    const input = backdrop.querySelector(".cmdk-input");
    const list = backdrop.querySelector(".cmdk-list");
    let activeIdx = 0;
    let filtered = items.slice();
    let returnFocusEl = null;

    const render = () => {
        const q = input.value.trim().toLowerCase();
        filtered = q
            ? items.filter((it) => `${it.title} ${it.sub} ${it.group}`.toLowerCase().includes(q))
            : items.slice();

        if (activeIdx >= filtered.length) activeIdx = Math.max(0, filtered.length - 1);
        list.innerHTML = "";

        if (filtered.length === 0) {
            list.innerHTML = `<li class="cmdk-empty">No matching app or action</li>`;
            return;
        }

        let currentGroup = "";
        filtered.forEach((item, idx) => {
            if (item.group !== currentGroup) {
                currentGroup = item.group;
                const label = document.createElement("li");
                label.className = "cmdk-group-label";
                label.textContent = currentGroup;
                list.appendChild(label);
            }
            const li = document.createElement("li");
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "cmdk-item";
            btn.setAttribute("role", "option");
            if (idx === activeIdx) btn.setAttribute("data-active", "");
            btn.innerHTML = `
                <span class="cmdk-item-main">
                    <span class="cmdk-item-title"></span>
                    <span class="cmdk-item-sub"></span>
                </span>
                <span class="cmdk-item-hint"></span>
            `;
            btn.querySelector(".cmdk-item-title").textContent = item.title;
            btn.querySelector(".cmdk-item-sub").textContent = item.sub;
            btn.querySelector(".cmdk-item-hint").textContent = item.hint;
            btn.addEventListener("mouseenter", () => {
                activeIdx = idx;
                for (const el of list.querySelectorAll(".cmdk-item")) el.removeAttribute("data-active");
                btn.setAttribute("data-active", "");
            });
            btn.addEventListener("click", () => {
                close();
                item.run();
            });
            li.appendChild(btn);
            list.appendChild(li);
        });
    };

    const open = () => {
        returnFocusEl = document.activeElement;
        input.value = "";
        activeIdx = 0;
        render();
        backdrop.setAttribute("data-open", "");
        backdrop.setAttribute("aria-hidden", "false");
        requestAnimationFrame(() => input.focus());
    };

    const close = () => {
        input.blur();
        backdrop.removeAttribute("data-open");
        backdrop.setAttribute("aria-hidden", "true");
        if (returnFocusEl && returnFocusEl !== document.body && returnFocusEl instanceof HTMLElement) {
            returnFocusEl.focus();
        }
    };

    backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) close();
    });
    input.addEventListener("input", () => {
        activeIdx = 0;
        render();
    });
    input.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            if (filtered.length > 0) {
                activeIdx = (activeIdx + 1) % filtered.length;
                render();
                list.querySelector("[data-active]")?.scrollIntoView({ block: "nearest" });
            }
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            if (filtered.length > 0) {
                activeIdx = (activeIdx - 1 + filtered.length) % filtered.length;
                render();
                list.querySelector("[data-active]")?.scrollIntoView({ block: "nearest" });
            }
        } else if (e.key === "Enter" && filtered[activeIdx]) {
            e.preventDefault();
            const chosen = filtered[activeIdx];
            close();
            chosen.run();
        } else if (e.key === "Escape") {
            e.preventDefault();
            close();
        }
    });

    document.addEventListener("keydown", (e) => {
        const target = e.target;
        const editing = target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
            e.preventDefault();
            if (backdrop.hasAttribute("data-open")) close();
            else open();
        } else if (!editing && !backdrop.hasAttribute("data-open") && !e.metaKey && !e.ctrlKey && !e.altKey) {
            if (e.key === "/") {
                e.preventDefault();
                open();
            } else if (e.key.toLowerCase() === "t") {
                e.preventDefault();
                togglePortfolioTheme();
            }
        }
    });
};

// Dynamic browser tab title on leave + return
const initTabTitle = () => {
    const baseTitle = document.title;
    document.addEventListener("visibilitychange", () => {
        document.title = document.hidden ? "Transmission paused · Shobhit Shah" : baseTitle;
    });
};

// Scroll-synced active header pill (Work / Experience / Contact)
const initNavScrollSpy = () => {
    const navLinks = Array.from(document.querySelectorAll(".nav-pills .nav-pill[href^='#']"));
    const sections = navLinks
        .map((a) => ({ link: a, el: document.querySelector(a.getAttribute("href")) }))
        .filter((pair) => pair.el);
    if (sections.length === 0) return;

    const setActive = (targetEl) => {
        for (const { link, el } of sections) {
            if (el === targetEl) link.classList.add("nav-pill-accent");
            else link.classList.remove("nav-pill-accent");
        }
    };

    const syncFromScroll = () => {
        const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 40;
        if (atBottom) {
            setActive(sections[sections.length - 1].el);
            return;
        }
        const marker = window.innerHeight * 0.34;
        let current = sections[0].el;
        for (const { el } of sections) {
            if (el.getBoundingClientRect().top <= marker) current = el;
        }
        setActive(current);
    };

    for (const { link, el } of sections) {
        link.addEventListener("click", () => setActive(el));
    }

    let raf = 0;
    const schedule = () => {
        if (!raf) {
            raf = requestAnimationFrame(() => {
                raf = 0;
                syncFromScroll();
            });
        }
    };

    syncFromScroll();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
};

initSuratClock();
initWorkFolders();
initCommandPalette();
initNavScrollSpy();
initTabTitle();
