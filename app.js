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
