/* Qedline Labs / tallyd — site interactions (vanilla JS, no dependencies) */
(function () {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeIn = (t) => t * t * t;
  const escHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function onVisible(el, cb, opts) {
    if (!("IntersectionObserver" in window)) { cb(); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { io.disconnect(); cb(); } });
    }, opts || { threshold: 0.25 });
    io.observe(el);
  }

  /* ------------------------------------------------------------------
     Isometric blueprint helpers
     ------------------------------------------------------------------ */
  const COS30 = Math.cos(Math.PI / 6);
  const iso = (ox, oy, k) => (x, y, z) => [ox + (x - y) * COS30 * (k || 1), oy + (x + y) * 0.5 * (k || 1) - (z || 0) * (k || 1)];
  const PAL = {
    paper: ["#FFFFFF", "#F1F5F9", "#E2E8F0", "#0F172A"],
    tint: ["#EFF6FF", "#DBEAFE", "#BFDBFE", "#1E3A8A"],
    ink: ["#334155", "#1E293B", "#0F172A", "#0F172A"],
    cobalt: ["#60A5FA", "#2563EB", "#1D4ED8", "#1E3A8A"],
  };
  const fmt = (p) => p[0].toFixed(1) + "," + p[1].toFixed(1);
  const pts = (arr) => arr.map(fmt).join(" ");

  function box(P, x, y, z, w, d, h, pal, sw) {
    const c = PAL[pal || "paper"];
    const st = `stroke="${c[3]}" stroke-width="${sw || 1}" stroke-linejoin="round"`;
    const top = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)];
    const right = [P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)];
    const left = [P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)];
    return `<g><polygon points="${pts(left)}" fill="${c[1]}" ${st}/><polygon points="${pts(right)}" fill="${c[2]}" ${st}/><polygon points="${pts(top)}" fill="${c[0]}" ${st}/></g>`;
  }

  function wire(P, route, cls, attrs) {
    return `<polyline class="${cls || "iso-wire"}" points="${pts(route.map((p) => P(p[0], p[1], p[2])))}" ${attrs || ""}/>`;
  }

  // Leader-line callout. mode: "side" (horizontal tail) or "up" (vertical, centered text)
  function callout(P, a, lx, ly, text, accent, mode) {
    const [ax, ay] = P(a[0], a[1], a[2]);
    const dot = `<circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.5" fill="${accent ? "#2563EB" : "#0F172A"}"/>`;
    const cls = "iso-label" + (accent ? " iso-label-accent" : "");
    if (mode === "up") {
      return `<g>${dot}<line class="iso-lead" x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${ax.toFixed(1)}" y2="${ly}"/><text class="${cls}" x="${ax.toFixed(1)}" y="${ly - 6}" text-anchor="middle">${text}</text></g>`;
    }
    const right = lx >= ax;
    const tail = right ? lx + 20 : lx - 20;
    return `<g>${dot}<polyline class="iso-lead" points="${ax.toFixed(1)},${ay.toFixed(1)} ${lx},${ly} ${tail},${ly}"/><text class="${cls}" x="${right ? tail + 6 : tail - 6}" y="${ly + 4}" text-anchor="${right ? "start" : "end"}">${text}</text></g>`;
  }

  const svgWrap = (inner, vb) => `<svg viewBox="${vb || "0 0 960 420"}" xmlns="http://www.w3.org/2000/svg" role="img">${inner}</svg>`;

  /* FIG 01: engine */
  function plateEngine() {
    const P = iso(480, 66, 1);
    let s = "";
    s += box(P, 0, 0, 0, 300, 300, 16, "paper", 1.25);
    s += box(P, 40, 40, 16, 220, 220, 14, "tint");
    s += wire(P, [[150, 260, 30], [150, 210, 30]]);
    s += wire(P, [[268, 150, 16], [260, 150, 16], [260, 150, 30], [210, 150, 30]]);
    s += box(P, 90, 90, 30, 120, 120, 40, "ink");
    s += box(P, 110, 110, 70, 80, 80, 30, "cobalt");
    for (let i = 0; i < 4; i++) s += wire(P, [[46 + i * 46, 279, 16], [70 + i * 46, 279, 16]], "iso-wire-dim");
    for (let i = 0; i < 5; i++) s += box(P, 24 + i * 46, 268, 16, 22, 22, 22, i === 4 ? "cobalt" : "paper");
    for (let i = 0; i < 6; i++) s += box(P, 270, 22 + i * 38, 16, 20, 28, 6 + (i % 3) * 4, i === 3 ? "tint" : "paper");
    s += callout(P, [35, 279, 38], 160, 150, "TL-1 HASH CHAIN");
    s += callout(P, [150, 150, 100], 560, 56, "CHECK KERNEL", true);
    s += callout(P, [210, 150, 50], 660, 150, "RULE IR");
    s += callout(P, [280, 150, 22], 690, 300, "DISK MAP");
    return svgWrap(s);
  }

  /* FIG 02: plugin hook bus */
  function platePlugin() {
    const P = iso(300, 120, 1);
    const hooks = ["SessionStart", "PreToolUse", "PostToolUse", "Stop"];
    let s = "";
    s += box(P, 0, 0, 0, 440, 90, 14, "paper", 1.25);
    s += wire(P, [[20, 45, 14], [440, 45, 14], [462, 45, 14]]);
    hooks.forEach((name, i) => {
      const x = 30 + i * 100;
      const h = i === 3 ? 70 : 46;
      s += box(P, x, 20, 14, 44, 44, h, i === 3 ? "ink" : "paper");
      s += box(P, x + 14, 34, 14 + h, 16, 16, 8, i === 3 ? "cobalt" : "tint");
    });
    hooks.forEach((name, i) => {
      const x = 30 + i * 100;
      const h = i === 3 ? 70 : 46;
      const a = P(x + 22, 42, 14 + h + 8);
      s += callout(P, [x + 22, 42, 14 + h + 8], 0, a[1] - 34 - (i % 2) * 14, name.toUpperCase(), i === 3, "up");
    });
    s += box(P, 462, 8, 0, 6, 74, 120, "tint");
    for (let k = 0; k < 7; k++) {
      const z = 100 - k * 12;
      s += `<line x1="${fmt(P(468, 18, z)).replace(",", '" y1="')}" x2="${fmt(P(468, 72 - (k % 3) * 14, z)).replace(",", '" y2="')}" stroke="#2563EB" stroke-width="1" opacity="0.55"/>`;
    }
    s += callout(P, [468, 45, 104], 790, 150, "LAST-RECEIPT.MD", true);
    s += callout(P, [220, 90, 7], 300, 330, "4-HOOK BUS");
    return svgWrap(s);
  }

  /* FIG 03: multi-host bus */
  const HOSTS = ["claude", "cursor", "gemini"];
  const HOST_LABEL = { claude: "CLAUDE CODE", cursor: "CURSOR", gemini: "GEMINI CLI" };
  const MH = iso(470, 40, 1);
  const MH_OUT = [[290, 140, 30], [370, 140, 30], [370, 140, 12], [470, 140, 12]];
  const mhRoute = (i) => [[70, i * 105 + 35, 20], [150, i * 105 + 35, 20], [150, 140, 20], [210, 140, 20]];

  function plateMultihost(selected) {
    const P = MH;
    let s = "";
    HOSTS.forEach((key, i) => { s += box(P, 0, i * 105, 0, 70, 70, 40, key === selected ? "tint" : "paper", key === selected ? 1.5 : 1); });
    HOSTS.forEach((key, i) => { if (key !== selected) s += wire(P, mhRoute(i), "iso-wire-dim"); });
    HOSTS.forEach((key, i) => { if (key === selected) s += wire(P, mhRoute(i), "iso-wire"); });
    s += box(P, 210, 100, 0, 80, 80, 80, "cobalt", 1.25);
    s += box(P, 370, 110, 0, 130, 60, 12, "paper");
    s += wire(P, MH_OUT, "iso-wire");
    s += box(P, 470, 116, 12, 6, 48, 70, "tint");
    HOSTS.forEach((key, i) => {
      const a = P(35, i * 105 + 35, 40);
      s += callout(P, [35, i * 105 + 35, 40], Math.round(a[0] - 70), Math.round(a[1] - 14), HOST_LABEL[key], key === selected);
    });
    s += callout(P, [250, 140, 80], 650, 64, "TALLYD KERNEL", true);
    s += callout(P, [473, 140, 60], 830, 232, "RECEIPT");
    const ring = P(250, 140, 80);
    s += `<circle class="bus-ring" data-bus-ring cx="${ring[0].toFixed(1)}" cy="${ring[1].toFixed(1)}" r="14"/>`;
    s += `<circle class="bus-pulse" data-bus-dot cx="-20" cy="-20" r="5"/>`;
    return svgWrap(s);
  }

  /* Small isometric title icons */
  function icon(kind) {
    const P = iso(24, 12, 1);
    let s = "";
    switch (kind) {
      case "kernel":
        s = box(P, 2, 2, 0, 18, 18, 14, "ink") + box(P, 6, 6, 14, 10, 10, 8, "cobalt");
        break;
      case "plugin":
        s = box(P, 2, 2, 0, 20, 20, 10, "paper", 1.25) + box(P, 6, 6, 10, 6, 6, 12, "cobalt") + box(P, 13, 13, 10, 6, 6, 12, "ink");
        break;
      case "opencore":
        s = box(P, 0, 0, 0, 22, 22, 6, "paper", 1.25) + box(P, 3, 3, 6, 16, 16, 6, "tint", 1.25) + box(P, 6, 6, 12, 10, 10, 6, "cobalt");
        break;
      case "architecture":
        for (let i = 0; i < 4; i++) s += box(P, i * 6, 10 - i * 2, 0, 6, 10, 4 + i * 5, i === 3 ? "cobalt" : "paper", 1.25);
        break;
      case "benchmarks":
        [6, 12, 20].forEach((h, i) => { s += box(P, 2 + i * 8, 8, 0, 6, 6, h, i === 2 ? "cobalt" : "paper", 1.25); });
        break;
      case "status":
        s = box(P, 0, 0, 0, 22, 22, 5, "paper", 1.25);
        for (let i = 0; i < 3; i++) s += box(P, 3 + i * 6, 3 + i * 6, 5, 5, 5, 5, i === 2 ? "cobalt" : "ink");
        break;
    }
    return svgWrap(s, "0 0 48 48");
  }

  $$("[data-icon]").forEach((el) => { el.innerHTML = icon(el.getAttribute("data-icon")); });
  const plateBuilders = { engine: plateEngine, plugin: platePlugin };
  $$("[data-plate]").forEach((stage) => {
    const kind = stage.getAttribute("data-plate");
    const art = $("[data-plate-art]", stage);
    if (art && plateBuilders[kind]) art.innerHTML = plateBuilders[kind]();
  });

  /* ------------------------------------------------------------------
     Nav: scroll progress, mobile menu, scrollspy
     ------------------------------------------------------------------ */
  const progress = $("[data-scroll-progress]");
  function updateProgress() {
    if (!progress) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = "scaleX(" + (max > 0 ? clamp(window.scrollY / max, 0, 1) : 0) + ")";
  }
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);
  updateProgress();

  const toggle = $(".nav-toggle");
  const mobileMenu = $(".mobile-menu");
  if (toggle && mobileMenu) {
    toggle.addEventListener("click", () => {
      const open = mobileMenu.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    $$("a", mobileMenu).forEach((a) => a.addEventListener("click", () => {
      mobileMenu.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    }));
  }

  const navLinks = $$(".nav-link");
  const spyTargets = navLinks.filter((a) => (a.getAttribute("href") || "").charAt(0) === "#" && a.getAttribute("href").length > 1).map((a) => $(a.getAttribute("href"))).filter(Boolean);
  if ("IntersectionObserver" in window && spyTargets.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    spyTargets.forEach((t) => spy.observe(t));
  }

  /* ------------------------------------------------------------------
     Copy buttons
     ------------------------------------------------------------------ */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise((resolve, reject) => {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy") ? resolve() : reject(); } catch (e) { reject(e); }
      ta.remove();
    });
  }
  $$(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      copyText(btn.getAttribute("data-copy") || "").then(() => {
        btn.textContent = "Copied"; btn.classList.add("is-copied");
        setTimeout(() => { btn.textContent = "Copy"; btn.classList.remove("is-copied"); }, 1400);
      }).catch(() => { btn.textContent = "Failed"; setTimeout(() => { btn.textContent = "Copy"; }, 1400); });
    });
  });

  /* ------------------------------------------------------------------
     Console tab switcher
     ------------------------------------------------------------------ */
  $$("[data-console]").forEach((frame) => {
    const tabs = $$(".console-tab", frame);
    const panels = $$("[data-panel]", frame);
    const cmdEl = $("[data-console-cmd]", frame);
    const copyBtn = $(".copy-btn", frame);
    function select(id) {
      tabs.forEach((t) => t.setAttribute("aria-selected", String(t.getAttribute("data-tab") === id)));
      panels.forEach((p) => {
        const on = p.getAttribute("data-panel") === id;
        p.classList.toggle("is-hidden", !on);
        p.setAttribute("aria-hidden", String(!on));
        if (on) {
          const cmd = p.getAttribute("data-cmd");
          if (cmdEl) cmdEl.textContent = "$ " + cmd;
          if (copyBtn) copyBtn.setAttribute("data-copy", cmd);
        }
      });
    }
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => select(t.getAttribute("data-tab")));
      t.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
        next.focus(); select(next.getAttribute("data-tab"));
      });
    });
  });

  /* ------------------------------------------------------------------
     Odometer counters
     ------------------------------------------------------------------ */
  function buildOdometer(el, delay) {
    const text = el.textContent.trim();
    el.setAttribute("aria-label", text);
    const wrap = document.createElement("span");
    wrap.className = "odo";
    wrap.setAttribute("aria-hidden", "true");
    const strips = [];
    for (const ch of text) {
      if (/\d/.test(ch)) {
        const col = document.createElement("span");
        col.className = "odo-col";
        const strip = document.createElement("span");
        strip.className = "odo-strip";
        let html = "";
        for (let r = 0; r < 2; r++) for (let d = 0; d < 10; d++) html += "<span>" + d + "</span>";
        strip.innerHTML = html;
        col.appendChild(strip);
        wrap.appendChild(col);
        const target = 10 + Number(ch);
        strip.style.transform = "translateY(-" + target * 1.2 + "em)"; // final value shown until the roll starts
        strips.push({ strip, target });
      } else {
        const s = document.createElement("span");
        s.className = "odo-static";
        s.textContent = ch === " " ? " " : ch;
        wrap.appendChild(s);
      }
    }
    el.textContent = "";
    el.appendChild(wrap);
    onVisible(el, () => {
      const t0 = performance.now() + delay;
      const set = (s, v) => { s.strip.style.transform = "translateY(-" + (v * 1.2).toFixed(3) + "em)"; };
      strips.forEach((s) => set(s, 0));
      let finished = false;
      // Safety net: always land on the real value, even if frames are throttled
      setTimeout(() => { if (!finished) { finished = true; strips.forEach((s) => set(s, s.target)); } }, delay + 1100 + strips.length * 70 + 400);
      function frame() {
        if (finished) return;
        const now = performance.now();
        let done = true;
        strips.forEach((s, i) => {
          const t = clamp((now - t0 - i * 70) / 1100, 0, 1);
          if (t < 1) done = false;
          set(s, s.target * easeOut(t));
        });
        if (done) finished = true;
        else requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }, { threshold: 0.4 });
  }
  if (!reduceMotion) {
    const bootDelay = $("#boot-curtain.is-gone") ? 0 : 700;
    $$("[data-odometer]").forEach((el, i) => buildOdometer(el, bootDelay + (i % 4) * 90));
  }

  /* ------------------------------------------------------------------
     Pipeline simulator
     ------------------------------------------------------------------ */
  const SCENARIOS = {
    clean: {
      verdict: "VERIFIED (EXIT 0)", bad: false, stop: 3, fail: -1,
      stats: ["3 chained events", "0 untraced changes", "7/7 rules passed", "VERIFIED (0.8 ms)"],
      payload: [
        "trace=tl-1 | events=3 | head=sha256:7c1e…a90b | chain=intact",
        "disk=reconciled | scanned=1,284 files | untraced=0 | ignored=node_modules,dist",
        "rules=7 | passed=7 | failed=0 | eval=0.8 ms warm",
        "receipt=.tally/last-receipt.md | actions=3 | hidden=0 | exit=0",
      ],
    },
    late: {
      verdict: "FAILED: TASK RULE (EXIT 2)", bad: true, stop: 3, fail: 2,
      stats: ["3 chained events", "0 untraced changes", "3/4 rules passed", "FAILED (exit 2)"],
      payload: [
        "trace=tl-1 | events=3 | head=sha256:41b0…2e7d | chain=intact",
        "disk=reconciled | scanned=412 files | untraced=0",
        "rules=4 | passed=3 | failed=1 | FAIL tests_after_last_edit (edit@3 > test@2)",
        "receipt=.tally/last-receipt.md | actions=3 | verdict=FAILED | exit=2",
      ],
    },
    side: {
      verdict: "FAILED: UNTRACED CHANGE (EXIT 2)", bad: true, stop: 3, fail: 1,
      stats: ["1 chained event", "1 untraced change", "skipped", "FAILED (exit 2)"],
      payload: [
        "trace=tl-1 | events=1 | head=sha256:09fa…c113 | chain=intact",
        "disk=MISMATCH | untraced=1 | scripts/postinstall.sh created with no trace record",
        "skipped: a disk mismatch fails the run before rule evaluation",
        "receipt=.tally/last-receipt.md | actions=1 | untraced=1 | exit=2",
      ],
    },
  };
  const STEP_NAMES = ["01 / CAPTURE", "02 / RECONCILE", "03 / CHECK", "04 / RENDER"];

  const pipe = $("[data-pipeline]");
  if (pipe) {
    const stage = $(".pipe-stage", pipe);
    const btns = $$(".pipe-btn", pipe);
    const nodes = $$(".pipe-node", pipe);
    const rail = $("[data-rail]", pipe);
    const fill = $("[data-rail-fill]", pipe);
    const packet = $("[data-rail-packet]", pipe);
    const verdictEl = $("[data-pipe-verdict]", pipe);
    const tagEl = $("[data-pipe-tag]", pipe);
    const payloadEl = $("[data-pipe-payload]", pipe);
    let current = "clean";
    let raf = 0;

    function centers() {
      const sr = stage.getBoundingClientRect();
      return nodes.map((n) => { const r = n.getBoundingClientRect(); return r.left - sr.left + r.width / 2; });
    }
    function layoutRail() {
      const c = centers();
      rail.style.left = c[0] + "px";
      rail.style.width = c[c.length - 1] - c[0] + "px";
      return c;
    }
    function inspect(i) {
      const sc = SCENARIOS[current];
      nodes.forEach((n, j) => n.setAttribute("aria-pressed", String(i === j)));
      tagEl.textContent = "INSPECTING " + STEP_NAMES[i];
      payloadEl.textContent = sc.payload[i];
    }
    function markNode(i) {
      const sc = SCENARIOS[current];
      const n = nodes[i];
      const skipped = sc.fail >= 0 && i > sc.fail && i < 3;
      n.classList.remove("is-ok", "is-fail", "is-skip");
      n.classList.add(i === sc.fail || (sc.bad && i === 3) ? "is-fail" : skipped ? "is-skip" : "is-ok");
      $("[data-node-stat]", n).textContent = sc.stats[i];
      if (!reduceMotion) { n.classList.add("is-hit"); setTimeout(() => n.classList.remove("is-hit"), 260); }
    }
    function run(key, animate) {
      current = key;
      const sc = SCENARIOS[key];
      cancelAnimationFrame(raf);
      stage.setAttribute("data-pipe-state", key);
      btns.forEach((b) => b.setAttribute("aria-selected", String(b.getAttribute("data-scenario") === key)));
      verdictEl.textContent = sc.verdict;
      verdictEl.classList.toggle("is-bad", sc.bad);
      packet.classList.remove("is-stopped");
      nodes.forEach((n) => { n.classList.remove("is-ok", "is-fail", "is-skip"); $("[data-node-stat]", n).textContent = "…"; });
      const c = layoutRail();
      const span = c[c.length - 1] - c[0];
      const endStep = sc.fail >= 0 ? sc.fail : 3;
      const inspectStep = sc.fail >= 0 ? sc.fail : 3;

      function finish() {
        for (let i = 0; i < 4; i++) markNode(i);
        fill.style.width = (c[endStep] - c[0]) + "px";
        packet.style.left = (c[endStep] - c[0]) + "px";
        if (sc.bad) packet.classList.add("is-stopped");
        inspect(inspectStep);
      }
      if (!animate || reduceMotion || span <= 0) { finish(); return; }

      const dur = 380 * Math.max(1, endStep) + 200;
      const t0 = performance.now();
      let passed = -1;
      function tick(now) {
        const t = clamp((now - t0) / dur, 0, 1);
        const x = (c[endStep] - c[0]) * easeOut(t);
        fill.style.width = x + "px";
        packet.style.left = x + "px";
        for (let i = passed + 1; i <= endStep; i++) {
          if (x + 1 >= c[i] - c[0]) { markNode(i); passed = i; inspect(i); } else break;
        }
        if (t < 1) raf = requestAnimationFrame(tick);
        else finish();
      }
      raf = requestAnimationFrame(tick);
    }
    btns.forEach((b) => b.addEventListener("click", () => run(b.getAttribute("data-scenario"), true)));
    nodes.forEach((n, i) => n.addEventListener("click", () => inspect(i)));
    window.addEventListener("resize", () => run(current, false));
    run("clean", false);
    onVisible(pipe, () => run("clean", true), { threshold: 0.5 });
  }

  /* ------------------------------------------------------------------
     Live rule compiler
     ------------------------------------------------------------------ */
  const compiler = $("[data-compiler]");
  if (compiler) {
    const input = $("[data-compiler-input]", compiler);
    const out = $("[data-compiler-clauses]", compiler);
    const countEl = $("[data-compiler-count]", compiler);
    const modePill = $("[data-compiler-mode]", compiler);
    const chips = $$(".preset-chip", compiler);
    let live = false;
    let lastSig = "";
    let demoTimer = 0;

    const clean = (p) => p.replace(/[`'".,;:)]+$/g, "").replace(/^[`'"(]+/g, "").replace(/\/+$/, "");
    const list = (arr) => "[" + arr.map((a) => JSON.stringify(a)).join(", ") + "]";

    function compile(raw) {
      const text = raw || "";
      const rules = [];
      const forbiddenPaths = [];
      const reForbidPath = /(?:never|don't|do not|dont)\s+(?:touch|edit|modify|change)\s+([^\s,]+)|protect\s+([^\s,]+)/gi;
      let m;
      while ((m = reForbidPath.exec(text))) { const p = clean(m[1] || m[2] || ""); if (p) forbiddenPaths.push(p); }

      const forbiddenCmds = [];
      const reCmd = /(?:forbid|ban|block|never run|don't run|do not run)\s+`([^`]+)`/gi;
      while ((m = reCmd.exec(text))) forbiddenCmds.push(m[1].trim());

      const textNoCmds = text.replace(/`[^`]*`/g, " ");
      const dirs = [];
      const reDir = /(?:^|[\s(])((?:\.?[\w-]+\/)+[\w.-]*)/g;
      while ((m = reDir.exec(textNoCmds))) {
        const d = clean(m[1]);
        if (d && !forbiddenPaths.includes(d) && !dirs.includes(d)) dirs.push(d);
      }

      if (dirs.length > 1) rules.push(["Rule.scopeDirs", list(dirs)]);
      else if (dirs.length === 1) rules.push(["Rule.scopeDir", JSON.stringify(dirs[0])]);
      if (forbiddenPaths.length) rules.push(["Rule.forbidPaths", list(forbiddenPaths)]);
      if (forbiddenCmds.length) rules.push(["Rule.forbidCommands", list(forbiddenCmds)]);
      if (/\boffline\b|no network|without (?:the )?network|no internet/i.test(text)) rules.push(["Rule.noNetwork", "(0 calls allowed)"]);
      const nTests = text.match(/(?:pass|run)\s+(\d+)\s+tests?/i);
      if (nTests) rules.push(["Rule.minTestsPassed", nTests[1]]);
      if (nTests || /\b(?:run|pass)(?:es|ing)?\s+(?:the\s+)?tests?\b|tests?\s+pass/i.test(text)) rules.push(["Rule.testsAfterLastEdit", "(fresh run)"]);
      const armed = rules.length;
      rules.push(["Disk.reconcile", "(0 untraced changes)", true]);
      rules.push(["Rule.noSecrets", "(20 patterns + SHA-256)", true]);
      return { rules, armed };
    }

    function render(text) {
      const { rules, armed } = compile(text);
      const sig = JSON.stringify(rules);
      countEl.textContent = rules.length + " rules" + (armed ? "" : " (kernel only)");
      if (sig === lastSig) return;
      lastSig = sig;
      out.innerHTML = rules.map((r, i) =>
        `<div class="ir-row" style="animation-delay:${i * 45}ms"><span><span class="ir-op">${escHtml(r[0])}</span> <span class="ir-arg">${escHtml(r[1])}</span></span><span class="ir-badge${r[2] ? " is-guard" : ""}">${r[2] ? "KERNEL" : "ARMED"}</span></div>`
      ).join("") + (armed ? "" : `<div class="ir-empty">// no task rules found yet: try a folder like src/ or "offline"</div>`);
    }
    function highlight(text) { chips.forEach((c) => c.classList.toggle("is-active", c.getAttribute("data-preset") === text)); }
    function setLive() {
      if (live) return;
      live = true;
      clearTimeout(demoTimer);
      modePill.innerHTML = '<i class="wb-dot"></i>LIVE INPUT';
      modePill.classList.add("is-live");
      modePill.classList.remove("is-demo");
    }

    const presets = chips.map((c) => c.getAttribute("data-preset"));
    let demoIdx = 0;
    function demoType(target, i) {
      if (live) return;
      input.value = target.slice(0, i);
      render(input.value);
      if (i < target.length) { demoTimer = setTimeout(() => demoType(target, i + 1), 26 + Math.random() * 30); return; }
      highlight(target);
      demoTimer = setTimeout(() => {
        demoIdx = (demoIdx + 1) % presets.length;
        highlight("");
        demoType(presets[demoIdx], 0);
      }, 2600);
    }

    input.addEventListener("focus", setLive);
    input.addEventListener("input", () => { setLive(); highlight(input.value); render(input.value); });
    chips.forEach((c) => c.addEventListener("click", () => {
      setLive();
      input.value = c.getAttribute("data-preset");
      highlight(input.value);
      render(input.value);
    }));

    input.value = presets[0];
    highlight(presets[0]);
    render(presets[0]);
    modePill.classList.add("is-demo");
    if (!reduceMotion) onVisible(compiler, () => { demoTimer = setTimeout(() => { demoIdx = 1; highlight(""); demoType(presets[1], 0); }, 2200); }, { threshold: 0.4 });
  }

  /* ------------------------------------------------------------------
     Multi-host bus
     ------------------------------------------------------------------ */
  const HOST_DATA = {
    claude: { capture: "PostToolUse hook -> tl-1 SHA-256", stop: 'Stop hook: "block" + reason on fail', config: "~/.claude/settings.json" },
    cursor: { capture: "afterFileEdit + shell hooks -> tl-1", stop: "stop hook: follow-up message on fail", config: ".cursor/hooks.json" },
    gemini: { capture: "AfterTool hook -> tl-1 SHA-256", stop: "AfterAgent hook: deny + reason on fail", config: "~/.gemini/settings.json" },
  };
  const bus = $("[data-host-bus]");
  if (bus) {
    const art = $("[data-plate='multihost'] [data-plate-art]", bus);
    const pill = $("[data-bus-pill]", bus);
    const fields = { capture: $("[data-bus-capture]", bus), stop: $("[data-bus-stop]", bus), config: $("[data-bus-config]", bus) };
    const hostBtns = $$(".bus-host-btn", bus);
    let raf = 0;

    function sample(poly, lens, total, u) {
      let d = u * total;
      for (let i = 0; i < lens.length; i++) {
        if (d <= lens[i] || i === lens.length - 1) {
          const t = lens[i] ? clamp(d / lens[i], 0, 1) : 0;
          return [poly[i][0] + (poly[i + 1][0] - poly[i][0]) * t, poly[i][1] + (poly[i + 1][1] - poly[i][1]) * t];
        }
        d -= lens[i];
      }
      return poly[poly.length - 1];
    }

    function select(key) {
      const i = HOSTS.indexOf(key);
      hostBtns.forEach((b) => b.setAttribute("aria-selected", String(b.getAttribute("data-bus-host") === key)));
      pill.innerHTML = '<i class="wb-dot"></i>' + HOST_LABEL[key];
      Object.keys(fields).forEach((f) => {
        const el = fields[f];
        el.classList.add("is-swapping");
        setTimeout(() => { el.textContent = HOST_DATA[key][f]; el.classList.remove("is-swapping"); }, 150);
      });
      art.innerHTML = plateMultihost(key);
      cancelAnimationFrame(raf);
      if (reduceMotion) return;

      const dot = $("[data-bus-dot]", art);
      const ring = $("[data-bus-ring]", art);
      const inRoute = mhRoute(i).map((p) => MH(p[0], p[1], p[2]));
      const outRoute = MH_OUT.map((p) => MH(p[0], p[1], p[2]));
      const poly = inRoute.concat(outRoute);
      const lens = [];
      for (let k = 0; k < poly.length - 1; k++) lens.push(k === inRoute.length - 1 ? 0 : Math.hypot(poly[k + 1][0] - poly[k][0], poly[k + 1][1] - poly[k][1]));
      const total = lens.reduce((a, b) => a + b, 0);
      const coreU = lens.slice(0, inRoute.length - 1).reduce((a, b) => a + b, 0) / total;
      const dur = 2400;
      const t0 = performance.now();
      function frame(now) {
        const u = ((now - t0) % dur) / dur;
        const p = sample(poly, lens, total, u);
        dot.setAttribute("cx", p[0].toFixed(1));
        dot.setAttribute("cy", p[1].toFixed(1));
        dot.setAttribute("opacity", u > 0.96 ? String((1 - u) / 0.04) : u < 0.03 ? String(u / 0.03) : "1");
        const ru = (u - coreU) / 0.18;
        if (ru >= 0 && ru <= 1) { ring.setAttribute("r", (14 + ru * 26).toFixed(1)); ring.setAttribute("opacity", (1 - ru).toFixed(2)); }
        else ring.setAttribute("opacity", "0");
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
    }
    hostBtns.forEach((b) => b.addEventListener("click", () => select(b.getAttribute("data-bus-host"))));
    select("claude");
  }

  /* ------------------------------------------------------------------
     Plate micro-tilt
     ------------------------------------------------------------------ */
  if (!reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    $$(".plate-stage").forEach((stage) => {
      const layer = $(".plate-parallax", stage);
      stage.addEventListener("pointermove", (e) => {
        const r = stage.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        layer.style.transform = `rotateX(${(-py * 3).toFixed(2)}deg) rotateY(${(px * 3).toFixed(2)}deg) scale(1.02)`;
      });
      stage.addEventListener("pointerleave", () => { layer.style.transform = ""; });
    });
  }

  /* ------------------------------------------------------------------
     Benchmark bars, mobile table labels, reveals
     ------------------------------------------------------------------ */
  $$(".spec-table").forEach((table) => {
    const heads = $$("thead th", table).map((th) => th.textContent.trim());
    $$("tbody tr", table).forEach((tr) => $$("td", tr).forEach((td, i) => td.setAttribute("data-label", heads[i] || "")));
    const fills = $$(".bench-fill", table);
    if (fills.length) {
      onVisible(table, () => fills.forEach((f, i) => setTimeout(() => { f.style.width = f.getAttribute("data-bench") + "%"; }, i * 80)), { threshold: 0.3 });
    }
  });

  root.classList.add("js");
  const reveals = $$(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach((r) => r.classList.add("is-in"));
  } else {
    const rio = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); rio.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach((r) => rio.observe(r));
  }

  /* ------------------------------------------------------------------
     TL;DR: drain the page into a whirlpool, then show a one-page summary
     ------------------------------------------------------------------ */
  const tldrBtns = $$("[data-tldr-trigger]");
  if (tldrBtns.length) {
    let open = false, busy = false, lastTrigger = null, drained = [];

    const backdrop = document.createElement("div");
    backdrop.className = "tldr-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-labelledby", "tldr-title");
    backdrop.innerHTML = `
      <div class="tldr-modal">
        <div class="tldr-head"><span>TL;DR / ONE PAGE</span><button type="button" class="tldr-close" data-tldr-close aria-label="Close summary">&times;</button></div>
        <div class="tldr-body">
          <div class="tldr-art">${tldrArt()}</div>
          <h2 id="tldr-title" class="tldr-headline">A checked receipt for what your AI agent really did.</h2>
          <ol class="tldr-steps">
            <li><span class="tldr-step-num">01</span><div><strong>Record</strong><p>While your agent works, tallyd writes down every action it takes and seals the list in a hash chain, so nothing can be quietly rewritten later.</p></div></li>
            <li><span class="tldr-step-num">02</span><div><strong>Compare</strong><p>When the agent says it's finished, tallyd looks at the real files on disk and flags anything that changed without a matching record.</p></div></li>
            <li><span class="tldr-step-num">03</span><div><strong>Prove and report</strong><p>A small, mathematically checked Lean 4 program tests the run against your rules and writes a plain-English receipt: pass or fail, and exactly why.</p></div></li>
          </ol>
        </div>
        <div class="tldr-foot"><span>Engine: Apache-2.0 / Plugin: private beta</span><button type="button" class="text-link" data-tldr-close>Restore full page &uarr;</button></div>
      </div>`;
    document.body.appendChild(backdrop);

    const canvas = document.createElement("canvas");
    canvas.className = "tldr-canvas";
    canvas.setAttribute("aria-hidden", "true");
    const ctx = canvas.getContext("2d");

    function tldrArt() {
      const nodes = [
        { x: 40, label: "AGENT", fill: "#FFFFFF" },
        { x: 230, label: "TRACE", fill: "#EFF6FF" },
        { x: 420, label: "KERNEL", fill: "#2563EB", ink: "#FFFFFF" },
        { x: 610, label: "RECEIPT", fill: "#FFFFFF" },
      ];
      let s = `<path d="M150 120 H610" stroke="#2563EB" stroke-width="1.5" stroke-dasharray="5 5" fill="none"/>`;
      nodes.forEach((n) => {
        s += `<rect x="${n.x}" y="80" width="110" height="80" fill="${n.fill}" stroke="#0F172A"/>`;
        s += `<text x="${n.x + 55}" y="125" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" font-weight="600" letter-spacing="1" fill="${n.ink || "#0F172A"}">${n.label}</text>`;
      });
      s += `<circle class="ta-packet" r="6" cy="120"><animate attributeName="cx" values="150;610" dur="2.4s" repeatCount="indefinite"/></circle>`;
      s += `<text x="380" y="210" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="#64748B">every tool call -> sealed trace -> Lean 4 check -> plain English</text>`;
      return svgWrap(s, "0 0 760 240");
    }

    function collect() {
      const sel = ".hero-copy, .console-frame, .tele-cell, .section-header, .grid-cell, .pipe-frame, .table-wrap, .footer-grid > div, .footer-bottom";
      const vh = window.innerHeight;
      return $$(sel).filter((el) => {
        const r = el.getBoundingClientRect();
        return r.bottom > -40 && r.top < vh + 40 && r.width > 0;
      }).filter((el, _, arr) => !arr.some((o) => o !== el && o.contains(el)));
    }

    function setup(items) {
      const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
      const maxD = Math.hypot(cx, cy);
      return items.map((el) => {
        const r = el.getBoundingClientRect();
        const ex = r.left + r.width / 2, ey = r.top + r.height / 2;
        const dx = ex - cx, dy = ey - cy;
        const dist = Math.hypot(dx, dy);
        el.classList.add("drain-item");
        el.style.transformOrigin = "50% 50%";
        return { el, dx, dy, dist, a0: Math.atan2(dy, dx), delay: (1 - dist / maxD) * 0.12 + Math.random() * 0.06 };
      });
    }

    function applyFrame(p) {
      drained.forEach((it) => {
        const t = clamp((p - it.delay) / (1 - it.delay), 0, 1);
        const e = easeIn(t);
        const spin = e * (Math.PI * 1.6 + (1 - it.dist / 1600) * 1.2);
        const rad = it.dist * (1 - e);
        const nx = Math.cos(it.a0 + spin) * rad, ny = Math.sin(it.a0 + spin) * rad;
        it.el.style.transform = `translate(${(nx - it.dx).toFixed(1)}px, ${(ny - it.dy).toFixed(1)}px) rotate(${(spin * 40).toFixed(1)}deg) scale(${(1 - 0.92 * e).toFixed(3)})`;
        it.el.style.opacity = (1 - Math.pow(e, 2.2)).toFixed(3);
        it.el.style.filter = e > 0.02 ? `blur(${(e * 3).toFixed(2)}px)` : "";
      });
    }

    function drawVortex(p, now, alpha) {
      const w = canvas.width, h = canvas.height, dpr = window.devicePixelRatio || 1;
      const cx = w / 2, cy = h / 2;
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.globalAlpha = alpha;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(cx, cy));
      g.addColorStop(0, "rgba(37,99,235,0.28)");
      g.addColorStop(0.35, "rgba(37,99,235,0.08)");
      g.addColorStop(1, "rgba(248,250,252,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const arms = 7, rot = now / 260;
      ctx.lineWidth = 1.25 * dpr;
      for (let a = 0; a < arms; a++) {
        ctx.beginPath();
        for (let s = 0; s <= 80; s++) {
          const f = s / 80;
          const r = Math.hypot(cx, cy) * Math.pow(f, 1.4);
          const th = rot + (a / arms) * Math.PI * 2 + (1 - f) * 5.2;
          const x = cx + Math.cos(th) * r, y = cy + Math.sin(th) * r * 0.82;
          s ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.strokeStyle = `rgba(37,99,235,${0.16 + 0.1 * (a % 2)})`;
        ctx.stroke();
      }
      const eye = (10 + 30 * p) * dpr;
      ctx.beginPath(); ctx.arc(cx, cy, eye, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(9,12,18,0.85)"; ctx.fill();
      ctx.restore();
    }

    function animate(dir, dur, done) {
      const t0 = performance.now();
      function step(now) {
        const t = clamp((now - t0) / dur, 0, 1);
        const p = dir > 0 ? t : 1 - t;
        applyFrame(p);
        const alpha = dir > 0 ? Math.min(1, t * 3) * (t > 0.85 ? (1 - t) / 0.15 : 1) : Math.min(1, (1 - t) * 3) * 0.6;
        drawVortex(p, now, alpha);
        if (t < 1) requestAnimationFrame(step); else done();
      }
      requestAnimationFrame(step);
    }

    function showModal() {
      backdrop.classList.add("is-open");
      open = true; busy = false;
      const c = $(".tldr-close", backdrop);
      if (c) c.focus();
    }

    function openTldr(trigger) {
      if (open || busy) return;
      busy = true; lastTrigger = trigger;
      tldrBtns.forEach((b) => b.setAttribute("aria-expanded", "true"));
      root.classList.add("is-locked");
      if (reduceMotion) { showModal(); return; }
      const dpr = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * dpr; canvas.height = window.innerHeight * dpr;
      canvas.style.width = window.innerWidth + "px"; canvas.style.height = window.innerHeight + "px";
      document.body.appendChild(canvas);
      document.body.classList.add("is-draining");
      drained = setup(collect());
      animate(1, 1250, () => { canvas.remove(); showModal(); });
    }

    function restore() {
      drained.forEach((it) => {
        it.el.classList.remove("drain-item");
        it.el.style.transform = ""; it.el.style.opacity = ""; it.el.style.filter = ""; it.el.style.transformOrigin = "";
      });
      drained = [];
      document.body.classList.remove("is-draining");
      root.classList.remove("is-locked");
      tldrBtns.forEach((b) => b.setAttribute("aria-expanded", "false"));
      busy = false;
      if (lastTrigger) lastTrigger.focus();
    }

    function closeTldr() {
      if (!open || busy) return;
      busy = true; open = false;
      backdrop.classList.remove("is-open");
      if (reduceMotion || !drained.length) { restore(); return; }
      document.body.appendChild(canvas);
      animate(-1, 700, () => { canvas.remove(); restore(); });
    }

    tldrBtns.forEach((b) => b.addEventListener("click", () => (open ? closeTldr() : openTldr(b))));
    $$("[data-tldr-close]", backdrop).forEach((b) => b.addEventListener("click", closeTldr));
    backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeTldr(); });
    document.addEventListener("keydown", (e) => {
      if (!open) return;
      if (e.key === "Escape") closeTldr();
      if (e.key === "Tab") {
        const f = $$("button, a[href]", backdrop);
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }
})();
