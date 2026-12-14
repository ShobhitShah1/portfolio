(() => {
    "use strict";

    const PAL = {
        sky0: "#090a0d",
        starDim: "#363e4f",
        starMid: "#6c7b99",
        starHi: "#d9e2f2",
        starLav: "#b99ed0",
        towerDark: "#191d26",
        towerMid: "#29303f",
        towerLight: "#434e66",
        towerHi: "#647394",
        padConcrete: "#1e222b",
        padDeck: "#303644",
        padEdge: "#495266",
        armDark: "#536078",
        armMid: "#8291ad",
        armHi: "#c2cee3",
        hullOut: "#171b24",
        hullShadow: "#525f78",
        hullMid: "#8998b3",
        hullBright: "#c7d3e6",
        hullHi: "#eff4fc",
        finDark: "#242a38",
        finMid: "#47536b",
        finHi: "#7a89a6",
        flameCore: "#fffdf0",
        flameGold: "#ffd46b",
        flameAmber: "#f28c43",
        flameDeep: "#be482c",
        vacCore: "#e6f8ff",
        vacBlue: "#7ec4ff",
        vacIndigo: "#8c7cf0",
        rcsCore: "#e4efff",
        rcsFade: "#889cb8",
        cloudHi: "#dde3ee",
        cloudMid: "#949fb3",
        cloudShadow: "#555f73",
        cloudDeep: "#313847",
        ok: "#adc2b4",
        red: "#e06666",
    };

    const BAYER4 = [
        [0, 8, 2, 10],
        [12, 4, 14, 6],
        [3, 11, 1, 9],
        [15, 7, 13, 5],
    ];

    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
    const isLightTheme = () => document.documentElement.dataset.theme === "light";
    const lerp = (a, b, t) => a + (b - a) * t;
    const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
    const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    function px(ctx, x, y, color, w = 1, h = 1) {
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    }

    function pxDisc(ctx, cx, cy, r, color) {
        const rx = Math.round(cx);
        const ry = Math.round(cy);
        const rr = Math.max(1, Math.round(r));
        ctx.fillStyle = color;
        if (rr === 1) {
            ctx.fillRect(rx, ry, 1, 1);
            return;
        }
        const r2 = rr * rr + 0.5;
        for (let dy = -rr; dy <= rr; dy++) {
            const span = Math.floor(Math.sqrt(Math.max(0, r2 - dy * dy)));
            ctx.fillRect(rx - span, ry + dy, span * 2 + 1, 1);
        }
    }

    function drawPlusStar(ctx, x, y, color, bright = false) {
        const rx = Math.round(x);
        const ry = Math.round(y);
        ctx.fillStyle = color;
        ctx.fillRect(rx - 1, ry, 3, 1);
        ctx.fillRect(rx, ry - 1, 1, 3);
        if (bright) {
            ctx.fillStyle = PAL.starHi;
            ctx.fillRect(rx, ry, 1, 1);
        }
    }

    function createStars(w, h, count, seed = 42) {
        let s = seed;
        const rand = () => {
            s = (s * 1664525 + 1013904223) >>> 0;
            return s / 4294967296;
        };
        const stars = [];
        for (let i = 0; i < count; i++) {
            stars.push({
                x: Math.floor(rand() * w),
                y: Math.floor(rand() * (h - 14)),
                phase: rand() * Math.PI * 2,
                speed: 0.9 + rand() * 1.4,
                plus: rand() > 0.84,
                color: rand() > 0.72 ? PAL.starLav : rand() > 0.4 ? PAL.starMid : PAL.starDim,
            });
        }
        return stars;
    }

    // Crisp miniature satellite used for Earth orbit & pointer-spawned mini satellites
    function drawMiniSatellite(ctx, cx, cy, scale = 1, alpha = 1, pulse = false) {
        if (alpha <= 0.05) return;
        ctx.save();
        ctx.globalAlpha = clamp(alpha, 0, 1);
        const rx = Math.round(cx);
        const ry = Math.round(cy);
        const w = scale >= 1 ? 3 : 2;
        // Solar wings
        px(ctx, rx - w - 2, ry - 1, "#6eb8f0", w, 2);
        px(ctx, rx + 2, ry - 1, "#6eb8f0", w, 2);
        if (scale >= 1) {
            px(ctx, rx - w - 1, ry - 1, "#294d80", Math.max(1, w - 2), 2);
            px(ctx, rx + 3, ry - 1, "#294d80", Math.max(1, w - 2), 2);
        }
        // Struts & bus
        px(ctx, rx - 1, ry - 1, "#f2dec2", 2, 2);
        px(ctx, rx, ry - 1, "#8998b3", 1, 2);
        if (pulse) px(ctx, rx, ry - 2, "#bfffde", 1, 1);
        ctx.restore();
    }

    // Mouse-move mini satellite spawner (drifts in zero-G and fades out after ~2.2s)
    class MiniSatellitePool {
        constructor(max = 7) {
            this.items = [];
            this.max = max;
            this.lastSpawn = 0;
        }
        spawn(x, y) {
            const now = performance.now();
            if (now - this.lastSpawn < 240) return;
            this.lastSpawn = now;
            if (this.items.length >= this.max) this.items.shift();
            const angle = Math.random() * Math.PI * 2;
            const speed = 5 + Math.random() * 6;
            this.items.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 2.5,
                life: 0,
                maxLife: 2.1 + Math.random() * 0.6,
                phase: Math.random() * Math.PI * 2,
            });
        }
        update(dt, reducedMotion) {
            if (reducedMotion) {
                this.items.length = 0;
                return;
            }
            for (let i = this.items.length - 1; i >= 0; i--) {
                const s = this.items[i];
                s.life += dt;
                if (s.life >= s.maxLife) {
                    this.items.splice(i, 1);
                    continue;
                }
                s.x += s.vx * dt;
                s.y += s.vy * dt;
            }
        }
        draw(ctx) {
            for (const s of this.items) {
                const t = s.life / s.maxLife;
                const fadeIn = clamp(t / 0.14, 0, 1);
                const fadeOut = clamp((1 - t) / 0.28, 0, 1);
                const alpha = Math.min(fadeIn, fadeOut) * 0.92;
                const blink = Math.sin(s.life * 8 + s.phase) > 0.2;
                drawMiniSatellite(ctx, s.x, s.y, 1, alpha, blink);
            }
        }
    }

    class CloudSystem {
        constructor(max = 80) {
            this.items = [];
            this.max = max;
        }
        clear() {
            this.items.length = 0;
        }
        spawn(p) {
            if (this.items.length >= this.max) this.items.shift();
            this.items.push({
                x: p.x,
                y: p.y,
                vx: p.vx || 0,
                vy: p.vy || 0,
                life: 0,
                maxLife: p.maxLife || 0.9,
                r0: p.r0 ?? 2,
                r1: p.r1 ?? 5,
                kind: p.kind || "cloud",
                drag: p.drag ?? 0.94,
                gravity: p.gravity ?? 0,
            });
        }
        update(dt) {
            for (let i = this.items.length - 1; i >= 0; i--) {
                const p = this.items[i];
                p.life += dt;
                if (p.life >= p.maxLife) {
                    this.items.splice(i, 1);
                    continue;
                }
                const f = Math.pow(p.drag, dt * 60);
                p.vx *= f;
                p.vy *= f;
                p.vy += p.gravity * dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
            }
        }
        draw(ctx) {
            for (const p of this.items) {
                const t = p.life / p.maxLife;
                if (p.kind === "cloud") {
                    const r = lerp(p.r0, p.r1, easeOut(t)) * (t > 0.78 ? 1 - (t - 0.78) / 0.22 : 1);
                    if (r < 0.8) continue;
                    const body = t < 0.35 ? PAL.cloudMid : t < 0.7 ? PAL.cloudShadow : PAL.cloudDeep;
                    pxDisc(ctx, p.x, p.y, r, body);
                    if (t < 0.58 && r >= 2) {
                        pxDisc(ctx, p.x - 1, p.y - 1, Math.max(1, r * 0.65), PAL.cloudHi);
                    }
                } else if (p.kind === "rcs") {
                    const r = lerp(1, 2.6, t) * (1 - t * 0.5);
                    if (r < 0.6) continue;
                    pxDisc(ctx, p.x, p.y, r, t < 0.45 ? PAL.rcsCore : PAL.rcsFade);
                } else if (p.kind === "spark") {
                    px(ctx, p.x, p.y, t < 0.45 ? PAL.flameCore : PAL.flameGold, 1, 1);
                }
            }
        }
    }

    function drawPlume(ctx, cx, startY, opts = {}) {
        const {
            throttle = 0,
            vacuum = false,
            width = 5,
            maxLen = 34,
            time = 0,
            tilt = 0,
            floorY = Infinity,
        } = opts;
        if (throttle <= 0.03) return;

        const wave = Math.sin(time * 28) * 1.6 + Math.cos(time * 43) * 0.9;
        const rawLen = Math.max(6, Math.round(throttle * maxLen + wave * throttle));
        const len = Math.max(1, Math.min(rawLen, Math.round(floorY - startY)));
        const clipped = floorY < startY + rawLen;
        const baseHalf = Math.max(2, Math.round(width * 0.5 + throttle * 1.5));

        for (let dy = 0; dy < len; dy++) {
            const p = dy / rawLen;
            const py = Math.round(startY + dy);
            const driftX = Math.round(-tilt * dy * 0.14);
            const flare = clipped && dy >= len - 2 ? 3 : 0;
            const halfW = vacuum
                ? Math.round(baseHalf + p * 7.5)
                : Math.max(1, Math.round(baseHalf * Math.pow(1 - p, 0.58) + Math.sin(p * Math.PI * 3 - time * 24) * 0.45)) + flare;

            const outer = vacuum ? PAL.vacIndigo : p > 0.68 ? PAL.flameDeep : PAL.flameAmber;
            px(ctx, cx + driftX - halfW, py, outer, halfW * 2 + 1, 1);

            if (halfW >= 2) {
                const mid = vacuum ? PAL.vacBlue : PAL.flameGold;
                px(ctx, cx + driftX - halfW + 1, py, mid, (halfW - 1) * 2 + 1, 1);
            }

            const diamond = !vacuum && p < 0.72 && (dy % 7 <= 1);
            if (p < 0.28 || diamond) {
                const cw = Math.max(1, Math.round(halfW * (diamond ? 0.55 : 0.65)));
                px(ctx, cx + driftX - Math.floor(cw / 2), py, vacuum ? PAL.vacCore : PAL.flameCore, cw, 1);
            }
        }
    }

    function drawSuperHeavy(ctx, cx, bottomY, opts = {}) {
        const {
            height = 54,
            width = 10,
            finsOpen = 1,
            hasPins = true,
            throttle = 0,
            tilt = 0,
            time = 0,
            plumeFloorY = Infinity,
        } = opts;

        const x0 = Math.round(cx - width / 2);
        const topY = Math.round(bottomY - height);
        const lean = (y) => Math.round(tilt * ((bottomY - y) / height) * 4);

        for (let dy = 0; dy < height - 3; dy++) {
            const y = topY + dy;
            const lx = x0 + lean(y);
            const isHotStage = dy >= 2 && dy <= 7;
            const isRing = dy === 18 || dy === 36;

            for (let dx = 0; dx < width; dx++) {
                let col;
                if (dx === 0 || dx === width - 1) col = PAL.hullOut;
                else if (isHotStage) col = dx % 2 === 0 ? PAL.hullOut : PAL.finDark;
                else if (isRing) col = PAL.hullShadow;
                else if (dx === 1 || dx === 2) col = PAL.hullHi;
                else if (dx <= 5) col = PAL.hullBright;
                else if (dx <= 7) col = PAL.hullMid;
                else col = PAL.hullShadow;
                px(ctx, lx + dx, y, col);
            }
        }

        const tl = lean(topY);
        px(ctx, x0 + tl + 1, topY - 1, PAL.hullBright, width - 2, 1);

        for (let dy = 10; dy < height - 6; dy++) {
            px(ctx, x0 + lean(topY + dy) + 6, topY + dy, PAL.hullOut, 1, 1);
        }

        if (hasPins) {
            const py = topY + 6;
            const pl = lean(py);
            px(ctx, x0 + pl - 2, py, PAL.armHi, 2, 2);
            px(ctx, x0 + pl + width, py, PAL.armHi, 2, 2);
        }

        const fy = topY + 10;
        const fl = lean(fy);
        if (finsOpen > 0.25) {
            const fw = finsOpen > 0.7 ? 5 : 3;
            px(ctx, x0 + fl - fw, fy, PAL.finMid, fw, 4);
            px(ctx, x0 + fl - fw, fy, PAL.finHi, fw, 1);
            px(ctx, x0 + fl - fw + 1, fy + 1, PAL.hullOut, Math.max(1, fw - 2), 2);
            px(ctx, x0 + fl + width, fy, PAL.finMid, fw, 4);
            px(ctx, x0 + fl + width, fy, PAL.finHi, fw, 1);
            px(ctx, x0 + fl + width + 1, fy + 1, PAL.hullOut, Math.max(1, fw - 2), 2);
        } else {
            px(ctx, x0 + fl - 1, fy, PAL.finDark, 1, 5);
            px(ctx, x0 + fl + width, fy, PAL.finDark, 1, 5);
        }

        px(ctx, x0 + 1, bottomY - 3, PAL.hullOut, width - 2, 3);
        px(ctx, x0 + 2, bottomY, PAL.finHi, 2, 2);
        px(ctx, x0 + 4, bottomY, PAL.armHi, 2, 2);
        px(ctx, x0 + 6, bottomY, PAL.finHi, 2, 2);

        drawPlume(ctx, cx, bottomY + 2, { throttle, width: 6, maxLen: 34, time, tilt, floorY: plumeFloorY });
    }

    function drawPixelSatellite(ctx, cx, cy, wingOpen = 1, time = 0) {
        const openT = clamp(wingOpen, 0, 1);
        const ww = Math.round(openT * 18);
        const dishOpen = clamp(openT * 1.4, 0, 1);
        const pulse = Math.sin(time * 3.2) > 0.05;
        const glintPos = ((time * 0.45) % 1.4) - 0.2;

        // Solar array wings: completely stowed flush against bus when wingOpen ~ 0, expanding both sides smoothly
        if (ww <= 1) {
            px(ctx, cx - 7, cy - 5, "#2b4f82", 1, 10);
            px(ctx, cx + 6, cy - 5, "#2b4f82", 1, 10);
        } else {
            px(ctx, cx - 7 - ww, cy - 1, PAL.armMid, ww + 2, 2);
            px(ctx, cx + 5, cy - 1, PAL.armMid, ww + 2, 2);

            // Left wing
            px(ctx, cx - 8 - ww, cy - 6, "#6eb8f0", ww, 12);
            if (ww >= 6) {
                px(ctx, cx - 7 - ww, cy - 5, "#152544", ww - 2, 10);
                for (let gx = 2; gx < ww - 2; gx += 4) {
                    px(ctx, cx - 7 - ww + gx, cy - 5, "#325b8f", 1, 10);
                }
                px(ctx, cx - 7 - ww, cy - 2, "#325b8f", ww - 2, 1);
                px(ctx, cx - 7 - ww, cy + 1, "#325b8f", ww - 2, 1);
                if (openT > 0.92) {
                    const glX = Math.round(glintPos * (ww - 4));
                    if (glX >= 0 && glX < ww - 3) {
                        px(ctx, cx - 7 - ww + glX, cy - 4, "#9cd4ff", 1, 8);
                    }
                }
            }

            // Right wing
            px(ctx, cx + 8, cy - 5, "#6eb8f0", ww, 12);
            if (ww >= 6) {
                px(ctx, cx + 9, cy - 4, "#152544", ww - 2, 10);
                for (let gx = 2; gx < ww - 2; gx += 4) {
                    px(ctx, cx + 9 + gx, cy - 4, "#325b8f", 1, 10);
                }
                px(ctx, cx + 9, cy - 1, "#325b8f", ww - 2, 1);
                px(ctx, cx + 9, cy + 2, "#325b8f", ww - 2, 1);
                if (openT > 0.92) {
                    const grX = Math.round(glintPos * (ww - 4));
                    if (grX >= 0 && grX < ww - 3) {
                        px(ctx, cx + 9 + grX, cy - 3, "#9cd4ff", 1, 8);
                    }
                }
            }
        }

        // Gold MLI foil spacecraft bus with shadow bevel & instrumentation
        px(ctx, cx - 6, cy - 7, "#171b24", 12, 14);
        px(ctx, cx - 5, cy - 6, "#b88c52", 10, 12);
        px(ctx, cx - 5, cy - 6, "#f2dec2", 5, 11);
        px(ctx, cx - 3, cy - 5, "#e3c59a", 3, 9);
        px(ctx, cx + 1, cy - 4, "#2c3b57", 3, 5);
        px(ctx, cx + 2, cy - 3, "#54a2ff", 1, 2); // Star tracker aperture
        px(ctx, cx + 1, cy + 2, pulse ? "#bfffde" : "#5ea88a", 2, 2); // Telemetry beacon
        px(ctx, cx - 2, cy + 7, PAL.finMid, 4, 2); // Ion thruster bell
        px(ctx, cx - 1, cy + 9, pulse ? "#7ec4ff" : "#3a5a96", 2, 1);

        // Gimbaled high-gain parabolic dish unfolds upward after ejection
        if (dishOpen < 0.25) {
            px(ctx, cx - 2, cy - 8, PAL.hullBright, 4, 1);
        } else {
            const dw = Math.round(lerp(4, 10, dishOpen));
            const dh = dishOpen > 0.65 ? 3 : 2;
            px(ctx, cx - 1, cy - 7 - dh, PAL.hullBright, 2, dh);
            px(ctx, cx - Math.floor(dw / 2), cy - 9 - dh, PAL.hullHi, dw, 2);
            if (dishOpen > 0.65) {
                px(ctx, cx - 6, cy - 13, PAL.hullMid, 3, 1);
                px(ctx, cx + 3, cy - 13, PAL.hullMid, 3, 1);
                px(ctx, cx, cy - 15, PAL.hullHi, 1, 3);
            }
        }
    }

    // =========================================================================
    // 1. TOP BANNER: CINEMATIC PIXEL ROCKET SHOW & SHAPE ANIMATION (240x58)
    // =========================================================================
    function shapeRadiusAt(theta, kind) {
        if (kind === 0) return 1;
        if (kind === 1 || kind === 2) {
            const n = kind === 1 ? 4 : 6;
            const sector = (Math.PI * 2) / n;
            const a = (((theta % sector) + sector) % sector) - sector * 0.5;
            return Math.cos(Math.PI / n) / Math.max(0.28, Math.cos(a));
        }
        const pts = kind === 3 ? 4 : 8;
        return 0.52 + 0.48 * Math.pow(0.5 + 0.5 * Math.cos(pts * theta), 1.5);
    }

    function drawMorphShape(ctx, cx, cy, radius, opts = {}) {
        const {
            fromKind = 0,
            toKind = 1,
            morphT = 0,
            rot = 0,
            aspectX = 1,
            axisAngle = 0,
            color = "#7ec4ff",
            accent = "#fffdf0",
            alpha = 1,
            dotsOnly = false,
            sparkleVertices = false,
        } = opts;
        if (radius < 1 || alpha <= 0.04) return;

        const m = easeInOut(clamp(morphT, 0, 1));
        const steps = Math.max(20, Math.min(88, Math.round(radius * 6.5)));
        const cosA = Math.cos(axisAngle);
        const sinA = Math.sin(axisAngle);

        ctx.save();
        ctx.globalAlpha = clamp(alpha, 0, 1);

        for (let i = 0; i < steps; i++) {
            if (dotsOnly && (i & 1) === 1) continue;
            const theta = (i / steps) * Math.PI * 2;
            const rNorm = lerp(shapeRadiusAt(theta, fromKind), shapeRadiusAt(theta, toKind), m);
            const r = radius * rNorm;
            const lx = Math.cos(theta + rot) * r * aspectX;
            const ly = Math.sin(theta + rot) * r;
            const sx = cx + lx * cosA - ly * sinA;
            const sy = cy + lx * sinA + ly * cosA;
            px(ctx, sx, sy, (i % 6 === 0 && accent) ? accent : color, 1, 1);
        }

        if (sparkleVertices) {
            const vCount = toKind === 2 ? 6 : toKind === 4 ? 8 : 4;
            for (let k = 0; k < vCount; k++) {
                const theta = (k / vCount) * Math.PI * 2;
                const rNorm = lerp(shapeRadiusAt(theta, fromKind), shapeRadiusAt(theta, toKind), m);
                const r = radius * rNorm;
                const lx = Math.cos(theta + rot) * r * aspectX;
                const ly = Math.sin(theta + rot) * r;
                const sx = cx + lx * cosA - ly * sinA;
                const sy = cy + lx * sinA + ly * cosA;
                px(ctx, sx, sy, accent || "#fffdf0", 1, 1);
            }
        }
        ctx.restore();
    }

    class OrbitalBannerScene {
        constructor(w = 240, h = 58) {
            this.w = w;
            this.h = h;
            this.stars = createStars(w, h, 34, 505);
            this.dust = new SpaceDustField(w, h, 22, 606);
            this.miniSats = new MiniSatellitePool(6);
            this.sparks = [];
            this.ripples = [];
            this.clickBursts = [];
            this.time = Math.random() * 40;
            this.pointerX = 0.5;
            this.pointerY = 0.5;
            this.smoothPointerX = 0.5;
            this.smoothPointerY = 0.5;
            this.pointerVelX = 0;
            this.smoothVelX = 0;
            this.lastWakeSpawn = 0;
            this.lastRippleSpawn = 0;
            this.pointerActive = false;
            this.pointerStrength = 0;
            this.img = null;
        }
        setPointer(u, v = 0.5) {
            const nu = clamp(u, 0, 1);
            const nv = clamp(v, 0, 1);
            if (this.pointerActive) {
                this.pointerVelX = clamp((nu - this.pointerX) * 18, -3, 3);
            }
            this.pointerX = nu;
            this.pointerY = nv;
            this.pointerActive = true;
        }
        clearPointer() {
            this.pointerActive = false;
            this.pointerVelX = 0;
        }
        spawnSatellite(u, v) {
            const nu = clamp(u, 0, 1);
            const nv = clamp(v, 0, 1);
            const sx = clamp(nu * this.w, 6, this.w - 6);
            const sy = clamp(nv * this.h, 6, this.h - 6);
            this.miniSats.spawn(sx, sy);
            this._pushRipple(nu, 3.6, 1.35);
            this.clickBursts.push({
                x: sx,
                y: sy,
                life: 0,
                maxLife: 0.85,
                fromKind: 0,
                toKind: 4,
                r0: 2,
                r1: 12,
                color: "#7ec4ff",
                accent: "#fffdf0",
            });
            if (this.clickBursts.length > 6) this.clickBursts.shift();
        }
        _pushRipple(nx, amp = 2.4, maxLife = 1.2) {
            if (this.ripples.length >= 5) this.ripples.shift();
            this.ripples.push({
                x: nx,
                age: 0,
                maxLife,
                amp,
            });
        }
        _crestAt(nx, t) {
            const warpA = Math.sin(nx * 2.9 - t * 0.23) * 1.35 + Math.cos(nx * 1.7 + t * 0.17) * 0.8;
            const warpB = Math.cos(nx * 3.7 + t * 0.31) * 1.15;
            const env1 = 0.55 + 0.45 * Math.sin(nx * 2.3 + t * 0.19 + warpB);
            const env2 = 0.45 + 0.55 * Math.cos(nx * 4.1 - t * 0.29 + warpA);

            const w1 = Math.sin(nx * 5.7 + t * 0.43 + warpA) * 5.6 * env1;
            const w2 = Math.cos(nx * 11.3 - t * 0.67 + warpB) * 3.4 * env2;
            const w3 = Math.sin(nx * 18.7 + t * 0.91 - warpA * 0.7) * 1.8 * env1;

            const dx = nx - this.smoothPointerX;
            const hoverEnv = Math.exp(-dx * dx * 22) * this.pointerStrength;
            // Cursor vertical proximity makes the magnetic crest swell higher when hovering near/above the wave
            const proxLift = 6.2 + (1 - this.smoothPointerY) * 4.2;
            const wakeTilt = Math.sin(dx * 22 - t * 3.8 + this.smoothVelX * 1.4) * hoverEnv * (2.0 + Math.abs(this.smoothVelX) * 0.7);
            const pointerLift = hoverEnv * proxLift + wakeTilt;

            // Propagating wave ripples along the crest
            let rippleOffset = 0;
            let rippleEnergy = 0;
            for (const rp of this.ripples) {
                const dist = Math.abs(nx - rp.x);
                const front = rp.age * 0.52;
                const band = Math.exp(-Math.pow((dist - front) * 9.5, 2));
                const fade = 1 - rp.age / rp.maxLife;
                const wave = Math.sin((dist - front) * 36) * band * fade;
                rippleOffset += wave * rp.amp;
                rippleEnergy += band * fade * 0.45;
            }

            const crestY = this.h * 0.56 + w1 + w2 + w3 - pointerLift - rippleOffset;
            return { crestY, hoverEnv, rippleEnergy, warpA, warpB };
        }
        update(dt, reducedMotion) {
            this.time += dt;
            this.dust.update(dt, reducedMotion);
            this.miniSats.update(dt, reducedMotion);

            const targetStrength = (!reducedMotion && this.pointerActive) ? 1 : 0;
            const k = 1 - Math.exp(-dt * 9);
            this.pointerStrength = lerp(this.pointerStrength, targetStrength, k);
            this.smoothPointerX = lerp(this.smoothPointerX, this.pointerX, 1 - Math.exp(-dt * 14));
            this.smoothPointerY = lerp(this.smoothPointerY, this.pointerY, 1 - Math.exp(-dt * 12));
            this.smoothVelX = lerp(this.smoothVelX, this.pointerVelX, 1 - Math.exp(-dt * 10));
            this.pointerVelX *= Math.pow(0.08, dt);

            if (reducedMotion) {
                this.sparks.length = 0;
                this.ripples.length = 0;
                this.clickBursts.length = 0;
                return;
            }

            // Spawn subtle wave ripples and wake embers during fast pointer sweeps
            if (this.pointerActive) {
                const speed = Math.abs(this.smoothVelX);
                if (speed > 0.42 && this.time - this.lastRippleSpawn > 0.28) {
                    this.lastRippleSpawn = this.time;
                    this._pushRipple(this.smoothPointerX, clamp(1.3 + speed * 0.85, 1.4, 2.8), 0.95);
                }
                if (speed > 0.16 && this.time - this.lastWakeSpawn > 0.045 && this.sparks.length < 34) {
                    this.lastWakeSpawn = this.time;
                    this.sparks.push({
                        x: this.smoothPointerX * this.w + (Math.random() - 0.5) * 8,
                        y: this.smoothPointerY * this.h + (Math.random() - 0.5) * 6,
                        vx: this.smoothVelX * 14 + (Math.random() - 0.5) * 10,
                        vy: -6 - Math.random() * 12,
                        life: 0,
                        maxLife: 0.65 + Math.random() * 0.65,
                        warm: Math.random() > 0.45,
                    });
                }
            }

            for (let i = this.ripples.length - 1; i >= 0; i--) {
                this.ripples[i].age += dt;
                if (this.ripples[i].age >= this.ripples[i].maxLife) {
                    this.ripples.splice(i, 1);
                }
            }

            for (let i = this.clickBursts.length - 1; i >= 0; i--) {
                this.clickBursts[i].life += dt;
                if (this.clickBursts[i].life >= this.clickBursts[i].maxLife) {
                    this.clickBursts.splice(i, 1);
                }
            }

            const spawnRate = this.pointerActive ? 15 : 6.5;
            if (Math.random() < dt * spawnRate && this.sparks.length < 34) {
                const nx = (this.pointerActive && Math.random() < 0.6)
                    ? clamp(this.smoothPointerX + (Math.random() - 0.5) * 0.2, 0.04, 0.96)
                    : 0.04 + Math.random() * 0.92;
                const { crestY } = this._crestAt(nx, this.time);
                this.sparks.push({
                    x: nx * this.w,
                    y: crestY + (Math.random() - 0.5) * 4,
                    vx: (Math.random() - 0.5) * 10,
                    vy: -5 - Math.random() * 11,
                    life: 0,
                    maxLife: 0.7 + Math.random() * 1.1,
                    warm: Math.random() > 0.52,
                });
            }
            for (let i = this.sparks.length - 1; i >= 0; i--) {
                const s = this.sparks[i];
                s.life += dt;
                if (s.life >= s.maxLife) {
                    this.sparks.splice(i, 1);
                    continue;
                }
                s.x += s.vx * dt;
                s.y += s.vy * dt;
            }
        }
        draw(ctx, reducedMotion) {
            const w = this.w;
            const h = this.h;
            if (!this.img || this.img.width !== w || this.img.height !== h) {
                this.img = ctx.createImageData(w, h);
            }
            const data = this.img.data;
            const t = reducedMotion ? 1.4 : this.time;
            const ptrX = this.smoothPointerX * w;
            const ptrY = this.smoothPointerY * h;
            const ptrStr = reducedMotion ? 0 : this.pointerStrength;

            for (let x = 0; x < w; x++) {
                const nx = x / w;
                const { crestY, hoverEnv, rippleEnergy, warpA, warpB } = this._crestAt(nx, t);
                const flareNoise = Math.sin(nx * 6.9 - t * 0.41 + warpA) * 0.5 + Math.cos(nx * 3.1 + t * 0.27 + warpB) * 0.5;
                const warmShift = clamp(0.45 + flareNoise * 0.45 + hoverEnv * 0.34 + rippleEnergy * 0.22, 0, 1);
                const pdx = (x - ptrX) / 24;

                for (let y = 0; y < h; y++) {
                    const idx = (y * w + x) * 4;
                    const thresh = (BAYER4[y & 3][x & 3] + 0.5) / 16;
                    const dist = y - crestY;
                    const bottomFade = clamp((h - 1 - y) / 9, 0, 1);
                    let intensity = dist < 0
                        ? Math.exp(dist * 0.16) * 0.85
                        : Math.max(0, 1 - dist / (h * 0.65)) * bottomFade;

                    // 2D Bayer-dithered cursor aurora halo around pointer
                    const pdy = (y - ptrY) / 16;
                    const cursorHalo = ptrStr * Math.exp(-(pdx * pdx + pdy * pdy) * 1.15) * 0.32 * bottomFade;
                    intensity = clamp(intensity + hoverEnv * 0.18 + rippleEnergy * 0.2 + cursorHalo + Math.max(0, flareNoise) * 0.08, 0, 1);

                    let r = 0, g = 0, b = 0, a = 0;
                    if (intensity > 0.08) {
                        const level = intensity * 3.85;
                        const step = Math.floor(level) + (level - Math.floor(level) > thresh ? 1 : 0);

                        if (step === 1) {
                            if (isLightTheme()) {
                                r = 30; g = 58; b = 138;
                            } else {
                                r = 28; g = 42; b = 74;
                            }
                            a = 255;
                        } else if (step === 2) {
                            r = Math.round(lerp(42, 74, warmShift));
                            g = Math.round(lerp(82, 76, warmShift));
                            b = Math.round(lerp(158, 168, warmShift));
                            a = 255;
                        } else if (step === 3) {
                            r = Math.round(lerp(86, 138, warmShift));
                            g = Math.round(lerp(152, 128, warmShift));
                            b = Math.round(lerp(244, 224, warmShift));
                            a = 255;
                        } else if (step >= 4) {
                            const peak = intensity > 0.93 && thresh < 0.28;
                            if (warmShift * intensity > 0.54 + thresh * 0.34) {
                                r = peak ? 252 : 236;
                                g = peak ? 206 : 168;
                                b = peak ? 148 : 114;
                            } else {
                                r = peak ? 212 : 162;
                                g = peak ? 236 : 208;
                                b = 255;
                            }
                            a = 255;
                        }
                    }
                    data[idx] = r;
                    data[idx + 1] = g;
                    data[idx + 2] = b;
                    data[idx + 3] = a;
                }
            }
            ctx.putImageData(this.img, 0, 0);

            // Stars brighten & bloom into plus-stars near cursor
            const pxOff = (this.smoothPointerX - 0.5) * 3;
            for (const st of this.stars) {
                if (st.y > h * 0.68) continue;
                const sx = Math.round(st.x + pxOff);
                const dx = sx - ptrX;
                const dy = st.y - ptrY;
                const nearCursor = ptrStr > 0.15 && (dx * dx + dy * dy) < 625;
                const tw = Math.sin(this.time * st.speed + st.phase);
                if (!nearCursor && tw < -0.3) continue;
                if (st.plus || nearCursor) {
                    drawPlusStar(ctx, sx, st.y, nearCursor ? PAL.starLav : st.color, nearCursor || tw > 0.72);
                } else {
                    px(ctx, sx, st.y, tw > 0.6 ? PAL.starHi : st.color);
                }
            }

            // Click morphing star-ring bursts
            for (const b of this.clickBursts) {
                const bt = b.life / b.maxLife;
                const r = lerp(b.r0, b.r1, easeOut(bt));
                const alpha = bt < 0.14 ? bt / 0.14 : clamp(1 - (bt - 0.14) / 0.86, 0, 1);
                drawMorphShape(ctx, b.x, b.y, r, {
                    fromKind: b.fromKind,
                    toKind: b.toKind,
                    morphT: bt,
                    rot: bt * 0.95,
                    color: b.color,
                    accent: b.accent,
                    alpha,
                    dotsOnly: bt > 0.55,
                    sparkleVertices: true,
                });
            }

            for (const s of this.sparks) {
                const lt = s.life / s.maxLife;
                const col = s.warm
                    ? (lt < 0.45 ? "#ffd4a3" : "#b87a52")
                    : (lt < 0.45 ? "#d8ecff" : "#5482c4");
                px(ctx, s.x, s.y, col);
            }
            this.dust.draw(ctx, false);
            this.miniSats.draw(ctx);
        }
    }

    // =========================================================================
    // 2. LEFT SKY: PERSISTENT ZERO-G SPACE DUST + POINTER MINI SATELLITES
    // =========================================================================
    class SpaceDustField {
        constructor(w = 150, h = 420, count = 38, seed = 707) {
            this.w = w;
            this.h = h;
            let s = seed;
            const rand = () => {
                s = (s * 1664525 + 1013904223) >>> 0;
                return s / 4294967296;
            };
            const palettePairs = [
                ["#58637c", "#8e9dbd"],
                ["#697694", "#aab8d6"],
                ["#736994", "#b8a8db"],
                ["#7c8ba8", "#ced8ec"],
            ];
            this.motes = [];
            for (let i = 0; i < count; i++) {
                const pair = palettePairs[Math.floor(rand() * palettePairs.length)];
                this.motes.push({
                    u: rand(),
                    v: rand(),
                    vx: (rand() - 0.5) * 4.2,
                    vy: (rand() - 0.5) * 3.0,
                    phase: rand() * Math.PI * 2,
                    freq: 0.4 + rand() * 0.8,
                    size: rand() > 0.85 ? 2 : 1,
                    dimColor: pair[0],
                    brightColor: pair[1],
                });
            }
            this.time = 0;
        }
        resize(w, h) {
            this.w = Math.max(60, Math.round(w));
            this.h = Math.max(120, Math.round(h));
        }
        update(dt, reducedMotion) {
            this.time += dt;
            if (reducedMotion) return;
            for (const m of this.motes) {
                const driftX = (m.vx + Math.sin(this.time * m.freq + m.phase) * 1.6) * dt;
                const driftY = (m.vy + Math.cos(this.time * m.freq * 0.8 + m.phase) * 1.4) * dt;
                m.u = (m.u + driftX / this.w + 1) % 1;
                m.v = (m.v + driftY / this.h + 1) % 1;
            }
        }
        draw(ctx, clear = false) {
            if (clear) ctx.clearRect(0, 0, this.w, this.h);
            const light = isLightTheme();
            for (const m of this.motes) {
                const shimmer = Math.sin(this.time * m.freq * 1.4 + m.phase);
                const x = Math.round(m.u * this.w);
                const y = Math.round(m.v * this.h);
                const col = light
                    ? (shimmer > 0.15 ? "#2563eb" : "#94a3b8")
                    : (shimmer > 0.15 ? m.brightColor : m.dimColor);
                px(ctx, x, y, col, m.size, m.size);
            }
        }
    }

    // =========================================================================
    // 2. UNIFIED SPACE STAGE: RIGHT LAUNCH -> LEFT SATELLITE DEPLOY -> CATCH
    // =========================================================================
    function smoothstep(edge0, edge1, x) {
        const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
        return t * t * (3 - 2 * t);
    }

    function easeInOutSine(t) {
        return 0.5 - 0.5 * Math.cos(Math.PI * t);
    }

    function bezierPoint(p0, p1, p2, p3, t) {
        const u = 1 - t;
        const tt = t * t;
        const uu = u * u;
        const uuu = uu * u;
        const ttt = tt * t;
        return {
            x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
            y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
        };
    }

    function bezierTangent(p0, p1, p2, p3, t) {
        const u = 1 - t;
        return {
            x: 3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x),
            y: 3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y),
        };
    }

    class ViewportLaunchScene {
        constructor(w = 660, h = 420, opts = {}) {
            this.w = w;
            this.h = h;
            this.leftW = Math.round(w * 0.22);
            this.rightX = Math.round(w * 0.78);
            this.loop = Boolean(opts.loop);
            this.clouds = new CloudSystem(110);
            this.dust = new SpaceDustField(w, h, 72, 808);
            this.miniSats = new MiniSatellitePool(8);
            this.rocketBuf = document.createElement("canvas");
            this.rocketBuf.width = 76;
            this.rocketBuf.height = 140;
            this.rocketCtx = this.rocketBuf.getContext("2d");
            this.upperBuf = document.createElement("canvas");
            this.upperBuf.width = 44;
            this.upperBuf.height = 76;
            this.upperCtx = this.upperBuf.getContext("2d");
            this.time = 0;
            this.phaseTime = 0;
            this.delay = Math.max(0, opts.startDelay || 0);
            this.duration = 14.5;
            this.sparksFired = false;
            this.deployFired = false;
            this.completed = false;
            this.pointerX = -1;
            this.pointerY = -1;
            this.pointerActive = false;
            this.constellationAlpha = 0;
        }
        setPointer(canvasX, canvasY) {
            this.pointerX = canvasX;
            this.pointerY = canvasY;
            this.pointerActive = true;
        }
        clearPointer() {
            this.pointerActive = false;
            this.pointerX = -1;
            this.pointerY = -1;
        }
        resize(w, h) {
            this.w = Math.max(240, Math.round(w));
            this.h = Math.max(200, Math.round(h));
            this.dust.resize(this.w, this.h);
        }
        setBounds(leftW, rightX) {
            this.leftW = Math.max(40, Math.round(leftW));
            this.rightX = Math.min(this.w - 40, Math.round(rightX));
        }
        spawnSatellite(canvasX, canvasY) {
            this.miniSats.spawn(canvasX, canvasY);
        }
        jumpTo(phaseFraction = 0) {
            this.phaseTime = clamp(phaseFraction, 0, 0.99) * this.duration;
            this.sparksFired = false;
            this.deployFired = false;
            this.completed = false;
            this.clouds.clear();
        }
        _metrics() {
            const padY = this.h - 4;
            const towerH = clamp(Math.round(this.h * 0.31), 90, 130);
            const towerTop = padY - towerH;
            const tw = 16;
            const rightSpan = Math.max(80, this.w - this.rightX);
            const catchX = this.rightX + clamp(Math.round(rightSpan * 0.52), 24, rightSpan - 46);
            const towerX = catchX + 22;
            const armY = padY - Math.round(towerH * 0.66);
            const catchBottomY = armY + 48; // topY + 6 pins align cleanly at armY
            const padBottomY = padY - 11;

            const satX = clamp(Math.round(this.leftW * 0.46), 32, Math.max(32, this.leftW - 34));
            const satY = clamp(Math.round(this.h * 0.20), 40, Math.max(46, Math.round(this.h * 0.25)));
            const deployX = clamp(satX + 30, 44, Math.max(44, this.leftW - 12));
            const deployY = satY + 46;
            const arcY = clamp(Math.min(satY - 12, 34), 24, 40);

            return {
                padY, towerTop, towerH, tw, towerX, catchX, armY, catchBottomY, padBottomY,
                satX, satY, deployX, deployY, arcY,
            };
        }
        _drawUpperStack(ctx, cx, bottomY, opts = {}) {
            const { fairing = true, throttle = 0, tilt = 0 } = opts;
            const w = 10;
            const x0 = Math.round(cx - w / 2);
            const lean = (dy) => Math.round(tilt * dy * 0.08);
            const curY = Math.round(bottomY);

            for (let dy = 0; dy < 15; dy++) {
                const y = curY - 15 + dy;
                const lx = x0 + lean(15 - dy);
                for (let dx = 0; dx < w; dx++) {
                    const c = dx === 0 || dx === w - 1 ? PAL.hullOut
                        : dx <= 2 ? PAL.hullHi
                        : dx <= 5 ? PAL.hullBright
                        : PAL.hullMid;
                    px(ctx, lx + dx, y, c);
                }
            }

            if (fairing) {
                const shape = [
                    [0, 10], [0, 10], [0, 10], [0, 10],
                    [1, 8], [1, 8], [2, 6], [2, 6],
                    [3, 4], [3, 4], [4, 2], [4, 2],
                ];
                for (let i = 0; i < shape.length; i++) {
                    const y = curY - 16 - i;
                    const lx = x0 + lean(18 + i);
                    const [ox, rw] = shape[i];
                    px(ctx, lx + ox, y, PAL.hullOut, rw, 1);
                    if (rw >= 6) {
                        px(ctx, lx + ox + 1, y, PAL.hullHi, 2, 1);
                        px(ctx, lx + ox + 3, y, PAL.hullBright, rw - 5, 1);
                    } else if (rw >= 4) {
                        px(ctx, lx + ox + 1, y, PAL.hullHi, rw - 2, 1);
                    } else {
                        px(ctx, lx + ox, y, PAL.hullHi, 1, 1);
                    }
                }
            }

            if (throttle > 0.04) {
                px(ctx, cx - 2, curY, PAL.finDark, 4, 2);
                drawPlume(ctx, cx, curY + 2, { throttle, vacuum: true, width: 5, maxLen: 26, time: this.time, tilt });
            }
        }
        _pose(p, reducedMotion) {
            const m = this._metrics();
            const pivotOffset = 34;

            if (reducedMotion) {
                return {
                    pivotX: m.catchX,
                    pivotY: m.catchBottomY - pivotOffset,
                    angle: 0,
                    throttle: 0,
                    finsOpen: 1,
                    armOpen: 0,
                    carriageOffset: 0,
                    caught: true,
                    hasUpper: false,
                    fairing: false,
                    showFreeUpper: false,
                    upperX: m.satX,
                    upperY: m.satY,
                    upperAngle: 0,
                    upperThrottle: 0,
                    upperFairing: false,
                    showFairings: false,
                    fairingT: 0,
                    fairingX: m.satX,
                    fairingY: m.satY,
                    fairingAngle: 0,
                    showSatellite: true,
                    satX: m.satX,
                    satY: m.satY,
                    satWing: 1,
                };
            }

            let pivotX = m.catchX;
            let pivotY = m.catchBottomY - pivotOffset;
            let angle = 0;
            let throttle = 0;
            let finsOpen = 0;
            let armOpen = 1;
            let carriageOffset = 0;
            let caught = false;
            let hasUpper = true;
            let fairing = true;
            let showFreeUpper = false;
            let upperX = m.deployX;
            let upperY = m.deployY - 20;
            let upperAngle = 0;
            let upperThrottle = 0;
            let upperFairing = true;
            let showFairings = false;
            let fairingT = 0;
            let fairingX = m.satX;
            let fairingY = m.satY;
            let fairingAngle = 0;
            let showSatellite = false;
            let satX = m.satX;
            let satY = m.satY;
            let satWing = 0;

            if (p < 0.08) {
                const t = p / 0.08;
                pivotX = m.catchX;
                pivotY = m.padBottomY - pivotOffset;
                throttle = t < 0.22 ? 0.28 : 1.0;
            } else if (p < 0.89) {
                // Continuous non-stopping orbital ascent -> exact-coordinate upper-stage sep -> continuous boost-back catch
                const tAir = (p - 0.08) / 0.81;
                const f = easeInOutSine(tAir);
                const splitF = 0.36;
                const sepStartP = 0.08 + 0.81 * (Math.acos(1 - 2 * splitF) / Math.PI); // Exact p when f === splitF

                const p0 = { x: m.catchX, y: m.padBottomY - pivotOffset };
                const p1 = { x: m.catchX - 14, y: Math.max(m.arcY + 8, 44) };
                const p2 = { x: m.deployX + 26, y: m.satY + 18 };
                const p3 = { x: m.deployX, y: m.deployY - pivotOffset };

                const q0 = p3;
                const q1 = {
                    x: Math.max(18, p3.x + ((1 - splitF) / splitF) * (p3.x - p2.x)),
                    y: Math.max(20, p3.y + ((1 - splitF) / splitF) * (p3.y - p2.y)),
                };
                const q2 = { x: m.catchX, y: Math.max(m.arcY + 8, 44) };
                const q3 = { x: m.catchX, y: m.catchBottomY - pivotOffset };

                const sepTan = bezierTangent(p0, p1, p2, p3, 1);
                const sepAngle = clamp(Math.atan2(sepTan.x, -sepTan.y), -1.6, 0);

                if (f < splitF) {
                    const u = f / splitF;
                    const pos = bezierPoint(p0, p1, p2, p3, u);
                    const tan = bezierTangent(p0, p1, p2, p3, u);
                    const rawLeftAngle = Math.atan2(tan.x, -tan.y);
                    const rampUp = smoothstep(0.02, 0.16, tAir);
                    pivotX = pos.x;
                    pivotY = pos.y;
                    angle = clamp(rawLeftAngle, -1.6, 0) * rampUp;
                    throttle = lerp(1.0, 0.42, smoothstep(0.24, splitF, f));
                } else {
                    const u = (f - splitF) / (1 - splitF);
                    const pos = bezierPoint(q0, q1, q2, q3, u);
                    const tan = bezierTangent(q0, q1, q2, q3, u);
                    const rawRightAngle = Math.atan2(Math.max(0, tan.x), Math.max(4, -tan.y * 0.5 + 8));
                    const flipBlend = smoothstep(splitF, splitF + 0.18, f);
                    const alignPad = 1 - smoothstep(0.72, 0.90, f);
                    pivotX = pos.x;
                    pivotY = pos.y;
                    angle = lerp(sepAngle, clamp(rawRightAngle, 0, 1.08), flipBlend) * alignPad;
                    finsOpen = easeOut(clamp((f - splitF) / 0.14, 0, 1));
                    hasUpper = false;
                    fairing = false;
                    throttle = u < 0.42
                        ? lerp(0.55, 0.25, u / 0.42)
                        : u < 0.85
                            ? lerp(0.25, 0.88, (u - 0.42) / 0.43)
                            : lerp(0.88, 0.22, (u - 0.85) / 0.15);
                    armOpen = u < 0.88 ? 1 : lerp(1, 0, easeOut((u - 0.88) / 0.12));

                    // Exact separated top stage starts directly from booster nose at splitF, deploys folded satellite cleanly left, then exits right-and-up off screen without overlapping satellite
                    const sepT = clamp((p - sepStartP) / 0.45, 0, 1);
                    const uStartX = p3.x + Math.sin(sepAngle) * 21;
                    const uStartY = p3.y - Math.cos(sepAngle) * 21;
                    const uRelX = Math.max(m.satX + 22, uStartX + 4);
                    const uRelY = Math.max(36, m.satY + 22);
                    const relPhase = 0.34;

                    if (sepT <= relPhase) {
                        const moveIn = easeOut(sepT / relPhase);
                        upperX = lerp(uStartX, uRelX, moveIn);
                        upperY = lerp(uStartY, uRelY, moveIn);
                        upperAngle = lerp(sepAngle, 0.18, smoothstep(0.0, relPhase, sepT));
                        upperThrottle = sepT > 0.04 ? 0.55 : 0;
                    } else {
                        const exitT = (sepT - relPhase) / (1 - relPhase);
                        const accel = Math.pow(exitT, 1.55);
                        const u0 = { x: uRelX, y: uRelY };
                        const u1 = { x: uRelX + 56, y: Math.max(12, uRelY - 52) };
                        const u2 = { x: Math.max(uRelX + 190, this.w * 0.52), y: -14 };
                        const u3 = { x: Math.max(uRelX + 340, this.w * 0.80), y: -76 };
                        const uPos = bezierPoint(u0, u1, u2, u3, accel);
                        const uTan = bezierTangent(u0, u1, u2, u3, accel);
                        upperX = uPos.x;
                        upperY = uPos.y;
                        upperAngle = lerp(0.18, clamp(Math.atan2(uTan.x, -uTan.y), 0.18, 1.15), smoothstep(0.0, 0.32, exitT));
                        upperThrottle = 0.95;
                    }

                    showFreeUpper = sepT < 0.99 && upperY > -68;
                    upperFairing = sepT < 0.14;

                    const bayX = upperX + Math.sin(upperAngle) * 24;
                    const bayY = upperY - Math.cos(upperAngle) * 24;
                    fairingX = bayX;
                    fairingY = bayY;
                    fairingAngle = upperAngle;

                    if (sepT >= 0.12 && sepT < 0.36) {
                        showFairings = true;
                        fairingT = (sepT - 0.12) / 0.24;
                    }
                    if (sepT >= 0.10) {
                        const emerge = easeOut(clamp((sepT - 0.10) / (relPhase - 0.10), 0, 1));
                        const wingReveal = smoothstep(relPhase + 0.04, 0.78, sepT);
                        showSatellite = true;
                        satX = lerp(bayX, m.satX, emerge) + Math.sin(this.time * 0.85) * 1.2 * wingReveal;
                        satY = lerp(bayY, m.satY, emerge) + Math.cos(this.time * 1.05) * 1.0 * wingReveal;
                        satWing = wingReveal;
                    }
                }
            } else {
                const t = clamp((p - 0.89) / 0.11, 0, 1);
                caught = true;
                finsOpen = 1;
                hasUpper = false;
                fairing = false;
                armOpen = 0;
                const spring = Math.sin(t * 16) * Math.exp(-t * 8.5) * 2.5;
                carriageOffset = this.completed ? 0 : Math.round(spring);
                pivotX = m.catchX;
                pivotY = m.catchBottomY + carriageOffset - pivotOffset;
                throttle = t < 0.08 ? lerp(0.2, 0, t / 0.08) : 0;

                showSatellite = true;
                satX = m.satX + Math.sin(this.time * 0.85) * 1.2;
                satY = m.satY + Math.cos(this.time * 1.05) * 1.0;
                satWing = 1;
            }

            return {
                pivotX, pivotY, angle, throttle, finsOpen, armOpen, carriageOffset,
                caught, hasUpper, fairing, showFreeUpper, upperX, upperY, upperAngle, upperThrottle, upperFairing,
                showFairings, fairingT, fairingX, fairingY, fairingAngle, showSatellite, satX, satY, satWing,
            };
        }
        update(dt, reducedMotion) {
            this.time += dt;
            this.dust.update(dt, reducedMotion);
            this.miniSats.update(dt, reducedMotion);
            if (reducedMotion) return;
            if (this.delay > 0) {
                this.delay = Math.max(0, this.delay - dt);
                return;
            }
            if (!this.loop && this.completed) {
                this.clouds.update(dt);
                return;
            }

            const prevP = this.phaseTime / this.duration;
            this.phaseTime += dt;
            if (this.phaseTime >= this.duration) {
                if (this.loop) {
                    this.phaseTime %= this.duration;
                    this.sparksFired = false;
                    this.deployFired = false;
                } else {
                    this.phaseTime = this.duration;
                    this.completed = true;
                }
            }
            const p = this.phaseTime / this.duration;
            if (this.loop && p < prevP) {
                this.sparksFired = false;
                this.deployFired = false;
            }

            const m = this._metrics();
            const pose = this._pose(p, false);
            const bottomY = pose.pivotY + 34;

            if (p < 0.08) {
                const t = p / 0.08;
                if (t > 0.18 && Math.random() < dt * 24) {
                    const dir = Math.random() > 0.45 ? 1 : -1;
                    this.clouds.spawn({
                        x: m.catchX + (Math.random() - 0.5) * 8,
                        y: m.padY - 2,
                        vx: dir * (20 + Math.random() * 24),
                        vy: -4 - Math.random() * 9,
                        r0: 2,
                        r1: 6,
                        maxLife: 1.0,
                        kind: "cloud",
                    });
                }
            } else if (p < 0.89) {
                const tAir = (p - 0.08) / 0.81;
                if (tAir > 0.30 && !this.deployFired) {
                    this.deployFired = true;
                    for (let i = 0; i < 10; i++) {
                        this.clouds.spawn({
                            x: pose.pivotX + (Math.random() - 0.5) * 8,
                            y: pose.pivotY - 28,
                            vx: (Math.random() - 0.5) * 32,
                            vy: (Math.random() - 0.5) * 18,
                            maxLife: 0.52,
                            kind: "rcs",
                        });
                    }
                }
                if ((bottomY > m.padY - 88 && (tAir < 0.25 || tAir > 0.72)) && Math.random() < dt * 20) {
                    const dir = Math.random() > 0.5 ? 1 : -1;
                    this.clouds.spawn({
                        x: m.catchX + (Math.random() - 0.5) * 10,
                        y: m.padY - 2,
                        vx: dir * (20 + Math.random() * 24),
                        vy: -4 - Math.random() * 8,
                        r0: 2.2,
                        r1: 6.0,
                        maxLife: 0.95,
                        kind: "cloud",
                    });
                } else if (Math.random() < dt * 15) {
                    const nozX = pose.pivotX - Math.sin(pose.angle) * 35;
                    const nozY = pose.pivotY + Math.cos(pose.angle) * 35;
                    this.clouds.spawn({
                        x: nozX + (Math.random() - 0.5) * 3,
                        y: nozY + (Math.random() - 0.5) * 3,
                        vx: -Math.sin(pose.angle) * 13 + (Math.random() - 0.5) * 4,
                        vy: Math.cos(pose.angle) * 13 + (Math.random() - 0.5) * 4,
                        r0: 1.3,
                        r1: 3.2,
                        maxLife: 0.68,
                        kind: "cloud",
                    });
                }
            } else {
                if (!this.sparksFired) {
                    this.sparksFired = true;
                    for (let i = 0; i < 8; i++) {
                        this.clouds.spawn({
                            x: m.catchX + (i % 2 === 0 ? -6 : 6),
                            y: m.armY,
                            vx: (Math.random() - 0.5) * 30,
                            vy: -10 - Math.random() * 14,
                            maxLife: 0.38,
                            kind: "spark",
                            gravity: 90,
                        });
                    }
                }
            }

            this.clouds.update(dt);
            const targetAlpha = this.pointerActive && !reducedMotion ? 1 : 0;
            const rate = targetAlpha ? 12 : 16;
            this.constellationAlpha += (targetAlpha - this.constellationAlpha) * Math.min(1, dt * rate);
            if (!this.pointerActive && this.constellationAlpha < 0.02) this.constellationAlpha = 0;
        }
        draw(ctx, reducedMotion) {
            ctx.clearRect(0, 0, this.w, this.h);
            this.dust.draw(ctx, false);

            // Clip rockets/plumes & constellations to the left & right side margins
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 0, this.leftW, this.h);
            ctx.rect(this.rightX, 0, this.w - this.rightX, this.h);
            ctx.clip();

            // Interactive side-sky star constellation lines near cursor
            const onMargin = this.pointerX >= 0 && (this.pointerX < this.leftW || this.pointerX > this.rightX);
            if (this.constellationAlpha > 0.04 && onMargin && !reducedMotion) {
                const inLeft = this.pointerX < this.leftW;
                const nearest = [];
                for (const m of this.dust.motes) {
                    const sx = m.u * this.w;
                    if (inLeft ? sx >= this.leftW : sx <= this.rightX) continue;
                    const sy = m.v * this.h;
                    const d2 = (sx - this.pointerX) ** 2 + (sy - this.pointerY) ** 2;
                    if (d2 < 7800) nearest.push({ sx, sy, d2 });
                }
                nearest.sort((a, b) => a.d2 - b.d2);
                const picks = nearest.slice(0, 3);
                if (picks.length > 0) {
                    const light = isLightTheme();
                    ctx.save();
                    ctx.globalAlpha = 0.28 * this.constellationAlpha;
                    ctx.strokeStyle = light ? "#2563eb" : "#6ea8fe";
                    ctx.lineWidth = 1;
                    ctx.setLineDash([2, 3]);
                    ctx.beginPath();
                    for (const pt of picks) {
                        ctx.moveTo(Math.round(this.pointerX), Math.round(this.pointerY));
                        ctx.lineTo(Math.round(pt.sx), Math.round(pt.sy));
                    }
                    ctx.stroke();
                    ctx.setLineDash([]);
                    ctx.globalAlpha = 0.65 * this.constellationAlpha;
                    for (const pt of picks) {
                        drawPlusStar(ctx, pt.sx, pt.sy, light ? "#2563eb" : "#a8cfff", !light);
                    }
                    ctx.restore();
                }
            }

            const m = this._metrics();
            const p = reducedMotion ? 1.0 : this.phaseTime / this.duration;
            const pose = this._pose(p, reducedMotion);

            if (pose.showSatellite) {
                drawPixelSatellite(ctx, Math.round(pose.satX), Math.round(pose.satY), pose.satWing, this.time);
            }

            if (pose.showFairings) {
                const fxSpread = easeOut(pose.fairingT) * 11;
                const fyDrift = pose.fairingT * 7;
                ctx.save();
                ctx.translate(Math.round(pose.fairingX), Math.round(pose.fairingY));
                ctx.rotate(pose.fairingAngle);
                px(ctx, -6 - fxSpread, -4 + fyDrift, PAL.hullBright, 3, 9);
                px(ctx, 3 + fxSpread, -4 + fyDrift, PAL.hullMid, 3, 9);
                ctx.restore();
            }

            if (pose.showFreeUpper) {
                const uctx = this.upperCtx;
                uctx.clearRect(0, 0, this.upperBuf.width, this.upperBuf.height);
                this._drawUpperStack(uctx, 22, 42, {
                    fairing: pose.upperFairing,
                    throttle: pose.upperThrottle,
                    tilt: 0,
                });
                ctx.save();
                ctx.translate(Math.round(pose.upperX), Math.round(pose.upperY));
                ctx.rotate(pose.upperAngle);
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(this.upperBuf, -22, -42);
                ctx.restore();
            }

            px(ctx, m.catchX - 18, m.padY, m.tw + 44, 2, PAL.padConcrete);
            px(ctx, m.catchX - 15, m.padY - 1, m.tw + 38, 1, PAL.padDeck);

            const bottomY = pose.pivotY + 34;
            if (pose.throttle > 0.2 && Math.abs(pose.pivotX - m.catchX) < 28 && bottomY > m.padY - 90) {
                px(ctx, m.catchX - 14, m.padY - 1, PAL.flameAmber, 28, 1);
                px(ctx, m.catchX - 7, m.padY - 2, PAL.flameGold, 14, 1);
            }

            px(ctx, m.catchX - 11, m.padY - 10, PAL.towerDark, 22, 10);
            px(ctx, m.catchX - 10, m.padY - 11, PAL.padEdge, 20, 2);
            px(ctx, m.catchX - 5, m.padY - 8, PAL.sky0, 10, 8);

            px(ctx, m.towerX, m.towerTop, PAL.towerDark, m.tw, m.padY - m.towerTop);
            px(ctx, m.towerX, m.towerTop, PAL.towerMid, 2, m.padY - m.towerTop);
            px(ctx, m.towerX + m.tw - 2, m.towerTop, PAL.towerMid, 2, m.padY - m.towerTop);
            for (let y = m.towerTop + 4; y < m.padY - 8; y += 10) {
                px(ctx, m.towerX + 2, y, PAL.towerLight, m.tw - 4, 1);
                for (let s = 0; s < 9; s++) {
                    const dx = Math.round((s / 9) * (m.tw - 5));
                    px(ctx, m.towerX + 2 + dx, y + s, PAL.towerMid, 1, 1);
                    px(ctx, m.towerX + m.tw - 3 - dx, y + s, PAL.towerMid, 1, 1);
                }
            }
            px(ctx, m.towerX - 1, m.towerTop - 2, PAL.towerLight, m.tw + 2, 2);
            px(ctx, m.towerX + 7, m.towerTop - 10, PAL.towerHi, 2, 8);
            const beaconCol = pose.caught ? PAL.ok : Math.sin(this.time * 4) > 0 ? PAL.red : PAL.towerDark;
            px(ctx, m.towerX + 7, m.towerTop - 12, beaconCol, 2, 2);

            const armY = m.armY + pose.carriageOffset;
            const carriageX = m.towerX - 4;
            px(ctx, carriageX, armY - 4, PAL.towerHi, 5, 10);

            const spread = Math.round(pose.armOpen * 10);
            const armStartX = m.towerX - 3;
            const armEndX = m.catchX - 10;
            const steps = Math.abs(armEndX - armStartX);

            const farTipY = armY - 4 - Math.round(spread * 0.72);
            for (let s = 0; s <= steps; s++) {
                const t = s / steps;
                const ax = armStartX - s;
                const ay = Math.round(lerp(armY - 1, farTipY, t));
                px(ctx, ax, ay, PAL.armDark, 1, 2);
            }

            if (Math.abs(pose.angle) <= 0.015) {
                const bx = Math.round(pose.pivotX);
                const by = Math.round(pose.pivotY + 34);
                drawSuperHeavy(ctx, bx, by, {
                    height: 54,
                    width: 10,
                    finsOpen: pose.finsOpen,
                    hasPins: true,
                    throttle: pose.throttle,
                    tilt: 0,
                    time: this.time,
                    plumeFloorY: Math.abs(bx - m.catchX) < 32 ? m.padY : Infinity,
                });
                if (pose.hasUpper) {
                    this._drawUpperStack(ctx, bx, by - 55, { fairing: pose.fairing, throttle: 0, tilt: 0 });
                }
            } else {
                const rctx = this.rocketCtx;
                rctx.clearRect(0, 0, this.rocketBuf.width, this.rocketBuf.height);
                drawSuperHeavy(rctx, 38, 100, {
                    height: 54,
                    width: 10,
                    finsOpen: pose.finsOpen,
                    hasPins: true,
                    throttle: pose.throttle,
                    tilt: 0,
                    time: this.time,
                    plumeFloorY: Infinity,
                });
                if (pose.hasUpper) {
                    this._drawUpperStack(rctx, 38, 45, { fairing: pose.fairing, throttle: 0, tilt: 0 });
                }
                ctx.save();
                ctx.translate(Math.round(pose.pivotX), Math.round(pose.pivotY));
                ctx.rotate(pose.angle);
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(this.rocketBuf, -38, -66);
                ctx.restore();
            }

            const nearTipY = armY + 2 + Math.round(spread * 0.72);
            for (let s = 0; s <= steps; s++) {
                const t = s / steps;
                const ax = armStartX - s;
                const ay = Math.round(lerp(armY + 2, nearTipY, t));
                px(ctx, ax, ay, PAL.armMid, 1, 2);
                if (s > 12 && s < steps - 4) px(ctx, ax, ay, PAL.armHi, 1, 1);
            }

            if (pose.caught) {
                px(ctx, m.catchX - 7, armY, PAL.ok, 2, 2);
                px(ctx, m.catchX + 5, armY, PAL.ok, 2, 2);
            }

            this.clouds.draw(ctx);
            ctx.restore();
            this.miniSats.draw(ctx);
        }
    }

    // =========================================================================
    // 4. INTERACTIVE BAYER-DITHERED PIXEL EARTH FOOTER (240x68)
    // =========================================================================
    class FooterGlobeScene {
        constructor(w = 240, h = 68) {
            this.w = w;
            this.h = h;
            this.time = 0;
            this.spin = 0.6;
            this.pointerX = 0.5;
            this.pulses = [];
            this.beacons = [];
            this.miniSats = new MiniSatellitePool(6);
            this.stars = createStars(w, h, 16, 909);
            this.img = null;
        }
        setPointer(u) {
            this.pointerX = clamp(u, 0, 1);
        }
        spawnSatellite(u, v) {
            this.miniSats.spawn(u * this.w, v * this.h);
        }
        triggerPulse() {
            this.pulses.push({ t: 0, max: 1.45 });
            if (this.pulses.length > 4) this.pulses.shift();
            this.beacons.push({ x: this.w * 0.5, y: 12, vy: -28, t: 0, max: 0.72 });
            if (this.beacons.length > 4) this.beacons.shift();
        }
        update(dt, reducedMotion) {
            this.time += dt;
            this.miniSats.update(dt, reducedMotion);
            if (!reducedMotion) this.spin += dt * 0.14;
            for (let i = this.pulses.length - 1; i >= 0; i--) {
                this.pulses[i].t += dt;
                if (this.pulses[i].t >= this.pulses[i].max) this.pulses.splice(i, 1);
            }
            for (let i = this.beacons.length - 1; i >= 0; i--) {
                const b = this.beacons[i];
                b.t += dt;
                b.y += b.vy * dt;
                if (b.t >= b.max) this.beacons.splice(i, 1);
            }
        }
        draw(ctx, reducedMotion) {
            const w = this.w;
            const h = this.h;
            if (!this.img || this.img.width !== w || this.img.height !== h) {
                this.img = ctx.createImageData(w, h);
            }
            const data = this.img.data;

            const cx = w * 0.5;
            const R = Math.round(w * 0.62);
            const cy = R + 12;

            // Real UTC solar angle mapped to Surat, India (IST = UTC + 5.5)
            const now = new Date();
            const istHours = ((now.getUTCHours() + now.getUTCMinutes() / 60 + 5.5) % 24 + 24) % 24;
            const solarAngle = ((istHours - 12) / 12) * Math.PI;
            const lightTilt = (this.pointerX - 0.5) * 0.45;
            const sunDirX = -Math.sin(solarAngle) * 0.68 + lightTilt;
            const sunDirY = -0.44;
            const sunDirZ = Math.cos(solarAngle) * 0.58;

            for (let y = 0; y < h; y++) {
                const dy = y - cy;
                const bottomFade = clamp((h - 1 - y) / 10, 0, 1);
                for (let x = 0; x < w; x++) {
                    const idx = (y * w + x) * 4;
                    const dx = x - cx;
                    const d2 = dx * dx + dy * dy;
                    const r2 = R * R;
                    const thresh = (BAYER4[y & 3][x & 3] + 0.5) / 16;

                    let r = 0, g = 0, b = 0, a = 0;

                    if (d2 <= r2) {
                        const nz = Math.sqrt(Math.max(0, r2 - d2)) / R;
                        const nx = dx / R;
                        const ny = dy / R;

                        const lon = Math.atan2(nx, nz) + this.spin;
                        const lat = Math.asin(clamp(ny, -1, 1));
                        const continentNoise =
                            Math.sin(lon * 2.3 + Math.cos(lat * 2.5)) * 0.55 +
                            Math.cos(lon * 4.1 - lat * 3.4) * 0.32 +
                            Math.sin(lon * 7.2 + lat * 5.1) * 0.18;
                        const isLand = continentNoise > 0.16;

                        const sunRaw = nx * sunDirX + ny * sunDirY + nz * sunDirZ;
                        const sun = clamp(sunRaw * 0.85 + 0.24, 0.08, 1);
                        const limb = Math.pow(1 - nz, 2.2) * 0.48;
                        const lum = clamp((sun * 0.82 + limb) * bottomFade, 0, 1);

                        const level = lum * 3.85;
                        const step = Math.floor(level) + (level - Math.floor(level) > thresh ? 1 : 0);

                        if (step > 0) {
                            a = 255;
                            if (isLand) {
                                if (step === 1) { r = 46; g = 82; b = 136; }
                                else if (step === 2) { r = 92; g = 148; b = 214; }
                                else if (step === 3) { r = 156; g = 204; b = 248; }
                                else { r = 214; g = 236; b = 255; }
                            } else {
                                if (step === 1) { r = 18; g = 34; b = 68; }
                                else if (step === 2) { r = 30; g = 64; b = 128; }
                                else if (step === 3) { r = 56; g = 116; b = 206; }
                                else { r = 112; g = 176; b = 248; }
                            }
                        } else if (isLightTheme()) {
                            r = 214; g = 222; b = 236; a = 255;
                        } else {
                            r = 10; g = 10; b = 10; a = 255;
                        }
                    } else if (d2 <= (R + 4) * (R + 4)) {
                        const d = Math.sqrt(d2) - R;
                        const halo = clamp((1 - d / 4) * 0.42 * bottomFade, 0, 1);
                        if (halo > thresh) {
                            r = 46; g = 88; b = 158; a = 255;
                        }
                    }

                    data[idx] = r;
                    data[idx + 1] = g;
                    data[idx + 2] = b;
                    data[idx + 3] = a;
                }
            }
            ctx.putImageData(this.img, 0, 0);

            for (const st of this.stars) {
                if (st.y > 22) continue;
                const tw = Math.sin(this.time * st.speed + st.phase);
                if (tw < 0.1) continue;
                px(ctx, st.x, st.y, tw > 0.7 ? PAL.starHi : st.color);
            }

            // Continuous full-width grazing Earth satellite orbit (enters off-left, exits off-right — never vanishes mid-sky)
            const satOrb = reducedMotion ? 0.44 : (this.time * 0.08) % 1;
            const satAng = lerp(-0.82, 0.82, satOrb);
            const sx = cx + Math.sin(satAng) * (R + 10);
            const sy = cy - Math.cos(satAng) * (R + 10) + 1;
            const blink = Math.sin(this.time * 4) > 0.2;
            drawMiniSatellite(ctx, sx, sy, 1, 0.95, blink);

            for (const pulse of this.pulses) {
                const pt = pulse.t / pulse.max;
                const rad = Math.round(6 + easeOut(pt) * 44);
                const col = pt < 0.4 ? "#b8dcff" : pt < 0.75 ? "#6ea8fe" : "#3a5a96";
                for (let a = -12; a <= 12; a++) {
                    const ang = (a / 12) * Math.PI * 0.55;
                    const pxX = Math.round(cx + Math.sin(ang) * rad);
                    const pxY = Math.round(14 - Math.cos(ang) * (rad * 0.45));
                    if (pxY >= 1 && pxY < h) px(ctx, pxX, pxY, col);
                }
            }

            for (const b of this.beacons) {
                const bt = b.t / b.max;
                const bx = Math.round(b.x);
                const by = Math.round(b.y);
                if (by >= 0 && by < h) {
                    px(ctx, bx, by, bt < 0.5 ? "#fafafa" : "#54a2ff");
                    if (by + 2 < h) px(ctx, bx, by + 2, "#3b82f6");
                }
            }

            this.miniSats.draw(ctx);
        }
    }

    window.PixelRocket = {
        OrbitalBannerScene,
        ViewportLaunchScene,
        FooterGlobeScene,
    };
})();
