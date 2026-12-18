/* ==========================================================================
   Hero background — framework showcase
   - drifting particle mesh on <canvas>
   - pointer parallax for the floating framework chips
   - cursor spotlight
   Respects prefers-reduced-motion, color-scheme, and pauses when tab hidden.
   ========================================================================== */

(() => {
  "use strict";

  const hero = document.querySelector(".hero");
  if (!hero) return;

  const canvas = hero.querySelector(".hero__canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;

  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const colorQuery = window.matchMedia("(prefers-color-scheme: dark)");
  const finePointer = window.matchMedia("(pointer: fine)");

  const DARK_PALETTE = ["#45d1fd", "#00c8b4", "#a78bfa", "#f2b01e", "#7fb3ff"];
  const LIGHT_PALETTE = ["#0284c7", "#0d9488", "#7c3aed", "#d97706", "#2563eb"];
  const LINK_DIST = 132;
  const POINTER_DIST = 190;

  const state = {
    ptx: 0.5, pty: 0.42,
    px: 0.5, py: 0.42,
    active: false,
    pointerX: 0,
    pointerY: 0,
  };

  let reduced = motionQuery.matches;
  let isDark = colorQuery.matches;
  let W = 0;
  let H = 0;
  let dpr = 1;
  let dots = [];
  let raf = 0;
  let running = false;

  /* ---------------------------------------------------------------- dots */

  function buildDots() {
    const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE;
    const count = Math.min(96, Math.max(34, Math.round((W * H) / 19000)));
    dots = Array.from({ length: count }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      r: 0.9 + Math.random() * 1.5,
      c: palette[(Math.random() * palette.length) | 0],
      a: (isDark ? 0.35 : 0.42) + Math.random() * 0.35,
    }));
  }

  function resize() {
    if (!ctx) return;

    const rect = hero.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(320, Math.round(rect.height));
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);

    if (w === W && h === H && nextDpr === dpr) return;

    W = w;
    H = h;
    dpr = nextDpr;

    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    buildDots();
    if (reduced) render();
  }

  /* -------------------------------------------------------------- render */

  function render() {
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);

    const n = dots.length;
    const buckets = [[], [], [], []];

    for (let i = 0; i < n; i++) {
      const d = dots[i];

      if (running) {
        d.x += d.vx;
        d.y += d.vy;
        if (d.x < -24) d.x = W + 24;
        else if (d.x > W + 24) d.x = -24;
        if (d.y < -24) d.y = H + 24;
        else if (d.y > H + 24) d.y = -24;
      }

      for (let j = i + 1; j < n; j++) {
        const o = dots[j];
        const dx = d.x - o.x;
        const dy = d.y - o.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < LINK_DIST) {
          const k = Math.min(3, ((1 - dist / LINK_DIST) * 4) | 0);
          buckets[k].push(d.x, d.y, o.x, o.y);
        }
      }
    }

    const alphas = isDark ? [0.045, 0.075, 0.105, 0.14] : [0.055, 0.09, 0.125, 0.16];
    const lineRgb = isDark ? "126, 176, 255" : "37, 99, 235";
    for (let b = 0; b < 4; b++) {
      const seg = buckets[b];
      if (!seg.length) continue;
      ctx.strokeStyle = `rgba(${lineRgb}, ${alphas[b]})`;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      for (let s = 0; s < seg.length; s += 4) {
        ctx.moveTo(seg[s], seg[s + 1]);
        ctx.lineTo(seg[s + 2], seg[s + 3]);
      }
      ctx.stroke();
    }

    if (state.active && running) {
      const cxp = state.pointerX;
      const cyp = state.pointerY;
      ctx.strokeStyle = isDark ? "rgba(150, 200, 255, 0.16)" : "rgba(37, 99, 235, 0.22)";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const d = dots[i];
        const dx = d.x - cxp;
        const dy = d.y - cyp;
        if (dx * dx + dy * dy < POINTER_DIST * POINTER_DIST) {
          ctx.moveTo(cxp, cyp);
          ctx.lineTo(d.x, d.y);
        }
      }
      ctx.stroke();
    }

    for (let i = 0; i < n; i++) {
      const d = dots[i];
      ctx.globalAlpha = d.a;
      ctx.fillStyle = d.c;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------------------------------------------------------------- loop */

  function applyVars() {
    const style = hero.style;
    style.setProperty("--px", `${(state.px * 100).toFixed(2)}%`);
    style.setProperty("--py", `${(state.py * 100).toFixed(2)}%`);
  }

  function tick() {
    state.px += (state.ptx - state.px) * 0.07;
    state.py += (state.pty - state.py) * 0.07;

    applyVars();
    render();
    raf = requestAnimationFrame(tick);
  }

  function start() {
    if (reduced || raf) return;
    running = true;
    raf = requestAnimationFrame(tick);
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    running = false;
  }

  /* ------------------------------------------------------------- pointer */

  if (finePointer.matches) {
    hero.addEventListener(
      "pointermove",
      (event) => {
        if (reduced) return;
        const rect = hero.getBoundingClientRect();
        const nx = (event.clientX - rect.left) / rect.width;
        const ny = (event.clientY - rect.top) / rect.height;

        state.ptx = nx;
        state.pty = ny;
        state.pointerX = event.clientX - rect.left;
        state.pointerY = event.clientY - rect.top;
        state.active = true;
        hero.classList.add("is-live");
      },
      { passive: true }
    );

    hero.addEventListener("pointerleave", () => {
      state.active = false;
    });
  }

  /* ----------------------------------------------------- lifecycle hooks */

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  const onColorChange = (event) => {
    isDark = event.matches;
    buildDots();
    if (reduced) render();
  };

  if (typeof colorQuery.addEventListener === "function") {
    colorQuery.addEventListener("change", onColorChange);
  } else if (typeof colorQuery.addListener === "function") {
    colorQuery.addListener(onColorChange);
  }

  const onMotionChange = (event) => {
    reduced = event.matches;
    if (reduced) {
      stop();
      applyVars();
      render();
    } else {
      start();
    }
  };

  if (typeof motionQuery.addEventListener === "function") {
    motionQuery.addEventListener("change", onMotionChange);
  } else if (typeof motionQuery.addListener === "function") {
    motionQuery.addListener(onMotionChange);
  }

  if ("ResizeObserver" in window) {
    new ResizeObserver(resize).observe(hero);
  } else {
    window.addEventListener("resize", resize);
  }

  /* ---------------------------------------------------------------- boot */

  resize();
  applyVars();

  if (reduced) render();
  else start();
})();
