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

const skies = document.querySelectorAll(".orbital-map, .side-sky");
const pointerMotion = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");

for (const sky of skies) {
    sky.addEventListener("pointermove", (event) => {
        if (!pointerMotion.matches || event.pointerType === "touch") return;

        const bounds = sky.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width;
        const y = (event.clientY - bounds.top) / bounds.height;

        sky.setAttribute("data-tracking", "");
        sky.style.setProperty("--pointer-x", x * 100 + "%");
        sky.style.setProperty("--pointer-y", y * 100 + "%");
        sky.style.setProperty("--drift-x", (x - 0.5) * 12 + "px");
        sky.style.setProperty("--drift-y", (y - 0.5) * 6 + "px");
    });

    sky.addEventListener("pointerleave", () => {
        sky.removeAttribute("data-tracking");
        sky.style.removeProperty("--drift-x");
        sky.style.removeProperty("--drift-y");
    });
}

if (window.PixelRocket) {
    const {
        OrbitalBannerScene,
        SolarSystemLeftScene,
        MoonScene,
        AmbientLaunchCatchScene,
        FooterGlobeScene,
    } = window.PixelRocket;

    const reduceMotionQuery = matchMedia("(prefers-reduced-motion: reduce)");
    const catchCanvas = document.querySelector(".sky-catch-canvas");
    const leftDustCanvas = document.querySelector(".sky-left-dust");
    const moonCanvas = document.querySelector(".moon-art");
    const orbitalCanvas = document.querySelector(".orbital-rocket-canvas");
    const globeCanvas = document.querySelector(".footer-globe-canvas");
    const signalBtn = document.querySelector(".globe-signal-btn");
    const signalLabel = document.querySelector(".globe-signal-label");

    const actors = [];

    const bindCanvasResize = (canvas, scene) => {
        const sync = () => {
            const rect = canvas.getBoundingClientRect();
            if (rect.width < 40 || rect.height < 100) return;
            const w = Math.max(96, Math.floor(rect.width / 2));
            const h = Math.max(200, Math.floor(rect.height / 2));
            if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w;
                canvas.height = h;
                scene.resize(w, h);
            }
        };
        sync();
        if (typeof ResizeObserver === "function") {
            new ResizeObserver(sync).observe(canvas);
        } else {
            window.addEventListener("resize", sync, { passive: true });
        }
    };

    const bindMouseSatellites = (el, scene) => {
        if (!el || typeof scene.spawnSatellite !== "function") return;
        el.addEventListener("pointermove", (event) => {
            if (!pointerMotion.matches || event.pointerType === "touch") return;
            const b = el.getBoundingClientRect();
            scene.spawnSatellite((event.clientX - b.left) / b.width, (event.clientY - b.top) / b.height);
        });
    };

    if (leftDustCanvas) {
        const dustCtx = leftDustCanvas.getContext("2d");
        const leftScene = new SolarSystemLeftScene(150, 420);
        bindCanvasResize(leftDustCanvas, leftScene);
        bindMouseSatellites(leftDustCanvas.closest(".side-sky"), leftScene);
        actors.push({
            update: (dt, rm) => leftScene.update(dt, rm),
            draw: () => leftScene.draw(dustCtx, true),
        });
    }

    if (moonCanvas) {
        const moon = new MoonScene(moonCanvas);
        actors.push({
            update: (dt) => moon.update(dt),
            draw: (rm) => moon.draw(rm),
        });
    }

    if (catchCanvas) {
        const ctx = catchCanvas.getContext("2d");
        const scene = new AmbientLaunchCatchScene(150, 420, { towerSide: "right", loop: false });
        bindCanvasResize(catchCanvas, scene);
        bindMouseSatellites(catchCanvas.closest(".side-sky"), scene);
        catchCanvas.addEventListener("click", () => scene.jumpTo(0));
        actors.push({
            update: (dt, rm) => scene.update(dt, rm),
            draw: (rm) => scene.draw(ctx, rm),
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
                const u = (event.clientX - b.left) / b.width;
                const v = (event.clientY - b.top) / b.height;
                scene.setPointer(u);
                scene.spawnSatellite(u, v);
            });
            orbitalWrap.addEventListener("pointerleave", () => scene.clearPointer());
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
                const u = (event.clientX - b.left) / b.width;
                const v = (event.clientY - b.top) / b.height;
                globe.setPointer(u);
                globe.spawnSatellite(u, v);
            });
            globeWrap.addEventListener("pointerleave", () => globe.setPointer(0.5));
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
