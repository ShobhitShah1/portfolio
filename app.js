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

// Hover Play Store / App Store fanned showcase anchored near cursor
const hoverPointer = matchMedia("(hover: hover) and (pointer: fine)");
const workSection = document.querySelector("#work");
const projectRows = document.querySelectorAll("#work .project");

if (hoverPointer.matches && workSection && projectRows.length > 0) {
    const STORE_DATA = {
        play: {
            "app.anything.mobile": {
                name: "Anything",
                sub: "4.6 ★ · 50+ · Productivity",
                shots: ["store-assets/shots/play-anything-1.webp", "store-assets/shots/play-anything-2.webp", "store-assets/shots/play-anything-3.webp"],
            },
            "com.holdmint": {
                name: "EverySpend",
                sub: "Finance · 50+ · Free",
                shots: ["store-assets/shots/play-everyspend-1.webp", "store-assets/shots/play-everyspend-2.webp", "store-assets/shots/play-everyspend-3.webp"],
            },
            "com.championspirit.app": {
                name: "Champion Spirit",
                sub: "Fitness · 100+ · Free",
                shots: ["store-assets/shots/play-championspirit-1.webp", "store-assets/shots/play-championspirit-2.webp", "store-assets/shots/play-championspirit-3.webp"],
            },
            "com.vinea": {
                name: "Vinea",
                sub: "Fitness · 50+ · Free",
                shots: ["store-assets/shots/play-vinea-1.webp", "store-assets/shots/play-vinea-2.webp", "store-assets/shots/play-vinea-3.webp"],
            },
            "com.taskwave.dailysync": {
                name: "DailySync",
                sub: "4.7 ★ · 50+ · Productivity",
                shots: ["store-assets/shots/play-dailysync-1.webp", "store-assets/shots/play-dailysync-2.webp", "store-assets/shots/play-dailysync-3.webp"],
            },
            "com.gigglam": {
                name: "Photo Gigglam",
                sub: "4.2 ★ · Art & Design",
                shots: ["store-assets/shots/play-gigglam-1.webp", "store-assets/shots/play-gigglam-2.webp", "store-assets/shots/play-gigglam-3.webp"],
            },
            "com.photomontage.app": {
                name: "Photomontage",
                sub: "4.1 ★ · 50+ · Art & Design",
                shots: ["store-assets/shots/play-photomontage-1.webp", "store-assets/shots/play-photomontage-2.webp", "store-assets/shots/play-photomontage-3.webp"],
            },
            "com.architram": {
                name: "ARDChitram",
                sub: "4.5 ★ · 1K+ · Art & Design",
                shots: ["store-assets/shots/play-architram-1.webp", "store-assets/shots/play-architram-2.webp", "store-assets/shots/play-architram-3.webp"],
            },
            "com.noiretv.app": {
                name: "NoireTV",
                sub: "4.5 ★ · Entertainment",
                shots: ["store-assets/shots/play-noiretv-1.webp", "store-assets/shots/play-noiretv-2.webp", "store-assets/shots/play-noiretv-3.webp"],
            },
            "com.roofpair": {
                name: "RoofPair",
                sub: "Business · 500+ · Free",
                shots: ["store-assets/shots/play-roofpair-1.webp", "store-assets/shots/play-roofpair-2.webp", "store-assets/shots/play-roofpair-3.webp"],
            },
            "com.fetan.giftcard": {
                name: "Fetan Gift",
                sub: "Lifestyle · 5K+ · Free",
                shots: ["store-assets/shots/play-fetangift-1.webp", "store-assets/shots/play-fetangift-2.webp", "store-assets/shots/play-fetangift-3.webp"],
            },
        },
        app: {
            "id1315005130": {
                name: "Champion Spirit",
                sub: "v7.4.31 · Fitness · 4+",
                shots: ["store-assets/shots/app-championspirit-1.webp", "store-assets/shots/app-championspirit-2.webp", "store-assets/shots/app-championspirit-3.webp"],
            },
            "id6670586858": {
                name: "Vinea.pro",
                sub: "v3.2 · Fitness · 17+",
                shots: ["store-assets/shots/app-vinea-1.webp", "store-assets/shots/app-vinea-2.webp", "store-assets/shots/app-vinea-3.webp"],
            },
            "id6741769273": {
                name: "RoofPair",
                sub: "4.0 ★ · v1.8.8 · Business",
                shots: ["store-assets/shots/app-roofpair-1.webp", "store-assets/shots/app-roofpair-2.webp", "store-assets/shots/app-roofpair-3.webp"],
            },
            "id6447110594": {
                name: "Fetan Gift",
                sub: "4.5 ★ · v3.22 · Shopping",
                shots: ["store-assets/shots/app-fetangift-1.webp", "store-assets/shots/app-fetangift-2.webp", "store-assets/shots/app-fetangift-3.webp"],
            },
        },
    };

    const preview = document.createElement("aside");
    preview.className = "store-preview";
    preview.setAttribute("aria-hidden", "true");
    preview.innerHTML = `
        <img class="sp-ambient" src="" alt="">
        <div class="sp-shots"></div>
        <div class="sp-info">
            <img class="sp-app-icon" src="" alt="" width="34" height="34">
            <div class="sp-meta">
                <strong class="sp-title"></strong>
                <span class="sp-sub"></span>
            </div>
            <span class="sp-cta">
                <img class="sp-store-icon" src="store-assets/play-store.svg" alt="" width="12" height="12">
                <span class="sp-cta-label">Install</span>
            </span>
        </div>
    `;
    document.body.appendChild(preview);

    const els = {
        ambient: preview.querySelector(".sp-ambient"),
        shots: preview.querySelector(".sp-shots"),
        appIcon: preview.querySelector(".sp-app-icon"),
        title: preview.querySelector(".sp-title"),
        sub: preview.querySelector(".sp-sub"),
        storeIcon: preview.querySelector(".sp-store-icon"),
        ctaLabel: preview.querySelector(".sp-cta-label"),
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

    const positionAtCursor = (clientX, clientY, anchorEl) => {
        const cardW = 284;
        const cardH = preview.offsetHeight || 242;
        const pad = 12;
        const offset = 18;

        let cx = clientX;
        let cy = clientY;
        if (typeof cx !== "number" || typeof cy !== "number") {
            const r = anchorEl.getBoundingClientRect();
            cx = r.left + r.width * 0.5;
            cy = r.top + r.height * 0.5;
        }

        let x = cx + offset;
        let originX = "left";
        if (x + cardW + pad > window.innerWidth) {
            x = cx - cardW - offset;
            originX = "right";
        }
        x = Math.round(Math.max(pad, Math.min(window.innerWidth - cardW - pad, x)));

        let y = cy - cardH - offset;
        let originY = "bottom";
        if (y < pad) {
            y = cy + offset;
            originY = "top";
        }
        y = Math.round(Math.max(pad, Math.min(window.innerHeight - cardH - pad, y)));

        preview.style.setProperty("--sp-x", `${x}px`);
        preview.style.setProperty("--sp-y", `${y}px`);
        preview.style.setProperty("--sp-origin", `${originY} ${originX}`);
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
        const fallbackDesc = primary.querySelector(".project-text span")?.textContent?.trim() || "";
        const iconSrc = primary.querySelector("img")?.getAttribute("src") || "";
        const key = `${store}:${storeId}`;

        if (key !== activeKey) {
            activeKey = key;
            preview.setAttribute("data-store", store);
            els.ambient.src = iconSrc;
            els.appIcon.src = iconSrc;
            els.title.textContent = info?.name || fallbackTitle;
            els.sub.textContent = info?.sub || fallbackDesc;
            els.storeIcon.src = store === "app" ? "store-assets/app-store.svg" : "store-assets/play-store.svg";
            els.ctaLabel.textContent = store === "app" ? "GET" : "Install";

            const shots = info?.shots || [];
            els.shots.innerHTML = shots.map((src) => `
                <div class="sp-shot-wrap">
                    <img class="sp-shot" src="${src}" alt="" decoding="async">
                </div>
            `).join("");
        }

        positionAtCursor(clientX, clientY, targetLink);
        preview.setAttribute("data-open", "");
    };

    const scheduleHide = () => {
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => {
            preview.removeAttribute("data-open");
            activeKey = "";
        }, 70);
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
        row.addEventListener("pointerleave", scheduleHide);
        row.addEventListener("focusout", scheduleHide);
    }

    window.addEventListener("scroll", () => {
        if (preview.hasAttribute("data-open")) scheduleHide();
    }, { passive: true });
}
