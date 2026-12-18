const APPS_CATALOG = [
    {
        id: "anything",
        name: "Anything",
        category: "Notes, bookmarks & code snippets",
        desc: "Unified workspace for notes, web bookmarks, and code snippets built in-house at Universal Labs with instant mobile capture and smart recall.",
        stack: "Proprietary · React Native · Expo · AI Search",
        icon: "store-assets/anything-icon.webp",
        playUrl: "https://play.google.com/store/apps/details?id=app.anything.mobile",
        shots: [
            "store-assets/shots/play-anything-1.webp",
            "store-assets/shots/play-anything-2.webp",
            "store-assets/shots/play-anything-3.webp",
        ],
    },
    {
        id: "everyspend",
        name: "EverySpend",
        category: "Budgets, expenses & receipt OCR",
        desc: "Personal budgets, expense tracking, and automated receipt scanning built for everyday speed.",
        stack: "Proprietary · React Native · Receipt OCR · Node.js",
        icon: "store-assets/everyspend-icon.webp",
        playUrl: "https://play.google.com/store/apps/details?id=com.holdmint",
        shots: [
            "store-assets/shots/play-everyspend-1.webp",
            "store-assets/shots/play-everyspend-2.webp",
            "store-assets/shots/play-everyspend-3.webp",
        ],
    },
    {
        id: "dailysync",
        name: "DailySync",
        category: "Context-aware reminders",
        desc: "Context-aware reminders, smart notification scheduling, and daily routine orchestration.",
        stack: "Productivity · React Native · Notifications",
        icon: "store-assets/dailysync-icon.webp",
        playUrl: "https://play.google.com/store/apps/details?id=com.taskwave.dailysync",
        shots: [
            "store-assets/shots/play-dailysync-1.webp",
            "store-assets/shots/play-dailysync-2.webp",
            "store-assets/shots/play-dailysync-3.webp",
        ],
    },
    {
        id: "gigglam",
        name: "Gigglam",
        category: "Collaborative editing for creators",
        desc: "Collaborative media editing and creator asset publishing workflows.",
        stack: "Creator Tools · React Native · Media Pipeline",
        icon: "store-assets/gigglam-icon.webp",
        playUrl: "https://play.google.com/store/apps/details?id=com.gigglam",
        shots: [
            "store-assets/shots/play-gigglam-1.webp",
            "store-assets/shots/play-gigglam-2.webp",
            "store-assets/shots/play-gigglam-3.webp",
        ],
    },
    {
        id: "photomontage",
        name: "Photomontage",
        category: "Mobile photo editor",
        desc: "Mobile photo compositor with custom native canvas layers, filters, and export.",
        stack: "Imaging · React Native · Native Modules",
        icon: "store-assets/photomontage-icon.webp",
        playUrl: "https://play.google.com/store/apps/details?id=com.photomontage.app",
        shots: [
            "store-assets/shots/play-photomontage-1.webp",
            "store-assets/shots/play-photomontage-2.webp",
            "store-assets/shots/play-photomontage-3.webp",
        ],
    },
    {
        id: "architram",
        name: "ARDChitram",
        category: "AR camera drawing & sketching",
        desc: "Augmented-reality camera projection for sketching and real-world surface tracing.",
        stack: "AR & Camera · React Native · Native Bridge",
        icon: "store-assets/architram-icon.webp",
        playUrl: "https://play.google.com/store/apps/details?id=com.architram",
        shots: [
            "store-assets/shots/play-architram-2.webp",
            "store-assets/shots/play-architram-3.webp",
            "store-assets/shots/play-architram-1.webp",
        ],
    },
];

const APP_MAP = Object.fromEntries(APPS_CATALOG.map((app) => [app.id, app]));

const PROCESS_STAGES = {
    discovery: {
        kicker: "Discovery · Architecture",
        headline: "Map the system before writing production code.",
        desc: "We break product requirements into clear data schemas, typed REST or GraphQL contracts, offline sync rules, and sprint milestones so mobile, web, and backend teams build in lockstep.",
        artifacts: [
            ["Data Layer", "PostgreSQL & local schema"],
            ["API Spec", "Typed REST / GraphQL endpoints"],
            ["Roadmap", "Weekly shippable milestones"],
        ],
    },
    interface: {
        kicker: "Design · Motion",
        headline: "Platform-true ergonomics across every screen.",
        desc: "Shared visual tokens keep mobile and web coherent while preserving native iOS and Android gestures, 60fps Reanimated transitions, haptics, and accessible layout rhythm.",
        artifacts: [
            ["Design Tokens", "Shared color, type & spacing"],
            ["Native Motion", "60fps Reanimated & gestures"],
            ["Web Parity", "Responsive edge-ready views"],
        ],
    },
    engineering: {
        kicker: "Engineering · Full-Stack",
        headline: "Client, API, database, and AI built as one unit.",
        desc: "End-to-end TypeScript across React Native, Next.js web portals, Node.js backends, Stripe or IAP billing webhooks, and applied LLM or OCR pipelines.",
        artifacts: [
            ["Mobile & Web", "React Native, Expo & React"],
            ["Cloud APIs", "Node.js, WebSockets & Auth"],
            ["Applied AI", "LLM workflows, OCR & search"],
        ],
    },
    delivery: {
        kicker: "Delivery · Launch",
        headline: "Automated builds straight to real users.",
        desc: "Cloud build pipelines with Expo EAS and GitHub Actions, over-the-air JavaScript updates, crash and latency telemetry, and hands-on App Store & Google Play release compliance.",
        artifacts: [
            ["Automation", "EAS Build & GitHub Actions"],
            ["OTA Updates", "Instant JS & asset rollouts"],
            ["Store Release", "Play Console & App Store Connect"],
        ],
    },
};

// Top Dithered Cosmic Starfield Wave Banner (OrbitalBannerScene Only — No Rocket)
const initCosmicBanner = () => {
    if (!window.PixelRocket?.OrbitalBannerScene) return;
    const orbitalCanvas = document.querySelector(".orbital-rocket-canvas");
    if (!orbitalCanvas) return;

    const { OrbitalBannerScene } = window.PixelRocket;
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const pointerMotion = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const ctx = orbitalCanvas.getContext("2d");
    const scene = new OrbitalBannerScene(orbitalCanvas.width, orbitalCanvas.height);
    const wrap = orbitalCanvas.closest(".orbital-map");

    if (wrap) {
        wrap.addEventListener("pointermove", (e) => {
            if (!pointerMotion.matches || e.pointerType === "touch") return;
            const b = wrap.getBoundingClientRect();
            scene.setPointer((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
        });
        wrap.addEventListener("pointerleave", () => scene.clearPointer());
        wrap.addEventListener("click", (e) => {
            if (reduceMotion.matches) return;
            const b = wrap.getBoundingClientRect();
            scene.spawnSatellite((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
        });
    }

    let last = performance.now();
    const frame = (now) => {
        const dt = document.hidden ? 0 : Math.min(0.05, (now - last) / 1000);
        last = now;
        const rm = reduceMotion.matches;
        scene.update(dt, rm);
        scene.draw(ctx, rm);
        requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
};

// Hero Discipline Highlight Cycle
const initDisciplinePulse = () => {
    const rows = [...document.querySelectorAll(".discipline-row")];
    if (!rows.length) return;
    let idx = 0;
    let paused = false;

    const setActive = (nextIdx) => {
        idx = nextIdx;
        rows.forEach((r, i) => r.setAttribute("data-active", String(i === idx)));
    };

    rows.forEach((row, i) => {
        row.addEventListener("pointerenter", () => {
            paused = true;
            setActive(i);
        });
        row.addEventListener("pointerleave", () => { paused = false; });
    });

    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
    setInterval(() => {
        if (paused || document.hidden || reduceMotion.matches) return;
        setActive((idx + 1) % rows.length);
    }, 2600);
};

// Interactive How We Build Pipeline
const initPipelineStages = () => {
    const buttons = [...document.querySelectorAll(".stage-btn[data-stage]")];
    const kickerEl = document.querySelector("#stage-kicker");
    const headlineEl = document.querySelector("#stage-headline");
    const descEl = document.querySelector("#stage-desc");
    const artifactsEl = document.querySelector("#stage-artifacts");
    if (!buttons.length || !kickerEl) return;

    const renderStage = (key) => {
        const stage = PROCESS_STAGES[key];
        if (!stage) return;
        for (const btn of buttons) btn.setAttribute("aria-selected", String(btn.dataset.stage === key));
        kickerEl.textContent = stage.kicker;
        headlineEl.textContent = stage.headline;
        descEl.textContent = stage.desc;
        artifactsEl.innerHTML = stage.artifacts
            .map(([label, val]) => `<div class="artifact-item"><dt>${label}</dt><dd>${val}</dd></div>`)
            .join("");
    };

    for (const btn of buttons) {
        btn.addEventListener("click", () => renderStage(btn.dataset.stage));
    }
};

// Live Surat IST Clock
const initSuratClock = () => {
    const els = document.querySelectorAll("[data-ist-clock]");
    if (!els.length) return;
    const fmt = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    });
    const render = () => {
        const str = `${fmt.format(new Date())} IST`;
        for (const el of els) el.textContent = str;
    };
    render();
    setInterval(render, 15000);
};

// App Screenshot Modal
const initShowcaseModal = () => {
    const backdrop = document.querySelector("#app-modal");
    const mIcon = document.querySelector("#modal-icon");
    const mTitle = document.querySelector("#modal-title");
    const mMeta = document.querySelector("#modal-meta");
    const mDesc = document.querySelector("#modal-desc");
    const mShots = document.querySelector("#modal-shots");
    const mStores = document.querySelector("#modal-stores");
    const mClose = document.querySelector("#modal-close");

    const openModal = (id) => {
        const app = APP_MAP[id];
        if (!app || !backdrop) return;
        mIcon.src = app.icon;
        mIcon.alt = app.name;
        mTitle.textContent = app.name;
        mMeta.textContent = app.stack;
        mDesc.textContent = app.desc;

        mShots.innerHTML = "";
        for (const src of app.shots) {
            const img = document.createElement("img");
            img.src = src;
            img.alt = `${app.name} screenshot`;
            mShots.appendChild(img);
        }

        mStores.innerHTML = "";
        const playLink = document.createElement("a");
        playLink.className = "action";
        playLink.style.minHeight = "32px";
        playLink.style.padding = "0 14px";
        playLink.href = app.playUrl;
        playLink.target = "_blank";
        playLink.rel = "noopener";
        playLink.innerHTML = `<img src="store-assets/play-store.svg" alt="" width="13" height="13" style="margin-right:6px;"><span>Google Play</span>`;
        mStores.appendChild(playLink);

        backdrop.setAttribute("data-open", "");
        backdrop.setAttribute("aria-hidden", "false");
        mClose?.focus();
    };

    const closeModal = () => {
        if (!backdrop) return;
        backdrop.removeAttribute("data-open");
        backdrop.setAttribute("aria-hidden", "true");
    };

    mClose?.addEventListener("click", closeModal);
    backdrop?.addEventListener("click", (e) => { if (e.target === backdrop) closeModal(); });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && backdrop?.hasAttribute("data-open")) closeModal();
    });

    for (const trigger of document.querySelectorAll("[data-inspect-app]")) {
        trigger.addEventListener("click", () => openModal(trigger.dataset.inspectApp));
    }

    return openModal;
};

// One-Click Copy Email
const initCopyEmail = () => {
    const btn = document.querySelector("#copy-email-btn");
    const status = document.querySelector("#copy-status");
    if (!btn) return;
    btn.addEventListener("click", async () => {
        if (!navigator.clipboard?.writeText) return;
        try {
            await navigator.clipboard.writeText("shobhitshah094@gmail.com");
            btn.setAttribute("data-copied", "");
            if (status) status.textContent = "Email copied";
            setTimeout(() => {
                btn.removeAttribute("data-copied");
                if (status) status.textContent = "";
            }, 2200);
        } catch {
            // Clipboard unavailable
        }
    });
};

// Scroll-Synced Header Nav Pills
const initNavScrollSpy = () => {
    const navLinks = [...document.querySelectorAll(".nav-pills .nav-pill[href^='#']")];
    const sections = navLinks.map((a) => ({ link: a, el: document.querySelector(a.getAttribute("href")) })).filter((x) => x.el);
    if (!sections.length) return;

    const setActive = (targetEl) => {
        for (const { link, el } of sections) {
            link.classList.toggle("nav-pill-accent", el === targetEl);
        }
    };

    const sync = () => {
        if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 40) {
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

    for (const { link, el } of sections) link.addEventListener("click", () => setActive(el));
    let raf = 0;
    const schedule = () => {
        if (!raf) raf = requestAnimationFrame(() => { raf = 0; sync(); });
    };
    sync();
    window.addEventListener("scroll", schedule, { passive: true });
};

// Command Palette (Cmd+K / Ctrl+K / /)
const initCommandPalette = (openModal) => {
    const items = [
        { group: "Sections", title: "Shipped Apps", sub: "All 6 production apps", hint: "#showcase", run: () => location.assign("#showcase") },
        { group: "Sections", title: "What We Build", sub: "Mobile, Web, Backend & AI", hint: "#services", run: () => location.assign("#services") },
        { group: "Sections", title: "How We Build", sub: "Interactive engineering pipeline", hint: "#process", run: () => location.assign("#process") },
        { group: "Sections", title: "Company", sub: "Universal Labs · Surat, India", hint: "#company", run: () => location.assign("#company") },
        { group: "Sections", title: "Contact", sub: "shobhitshah094@gmail.com", hint: "#contact", run: () => location.assign("#contact") },
        { group: "Actions", title: "Open Shobhit Shah Portfolio", sub: "Engineering work & CV", hint: "Page", run: () => { window.location.href = "resume/"; } },
        { group: "Actions", title: "Copy Studio Email", sub: "shobhitshah094@gmail.com", hint: "Copy", run: () => document.querySelector("#copy-email-btn")?.click() },
        ...APPS_CATALOG.map((app) => ({
            group: "Apps",
            title: app.name,
            sub: app.desc,
            hint: "Inspect",
            run: () => openModal(app.id),
        })),
    ];

    const backdrop = document.createElement("div");
    backdrop.className = "cmdk-backdrop";
    backdrop.setAttribute("aria-hidden", "true");
    backdrop.innerHTML = `
        <div class="cmdk-dialog" role="dialog" aria-modal="true" aria-label="Quick command palette">
            <div class="cmdk-head">
                <input class="cmdk-input" type="text" placeholder="Search apps or jump to section..." autocomplete="off" spellcheck="false">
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

    const render = () => {
        const q = input.value.trim().toLowerCase();
        filtered = q ? items.filter((it) => `${it.title} ${it.sub} ${it.group}`.toLowerCase().includes(q)) : items.slice();
        if (activeIdx >= filtered.length) activeIdx = Math.max(0, filtered.length - 1);
        list.innerHTML = "";
        if (!filtered.length) {
            list.innerHTML = `<li class="cmdk-empty">No matching command or app</li>`;
            return;
        }
        let group = "";
        filtered.forEach((item, idx) => {
            if (item.group !== group) {
                group = item.group;
                const label = document.createElement("li");
                label.className = "cmdk-group-label";
                label.textContent = group;
                list.appendChild(label);
            }
            const li = document.createElement("li");
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "cmdk-item";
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
            btn.addEventListener("click", () => {
                close();
                item.run();
            });
            li.appendChild(btn);
            list.appendChild(li);
        });
    };

    const open = () => {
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
    };

    backdrop.addEventListener("click", (e) => { if (e.target === backdrop) close(); });
    input.addEventListener("input", () => { activeIdx = 0; render(); });
    input.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown" && filtered.length) {
            e.preventDefault();
            activeIdx = (activeIdx + 1) % filtered.length;
            render();
        } else if (e.key === "ArrowUp" && filtered.length) {
            e.preventDefault();
            activeIdx = (activeIdx - 1 + filtered.length) % filtered.length;
            render();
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
            backdrop.hasAttribute("data-open") ? close() : open();
        } else if (!editing && !backdrop.hasAttribute("data-open") && !e.metaKey && !e.ctrlKey && !e.altKey && e.key === "/") {
            e.preventDefault();
            open();
        }
    });
};

initCosmicBanner();
initDisciplinePulse();
initPipelineStages();
initSuratClock();
const openAppModal = initShowcaseModal();
initCopyEmail();
initNavScrollSpy();
initCommandPalette(openAppModal);
