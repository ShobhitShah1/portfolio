const copyButton = document.querySelector(".copy-button");
const copyStatus = document.querySelector("#copy-status");
const emailLink = document.querySelector(".email-link");
let resetCopyLabel;

if (navigator.clipboard?.writeText) {
    copyButton.hidden = false;

    copyButton.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(emailLink.getAttribute("href").slice("mailto:".length));
            copyButton.textContent = "Copied";
            copyButton.setAttribute("data-copied", "");
            copyStatus.textContent = "Email address copied.";
        } catch {
            copyButton.textContent = "Retry";
            copyButton.removeAttribute("data-copied");
            copyStatus.textContent = "Could not copy the email address.";
        }

        clearTimeout(resetCopyLabel);
        resetCopyLabel = setTimeout(() => {
            copyButton.textContent = "Copy";
            copyButton.removeAttribute("data-copied");
            copyStatus.textContent = "";
        }, 2300);
    });
}

const skies = document.querySelectorAll(".orbital-map, .side-sky");
const pointerMotion = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");

for (const sky of skies) {
    sky.addEventListener("pointermove", (event) => {
        if (!pointerMotion.matches || event.pointerType === "touch") {
            return;
        }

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
        AmbientLaunchCatchScene,
        OrbitalBannerScene,
        MiniReturnRocket,
        MoonScene,
        SpaceDustField,
    } = window.PixelRocket;

    const reduceMotionQuery = matchMedia("(prefers-reduced-motion: reduce)");
    const catchCanvas = document.querySelector(".sky-catch-canvas");
    const leftDustCanvas = document.querySelector(".sky-left-dust");
    const moonCanvas = document.querySelector(".moon-art");
    const orbitalCanvas = document.querySelector(".orbital-rocket-canvas");
    const returnCanvas = document.querySelector(".return-rocket-canvas");
    const backToTopLink = document.querySelector(".back-to-top");

    const actors = [];

    if (leftDustCanvas) {
        const dustCtx = leftDustCanvas.getContext("2d");
        const dust = new SpaceDustField(150, 420, 32, 707);

        const syncDustSize = () => {
            const rect = leftDustCanvas.getBoundingClientRect();
            if (rect.width < 40 || rect.height < 100) return;
            const w = Math.max(96, Math.floor(rect.width / 2));
            const h = Math.max(200, Math.floor(rect.height / 2));
            if (leftDustCanvas.width !== w || leftDustCanvas.height !== h) {
                leftDustCanvas.width = w;
                leftDustCanvas.height = h;
                dust.resize(w, h);
            }
        };

        syncDustSize();
        if (typeof ResizeObserver === "function") {
            new ResizeObserver(syncDustSize).observe(leftDustCanvas);
        } else {
            window.addEventListener("resize", syncDustSize, { passive: true });
        }

        actors.push({
            update: (dt, rm) => dust.update(dt, rm),
            draw: () => dust.draw(dustCtx, true),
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

        const syncSize = () => {
            const rect = catchCanvas.getBoundingClientRect();
            if (rect.width < 40 || rect.height < 100) return;
            const w = Math.max(96, Math.floor(rect.width / 2));
            const h = Math.max(200, Math.floor(rect.height / 2));
            if (catchCanvas.width !== w || catchCanvas.height !== h) {
                catchCanvas.width = w;
                catchCanvas.height = h;
                scene.resize(w, h);
            }
        };

        syncSize();
        if (typeof ResizeObserver === "function") {
            new ResizeObserver(syncSize).observe(catchCanvas);
        } else {
            window.addEventListener("resize", syncSize, { passive: true });
        }

        catchCanvas.addEventListener("click", () => {
            scene.jumpTo(0);
        });

        actors.push({
            update: (dt, rm) => scene.update(dt, rm),
            draw: (rm) => scene.draw(ctx, rm),
        });
    }

    if (orbitalCanvas) {
        const ctx = orbitalCanvas.getContext("2d");
        const scene = new OrbitalBannerScene(orbitalCanvas.width, orbitalCanvas.height, { transparentSky: true });
        actors.push({
            update: (dt, rm) => scene.update(dt, rm),
            draw: (rm) => scene.draw(ctx, rm),
        });
    }

    if (returnCanvas) {
        const mini = new MiniReturnRocket(returnCanvas);
        if (backToTopLink) {
            backToTopLink.addEventListener("pointerenter", () => mini.setHover(true));
            backToTopLink.addEventListener("pointerleave", () => mini.setHover(false));
            backToTopLink.addEventListener("focus", () => mini.setHover(true));
            backToTopLink.addEventListener("blur", () => mini.setHover(false));
            backToTopLink.addEventListener("click", () => mini.launch());
        }
        actors.push({
            update: (dt, rm) => mini.update(dt, rm),
            draw: (rm) => mini.draw(rm),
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
