(() => {
    "use strict";

    // Harmonized portfolio + pixel-sprite palette (#0b0c0e, #121315, #adc2b4, soft space blues/lavenders)
    const PAL = {
        sky0: "#090a0d",
        sky1: "#0c0e13",
        sky2: "#10141c",
        sky3: "#141a24",
        starDim: "#363e4f",
        starMid: "#6c7b99",
        starHi: "#d9e2f2",
        starLav: "#b99ed0",
        planetDark: "#241d33",
        planetMid: "#392e4f",
        planetHi: "#564673",
        planetRing: "#7b6899",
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
        seaDeep: "#0e1622",
        seaMid: "#142032",
        seaTop: "#1d2d45",
        seaCrest: "#4f6d96",
        seaFoam: "#9db8db",
        ok: "#adc2b4",
        warn: "#e5b884",
        red: "#e06666",
    };

    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
    const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const easeInQuad = (t) => clamp(t, 0, 1) * clamp(t, 0, 1);

    function px(ctx, x, y, color, w = 1, h = 1) {
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    }

    // Crisp pixel circle / rounded cloud puff (no blurry anti-aliasing)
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
                y: Math.floor(rand() * (h - 28)),
                phase: rand() * Math.PI * 2,
                speed: 0.9 + rand() * 1.4,
                plus: rand() > 0.84,
                color: rand() > 0.72 ? PAL.starLav : rand() > 0.4 ? PAL.starMid : PAL.starDim,
            });
        }
        return stars;
    }

    function drawSky(ctx, w, h, stars, time, spaceFactor = 0, transparent = false) {
        if (transparent) {
            ctx.clearRect(0, 0, w, h);
        } else {
            const b1 = Math.floor(h * 0.42);
            const b2 = Math.floor(h * 0.74);
            const b3 = Math.floor(h * 0.9);
            ctx.fillStyle = PAL.sky0;
            ctx.fillRect(0, 0, w, b1);
            ctx.fillStyle = spaceFactor > 0.55 ? PAL.sky0 : PAL.sky1;
            ctx.fillRect(0, b1, w, b2 - b1);
            ctx.fillStyle = spaceFactor > 0.7 ? PAL.sky1 : PAL.sky2;
            ctx.fillRect(0, b2, w, b3 - b2);
            ctx.fillStyle = spaceFactor > 0.8 ? PAL.sky1 : PAL.sky3;
            ctx.fillRect(0, b3, w, h - b3);
        }

        for (const st of stars) {
            const tw = Math.sin(time * st.speed + st.phase);
            if (tw < -0.45 && spaceFactor < 0.35) continue;
            if (transparent && tw < 0.25) continue;
            if (st.plus) {
                drawPlusStar(ctx, st.x, st.y, st.color, tw > 0.78);
            } else {
                px(ctx, st.x, st.y, tw > 0.7 ? PAL.starHi : st.color);
            }
        }
    }

    function drawDistantPlanet(ctx, cx, cy, r = 9) {
        for (let dy = -r; dy <= r; dy++) {
            for (let dx = -r; dx <= r; dx++) {
                if (dx * dx + dy * dy <= r * r) {
                    const col = dx + dy < -3 ? PAL.planetHi : dx + dy < 4 ? PAL.planetMid : PAL.planetDark;
                    px(ctx, cx + dx, cy + dy, col);
                }
            }
        }
        for (let a = -r - 6; a <= r + 6; a++) {
            const ry = Math.round(a * -0.28);
            if (Math.abs(a) > r - 1 || ry >= 1) {
                px(ctx, cx + a, cy + ry + 1, PAL.planetRing);
            }
        }
    }

    // Clean pixel-art cloud & plume particle system (rounded puffs + crisp embers, zero messy confetti)
    class CloudSystem {
        constructor(max = 90) {
            this.items = [];
            this.max = max;
        }
        clear() {
            this.items.length = 0;
        }
        spawn(p) {
            if (this.items.length >= this.max) {
                this.items.shift();
            }
            this.items.push({
                x: p.x,
                y: p.y,
                vx: p.vx || 0,
                vy: p.vy || 0,
                life: 0,
                maxLife: p.maxLife || 0.9,
                r0: p.r0 ?? 2,
                r1: p.r1 ?? 5,
                kind: p.kind || "cloud", // "cloud" | "rcs" | "spark" | "water"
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
                } else if (p.kind === "water") {
                    const r = lerp(p.r0, p.r1, easeOut(t)) * (1 - t * 0.45);
                    if (r < 0.7) continue;
                    pxDisc(ctx, p.x, p.y, r, t < 0.4 ? PAL.seaFoam : PAL.seaCrest);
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

    // Smooth, tapered pixel exhaust plume with clean Mach diamonds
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

            // Clean tapered silhouette (and sideways flare right at deck impact)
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

            // Mach shock diamonds along centerline
            const diamond = !vacuum && p < 0.72 && (dy % 7 <= 1);
            if (p < 0.28 || diamond) {
                const cw = Math.max(1, Math.round(halfW * (diamond ? 0.55 : 0.65)));
                px(ctx, cx + driftX - Math.floor(cw / 2), py, vacuum ? PAL.vacCore : PAL.flameCore, cw, 1);
            }
        }
    }

    // Crisp 12px-wide Super Heavy Booster sprite with 3-tone cylindrical shading, fins, pins & legs
    function drawSuperHeavy(ctx, cx, bottomY, opts = {}) {
        const {
            height = 68,
            width = 12,
            finsOpen = 1,
            legsOpen = 0,
            hasPins = true,
            throttle = 0,
            tilt = 0,
            time = 0,
            plumeFloorY = Infinity,
        } = opts;

        const x0 = Math.round(cx - width / 2);
        const topY = Math.round(bottomY - height);
        const lean = (y) => Math.round(tilt * ((bottomY - y) / height) * 4);

        // Main stainless steel fuselage
        for (let dy = 0; dy < height - 3; dy++) {
            const y = topY + dy;
            const lx = x0 + lean(y);
            const isHotStage = dy >= 2 && dy <= 7;
            const isRing = dy === 21 || dy === 43;

            for (let dx = 0; dx < width; dx++) {
                let col;
                if (dx === 0 || dx === width - 1) col = PAL.hullOut;
                else if (isHotStage) col = dx % 2 === 0 ? PAL.hullOut : PAL.finDark;
                else if (isRing) col = PAL.hullShadow;
                else if (dx === 1 || dx === 2) col = PAL.hullHi;
                else if (dx <= 5) col = PAL.hullBright;
                else if (dx <= 8) col = PAL.hullMid;
                else col = PAL.hullShadow;
                px(ctx, lx + dx, y, col);
            }
        }

        // Top stainless lip
        const tl = lean(topY);
        px(ctx, x0 + tl + 1, topY - 1, PAL.hullBright, width - 2, 1);

        // Dark aerodynamic chine along right-center
        for (let dy = 11; dy < height - 6; dy++) {
            px(ctx, x0 + lean(topY + dy) + 7, topY + dy, PAL.hullOut, 1, 1);
        }

        // Catch pins
        if (hasPins) {
            const py = topY + 7;
            const pl = lean(py);
            px(ctx, x0 + pl - 2, py, PAL.armHi, 2, 2);
            px(ctx, x0 + pl + width, py, PAL.armHi, 2, 2);
        }

        // Waffle grid fins
        const fy = topY + 11;
        const fl = lean(fy);
        if (finsOpen > 0.25) {
            const fw = finsOpen > 0.7 ? 5 : 3;
            // Left grid fin
            px(ctx, x0 + fl - fw, fy, PAL.finMid, fw, 4);
            px(ctx, x0 + fl - fw, fy, PAL.finHi, fw, 1);
            px(ctx, x0 + fl - fw + 1, fy + 1, PAL.hullOut, Math.max(1, fw - 2), 2);
            // Right grid fin
            px(ctx, x0 + fl + width, fy, PAL.finMid, fw, 4);
            px(ctx, x0 + fl + width, fy, PAL.finHi, fw, 1);
            px(ctx, x0 + fl + width + 1, fy + 1, PAL.hullOut, Math.max(1, fw - 2), 2);
        } else {
            px(ctx, x0 + fl - 1, fy, PAL.finDark, 1, 5);
            px(ctx, x0 + fl + width, fy, PAL.finDark, 1, 5);
        }

        // Articulated landing legs (for Drone Ship)
        if (legsOpen > 0.08) {
            const spread = Math.round(legsOpen * 8);
            const drop = Math.round(legsOpen * 5);
            const attachY = bottomY - 9;
            for (let s = 0; s <= spread; s++) {
                const t = spread === 0 ? 1 : s / spread;
                const ly = Math.round(lerp(attachY, bottomY + drop - 1, t));
                px(ctx, x0 + 1 - s, ly, PAL.hullOut, 2, 2);
                px(ctx, x0 + 1 - s, ly, PAL.finHi, 1, 1);
                px(ctx, x0 + width - 3 + s, ly, PAL.hullOut, 2, 2);
                px(ctx, x0 + width - 2 + s, ly, PAL.finHi, 1, 1);
            }
            // Strut brace
            if (legsOpen > 0.55) {
                const midS = Math.round(spread * 0.55);
                px(ctx, x0 + 1 - midS, bottomY - 3, PAL.finMid, midS, 1);
                px(ctx, x0 + width - 1, bottomY - 3, PAL.finMid, midS, 1);
            }
            if (legsOpen > 0.85) {
                px(ctx, x0 - spread, bottomY + drop, PAL.armHi, 3, 1);
                px(ctx, x0 + width + spread - 3, bottomY + drop, PAL.armHi, 3, 1);
            }
        }

        // Raptor engine skirt & 3 visible bells
        px(ctx, x0 + 1, bottomY - 3, PAL.hullOut, width - 2, 3);
        px(ctx, x0 + 2, bottomY, PAL.finHi, 2, 2);
        px(ctx, x0 + 5, bottomY, PAL.armHi, 2, 2);
        px(ctx, x0 + 8, bottomY, PAL.finHi, 2, 2);

        drawPlume(ctx, cx, bottomY + 2, { throttle, width: 6, maxLen: 36, time, tilt, floorY: plumeFloorY });
    }

    // Clean 2-Stage Orbital Rocket with proper ogive fairing & satellite payload
    function drawOrbitalVehicle(ctx, cx, bottomY, opts = {}) {
        const {
            stage1 = true,
            stage2 = true,
            fairing = true,
            throttle = 0,
            vacuum = false,
            tilt = 0,
            time = 0,
        } = opts;

        const w = 10;
        const x0 = Math.round(cx - w / 2);
        let curY = Math.round(bottomY);
        const lean = (dy) => Math.round(tilt * dy * 0.08);

        if (stage1) {
            for (let dy = 0; dy < 38; dy++) {
                const y = curY - 38 + dy;
                const lx = x0 + lean(38 - dy);
                const isLegs = dy > 28;
                for (let dx = 0; dx < w; dx++) {
                    const c = dx === 0 || dx === w - 1 ? PAL.hullOut
                        : isLegs && (dx === 1 || dx === w - 2) ? PAL.finDark
                        : dx <= 2 ? PAL.hullHi
                        : dx <= 5 ? PAL.hullBright
                        : dx <= 7 ? PAL.hullMid
                        : PAL.hullShadow;
                    px(ctx, lx + dx, y, c);
                }
            }
            // Carbon interstage
            px(ctx, x0 + lean(38), curY - 41, PAL.hullOut, w, 3);
            px(ctx, x0 + lean(38) + 2, curY - 40, PAL.finMid, 4, 1);
            curY -= 41;
        }

        if (stage2) {
            for (let dy = 0; dy < 16; dy++) {
                const y = curY - 16 + dy;
                const lx = x0 + lean(54 - dy);
                for (let dx = 0; dx < w; dx++) {
                    const c = dx === 0 || dx === w - 1 ? PAL.hullOut
                        : dx <= 2 ? PAL.hullHi
                        : dx <= 5 ? PAL.hullBright
                        : PAL.hullMid;
                    px(ctx, lx + dx, y, c);
                }
            }
            curY -= 16;
        }

        if (fairing) {
            // Smooth 16px ogive fairing
            const shape = [
                [0, 10], [0, 10], [0, 10], [0, 10], [0, 10], [0, 10],
                [1, 8], [1, 8], [1, 8],
                [2, 6], [2, 6], [2, 6],
                [3, 4], [3, 4],
                [4, 2], [4, 2],
            ];
            for (let i = 0; i < shape.length; i++) {
                const y = curY - 1 - i;
                const lx = x0 + lean(60 + i);
                const [ox, rw] = shape[i];
                px(ctx, lx + ox, y, PAL.hullOut, rw, 1);
                if (rw >= 6) {
                    px(ctx, lx + ox + 1, y, PAL.hullHi, 2, 1);
                    px(ctx, lx + ox + 3, y, PAL.hullBright, rw - 5, 1);
                    px(ctx, lx + ox + rw - 2, y, PAL.hullMid, 1, 1);
                } else if (rw >= 4) {
                    px(ctx, lx + ox + 1, y, PAL.hullHi, rw - 2, 1);
                } else {
                    px(ctx, lx + ox, y, PAL.hullHi, 1, 1);
                }
            }
        }

        // Engine bell
        if (stage1 || stage2) {
            const bellW = vacuum ? 6 : 4;
            px(ctx, cx - Math.floor(bellW / 2), bottomY, PAL.finDark, bellW, 2);
            px(ctx, cx - Math.floor(bellW / 2) + 1, bottomY, PAL.finHi, bellW - 2, 1);
        }

        drawPlume(ctx, cx, bottomY + 2, {
            throttle,
            vacuum,
            width: vacuum ? 6 : 5,
            maxLen: vacuum ? 38 : 32,
            time,
            tilt,
        });
    }

    // Detailed pixel satellite modeled directly on Shobhit's satellite.webp
    function drawPixelSatellite(ctx, cx, cy, wingOpen = 1, time = 0) {
        const ww = Math.round(lerp(2, 11, wingOpen));
        const pulse = Math.sin(time * 3.2) > 0.1;

        // Left solar array wing (angled stepped look + grid cells)
        if (ww >= 2) {
            px(ctx, cx - 5 - ww, cy - 4, "#6eb8f0", ww, 7);
            if (ww >= 4) {
                px(ctx, cx - 4 - ww, cy - 3, "#1b2e4f", ww - 2, 5);
                for (let gx = 2; gx < ww - 2; gx += 3) {
                    px(ctx, cx - 4 - ww + gx, cy - 3, "#3c699e", 1, 5);
                }
                px(ctx, cx - 4 - ww, cy - 1, "#3c699e", ww - 2, 1);
            }
        }

        // Right solar array wing
        if (ww >= 2) {
            px(ctx, cx + 5, cy - 3, "#6eb8f0", ww, 7);
            if (ww >= 4) {
                px(ctx, cx + 6, cy - 2, "#1b2e4f", ww - 2, 5);
                for (let gx = 2; gx < ww - 2; gx += 3) {
                    px(ctx, cx + 6 + gx, cy - 2, "#3c699e", 1, 5);
                }
                px(ctx, cx + 6, cy, "#3c699e", ww - 2, 1);
            }
        }

        // Boom struts
        px(ctx, cx - 5, cy - 1, PAL.armMid, 2, 2);
        px(ctx, cx + 3, cy, PAL.armMid, 2, 2);

        // Main bus (gold thermal foil left + slate-blue right, matching satellite.webp)
        px(ctx, cx - 4, cy - 5, "#b8c4d9", 8, 9);
        px(ctx, cx - 3, cy - 4, "#6f82a3", 6, 7);
        px(ctx, cx - 3, cy - 4, "#f2dec2", 3, 7);
        px(ctx, cx - 2, cy - 3, "#e3c59a", 1, 5);
        px(ctx, cx + 1, cy - 1, "#32415c", 2, 3);
        // Mint status LED
        px(ctx, cx + 1, cy, pulse ? "#bfffde" : "#67a88e", 1, 1);

        // Top parabolic dish antenna
        px(ctx, cx - 1, cy - 7, PAL.hullBright, 2, 2);
        px(ctx, cx - 3, cy - 8, PAL.hullHi, 5, 1);
        px(ctx, cx - 4, cy - 9, PAL.hullMid, 2, 1);
        px(ctx, cx + 2, cy - 9, PAL.hullMid, 2, 1);
        px(ctx, cx, cy - 10, PAL.hullHi, 1, 2);
    }

    // =========================================================================
    // SCENE 1: MECHAZILLA BOOSTER CATCH ("CHOPSTICK CATCH") - 160x210
    // =========================================================================
    class ChopstickCatchScene {
        constructor(w = 160, h = 210, opts = {}) {
            this.w = w;
            this.h = h;
            this.transparentSky = Boolean(opts.transparentSky);
            this.stars = createStars(w, h, this.transparentSky ? 18 : 36, 101);
            this.clouds = new CloudSystem(85);
            this.time = 0;
            this.mode = "catch";
            this.autoCycle = true;
            this.phaseTime = 0;
            this.duration = 7.6;
            this.sparksFired = false;
            this.telemetry = { phase: "APPROACH", alt: "148m", vel: "-32m/s", tone: "" };
        }

        trigger(mode = "catch") {
            this.mode = mode;
            this.phaseTime = 0;
            this.sparksFired = false;
            this.clouds.clear();
        }

        update(dt, reducedMotion) {
            this.time += dt;
            if (reducedMotion) {
                this.telemetry = { phase: "CAUGHT", alt: "42m", vel: "0m/s", tone: "ok" };
                return;
            }
            this.phaseTime += dt;
            if (this.phaseTime >= this.duration) {
                if (this.autoCycle) {
                    this.trigger(this.mode === "catch" ? "liftoff" : "catch");
                } else {
                    this.phaseTime = this.duration;
                }
            }

            const p = clamp(this.phaseTime / this.duration, 0, 1);
            const catchX = 88;
            const padY = 188;
            const catchBottomY = 148;

            if (this.mode === "catch") {
                if (p < 0.38) {
                    const t = p / 0.38;
                    const bx = lerp(114, catchX, easeOut(t));
                    const by = lerp(22, 98, easeOut(t * 0.92));
                    this.telemetry = {
                        phase: "APPROACH",
                        alt: `${Math.round(lerp(185, 76, t))}m`,
                        vel: `${Math.round(lerp(-44, -19, t))}m/s`,
                        tone: "",
                    };
                    // Clean cold-gas RCS pulses correcting tilt
                    if (t > 0.15 && t < 0.85 && Math.random() < dt * 11) {
                        this.clouds.spawn({
                            x: bx + 6,
                            y: by - 58,
                            vx: 20 + Math.random() * 10,
                            vy: -2 + Math.random() * 4,
                            maxLife: 0.38,
                            kind: "rcs",
                        });
                    }
                } else if (p < 0.68) {
                    const t = (p - 0.38) / 0.3;
                    const by = lerp(98, catchBottomY, easeOut(t));
                    this.telemetry = {
                        phase: "HOVERSLAM",
                        alt: `${Math.round(lerp(76, 42, easeOut(t)))}m`,
                        vel: `${Math.round(lerp(-19, -1, easeOut(t)))}m/s`,
                        tone: "hot",
                    };
                    if (t > 0.2 && Math.random() < dt * 20) {
                        const dir = Math.random() > 0.45 ? 1 : -1;
                        this.clouds.spawn({
                            x: catchX + (Math.random() - 0.5) * 10,
                            y: padY - 3,
                            vx: dir * (22 + Math.random() * 28),
                            vy: -5 - Math.random() * 10,
                            r0: 2,
                            r1: 6,
                            maxLife: 0.95,
                            kind: "cloud",
                        });
                    }
                } else {
                    const t = (p - 0.68) / 0.32;
                    if (!this.sparksFired) {
                        this.sparksFired = true;
                        for (let i = 0; i < 10; i++) {
                            this.clouds.spawn({
                                x: catchX + (i % 2 === 0 ? -7 : 7),
                                y: catchBottomY - 60,
                                vx: (Math.random() - 0.5) * 42,
                                vy: -14 - Math.random() * 20,
                                maxLife: 0.42,
                                kind: "spark",
                                gravity: 95,
                            });
                        }
                    }
                    this.telemetry = {
                        phase: t < 0.25 ? "CHOPSTICK LOCK" : "CATCH CONFIRMED",
                        alt: "42m",
                        vel: "0m/s",
                        tone: "ok",
                    };
                    if (Math.random() < dt * 4) {
                        this.clouds.spawn({
                            x: catchX + (Math.random() - 0.5) * 6,
                            y: catchBottomY - 56,
                            vx: 6 + Math.random() * 8,
                            vy: -8 - Math.random() * 6,
                            r0: 1.5,
                            r1: 3.5,
                            maxLife: 1.0,
                            kind: "cloud",
                        });
                    }
                }
            } else {
                // Liftoff
                if (p < 0.28) {
                    const t = p / 0.28;
                    this.telemetry = {
                        phase: t < 0.45 ? "T-00:01" : "IGNITION",
                        alt: "0m",
                        vel: "0m/s",
                        tone: "hot",
                    };
                    if (t > 0.22 && Math.random() < dt * 26) {
                        const dir = Math.random() > 0.3 ? 1 : -1;
                        this.clouds.spawn({
                            x: catchX + (Math.random() - 0.5) * 10,
                            y: padY - 3,
                            vx: dir * (28 + Math.random() * 34),
                            vy: -7 - Math.random() * 12,
                            r0: 3,
                            r1: 8,
                            maxLife: 1.05,
                            kind: "cloud",
                        });
                    }
                } else {
                    const t = (p - 0.28) / 0.72;
                    const lift = easeInQuad(t) * 230;
                    const by = 176 - lift;
                    this.telemetry = {
                        phase: t < 0.22 ? "LIFTOFF!" : "MAX-Q CLIMB",
                        alt: `${Math.round(lift * 3.5)}m`,
                        vel: `+${Math.round(t * 240)}m/s`,
                        tone: "hot",
                    };
                    if (by > 75 && Math.random() < dt * 24) {
                        const dir = Math.random() > 0.5 ? 1 : -1;
                        this.clouds.spawn({
                            x: catchX + (Math.random() - 0.5) * 12,
                            y: padY - 3,
                            vx: dir * (26 + Math.random() * 32),
                            vy: -5 - Math.random() * 11,
                            r0: 3,
                            r1: 7,
                            maxLife: 0.95,
                            kind: "cloud",
                        });
                    }
                }
            }

            this.clouds.update(dt);
        }

        draw(ctx, reducedMotion) {
            const p = reducedMotion ? 0.85 : clamp(this.phaseTime / this.duration, 0, 1);
            const towerX = 24;
            const tw = 20;
            const catchX = 88;
            const padY = 188;
            const catchBottomY = 148;

            let bx = catchX;
            let by = catchBottomY;
            let tilt = 0;
            let throttle = 0;
            let finsOpen = 1;
            let armOpen = 0;
            let carriageOffset = 0;
            let shakeX = 0;
            let shakeY = 0;
            let caught = false;

            if (this.mode === "catch") {
                if (p < 0.38) {
                    const t = p / 0.38;
                    bx = lerp(114, catchX, easeOut(t));
                    by = lerp(22, 98, easeOut(t * 0.92));
                    tilt = lerp(-1.1, -0.15, easeOut(t));
                    throttle = 0.28 + t * 0.42;
                    armOpen = 1;
                } else if (p < 0.68) {
                    const t = (p - 0.38) / 0.3;
                    bx = lerp(catchX + 1, catchX, easeOut(t));
                    by = lerp(98, catchBottomY, easeOut(t));
                    tilt = lerp(-0.15, 0, easeOut(t));
                    throttle = 0.95 - t * 0.22;
                    armOpen = 1 - Math.max(0, (t - 0.82) / 0.18) * 0.35;
                    shakeX = Math.round(Math.sin(this.time * 55) * 0.7);
                } else {
                    const t = (p - 0.68) / 0.32;
                    caught = true;
                    armOpen = Math.max(0, 0.65 - t * 7);
                    const spring = Math.sin(t * 18) * Math.exp(-t * 7.5) * 4;
                    carriageOffset = Math.round(spring + (t < 0.22 ? Math.sin((t / 0.22) * Math.PI) * 2 : 0));
                    by = catchBottomY + carriageOffset;
                    throttle = t < 0.06 ? 0.2 : 0;
                }
            } else {
                finsOpen = 0;
                armOpen = 1;
                if (p < 0.28) {
                    const t = p / 0.28;
                    by = 176;
                    throttle = t < 0.15 ? 0.25 : 1.0;
                    if (t > 0.2) {
                        shakeX = Math.round(Math.sin(this.time * 62) * 1.1);
                        shakeY = Math.round(Math.cos(this.time * 51) * 1.1);
                    }
                } else {
                    const t = (p - 0.28) / 0.72;
                    by = 176 - easeInQuad(t) * 230;
                    throttle = 1.0;
                    if (t < 0.32) {
                        shakeX = Math.round(Math.sin(this.time * 62) * 0.9);
                        shakeY = Math.round(Math.cos(this.time * 51) * 0.9);
                    }
                }
            }

            if (reducedMotion) {
                shakeX = 0;
                shakeY = 0;
            }

            ctx.save();
            ctx.translate(shakeX, shakeY);

            drawSky(ctx, this.w, this.h, this.stars, this.time, 0.15, this.transparentSky);
            if (!this.transparentSky) {
                drawDistantPlanet(ctx, 130, 34, 9);
            }

            // Pad & OLM
            px(ctx, 0, padY, PAL.padConcrete, this.w, this.h - padY);
            px(ctx, 0, padY, PAL.padEdge, this.w, 1);

            // Warm exhaust light bounce on ground & OLM
            if (throttle > 0.2 && by > 90) {
                px(ctx, catchX - 18, padY, PAL.flameAmber, 36, 1);
                px(ctx, catchX - 10, padY - 1, PAL.flameGold, 20, 1);
            }

            // OLM launch ring & trench
            px(ctx, catchX - 13, padY - 12, PAL.towerDark, 26, 12);
            px(ctx, catchX - 12, padY - 13, PAL.padEdge, 24, 2);
            px(ctx, catchX - 7, padY - 10, PAL.sky0, 14, 10);

            // Mechazilla Steel Lattice Tower
            const towerTop = 20;
            px(ctx, towerX, towerTop, PAL.towerDark, tw, padY - towerTop);
            px(ctx, towerX, towerTop, PAL.towerMid, 2, padY - towerTop);
            px(ctx, towerX + tw - 2, towerTop, PAL.towerMid, 2, padY - towerTop);
            for (let y = towerTop + 4; y < padY - 10; y += 12) {
                px(ctx, towerX + 2, y, PAL.towerLight, tw - 4, 1);
                for (let s = 0; s < 11; s++) {
                    const dx = Math.round((s / 11) * (tw - 5));
                    px(ctx, towerX + 2 + dx, y + s, PAL.towerMid, 1, 1);
                    px(ctx, towerX + tw - 3 - dx, y + s, PAL.towerMid, 1, 1);
                }
            }
            // Cap + Lightning Mast + Beacon
            px(ctx, towerX - 1, towerTop - 3, PAL.towerLight, tw + 2, 3);
            px(ctx, towerX + 9, towerTop - 13, PAL.towerHi, 2, 10);
            const beaconCol = caught ? PAL.ok : Math.sin(this.time * 4.5) > 0 ? PAL.red : PAL.towerDark;
            px(ctx, towerX + 9, towerTop - 15, beaconCol, 2, 2);

            // Chopstick carriage & far arm
            const armY = 88 + carriageOffset;
            px(ctx, towerX + tw - 1, armY - 5, PAL.towerHi, 6, 12);
            const spread = Math.round(armOpen * 12);

            const farTipY = armY - 5 - Math.round(spread * 0.72);
            for (let s = 0; s <= 48; s++) {
                const t = s / 48;
                const ax = towerX + tw + 4 + s;
                const ay = Math.round(lerp(armY - 2, farTipY, t));
                px(ctx, ax, ay, PAL.armDark, 1, 2);
            }

            // Super Heavy Booster
            drawSuperHeavy(ctx, bx, by, {
                height: 68,
                width: 12,
                finsOpen,
                hasPins: true,
                throttle,
                tilt,
                time: this.time,
                plumeFloorY: padY,
            });

            // Front chopstick arm
            const nearTipY = armY + 3 + Math.round(spread * 0.72);
            for (let s = 0; s <= 48; s++) {
                const t = s / 48;
                const ax = towerX + tw + 4 + s;
                const ay = Math.round(lerp(armY + 2, nearTipY, t));
                px(ctx, ax, ay, PAL.armMid, 1, 2);
                if (s > 18 && s < 44) {
                    px(ctx, ax, ay, PAL.armHi, 1, 1);
                }
            }

            // Catch pad lock indicator
            if (caught) {
                px(ctx, catchX - 9, armY, PAL.ok, 2, 2);
                px(ctx, catchX + 7, armY, PAL.ok, 2, 2);
            }

            this.clouds.draw(ctx);
            ctx.restore();
        }
    }

    // =========================================================================
    // SCENE 2: ORBITAL LAUNCH, STAGE SEP & SATELLITE DEPLOY - 160x210
    // =========================================================================
    class OrbitalLaunchScene {
        constructor(w = 160, h = 210) {
            this.w = w;
            this.h = h;
            this.stars = createStars(w, h, 48, 202);
            this.clouds = new CloudSystem(80);
            this.time = 0;
            this.phaseTime = 0;
            this.duration = 9.4;
            this.telemetry = { phase: "IGNITION", alt: "0.0km", vel: "0m/s", tone: "hot" };
        }

        trigger() {
            this.phaseTime = 0;
            this.clouds.clear();
        }

        update(dt, reducedMotion) {
            this.time += dt;
            if (reducedMotion) {
                this.telemetry = { phase: "ORBIT INSERTED", alt: "210km", vel: "7.8km/s", tone: "ok" };
                return;
            }
            this.phaseTime = (this.phaseTime + dt) % this.duration;
            const p = this.phaseTime / this.duration;

            if (p < 0.18) {
                const t = p / 0.18;
                this.telemetry = {
                    phase: t < 0.45 ? "IGNITION" : "CLAMP RELEASE",
                    alt: "0.0km",
                    vel: "0m/s",
                    tone: "hot",
                };
                if (Math.random() < dt * 28) {
                    const dir = Math.random() > 0.5 ? 1 : -1;
                    this.clouds.spawn({
                        x: 80 + (Math.random() - 0.5) * 10,
                        y: 186,
                        vx: dir * (24 + Math.random() * 30),
                        vy: -5 - Math.random() * 11,
                        r0: 3,
                        r1: 7,
                        maxLife: 1.0,
                        kind: "cloud",
                    });
                }
            } else if (p < 0.5) {
                const t = (p - 0.18) / 0.32;
                this.telemetry = {
                    phase: t < 0.35 ? "LIFTOFF!" : "MAX-Q",
                    alt: `${(t * 72).toFixed(1)}km`,
                    vel: `${Math.round(t * 2240)}m/s`,
                    tone: "hot",
                };
            } else if (p < 0.74) {
                const t = (p - 0.5) / 0.24;
                this.telemetry = {
                    phase: t < 0.32 ? "MECO / SEP" : "MVAC BURN",
                    alt: `${Math.round(lerp(72, 162, t))}km`,
                    vel: `${lerp(2.2, 6.4, t).toFixed(1)}km/s`,
                    tone: "",
                };
                if (t < 0.22 && Math.random() < dt * 18) {
                    this.clouds.spawn({
                        x: 80 + (Math.random() - 0.5) * 6,
                        y: 92,
                        vx: (Math.random() - 0.5) * 32,
                        vy: (Math.random() - 0.5) * 18,
                        maxLife: 0.45,
                        kind: "rcs",
                    });
                }
            } else {
                const t = (p - 0.74) / 0.26;
                this.telemetry = {
                    phase: t < 0.42 ? "FAIRING SEP" : "ORBIT INSERTED",
                    alt: "210km",
                    vel: "7.8km/s",
                    tone: "ok",
                };
            }

            this.clouds.update(dt);
        }

        draw(ctx, reducedMotion) {
            const p = reducedMotion ? 0.88 : this.phaseTime / this.duration;

            let camScroll = 0;
            let spaceFactor = 0;
            if (p >= 0.18) {
                const t = clamp((p - 0.18) / 0.34, 0, 1);
                camScroll = Math.pow(t, 1.35) * 170;
                spaceFactor = clamp((p - 0.26) / 0.34, 0, 1);
            }

            let shakeX = 0;
            let shakeY = 0;
            if (!reducedMotion && p > 0.06 && p < 0.36) {
                shakeX = Math.round(Math.sin(this.time * 58) * 1.1);
                shakeY = Math.round(Math.cos(this.time * 47) * 1.1);
            }

            ctx.save();
            ctx.translate(shakeX, shakeY);
            drawSky(ctx, this.w, this.h, this.stars, this.time, spaceFactor);

            if (spaceFactor > 0.08) {
                drawDistantPlanet(ctx, 32, Math.round(lerp(-18, 42, easeOut(spaceFactor))), 9);
            }

            // Ground & Launch Pad scrolling down cleanly
            const groundY = Math.round(188 + camScroll);
            if (groundY < this.h + 24) {
                px(ctx, 0, groundY, PAL.padConcrete, this.w, this.h - groundY + 24);
                px(ctx, 0, groundY, PAL.padEdge, this.w, 1);

                // Strongback tower
                const tx = 54;
                px(ctx, tx, groundY - 74, PAL.towerDark, 12, 74);
                for (let y = groundY - 72; y < groundY; y += 9) {
                    px(ctx, tx + 1, y, PAL.towerMid, 10, 1);
                }
                const retract = p < 0.18 ? 0 : clamp((p - 0.18) / 0.08, 0, 1);
                const armLen = Math.round(lerp(18, 5, easeOut(retract)));
                px(ctx, tx + 12, groundY - 56, PAL.armMid, armLen, 2);

                // Twin lightning towers
                px(ctx, 114, groundY - 82, PAL.towerMid, 2, 82);
                px(ctx, 114, groundY - 84, PAL.red, 2, 2);
            }

            const cx = 80;
            if (p < 0.5) {
                const t = p < 0.18 ? 0 : (p - 0.18) / 0.32;
                const ry = Math.round(lerp(182, 110, easeOut(t)));
                const throttle = p < 0.05 ? 0.35 : 1.0;
                drawOrbitalVehicle(ctx, cx, ry, {
                    stage1: true,
                    stage2: true,
                    fairing: true,
                    throttle,
                    tilt: t * 0.45,
                    time: this.time,
                });
            } else if (p < 0.74) {
                const t = (p - 0.5) / 0.24;
                // Stage 1 smoothly drifting away down-left
                const s1Y = Math.round(114 + easeInQuad(t) * 115);
                const s1X = Math.round(cx - t * 20);
                if (s1Y < this.h + 50) {
                    drawOrbitalVehicle(ctx, s1X, s1Y, {
                        stage1: true,
                        stage2: false,
                        fairing: false,
                        throttle: 0,
                        tilt: -t * 1.6,
                        time: this.time,
                    });
                }
                // Stage 2 MVAC ignite
                const s2Y = Math.round(lerp(74, 108, easeOut(t)));
                const vacBurn = t > 0.2 ? 1.0 : 0;
                drawOrbitalVehicle(ctx, cx, s2Y, {
                    stage1: false,
                    stage2: true,
                    fairing: true,
                    throttle: vacBurn,
                    vacuum: true,
                    time: this.time,
                });
            } else {
                const t = (p - 0.74) / 0.26;
                const fSep = clamp(t / 0.45, 0, 1);
                if (fSep < 0.96) {
                    const fxL = Math.round(cx - 6 - easeOut(fSep) * 34);
                    const fxR = Math.round(cx + 3 + easeOut(fSep) * 34);
                    const fy = Math.round(74 + fSep * 28);
                    px(ctx, fxL, fy, PAL.hullBright, 4, 14);
                    px(ctx, fxR, fy, PAL.hullMid, 4, 14);
                }
                drawOrbitalVehicle(ctx, cx, 108, {
                    stage1: false,
                    stage2: true,
                    fairing: false,
                    throttle: t < 0.35 ? 0.55 : 0,
                    vacuum: true,
                    time: this.time,
                });
                const satY = Math.round(lerp(88, 52, easeOut(t)));
                drawPixelSatellite(ctx, cx, satY, easeOut(clamp(t * 1.5, 0, 1)));
            }

            this.clouds.draw(ctx);
            ctx.restore();
        }
    }

    // =========================================================================
    // SCENE 3: AUTONOMOUS DRONE SHIP HOVERSLAM ("OCISLY") - 160x210
    // =========================================================================
    class DroneshipLandingScene {
        constructor(w = 160, h = 210, opts = {}) {
            this.w = w;
            this.h = h;
            this.transparentSky = Boolean(opts.transparentSky);
            this.stars = createStars(w, h, this.transparentSky ? 18 : 36, 303);
            this.clouds = new CloudSystem(80);
            this.time = 0;
            this.phaseTime = 0;
            this.duration = 7.4;
            this.splashFired = false;
            this.telemetry = { phase: "AERO DESCENT", alt: "420m", vel: "-64m/s", tone: "" };
        }

        trigger() {
            this.phaseTime = 0;
            this.splashFired = false;
            this.clouds.clear();
        }

        update(dt, reducedMotion) {
            this.time += dt;
            if (reducedMotion) {
                this.telemetry = { phase: "LANDED", alt: "0m", vel: "0m/s", tone: "ok" };
                return;
            }
            this.phaseTime = (this.phaseTime + dt) % this.duration;
            if (this.phaseTime < dt * 1.5) {
                this.splashFired = false;
            }

            const p = this.phaseTime / this.duration;
            const deckY = 172;

            if (p < 0.34) {
                const t = p / 0.34;
                const bx = lerp(118, 90, easeOut(t));
                const by = lerp(18, 98, t);
                this.telemetry = {
                    phase: "AERO DESCENT",
                    alt: `${Math.round(lerp(420, 95, t))}m`,
                    vel: `${Math.round(lerp(-64, -40, t))}m/s`,
                    tone: "",
                };
                if (Math.random() < dt * 11) {
                    this.clouds.spawn({
                        x: bx - 5,
                        y: by - 44,
                        vx: -18 - Math.random() * 8,
                        vy: -6,
                        maxLife: 0.35,
                        kind: "rcs",
                    });
                }
            } else if (p < 0.68) {
                const t = (p - 0.34) / 0.34;
                this.telemetry = {
                    phase: t > 0.58 ? "LEGS DEPLOY" : "SUICIDE BURN",
                    alt: `${Math.round(lerp(95, 0, easeOut(t)))}m`,
                    vel: `${Math.round(lerp(-40, -1, easeOut(t)))}m/s`,
                    tone: "hot",
                };
                if (t > 0.45 && Math.random() < dt * 24) {
                    const dir = Math.random() > 0.5 ? 1 : -1;
                    this.clouds.spawn({
                        x: 80 + (Math.random() - 0.5) * 10,
                        y: deckY - 2,
                        vx: dir * (28 + Math.random() * 34),
                        vy: -8 - Math.random() * 14,
                        r0: 2,
                        r1: 6,
                        maxLife: 0.85,
                        kind: t > 0.72 ? "water" : "cloud",
                        gravity: t > 0.72 ? 42 : 0,
                    });
                }
            } else {
                const t = (p - 0.68) / 0.32;
                if (!this.splashFired) {
                    this.splashFired = true;
                    for (let i = 0; i < 16; i++) {
                        const dir = i % 2 === 0 ? -1 : 1;
                        this.clouds.spawn({
                            x: 80 + dir * 5,
                            y: deckY - 2,
                            vx: dir * (24 + Math.random() * 40),
                            vy: -14 - Math.random() * 18,
                            r0: 2,
                            r1: 6,
                            maxLife: 0.9,
                            kind: i % 2 === 0 ? "water" : "cloud",
                            gravity: 48,
                        });
                    }
                }
                this.telemetry = { phase: "LANDED", alt: "0m", vel: "0m/s", tone: "ok" };
                if (t < 0.45 && Math.random() < dt * 5) {
                    this.clouds.spawn({
                        x: 80 + (Math.random() - 0.5) * 8,
                        y: deckY - 3,
                        vx: (Math.random() - 0.5) * 10,
                        vy: -9 - Math.random() * 6,
                        r0: 1.5,
                        r1: 4,
                        maxLife: 0.9,
                        kind: "cloud",
                    });
                }
            }

            this.clouds.update(dt);
        }

        draw(ctx, reducedMotion) {
            const p = reducedMotion ? 0.85 : this.phaseTime / this.duration;
            const seaY = 180;
            const bob = Math.sin(this.time * 2.1) * 1.1;
            let impactDip = 0;
            if (!reducedMotion && p >= 0.68 && p < 0.84) {
                const it = (p - 0.68) / 0.16;
                impactDip = Math.sin(it * Math.PI * 2) * Math.exp(-it * 3.8) * 3;
            }
            const bargeY = Math.round(seaY - 9 + bob + impactDip);

            drawSky(ctx, this.w, this.h, this.stars, this.time, 0.1, this.transparentSky);

            // Smooth 3-layer ocean waves (no noisy flickering)
            px(ctx, 0, seaY, PAL.seaMid, this.w, this.h - seaY);
            px(ctx, 0, seaY + 11, PAL.seaDeep, this.w, this.h - seaY - 11);
            for (let x = 0; x < this.w; x += 2) {
                const wy = seaY + Math.round(Math.sin(x * 0.12 + this.time * 2.4) * 1.2);
                px(ctx, x, wy, PAL.seaTop, 2, 1);
                const wy2 = seaY + 8 + Math.round(Math.cos(x * 0.1 - this.time * 1.9) * 1.0);
                px(ctx, x, wy2, PAL.seaCrest, 2, 1);
            }

            // Drone Ship Barge ("OCISLY")
            const bxLeft = 28;
            const bw = 104;
            px(ctx, bxLeft, bargeY, PAL.padEdge, bw, 2);
            px(ctx, bxLeft + 2, bargeY + 2, PAL.padConcrete, bw - 4, 8);
            px(ctx, bxLeft + 6, bargeY + 10, PAL.towerDark, bw - 12, 3);
            // Deck X marker
            px(ctx, 74, bargeY + 1, PAL.hullMid, 12, 1);
            // Deck containers & comms mast
            px(ctx, bxLeft + 5, bargeY - 6, PAL.towerMid, 9, 6);
            px(ctx, bxLeft + 8, bargeY - 11, PAL.armMid, 1, 5);
            px(ctx, bxLeft + bw - 14, bargeY - 5, PAL.towerMid, 9, 5);

            const landed = reducedMotion || p >= 0.68;
            const lightCol = landed ? PAL.ok : PAL.warn;
            px(ctx, bxLeft + 16, bargeY - 1, lightCol, 3, 1);
            px(ctx, bxLeft + bw - 19, bargeY - 1, lightCol, 3, 1);

            // Booster
            let rx = 80;
            let ry = bargeY - 5;
            let tilt = 0;
            let throttle = 0;
            let legsOpen = 1;

            if (!reducedMotion) {
                if (p < 0.34) {
                    const t = p / 0.34;
                    rx = lerp(118, 90, easeOut(t));
                    ry = lerp(18, 98, t);
                    tilt = lerp(-1.35, -0.7, t);
                    legsOpen = 0;
                    throttle = 0.08;
                } else if (p < 0.68) {
                    const t = (p - 0.34) / 0.34;
                    rx = lerp(90, 80, easeOut(t));
                    ry = lerp(98, bargeY - 5, easeOut(t));
                    tilt = lerp(-0.7, 0, easeOut(t));
                    legsOpen = t > 0.52 ? easeOut((t - 0.52) / 0.48) : 0;
                    throttle = 0.95 - t * 0.18;
                } else {
                    const t = (p - 0.68) / 0.32;
                    rx = 80;
                    ry = bargeY - 5;
                    legsOpen = 1;
                    throttle = t < 0.06 ? 0.2 : 0;
                }
            }

            drawSuperHeavy(ctx, rx, ry, {
                height: 54,
                width: 10,
                finsOpen: 1,
                legsOpen,
                hasPins: false,
                throttle,
                tilt,
                time: this.time,
                plumeFloorY: bargeY,
            });

            this.clouds.draw(ctx);
        }
    }

    // =========================================================================
    // WIDGET 4A: SIDE-SKY SCROLL-REACTIVE BOOSTER (72x112)
    // =========================================================================
    class SideSkyBoosterScene {
        constructor(w = 72, h = 112) {
            this.w = w;
            this.h = h;
            this.stars = createStars(w, h, 18, 404);
            this.clouds = new CloudSystem(40);
            this.time = 0;
            this.progress = 0;
            this.targetProgress = 0;
            this.velocity = 0;
        }

        setScrollProgress(p) {
            this.targetProgress = clamp(p, 0, 1);
        }

        burst() {
            this.targetProgress = this.targetProgress > 0.5 ? 0 : 1;
        }

        update(dt, reducedMotion) {
            this.time += dt;
            if (reducedMotion) {
                this.progress = this.targetProgress;
                return;
            }
            const diff = this.targetProgress - this.progress;
            this.progress += diff * Math.min(1, dt * 4.8);
            this.velocity = diff;

            const padY = 100;
            const ry = lerp(padY - 5, 32, easeInOut(this.progress));
            if (Math.abs(diff) > 0.035 && ry > 68 && Math.random() < dt * 16) {
                this.clouds.spawn({
                    x: 42 + (Math.random() - 0.5) * 6,
                    y: padY - 2,
                    vx: (Math.random() > 0.5 ? 1 : -1) * (12 + Math.random() * 14),
                    vy: -5 - Math.random() * 6,
                    r0: 1.5,
                    r1: 4,
                    maxLife: 0.7,
                    kind: "cloud",
                });
            }
            this.clouds.update(dt);
        }

        draw(ctx) {
            ctx.clearRect(0, 0, this.w, this.h);
            for (const st of this.stars) {
                const tw = Math.sin(this.time * st.speed + st.phase);
                if (tw > 0.25) {
                    if (st.plus) drawPlusStar(ctx, st.x, st.y, st.color, tw > 0.8);
                    else px(ctx, st.x, st.y, st.color);
                }
            }
            const padY = 100;
            // Mini Mechazilla tower
            px(ctx, 16, 28, PAL.towerDark, 9, padY - 28);
            px(ctx, 16, 28, PAL.towerMid, 1, padY - 28);
            px(ctx, 24, 28, PAL.towerMid, 1, padY - 28);
            for (let y = 32; y < padY; y += 7) {
                px(ctx, 17, y, PAL.towerLight, 7, 1);
            }
            const beacon = this.progress < 0.08 ? PAL.ok : Math.sin(this.time * 4) > 0 ? PAL.warn : PAL.towerDark;
            px(ctx, 20, 25, beacon, 2, 2);

            px(ctx, 10, padY, PAL.padEdge, 52, 2);
            px(ctx, 12, padY + 2, PAL.padConcrete, 48, 4);

            const armsOpen = clamp(Math.abs(this.velocity) * 3 + (this.progress > 0.14 ? 0.9 : 0), 0, 1);
            const armY = 60;
            const spread = Math.round(armsOpen * 6);
            px(ctx, 25, armY - spread, PAL.armMid, 20, 1);
            px(ctx, 25, armY + 2 + spread, PAL.armHi, 20, 1);

            const ry = Math.round(lerp(padY - 5, 32, easeInOut(this.progress)));
            const throttle = Math.abs(this.velocity) > 0.03 ? 0.9 : 0;

            drawSuperHeavy(ctx, 42, ry, {
                height: 36,
                width: 8,
                finsOpen: this.velocity < -0.02 ? 1 : 0,
                hasPins: true,
                throttle,
                time: this.time,
            });

            this.clouds.draw(ctx);
        }
    }

    // =========================================================================
    // WIDGET 4B: CREATIVE ORBITAL BANNER (350x64 transparent overlay or standalone)
    // =========================================================================
    class OrbitalBannerScene {
        constructor(w = 350, h = 64, opts = {}) {
            this.w = w;
            this.h = h;
            this.transparentSky = Boolean(opts.transparentSky);
            this.stars = createStars(w, h, this.transparentSky ? 12 : 34, 505);
            this.dust = new SpaceDustField(w, h, this.transparentSky ? 18 : 26, 606);
            this.trail = [];
            this.time = 0;
        }
        update(dt, reducedMotion) {
            this.time += dt;
            this.dust.update(dt, reducedMotion);
            if (reducedMotion) return;

            // Tilted elliptical orbit matching orbital-map.webp focal center (~74% x, ~54% y)
            const a = (this.time * 0.42) % (Math.PI * 2);
            const fx = this.w * 0.72;
            const fy = this.h * 0.54;
            const rx = Math.cos(a) * (this.w * 0.21);
            const ry = Math.sin(a) * (this.h * 0.28);
            const rot = -0.22;
            const pxPos = fx + rx * Math.cos(rot) - ry * Math.sin(rot);
            const pyPos = fy + rx * Math.sin(rot) + ry * Math.cos(rot);
            const front = Math.sin(a) > 0;

            if (Math.random() < dt * 28) {
                this.trail.push({ x: pxPos, y: pyPos, life: 0, maxLife: 0.75, front });
                if (this.trail.length > 24) this.trail.shift();
            }
            for (let i = this.trail.length - 1; i >= 0; i--) {
                this.trail[i].life += dt;
                if (this.trail[i].life >= this.trail[i].maxLife) this.trail.splice(i, 1);
            }
        }
        draw(ctx, reducedMotion) {
            if (this.transparentSky) {
                ctx.clearRect(0, 0, this.w, this.h);
            } else {
                drawSky(ctx, this.w, this.h, this.stars, this.time, 0.7);
                drawDistantPlanet(ctx, Math.round(this.w * 0.78), Math.round(this.h * 0.45), 7);
                for (let i = 0; i <= 48; i++) {
                    const a = (i / 48) * Math.PI * 2;
                    const fx = this.w * 0.72;
                    const fy = this.h * 0.54;
                    const ex = Math.cos(a) * (this.w * 0.21);
                    const ey = Math.sin(a) * (this.h * 0.28);
                    const rot = -0.22;
                    const ax = Math.round(fx + ex * Math.cos(rot) - ey * Math.sin(rot));
                    const ay = Math.round(fy + ex * Math.sin(rot) + ey * Math.cos(rot));
                    if (i % 2 === 0) px(ctx, ax, ay, PAL.towerLight);
                }
            }

            this.dust.draw(ctx, false);

            // Delicate telemetry ping ripple at orbital focus
            const fx = Math.round(this.w * 0.72);
            const fy = Math.round(this.h * 0.54);
            if (!reducedMotion) {
                const ping = (this.time * 0.35) % 1;
                const pr = Math.round(2 + ping * 12);
                const pCol = ping < 0.45 ? "#7a8bb0" : "#444e66";
                if (ping < 0.85) {
                    px(ctx, fx - pr, fy, pCol);
                    px(ctx, fx + pr, fy, pCol);
                    px(ctx, fx, fy - Math.round(pr * 0.6), pCol);
                    px(ctx, fx, fy + Math.round(pr * 0.6), pCol);
                }
                // Occasional clean shooting star in upper-left expanse
                const mCycle = (this.time * 0.14) % 1;
                if (mCycle < 0.14) {
                    const mt = mCycle / 0.14;
                    const mx = Math.round(lerp(this.w * 0.46, this.w * 0.08, easeOut(mt)));
                    const my = Math.round(lerp(6, 34, easeOut(mt)));
                    px(ctx, mx, my, PAL.hullHi, 2, 1);
                    px(ctx, mx + 2, my - 1, PAL.starMid, 3, 1);
                    px(ctx, mx + 5, my - 2, PAL.starDim, 4, 1);
                }
            }

            // Orbiting probe trail
            for (const tr of this.trail) {
                const lt = tr.life / tr.maxLife;
                const col = lt < 0.35 ? (tr.front ? "#9ad0ff" : "#6c82a8") : "#49556e";
                px(ctx, tr.x, tr.y, col);
            }

            // Orbiting pixel probe / craft
            const a = reducedMotion ? 0.9 : (this.time * 0.42) % (Math.PI * 2);
            const ex = Math.cos(a) * (this.w * 0.21);
            const ey = Math.sin(a) * (this.h * 0.28);
            const rot = -0.22;
            const cx = Math.round(fx + ex * Math.cos(rot) - ey * Math.sin(rot));
            const cy = Math.round(fy + ex * Math.sin(rot) + ey * Math.cos(rot));
            const front = Math.sin(a) > 0;
            px(ctx, cx - 2, cy - 1, front ? PAL.hullHi : PAL.hullMid, 4, 2);
            px(ctx, cx - 1, cy - 2, front ? "#8fc4f2" : "#5a6b8a", 2, 4);
            if (!reducedMotion && front) {
                px(ctx, cx, cy, "#ffffff", 1, 1);
            }
        }
    }

    // =========================================================================
    // WIDGET 4C: MINI FOOTER "BACK TO TOP" LAUNCH ROCKET (20x28)
    // =========================================================================
    class MiniReturnRocket {
        constructor(canvas) {
            this.canvas = canvas;
            this.ctx = canvas.getContext("2d");
            this.w = canvas.width;
            this.h = canvas.height;
            this.time = 0;
            this.state = "idle";
            this.launchT = 0;
        }
        setHover(isHover) {
            if (this.state !== "launch") {
                this.state = isHover ? "hover" : "idle";
            }
        }
        launch() {
            this.state = "launch";
            this.launchT = 0;
        }
        update(dt, reducedMotion) {
            this.time += dt;
            if (this.state === "launch") {
                this.launchT += dt * 1.35;
                if (this.launchT >= 1 || reducedMotion) {
                    this.state = "idle";
                    this.launchT = 0;
                }
            }
        }
        draw(reducedMotion) {
            const ctx = this.ctx;
            ctx.clearRect(0, 0, this.w, this.h);

            let yOffset = 0;
            let throttle = 0;
            if (!reducedMotion) {
                if (this.state === "hover") {
                    yOffset = -1;
                    throttle = 0.45;
                } else if (this.state === "launch") {
                    const t = this.launchT;
                    yOffset = t < 0.58 ? -easeInOut(t / 0.58) * 26 : lerp(-26, 0, easeOut((t - 0.58) / 0.42));
                    throttle = t < 0.68 ? 1 : 0.2;
                }
            }

            const cx = Math.floor(this.w / 2);
            const baseY = Math.round(this.h - 5 + yOffset);

            // Pad
            px(ctx, cx - 6, this.h - 2, PAL.padEdge, 12, 1);

            // Clean pixel rocket (8x14)
            px(ctx, cx - 1, baseY - 14, PAL.hullHi, 2, 2);
            px(ctx, cx - 2, baseY - 12, PAL.hullBright, 4, 2);
            px(ctx, cx - 3, baseY - 10, PAL.hullBright, 6, 8);
            px(ctx, cx - 3, baseY - 10, PAL.hullHi, 2, 8);
            px(ctx, cx + 2, baseY - 10, PAL.hullShadow, 1, 8);
            px(ctx, cx - 1, baseY - 8, PAL.vacBlue, 2, 2);
            px(ctx, cx - 4, baseY - 4, PAL.finHi, 1, 3);
            px(ctx, cx + 3, baseY - 4, PAL.finHi, 1, 3);

            if (throttle > 0.1) {
                const fLen = Math.round(3 + throttle * 5 + (Math.sin(this.time * 30) > 0 ? 1 : 0));
                for (let i = 0; i < fLen; i++) {
                    const col = i < 2 ? PAL.flameCore : i < 4 ? PAL.flameGold : PAL.flameAmber;
                    px(ctx, cx - 1, baseY - 1 + i, col, 2, 1);
                }
            }
        }
    }

    // =========================================================================
    // ZERO-GRAVITY SPACE DUST FIELD (weightless pixel motes)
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
            for (const m of this.motes) {
                const shimmer = Math.sin(this.time * m.freq * 1.4 + m.phase);
                const x = Math.round(m.u * this.w);
                const y = Math.round(m.v * this.h);
                px(ctx, x, y, shimmer > 0.15 ? m.brightColor : m.dimColor, m.size, m.size);
            }
        }
    }

    // =========================================================================
    // WIDGET 5: FULL-STORY RIGHT SKY
    // One-shot Launch -> In-Screen Stage Sep -> Satellite Deploy -> Smooth Catch
    // =========================================================================
    class AmbientLaunchCatchScene {
        constructor(w = 150, h = 420, opts = {}) {
            this.w = w;
            this.h = h;
            this.towerSide = opts.towerSide || "right";
            this.loop = Boolean(opts.loop); // default false: launch once, stay caught & settled
            this.clouds = new CloudSystem(80);
            this.dust = new SpaceDustField(w, h, 38, 808);
            this.time = 0;
            this.phaseTime = 0;
            this.duration = 14.0;
            this.sparksFired = false;
            this.sepFired = false;
            this.completed = false;
        }

        resize(w, h) {
            this.w = Math.max(96, Math.round(w));
            this.h = Math.max(200, Math.round(h));
            this.dust.resize(this.w, this.h);
        }

        jumpTo(phaseFraction = 0) {
            this.phaseTime = clamp(phaseFraction, 0, 0.99) * this.duration;
            this.sparksFired = false;
            this.sepFired = false;
            this.completed = false;
            this.clouds.clear();
        }

        _metrics() {
            const padY = this.h - 4;
            const towerH = Math.min(132, Math.max(92, Math.round(this.h * 0.31)));
            const towerTop = padY - towerH;
            const tw = 16;
            const isRightTower = this.towerSide === "right";
            const catchX = isRightTower
                ? clamp(Math.round(this.w * 0.56), 24, this.w - 48)
                : clamp(Math.round(this.w * 0.58), 46, this.w - 22);
            const towerX = isRightTower ? catchX + 22 : catchX - 38;
            const armY = padY - Math.round(towerH * 0.62);
            const catchBottomY = armY + 53;
            const padBottomY = padY - 11;
            const sepY = Math.max(104, Math.round(this.h * 0.35));
            const satX = isRightTower ? clamp(Math.round(this.w * 0.34), 24, catchX - 18) : clamp(Math.round(this.w * 0.72), catchX + 18, this.w - 24);
            const satY = Math.max(46, Math.round(this.h * 0.16));
            return { padY, towerTop, towerH, tw, towerX, catchX, armY, catchBottomY, padBottomY, sepY, satX, satY, isRightTower };
        }

        _drawUpperStack(ctx, cx, bottomY, opts = {}) {
            const { fairing = true, throttle = 0, tilt = 0 } = opts;
            const w = 10;
            const x0 = Math.round(cx - w / 2);
            const lean = (dy) => Math.round(tilt * dy * 0.08);
            const curY = Math.round(bottomY);

            // Second stage body (15px)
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
                drawPlume(ctx, cx, curY + 2, {
                    throttle,
                    vacuum: true,
                    width: 5,
                    maxLen: 26,
                    time: this.time,
                    tilt,
                });
            }
        }

        update(dt, reducedMotion) {
            this.time += dt;
            this.dust.update(dt, reducedMotion);
            if (reducedMotion) return;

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
                    this.sepFired = false;
                } else {
                    this.phaseTime = this.duration;
                    this.completed = true;
                }
            }
            const p = this.phaseTime / this.duration;
            if (this.loop && p < prevP) {
                this.sparksFired = false;
                this.sepFired = false;
            }

            const m = this._metrics();

            if (p < 0.1) {
                const t = p / 0.1;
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
            } else if (p < 0.28) {
                const t = (p - 0.1) / 0.18;
                const by = lerp(m.padBottomY, m.sepY, easeOut(t));
                if (by > m.padY - 85 && Math.random() < dt * 22) {
                    const dir = Math.random() > 0.5 ? 1 : -1;
                    this.clouds.spawn({
                        x: m.catchX + (Math.random() - 0.5) * 10,
                        y: m.padY - 2,
                        vx: dir * (22 + Math.random() * 24),
                        vy: -4 - Math.random() * 9,
                        r0: 2.5,
                        r1: 6.5,
                        maxLife: 1.0,
                        kind: "cloud",
                    });
                } else if (by <= m.padY - 85 && Math.random() < dt * 11) {
                    this.clouds.spawn({
                        x: m.catchX + (Math.random() - 0.5) * 3,
                        y: by + 18,
                        vx: (Math.random() - 0.5) * 6,
                        vy: 8,
                        r0: 1.5,
                        r1: 3.5,
                        maxLife: 0.7,
                        kind: "cloud",
                    });
                }
            } else if (p < 0.42) {
                if (!this.sepFired) {
                    this.sepFired = true;
                    for (let i = 0; i < 10; i++) {
                        this.clouds.spawn({
                            x: m.catchX + (Math.random() - 0.5) * 8,
                            y: m.sepY - 56,
                            vx: (Math.random() - 0.5) * 34,
                            vy: (Math.random() - 0.5) * 20,
                            maxLife: 0.48,
                            kind: "rcs",
                        });
                    }
                }
            } else if (p < 0.8) {
                // Single unified smooth landing descent + hoverslam steam
                const t = (p - 0.42) / 0.38;
                const lateral = Math.sin(Math.pow(t, 0.75) * Math.PI) * (m.isRightTower ? -18 : 18);
                const bx = m.catchX + lateral;
                const by = lerp(m.sepY + 6, m.catchBottomY, 1 - Math.pow(1 - t, 3.1));
                if (t < 0.65 && Math.random() < dt * 10) {
                    const rcsDir = t < 0.32 ? (m.isRightTower ? -1 : 1) : (m.isRightTower ? 1 : -1);
                    this.clouds.spawn({
                        x: bx + rcsDir * 6,
                        y: by - 48,
                        vx: rcsDir * (16 + Math.random() * 10),
                        vy: -2 + Math.random() * 4,
                        maxLife: 0.4,
                        kind: "rcs",
                    });
                }
                if (t > 0.58 && t < 0.96 && Math.random() < dt * 18) {
                    const dir = Math.random() > 0.45 ? 1 : -1;
                    this.clouds.spawn({
                        x: m.catchX + (Math.random() - 0.5) * 8,
                        y: m.padY - 2,
                        vx: dir * (16 + Math.random() * 22),
                        vy: -4 - Math.random() * 7,
                        r0: 2,
                        r1: 5.5,
                        maxLife: 0.9,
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
                if (p < 0.92 && Math.random() < dt * 4) {
                    this.clouds.spawn({
                        x: m.catchX + (Math.random() - 0.5) * 5,
                        y: m.armY + 4,
                        vx: (m.isRightTower ? -5 : 5) + (Math.random() - 0.5) * 5,
                        vy: -6 - Math.random() * 4,
                        r0: 1.5,
                        r1: 3,
                        maxLife: 0.9,
                        kind: "cloud",
                    });
                }
            }

            this.clouds.update(dt);
        }

        draw(ctx, reducedMotion) {
            ctx.clearRect(0, 0, this.w, this.h);
            this.dust.draw(ctx, false);

            const m = this._metrics();
            const p = reducedMotion ? 0.88 : this.phaseTime / this.duration;

            // Booster state
            let bx = m.catchX;
            let by = m.catchBottomY;
            let tilt = 0;
            let throttle = 0;
            let finsOpen = 1;
            let armOpen = 0;
            let carriageOffset = 0;
            let caught = false;

            // Upper stage + satellite state
            let showAttachedUpper = false;
            let showFreeUpper = false;
            let upperX = m.catchX;
            let upperY = m.sepY - 58;
            let upperTilt = 0;
            let upperThrottle = 0;
            let upperFairing = true;

            let showFairings = false;
            let fairingT = 0;
            let fairingOriginX = m.catchX;
            let fairingOriginY = m.sepY - 70;

            let showSatellite = false;
            let satX = m.satX;
            let satY = m.satY;
            let satWing = 1;

            if (p < 0.1) {
                const t = p / 0.1;
                by = m.padBottomY;
                finsOpen = 0;
                armOpen = 1;
                throttle = t < 0.2 ? 0.25 : 1.0;
                showAttachedUpper = true;
            } else if (p < 0.28) {
                const t = (p - 0.1) / 0.18;
                by = lerp(m.padBottomY, m.sepY, easeOut(t));
                finsOpen = 0;
                armOpen = 1;
                throttle = 1.0;
                showAttachedUpper = true;
            } else if (p < 0.42) {
                // Stage separation right in upper-middle sky!
                const t = (p - 0.28) / 0.14;
                by = lerp(m.sepY, m.sepY + 6, easeOut(t));
                finsOpen = easeOut(clamp(t * 1.4, 0, 1));
                armOpen = 1;
                throttle = 0;

                // Upper stage burns cyan-blue MVac & arcs slightly toward orbit point
                showFreeUpper = t < 0.85;
                upperX = lerp(m.catchX, m.satX + 6, easeOut(t));
                upperY = lerp(m.sepY - 58, m.satY + 18, easeOut(t));
                upperTilt = lerp(0, m.isRightTower ? -1.4 : 1.4, easeOut(t));
                upperThrottle = t > 0.12 && t < 0.72 ? 0.9 : 0;
                upperFairing = t < 0.48;

                if (t >= 0.48 && t < 0.92) {
                    showFairings = true;
                    fairingT = (t - 0.48) / 0.44;
                    fairingOriginX = upperX;
                    fairingOriginY = upperY - 20;
                }
                if (t >= 0.5) {
                    const st = (t - 0.5) / 0.5;
                    showSatellite = true;
                    satX = lerp(upperX, m.satX, easeOut(st));
                    satY = lerp(upperY - 18, m.satY, easeOut(st));
                    satWing = easeOut(clamp(st * 1.3, 0, 1));
                }
            } else if (p < 0.8) {
                // Single continuous smooth landing curve (zero speed kinks!)
                const t = (p - 0.42) / 0.38;
                const arcPhase = Math.sin(Math.pow(t, 0.75) * Math.PI);
                bx = m.catchX + arcPhase * (m.isRightTower ? -18 : 18);
                by = lerp(m.sepY + 6, m.catchBottomY, 1 - Math.pow(1 - t, 3.1));
                tilt = arcPhase * (m.isRightTower ? 0.95 : -0.95);
                finsOpen = 1;
                // Smooth throttle bell: light entry -> hoverslam peak -> soft touchdown taper
                throttle = t < 0.35
                    ? lerp(0.18, 0.52, t / 0.35)
                    : t < 0.82
                        ? lerp(0.52, 0.9, (t - 0.35) / 0.47)
                        : lerp(0.9, 0.22, (t - 0.82) / 0.18);
                armOpen = t < 0.84 ? 1 : lerp(1, 0.5, (t - 0.84) / 0.16);

                showSatellite = true;
                satX = m.satX + Math.sin(this.time * 0.85) * 2.5;
                satY = m.satY + Math.cos(this.time * 1.05) * 2.5;
                satWing = 1;
            } else {
                const t = clamp((p - 0.8) / 0.2, 0, 1);
                caught = true;
                armOpen = Math.max(0, lerp(0.5, 0, easeOut(clamp(t * 4.5, 0, 1))));
                const spring = Math.sin(t * 18) * Math.exp(-t * 8.5) * 3.5;
                carriageOffset = this.completed ? 0 : Math.round(spring + (t < 0.18 ? Math.sin((t / 0.18) * Math.PI) * 1.5 : 0));
                by = m.catchBottomY + carriageOffset;
                throttle = t < 0.08 ? lerp(0.22, 0, t / 0.08) : 0;

                // Satellite stays floating gently in zero-gravity orbit!
                showSatellite = true;
                satX = m.satX + Math.sin(this.time * 0.85) * 2.5;
                satY = m.satY + Math.cos(this.time * 1.05) * 2.5;
                if (!this.loop) {
                    // Stay calmly in orbit after one-shot mission
                    satX = m.satX + Math.sin(this.time * 0.85) * 2.5;
                    satY = m.satY + Math.cos(this.time * 1.05) * 2.5;
                } else {
                    showSatellite = t < 0.92;
                }
                satWing = 1;
            }

            // Deployed satellite floating in zero-gravity
            if (showSatellite) {
                drawPixelSatellite(ctx, Math.round(satX), Math.round(satY), satWing, this.time);
            }

            // Fairing halves drifting cleanly away
            if (showFairings) {
                const fxL = Math.round(fairingOriginX - 5 - easeOut(fairingT) * 16);
                const fxR = Math.round(fairingOriginX + 3 + easeOut(fairingT) * 16);
                const fy = Math.round(fairingOriginY + fairingT * 14);
                px(ctx, fxL, fy, PAL.hullBright, 3, 9);
                px(ctx, fxR, fy, PAL.hullMid, 3, 9);
            }

            // Free Upper Stage executing orbit insertion burn
            if (showFreeUpper) {
                this._drawUpperStack(ctx, upperX, upperY, {
                    fairing: upperFairing,
                    throttle: upperThrottle,
                    tilt: upperTilt,
                });
            }

            // Subtle pedestal anchor
            const baseLeft = m.isRightTower ? m.catchX - 18 : m.towerX - 4;
            px(ctx, baseLeft, m.padY, m.tw + 44, 2, PAL.padConcrete);
            px(ctx, baseLeft + 3, m.padY - 1, m.tw + 38, 1, PAL.padDeck);

            // Warm exhaust glow on OLM
            if (throttle > 0.2 && by > m.padY - 90) {
                px(ctx, m.catchX - 14, m.padY - 1, PAL.flameAmber, 28, 1);
                px(ctx, m.catchX - 7, m.padY - 2, PAL.flameGold, 14, 1);
            }

            // OLM ring
            px(ctx, m.catchX - 11, m.padY - 10, PAL.towerDark, 22, 10);
            px(ctx, m.catchX - 10, m.padY - 11, PAL.padEdge, 20, 2);
            px(ctx, m.catchX - 5, m.padY - 8, PAL.sky0, 10, 8);

            // Lattice tower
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
            const beaconCol = caught ? PAL.ok : Math.sin(this.time * 4) > 0 ? PAL.red : PAL.towerDark;
            px(ctx, m.towerX + 7, m.towerTop - 12, beaconCol, 2, 2);

            // Carriage & far chopstick arm
            const armY = m.armY + carriageOffset;
            const carriageX = m.isRightTower ? m.towerX - 4 : m.towerX + m.tw - 1;
            px(ctx, carriageX, armY - 4, PAL.towerHi, 5, 10);

            const spread = Math.round(armOpen * 10);
            const armStartX = m.isRightTower ? m.towerX - 3 : m.towerX + m.tw + 3;
            const armEndX = m.isRightTower ? m.catchX - 10 : m.catchX + 10;
            const steps = Math.abs(armEndX - armStartX);
            const dir = m.isRightTower ? -1 : 1;

            const farTipY = armY - 4 - Math.round(spread * 0.72);
            for (let s = 0; s <= steps; s++) {
                const t = s / steps;
                const ax = armStartX + dir * s;
                const ay = Math.round(lerp(armY - 1, farTipY, t));
                px(ctx, ax, ay, PAL.armDark, 1, 2);
            }

            // Booster + attached upper stage when stacked
            drawSuperHeavy(ctx, bx, by, {
                height: 54,
                width: 10,
                finsOpen,
                hasPins: true,
                throttle,
                tilt,
                time: this.time,
                plumeFloorY: m.padY,
            });
            if (showAttachedUpper) {
                this._drawUpperStack(ctx, bx, by - 55, { fairing: true, throttle: 0, tilt });
            }

            // Near chopstick arm
            const nearTipY = armY + 2 + Math.round(spread * 0.72);
            for (let s = 0; s <= steps; s++) {
                const t = s / steps;
                const ax = armStartX + dir * s;
                const ay = Math.round(lerp(armY + 2, nearTipY, t));
                px(ctx, ax, ay, PAL.armMid, 1, 2);
                if (s > 12 && s < steps - 4) {
                    px(ctx, ax, ay, PAL.armHi, 1, 1);
                }
            }

            if (caught) {
                px(ctx, m.catchX - 7, armY, PAL.ok, 2, 2);
                px(ctx, m.catchX + 5, armY, PAL.ok, 2, 2);
            }

            this.clouds.draw(ctx);
        }
    }

    // =========================================================================
    // WIDGET 6: PIXEL-ART CRATERED MOON (LEFT SKY, MATCHES RINGED PLANET)
    // =========================================================================
    class MoonScene {
        constructor(canvas) {
            this.canvas = canvas;
            this.ctx = canvas.getContext("2d");
            this.w = canvas.width;
            this.h = canvas.height;
            this.time = 0;
        }
        update(dt) {
            this.time += dt;
        }
        draw(reducedMotion) {
            const ctx = this.ctx;
            ctx.clearRect(0, 0, this.w, this.h);

            const cx = Math.floor(this.w / 2);
            const cy = Math.floor(this.h / 2);
            const r = 17;

            // Subtle outer lunar halo
            for (let dy = -r - 2; dy <= r + 2; dy++) {
                for (let dx = -r - 2; dx <= r + 2; dx++) {
                    const d2 = dx * dx + dy * dy;
                    if (d2 <= (r + 2) * (r + 2) && d2 > r * r) {
                        if ((dx + dy) % 2 === 0 && dx < 6 && dy < 6) {
                            px(ctx, cx + dx, cy + dy, "#252936");
                        }
                    }
                }
            }

            // Moon sphere with pixel-art terminator shading (lit upper-left)
            for (let dy = -r; dy <= r; dy++) {
                for (let dx = -r; dx <= r; dx++) {
                    const d2 = dx * dx + dy * dy;
                    if (d2 > r * r) continue;
                    const light = dx * 0.72 + dy * 0.58;
                    let col;
                    if (light < -9) col = "#eef1f7";
                    else if (light < -2) col = "#d6dce8";
                    else if (light < 5) col = "#a6aec4";
                    else if (light < 11) col = "#69718a";
                    else col = "#333849";
                    px(ctx, cx + dx, cy + dy, col);
                }
            }

            // Soft lunar maria patches
            pxDisc(ctx, cx - 4, cy - 6, 4, "#b8c0d4");
            pxDisc(ctx, cx + 5, cy - 2, 3, "#5d657d");
            pxDisc(ctx, cx - 7, cy + 5, 3, "#8b93aa");

            // Crisp pixel craters (shadow rim upper-left, catchlight lower-right)
            const craters = [
                { x: -6, y: -4, cr: 3, lit: true },
                { x: 3, y: -7, cr: 2, lit: true },
                { x: -2, y: 6, cr: 3, lit: false },
                { x: 7, y: 4, cr: 2, lit: false },
                { x: -9, y: 2, cr: 1.5, lit: true },
            ];
            for (const c of craters) {
                const ux = cx + c.x;
                const uy = cy + c.y;
                pxDisc(ctx, ux, uy, c.cr, c.lit ? "#8c94ab" : "#4b5268");
                px(ctx, ux - 1, uy - 1, c.lit ? "#6c748c" : "#353a4c", Math.max(1, c.cr), 1);
                px(ctx, ux, uy + Math.floor(c.cr), c.lit ? "#eef1f7" : "#7e87a1", Math.max(1, c.cr), 1);
            }

            // Delicate + sparkles around the moon (matching ringed-planet.webp)
            const tw1 = reducedMotion ? 1 : Math.sin(this.time * 2.1);
            const tw2 = reducedMotion ? 1 : Math.cos(this.time * 1.7);
            drawPlusStar(ctx, cx - 22, cy - 15, PAL.starLav, tw1 > 0.4);
            drawPlusStar(ctx, cx + 21, cy + 14, PAL.starMid, tw2 > 0.4);
            px(ctx, cx + 19, cy - 17, tw1 > 0 ? PAL.starHi : PAL.starDim);
            px(ctx, cx - 20, cy + 17, tw2 > 0 ? PAL.starMid : PAL.starDim);
        }
    }

    window.PixelRocket = {
        ChopstickCatchScene,
        OrbitalLaunchScene,
        DroneshipLandingScene,
        SideSkyBoosterScene,
        OrbitalBannerScene,
        MiniReturnRocket,
        AmbientLaunchCatchScene,
        MoonScene,
        SpaceDustField,
    };
})();
