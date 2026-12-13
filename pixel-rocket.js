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
    const lerp = (a, b, t) => a + (b - a) * t;
    const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
    const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const easeInQuad = (t) => clamp(t, 0, 1) * clamp(t, 0, 1);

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
        const ww = Math.round(lerp(2, 11, wingOpen));
        const pulse = Math.sin(time * 3.2) > 0.1;

        if (ww >= 2) {
            px(ctx, cx - 5 - ww, cy - 4, "#6eb8f0", ww, 7);
            if (ww >= 4) {
                px(ctx, cx - 4 - ww, cy - 3, "#1b2e4f", ww - 2, 5);
                for (let gx = 2; gx < ww - 2; gx += 3) {
                    px(ctx, cx - 4 - ww + gx, cy - 3, "#3c699e", 1, 5);
                }
                px(ctx, cx - 4 - ww, cy - 1, "#3c699e", ww - 2, 1);
            }
            px(ctx, cx + 5, cy - 3, "#6eb8f0", ww, 7);
            if (ww >= 4) {
                px(ctx, cx + 6, cy - 2, "#1b2e4f", ww - 2, 5);
                for (let gx = 2; gx < ww - 2; gx += 3) {
                    px(ctx, cx + 6 + gx, cy - 2, "#3c699e", 1, 5);
                }
                px(ctx, cx + 6, cy, "#3c699e", ww - 2, 1);
            }
        }

        px(ctx, cx - 5, cy - 1, PAL.armMid, 2, 2);
        px(ctx, cx + 3, cy, PAL.armMid, 2, 2);

        px(ctx, cx - 4, cy - 5, "#b8c4d9", 8, 9);
        px(ctx, cx - 3, cy - 4, "#6f82a3", 6, 7);
        px(ctx, cx - 3, cy - 4, "#f2dec2", 3, 7);
        px(ctx, cx - 2, cy - 3, "#e3c59a", 1, 5);
        px(ctx, cx + 1, cy - 1, "#32415c", 2, 3);
        px(ctx, cx + 1, cy, pulse ? "#bfffde" : "#67a88e", 1, 1);

        px(ctx, cx - 1, cy - 7, PAL.hullBright, 2, 2);
        px(ctx, cx - 3, cy - 8, PAL.hullHi, 5, 1);
        px(ctx, cx - 4, cy - 9, PAL.hullMid, 2, 1);
        px(ctx, cx + 2, cy - 9, PAL.hullMid, 2, 1);
        px(ctx, cx, cy - 10, PAL.hullHi, 1, 2);
    }

    // =========================================================================
    // 1. TOP BANNER: BAYER-DITHERED COSMIC HORIZON & ORBITAL PROBE (240x58)
    // =========================================================================
    class OrbitalBannerScene {
        constructor(w = 240, h = 58) {
            this.w = w;
            this.h = h;
            this.stars = createStars(w, h, 26, 505);
            this.dust = new SpaceDustField(w, h, 22, 606);
            this.miniSats = new MiniSatellitePool(5);
            this.trail = [];
            this.time = 0;
            this.pointerX = -1;
            this.img = null;
        }
        setPointer(u) {
            this.pointerX = u;
        }
        clearPointer() {
            this.pointerX = -1;
        }
        spawnSatellite(u, v) {
            this.miniSats.spawn(u * this.w, v * this.h);
        }
        update(dt, reducedMotion) {
            this.time += dt;
            this.dust.update(dt, reducedMotion);
            this.miniSats.update(dt, reducedMotion);
            if (reducedMotion) return;

            const a = (this.time * 0.24) % 1;
            const pxPos = lerp(18, this.w - 18, a);
            const pyPos = this.h * 0.72 - Math.sin(a * Math.PI) * (this.h * 0.44);

            if (Math.random() < dt * 24) {
                this.trail.push({ x: pxPos, y: pyPos, life: 0, maxLife: 0.7 });
                if (this.trail.length > 18) this.trail.shift();
            }
            for (let i = this.trail.length - 1; i >= 0; i--) {
                this.trail[i].life += dt;
                if (this.trail[i].life >= this.trail[i].maxLife) this.trail.splice(i, 1);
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

            for (let x = 0; x < w; x++) {
                const nx = x / w;
                const w1 = Math.sin(nx * 6.4 + t * 0.55) * 5.2 + Math.cos(nx * 13.0 - t * 0.4) * 3.0;
                const w2 = Math.sin(nx * 10.5 - t * 0.72) * 3.6 + Math.cos(nx * 4.2 + t * 0.3) * 4.2;
                let pointerLift = 0;
                if (this.pointerX >= 0) {
                    const dx = nx - this.pointerX;
                    pointerLift = Math.exp(-dx * dx * 48) * 5.5;
                }
                const crestY = h * 0.56 + w1 + w2 * 0.65 - pointerLift;
                const warmShift = Math.sin(nx * 4.5 + t * 0.35) * 0.5 + 0.5;

                for (let y = 0; y < h; y++) {
                    const idx = (y * w + x) * 4;
                    const thresh = (BAYER4[y & 3][x & 3] + 0.5) / 16;
                    const dist = y - crestY;
                    const bottomFade = clamp((h - 1 - y) / 9, 0, 1);
                    let intensity = dist < 0
                        ? Math.exp(dist * 0.16) * 0.85
                        : Math.max(0, 1 - dist / (h * 0.65)) * bottomFade;
                    intensity = clamp(intensity + (pointerLift > 0.2 ? pointerLift * 0.04 : 0), 0, 1);

                    let r = 15, g = 16, b = 19;
                    if (intensity > 0.08) {
                        const level = intensity * 3.85;
                        const step = Math.floor(level) + (level - Math.floor(level) > thresh ? 1 : 0);

                        if (step === 1) {
                            r = 28; g = 42; b = 74;
                        } else if (step === 2) {
                            r = Math.round(lerp(42, 74, warmShift));
                            g = Math.round(lerp(82, 76, warmShift));
                            b = Math.round(lerp(158, 168, warmShift));
                        } else if (step === 3) {
                            r = Math.round(lerp(86, 138, warmShift));
                            g = Math.round(lerp(152, 128, warmShift));
                            b = Math.round(lerp(244, 224, warmShift));
                        } else if (step >= 4) {
                            if (warmShift * intensity > 0.54 + thresh * 0.34) {
                                r = 236; g = 168; b = 114;
                            } else {
                                r = 162; g = 208; b = 255;
                            }
                        }
                    }
                    data[idx] = r;
                    data[idx + 1] = g;
                    data[idx + 2] = b;
                    data[idx + 3] = 255;
                }
            }
            ctx.putImageData(this.img, 0, 0);

            for (const st of this.stars) {
                if (st.y > h * 0.68) continue;
                const tw = Math.sin(this.time * st.speed + st.phase);
                if (tw < -0.3) continue;
                if (st.plus) drawPlusStar(ctx, st.x, st.y, st.color, tw > 0.72);
                else px(ctx, st.x, st.y, tw > 0.6 ? PAL.starHi : st.color);
            }
            this.dust.draw(ctx, false);

            for (let i = 0; i <= 42; i++) {
                if (i % 2 !== 0) continue;
                const it = i / 42;
                const ax = Math.round(lerp(18, w - 18, it));
                const ay = Math.round(h * 0.72 - Math.sin(it * Math.PI) * (h * 0.44));
                px(ctx, ax, ay, "rgba(182, 206, 245, 0.32)");
            }

            for (const tr of this.trail) {
                const lt = tr.life / tr.maxLife;
                px(ctx, tr.x, tr.y, lt < 0.4 ? "#9ad0ff" : "#5672a1");
            }
            const a = reducedMotion ? 0.62 : (this.time * 0.24) % 1;
            const rx = Math.round(lerp(18, w - 18, a));
            const ry = Math.round(h * 0.72 - Math.sin(a * Math.PI) * (h * 0.44));
            px(ctx, rx - 3, ry - 1, PAL.hullHi, 5, 2);
            px(ctx, rx + 2, ry - 1, "#9ad0ff", 2, 1);
            px(ctx, rx - 4, ry - 2, PAL.finHi, 2, 1);
            px(ctx, rx - 4, ry + 1, PAL.finHi, 2, 1);
            if (!reducedMotion) px(ctx, rx - 5, ry - 1, PAL.flameGold, 1, 2);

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
            for (const m of this.motes) {
                const shimmer = Math.sin(this.time * m.freq * 1.4 + m.phase);
                const x = Math.round(m.u * this.w);
                const y = Math.round(m.v * this.h);
                px(ctx, x, y, shimmer > 0.15 ? m.brightColor : m.dimColor, m.size, m.size);
            }
        }
    }

    class SolarSystemLeftScene extends SpaceDustField {
        constructor(w = 150, h = 420) {
            super(w, h, 36, 707);
            this.miniSats = new MiniSatellitePool(6);
        }
        spawnSatellite(u, v) {
            this.miniSats.spawn(u * this.w, v * this.h);
        }
        update(dt, reducedMotion) {
            super.update(dt, reducedMotion);
            this.miniSats.update(dt, reducedMotion);
        }
        draw(ctx, clear = true) {
            super.draw(ctx, clear);
            this.miniSats.draw(ctx);
        }
    }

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
            const r = 18;

            for (let dy = -r; dy <= r; dy++) {
                for (let dx = -r; dx <= r; dx++) {
                    const d2 = dx * dx + dy * dy;
                    if (d2 > r * r) continue;
                    if (d2 > (r - 1.1) * (r - 1.1) && (dx + dy > 2)) {
                        px(ctx, cx + dx, cy + dy, "#221c33");
                        continue;
                    }
                    const light = dx * 0.72 + dy * 0.56;
                    const thresh = (BAYER4[(cy + dy) & 3][(cx + dx) & 3] + 0.5) / 16;
                    const norm = clamp((light + 16) / 32, 0, 1);
                    const band = Math.floor(norm * 4.2 + (thresh - 0.5) * 0.35);

                    let col;
                    if (band <= 0) col = "#eef1f8";
                    else if (band === 1) col = "#d1d6e6";
                    else if (band === 2) col = "#9ca3be";
                    else if (band === 3) col = "#5e6382";
                    else col = "#31324a";

                    px(ctx, cx + dx, cy + dy, col);
                }
            }

            const craters = [
                { x: -6, y: -5, cr: 3, lit: true },
                { x: 4, y: -3, cr: 2, lit: false },
                { x: -2, y: 6, cr: 3, lit: false },
            ];
            for (const c of craters) {
                const ux = cx + c.x;
                const uy = cy + c.y;
                pxDisc(ctx, ux, uy, c.cr, c.lit ? "#aeb5cf" : "#4b4f6e");
                px(ctx, ux - 1, uy - c.cr + 1, c.lit ? "#7d84a3" : "#32354f", c.cr, 1);
                px(ctx, ux, uy + c.cr - 1, c.lit ? "#eef1f8" : "#787f9e", c.cr, 1);
            }

            const tw1 = reducedMotion ? 1 : Math.sin(this.time * 2.1);
            const tw2 = reducedMotion ? 1 : Math.cos(this.time * 1.7);
            drawPlusStar(ctx, cx - 23, cy - 15, PAL.starLav, tw1 > 0.4);
            drawPlusStar(ctx, cx + 22, cy + 14, PAL.starMid, tw2 > 0.4);
            drawPlusStar(ctx, cx + 20, cy - 18, "#889bc2", tw1 > 0.6);
        }
    }

    // =========================================================================
    // 3. RIGHT SKY: ONE-SHOT LAUNCH -> STAGE SEP -> SATELLITE DEPLOY -> CATCH
    // =========================================================================
    class AmbientLaunchCatchScene {
        constructor(w = 150, h = 420, opts = {}) {
            this.w = w;
            this.h = h;
            this.towerSide = opts.towerSide || "right";
            this.loop = Boolean(opts.loop);
            this.clouds = new CloudSystem(80);
            this.dust = new SpaceDustField(w, h, 38, 808);
            this.miniSats = new MiniSatellitePool(6);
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
        spawnSatellite(u, v) {
            this.miniSats.spawn(u * this.w, v * this.h);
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
        update(dt, reducedMotion) {
            this.time += dt;
            this.dust.update(dt, reducedMotion);
            this.miniSats.update(dt, reducedMotion);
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

            let bx = m.catchX;
            let by = m.catchBottomY;
            let tilt = 0;
            let throttle = 0;
            let finsOpen = 1;
            let armOpen = 0;
            let carriageOffset = 0;
            let caught = false;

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
                const t = (p - 0.28) / 0.14;
                by = lerp(m.sepY, m.sepY + 6, easeOut(t));
                finsOpen = easeOut(clamp(t * 1.4, 0, 1));
                armOpen = 1;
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
                const t = (p - 0.42) / 0.38;
                const arcPhase = Math.sin(Math.pow(t, 0.75) * Math.PI);
                bx = m.catchX + arcPhase * (m.isRightTower ? -18 : 18);
                by = lerp(m.sepY + 6, m.catchBottomY, 1 - Math.pow(1 - t, 3.1));
                tilt = arcPhase * (m.isRightTower ? 0.95 : -0.95);
                throttle = t < 0.35
                    ? lerp(0.18, 0.52, t / 0.35)
                    : t < 0.82
                        ? lerp(0.52, 0.9, (t - 0.35) / 0.47)
                        : lerp(0.9, 0.22, (t - 0.82) / 0.18);
                armOpen = t < 0.84 ? 1 : lerp(1, 0.5, (t - 0.84) / 0.16);

                showSatellite = true;
                satX = m.satX + Math.sin(this.time * 0.85) * 2.5;
                satY = m.satY + Math.cos(this.time * 1.05) * 2.5;
            } else {
                const t = clamp((p - 0.8) / 0.2, 0, 1);
                caught = true;
                armOpen = Math.max(0, lerp(0.5, 0, easeOut(clamp(t * 4.5, 0, 1))));
                const spring = Math.sin(t * 18) * Math.exp(-t * 8.5) * 3.5;
                carriageOffset = this.completed ? 0 : Math.round(spring + (t < 0.18 ? Math.sin((t / 0.18) * Math.PI) * 1.5 : 0));
                by = m.catchBottomY + carriageOffset;
                throttle = t < 0.08 ? lerp(0.22, 0, t / 0.08) : 0;

                showSatellite = true;
                satX = m.satX + Math.sin(this.time * 0.85) * 2.5;
                satY = m.satY + Math.cos(this.time * 1.05) * 2.5;
            }

            if (showSatellite) drawPixelSatellite(ctx, Math.round(satX), Math.round(satY), satWing, this.time);

            if (showFairings) {
                const fxL = Math.round(fairingOriginX - 5 - easeOut(fairingT) * 16);
                const fxR = Math.round(fairingOriginX + 3 + easeOut(fairingT) * 16);
                const fy = Math.round(fairingOriginY + fairingT * 14);
                px(ctx, fxL, fy, PAL.hullBright, 3, 9);
                px(ctx, fxR, fy, PAL.hullMid, 3, 9);
            }

            if (showFreeUpper) {
                this._drawUpperStack(ctx, upperX, upperY, { fairing: upperFairing, throttle: upperThrottle, tilt: upperTilt });
            }

            const baseLeft = m.isRightTower ? m.catchX - 18 : m.towerX - 4;
            px(ctx, baseLeft, m.padY, m.tw + 44, 2, PAL.padConcrete);
            px(ctx, baseLeft + 3, m.padY - 1, m.tw + 38, 1, PAL.padDeck);

            if (throttle > 0.2 && by > m.padY - 90) {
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
            const beaconCol = caught ? PAL.ok : Math.sin(this.time * 4) > 0 ? PAL.red : PAL.towerDark;
            px(ctx, m.towerX + 7, m.towerTop - 12, beaconCol, 2, 2);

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
            if (showAttachedUpper) this._drawUpperStack(ctx, bx, by - 55, { fairing: true, throttle: 0, tilt });

            const nearTipY = armY + 2 + Math.round(spread * 0.72);
            for (let s = 0; s <= steps; s++) {
                const t = s / steps;
                const ax = armStartX + dir * s;
                const ay = Math.round(lerp(armY + 2, nearTipY, t));
                px(ctx, ax, ay, PAL.armMid, 1, 2);
                if (s > 12 && s < steps - 4) px(ctx, ax, ay, PAL.armHi, 1, 1);
            }

            if (caught) {
                px(ctx, m.catchX - 7, armY, PAL.ok, 2, 2);
                px(ctx, m.catchX + 5, armY, PAL.ok, 2, 2);
            }

            this.clouds.draw(ctx);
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
            this.pulses.push({ t: 0, max: 1.4 });
            if (this.pulses.length > 4) this.pulses.shift();
        }
        update(dt, reducedMotion) {
            this.time += dt;
            this.miniSats.update(dt, reducedMotion);
            if (!reducedMotion) this.spin += dt * 0.14;
            for (let i = this.pulses.length - 1; i >= 0; i--) {
                this.pulses[i].t += dt;
                if (this.pulses[i].t >= this.pulses[i].max) this.pulses.splice(i, 1);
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
            const lightTilt = (this.pointerX - 0.5) * 0.35;

            for (let y = 0; y < h; y++) {
                const dy = y - cy;
                const bottomFade = clamp((h - 1 - y) / 10, 0, 1);
                for (let x = 0; x < w; x++) {
                    const idx = (y * w + x) * 4;
                    const dx = x - cx;
                    const d2 = dx * dx + dy * dy;
                    const r2 = R * R;
                    const thresh = (BAYER4[y & 3][x & 3] + 0.5) / 16;

                    let r = 15, g = 16, b = 19;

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

                        const sun = clamp(nx * (0.48 + lightTilt) - ny * 0.52 + nz * 0.46, 0, 1);
                        const limb = Math.pow(1 - nz, 2.2) * 0.45;
                        const lum = clamp((sun * 0.85 + limb) * bottomFade, 0, 1);

                        const level = lum * 3.85;
                        const step = Math.floor(level) + (level - Math.floor(level) > thresh ? 1 : 0);

                        if (step > 0) {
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
                        }
                    } else if (d2 <= (R + 4) * (R + 4)) {
                        const d = Math.sqrt(d2) - R;
                        const halo = clamp((1 - d / 4) * 0.42 * bottomFade, 0, 1);
                        if (halo > thresh) {
                            r = 46; g = 88; b = 158;
                        }
                    }

                    data[idx] = r;
                    data[idx + 1] = g;
                    data[idx + 2] = b;
                    data[idx + 3] = 255;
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

            this.miniSats.draw(ctx);
        }
    }

    window.PixelRocket = {
        OrbitalBannerScene,
        SolarSystemLeftScene,
        MoonScene,
        AmbientLaunchCatchScene,
        FooterGlobeScene,
    };
})();
