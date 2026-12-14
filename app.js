const copyButton = document.querySelector(".copy-button");
const copyStatus = document.querySelector("#copy-status");
const emailLink = document.querySelector(".email-link");
let resetCopyLabel;

if (navigator.clipboard?.writeText && copyButton && emailLink) {
    copyButton.hidden = false;

    copyButton.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(emailLink.getAttribute("href").slice("mailto:".length));
            copyButton.setAttribute("data-copied", "");
            if (copyStatus) copyStatus.textContent = "Email address copied.";
        } catch {
            copyButton.removeAttribute("data-copied");
            if (copyStatus) copyStatus.textContent = "Could not copy the email address.";
        }

        clearTimeout(resetCopyLabel);
        resetCopyLabel = setTimeout(() => {
            copyButton.removeAttribute("data-copied");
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
    const signalBtn = document.querySelector(".globe-signal-btn");
    const signalLabel = document.querySelector(".globe-signal-label");

    const actors = [];

    if (spaceStage) {
        const ctx = spaceStage.getContext("2d");
        const stage = new ViewportLaunchScene(660, 420, { loop: false });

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
        let resetSignal;

        if (globeWrap) {
            globeWrap.addEventListener("pointermove", (event) => {
                if (!pointerMotion.matches || event.pointerType === "touch") return;
                const b = globeWrap.getBoundingClientRect();
                globe.setPointer((event.clientX - b.left) / b.width);
            });
            globeWrap.addEventListener("pointerleave", () => globe.setPointer(0.5));
            globeWrap.addEventListener("click", (event) => {
                if (reduceMotionQuery.matches || event.target.closest(".globe-signal-btn")) return;
                const b = globeWrap.getBoundingClientRect();
                globe.spawnSatellite((event.clientX - b.left) / b.width, (event.clientY - b.top) / b.height);
            });
        }

        if (signalBtn && signalLabel) {
            signalBtn.addEventListener("click", () => {
                globe.triggerPulse();
                signalBtn.setAttribute("data-sent", "");
                signalLabel.textContent = "Signal received · Say hi";
                clearTimeout(resetSignal);
                resetSignal = setTimeout(() => {
                    signalBtn.removeAttribute("data-sent");
                    signalLabel.textContent = "Send a signal";
                }, 2200);
            });
        }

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
                dev: "Shobhit Shah",
                k1: "Rating", v1: "4.6 ★",
                k2: "Installs", v2: "50+",
                k3: "Category", v3: "Productivity",
                shots: ["store-assets/shots/play-anything-1.webp", "store-assets/shots/play-anything-2.webp", "store-assets/shots/play-anything-3.webp"],
            },
            "com.holdmint": {
                name: "EverySpend",
                dev: "Shobhit Shah",
                k1: "Price", v1: "Free",
                k2: "Installs", v2: "50+",
                k3: "Category", v3: "Finance",
                shots: ["store-assets/shots/play-everyspend-1.webp", "store-assets/shots/play-everyspend-2.webp", "store-assets/shots/play-everyspend-3.webp"],
            },
            "com.championspirit.app": {
                name: "Champion Spirit",
                dev: "Champion Spirit",
                k1: "Price", v1: "Free",
                k2: "Installs", v2: "100+",
                k3: "Category", v3: "Fitness",
                shots: ["store-assets/shots/play-championspirit-1.webp", "store-assets/shots/play-championspirit-2.webp", "store-assets/shots/play-championspirit-3.webp"],
            },
            "com.vinea": {
                name: "Vinea",
                dev: "Vinea.Pro",
                k1: "Price", v1: "Free",
                k2: "Installs", v2: "50+",
                k3: "Category", v3: "Fitness",
                shots: ["store-assets/shots/play-vinea-1.webp", "store-assets/shots/play-vinea-2.webp", "store-assets/shots/play-vinea-3.webp"],
            },
            "com.taskwave.dailysync": {
                name: "DailySync",
                dev: "5x.com",
                k1: "Rating", v1: "4.7 ★",
                k2: "Installs", v2: "50+",
                k3: "Category", v3: "Productivity",
                shots: ["store-assets/shots/play-dailysync-1.webp", "store-assets/shots/play-dailysync-2.webp", "store-assets/shots/play-dailysync-3.webp"],
            },
            "com.gigglam": {
                name: "Photo Gigglam",
                dev: "5x.com",
                k1: "Rating", v1: "4.2 ★",
                k2: "Installs", v2: "10+",
                k3: "Category", v3: "Art & Design",
                shots: ["store-assets/shots/play-gigglam-1.webp", "store-assets/shots/play-gigglam-2.webp", "store-assets/shots/play-gigglam-3.webp"],
            },
            "com.photomontage.app": {
                name: "Photomontage",
                dev: "5x.com",
                k1: "Rating", v1: "4.1 ★",
                k2: "Installs", v2: "50+",
                k3: "Category", v3: "Art & Design",
                shots: ["store-assets/shots/play-photomontage-1.webp", "store-assets/shots/play-photomontage-2.webp", "store-assets/shots/play-photomontage-3.webp"],
            },
            "com.architram": {
                name: "ARDChitram",
                dev: "5x.com",
                k1: "Rating", v1: "4.5 ★",
                k2: "Installs", v2: "1K+",
                k3: "Category", v3: "Art & Design",
                shots: ["store-assets/shots/play-architram-2.webp", "store-assets/shots/play-architram-3.webp", "store-assets/shots/play-architram-1.webp"],
            },
            "com.noiretv.app": {
                name: "NoireTV",
                dev: "NoireTV Network",
                k1: "Rating", v1: "4.5 ★",
                k2: "Installs", v2: "10+",
                k3: "Category", v3: "Entertainment",
                shots: ["store-assets/shots/play-noiretv-1.webp", "store-assets/shots/play-noiretv-2.webp", "store-assets/shots/play-noiretv-3.webp"],
            },
            "com.roofpair": {
                name: "RoofPair",
                dev: "Roof Pair Dev",
                k1: "Price", v1: "Free",
                k2: "Installs", v2: "500+",
                k3: "Category", v3: "Business",
                shots: ["store-assets/shots/play-roofpair-1.webp", "store-assets/shots/play-roofpair-2.webp", "store-assets/shots/play-roofpair-3.webp"],
            },
            "com.fetan.giftcard": {
                name: "Fetan Gift",
                dev: "Fetan Tech",
                k1: "Price", v1: "Free",
                k2: "Installs", v2: "5K+",
                k3: "Category", v3: "Lifestyle",
                shots: ["store-assets/shots/play-fetangift-1.webp", "store-assets/shots/play-fetangift-2.webp", "store-assets/shots/play-fetangift-3.webp"],
            },
        },
        app: {
            "id1315005130": {
                name: "Champion Spirit",
                dev: "CHAMPION SPIRIT",
                k1: "Version", v1: "v7.4.31",
                k2: "Age", v2: "4+",
                k3: "Category", v3: "Fitness",
                shots: ["store-assets/shots/app-championspirit-1.webp", "store-assets/shots/app-championspirit-2.webp", "store-assets/shots/app-championspirit-3.webp"],
            },
            "id6670586858": {
                name: "Vinea.pro",
                dev: "Vinea Inc.",
                k1: "Version", v1: "v3.2",
                k2: "Age", v2: "17+",
                k3: "Category", v3: "Fitness",
                shots: ["store-assets/shots/app-vinea-1.webp", "store-assets/shots/app-vinea-2.webp", "store-assets/shots/app-vinea-3.webp"],
            },
            "id6741769273": {
                name: "RoofPair",
                dev: "Roof Pair LLC",
                k1: "Rating", v1: "4.0 ★",
                k2: "Version", v2: "v1.8.8",
                k3: "Category", v3: "Business",
                shots: ["store-assets/shots/app-roofpair-1.webp", "store-assets/shots/app-roofpair-2.webp", "store-assets/shots/app-roofpair-3.webp"],
            },
            "id6447110594": {
                name: "Fetan Gift",
                dev: "Fetan Tech LLC",
                k1: "Rating", v1: "4.5 ★",
                k2: "Version", v2: "v3.22",
                k3: "Category", v3: "Shopping",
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
                    <img class="sp-store-icon" src="store-assets/play-store.svg" alt="" width="11" height="11">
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
            els.storeIcon.src = store === "app" ? "store-assets/app-store.svg" : "store-assets/play-store.svg";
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
                img.src = src;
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
}
