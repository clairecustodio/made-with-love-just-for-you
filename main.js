(() => {
  const $ = (id) => document.getElementById(id);
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const scenes = {
    gift: $("gift"),
    fireworks: $("fwScene"),
    card: $("cardScene"),
  };
  function show(name) {
    Object.entries(scenes).forEach(([k, el]) => el.classList.toggle("active", k === name));
  }

  /* =====================================================
     SETTINGS (you can change these)
  ===================================================== */
  const SONG_VOLUME = 0.9;   // 0 to 1
  const SHOW_SECONDS = 34;   // how long the fireworks show lasts before the finale and the heart
  const HEART_SECONDS = 10;  // heart time: about 3 seconds to form + 7 seconds on screen

  /* =====================================================
     GOLD DUST (decoration)
  ===================================================== */
  function addDust(scene, n) {
    const box = document.createElement("div");
    box.className = "dusts";
    for (let i = 0; i < n; i++) {
      const d = document.createElement("i");
      d.className = "dust";
      const s = rand(2, 4.5);
      d.style.cssText =
        `left:${rand(0, 100)}%;top:${rand(15, 100)}%;width:${s}px;height:${s}px;` +
        `animation-duration:${rand(5, 10)}s;animation-delay:${rand(0, 8)}s`;
      box.appendChild(d);
    }
    scene.prepend(box);
  }
  addDust(scenes.gift, 40);
  addDust(scenes.card, 40);

  /* =====================================================
     1. GIFT BOX -> CAKE BUILDS ITSELF -> BLOW THE CANDLES
  ===================================================== */
  const song = $("song");
  const cake = $("cake");
  const hint = $("giftHint");
  const flameEls = [...cake.querySelectorAll(".fw")];
  const smokeEls = [...cake.querySelectorAll(".smoke")];
  const glow = $("glow");
  let giftState = "closed"; // closed -> building -> lit -> out

  // icing drips: random widths and lengths, they run down slowly when the layer lands
  function buildFrost(tier, widthEm, maxH) {
    const frost = tier.querySelector(".frost");
    let x = 0.8;
    while (x < widthEm - 3) {
      const w = rand(1.8, 3);
      const h = Math.random() < 0.25 ? rand(maxH * 0.75, maxH) : rand(2.2, maxH * 0.6);
      const d = document.createElement("i");
      d.className = "drip";
      d.style.cssText =
        `left:${x.toFixed(2)}em;width:${w.toFixed(2)}em;--h:${h.toFixed(2)}em;` +
        `animation-delay:${rand(0, 1.2).toFixed(2)}s`;
      frost.appendChild(d);
      x += w + rand(1, 2.4);
    }
  }
  buildFrost($("tierB"), 46, 7);
  buildFrost($("tierT"), 30, 8);

  function changeHint(text) {
    hint.classList.add("hide");
    setTimeout(() => {
      hint.textContent = text;
      hint.classList.remove("hide");
    }, 900);
  }

  // first tap: open the gift, then the cake is built step by step
  scenes.gift.addEventListener("click", () => {
    if (giftState !== "closed") return;
    giftState = "building";

    song.volume = SONG_VOLUME;
    const p = song.play();             // must happen inside a tap or click
    if (p && p.catch) p.catch(() => {});

    $("giftBox").classList.add("open");          // lid flies off, light beam
    $("giftTitle").classList.add("hide");
    hint.classList.add("hide");

    const step = (ms, fn) => setTimeout(fn, ms);
    step(900,  () => { cake.classList.add("settled"); $("stand").classList.add("up"); }); // gold stand rises out
    step(2400, () => $("giftBox").classList.add("sink"));
    step(3300, () => $("tierB").classList.add("drop"));        // bottom layer falls
    step(4500, () => $("tierB").classList.add("go"));          // its icing drips
    step(5500, () => $("tierT").classList.add("drop"));        // top layer falls
    step(6700, () => $("tierT").classList.add("go"));          // its icing drips
    step(8600, () => $("tierB").classList.add("done"));        // "Happy Birthday" writing
    step(9300, () => cake.classList.add("candles-in"));        // three candles drop in
    step(10700, lightCandles);
  });

  /* ---------- candles: it takes 3 quick taps to blow them out ---------- */
  let L = 0;          // how much "wind" has built up (3 fast taps reach the limit)
  let puff = 0;       // the quick bend of the flame right after a tap
  let lit = 0;        // 0 to 1, how fully the flames have grown
  let blowOn = false, outNow = false, blowLast = 0;
  const OUT_AT = 2.7;       // wind needed to put the candles out
  const ADD_PER_TAP = 1.1;  // wind added by each tap
  const FADE_PER_SEC = 0.45; // wind that goes away by itself (slow taps = flames come back)

  function lightCandles() {
    giftState = "lit";
    changeHint("tap to blow out the candle");
    blowOn = true;
    blowLast = performance.now();
    requestAnimationFrame(blowLoop);
  }

  function blowLoop(now) {
    if (!blowOn) return;
    const dt = Math.min((now - blowLast) / 1000, 0.05);
    blowLast = now;

    L = Math.max(0, L - dt * FADE_PER_SEC);
    puff = Math.max(0, puff - dt * 3.2);
    lit = Math.min(1, lit + dt * 1.5);

    const b = clamp(L / OUT_AT, 0, 1);               // 0 calm ... 1 almost out
    const shrink = Math.max(b * 0.85, puff * 0.5);
    const lean = 40 * puff + 16 * b + Math.sin(now / 38) * 6 * puff;

    flameEls.forEach((f, i) => {
      if (f.dead) return;
      const k = 0.85 + i * 0.15;
      const sx = lit * (1 - 0.4 * shrink);
      const sy = lit * (1 - 0.55 * shrink);
      f.style.transform = `rotate(${(lean * k).toFixed(1)}deg) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
      f.style.opacity = String(lit * (1 - 0.4 * shrink));
    });
    glow.style.opacity = String(lit * (1 - 0.65 * shrink));

    requestAnimationFrame(blowLoop);
  }

  scenes.gift.addEventListener("pointerdown", () => {
    if (giftState !== "lit" || outNow) return;
    puff = 1;
    L += ADD_PER_TAP;
    if (L >= OUT_AT) blowOut();
  });

  function blowOut() {
    outNow = true;
    giftState = "out";
    hint.classList.add("hide");
    flameEls.forEach((f, i) => {
      setTimeout(() => {
        f.dead = true;
        f.style.transition = "opacity 0.25s ease, transform 0.25s ease";
        f.style.opacity = "0";
        f.style.transform = "rotate(45deg) scale(0.1)";
        smokeEls[i].classList.add("go");
      }, i * 160);
    });
    glow.style.transition = "opacity 1.2s ease";
    glow.style.opacity = "0";
    setTimeout(() => { blowOn = false; }, 1200);
    setTimeout(() => {
      show("fireworks");
      startShow();
    }, 3200);
  }

  /* =====================================================
     2. FIREWORKS (automatic) + HEART
  ===================================================== */
  const sky = $("sky"), skx = sky.getContext("2d");
  const fxc = $("fx"),  c   = fxc.getContext("2d");
  const hv  = $("heart"), hc = hv.getContext("2d");

  let W = 0, H = 0, DPR = 1, Q = 1;
  function resizeAll() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    Q = W < 700 ? 0.6 : 1; // fewer particles on small screens
    for (const cv of [sky, fxc, hv]) {
      cv.width = Math.round(W * DPR);
      cv.height = Math.round(H * DPR);
    }
    skx.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    hc.setTransform(DPR, 0, 0, DPR, 0, 0);
    drawSky();
    if (hearts.length) buildHeart();
  }

  // night sky with stars (drawn once, so it stays smooth)
  function drawSky() {
    const g = skx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#000000");
    g.addColorStop(0.7, "#07040a");
    g.addColorStop(1, "#140a10");
    skx.fillStyle = g;
    skx.fillRect(0, 0, W, H);
    for (let i = 0; i < 200; i++) {
      skx.fillStyle = `rgba(255,255,255,${rand(0.25, 0.85)})`;
      const s = rand(0.4, 1.5);
      skx.fillRect(Math.random() * W, Math.random() * H * 0.9, s, s);
    }
  }

  // colours: orange, white, red, blue, yellow, violet (+ gold and pink)
  const COL = {
    orange: [28, 100, 58],
    white:  [0, 0, 100],
    red:    [355, 95, 58],
    blue:   [215, 100, 64],
    yellow: [52, 100, 62],
    violet: [275, 90, 70],
    gold:   [42, 100, 64],
    pink:   [335, 95, 72],
  };
  const COLS = Object.values(COL);
  const GOLD = [COL.gold];
  function pickPal() {
    if (Math.random() < 0.5) return [pick(COLS)];
    const a = pick(COLS);
    let b = pick(COLS);
    while (b === a) b = pick(COLS);
    return [a, b];
  }
  const TYPES = ["peony", "peony", "chrysanthemum", "willow", "ring", "double", "star", "heart", "spiral", "saturn", "crossette"];

  const rockets = [];
  const particles = [];
  const flashes = [];

  function launch(tx, ty, type, pal) {
    const x0 = clamp(tx + rand(-90, 90), 30, W - 30);
    rockets.push({
      x0, y0: H + 10, tx, ty,
      x: x0, y: H + 10,
      t: 0, dur: rand(1, 1.4),
      type, pal,
    });
  }

  function addParticle(x, y, vx, vy, o) {
    particles.push({
      x, y, px: x, py: y, vx, vy,
      age: 0, life: o.life, drag: o.drag, grav: o.grav,
      h: o.col[0], s: o.col[1], l: o.col[2],
      w: o.w, tw: rand(10, 30), kind: o.kind || 0,
      crackle: !!o.crackle, split: !!o.split,
    });
  }

  // speed needed so the firework reaches radius R
  function speedFor(R, drag, life) {
    return (R * drag) / (1 - Math.exp(-drag * life));
  }

  function burst(x, y, type, pal) {
    const R = Math.min(W, H) * rand(0.25, 0.36);
    flashes.push({ x, y, age: 0, col: pal[0] });

    const sphere = (n, v0, o, pals) => {
      for (let i = 0; i < n; i++) {
        const z = rand(-1, 1);
        const a = rand(0, TAU);
        const r = Math.sqrt(1 - z * z);
        const v = v0 * rand(0.94, 1.06);
        addParticle(x, y, Math.cos(a) * r * v, Math.sin(a) * r * v,
          { ...o, life: o.life * rand(0.85, 1.15), col: pick(pals) });
      }
    };
    const rotv = (vx, vy, rot) => [vx * Math.cos(rot) - vy * Math.sin(rot), vx * Math.sin(rot) + vy * Math.cos(rot)];

    if (type === "peony") {
      const o = { drag: 1.7, grav: 40, life: 2.2, w: 2.2 };
      sphere(Math.round(190 * Q), speedFor(R, o.drag, o.life), o, pal);
    } else if (type === "chrysanthemum") {
      const o = { drag: 1.5, grav: 45, life: 2.7, w: 2.2, crackle: true };
      sphere(Math.round(150 * Q), speedFor(R, o.drag, o.life), o, pal);
    } else if (type === "willow") {
      const o = { drag: 1.25, grav: 95, life: 3.6, w: 2 };
      sphere(Math.round(120 * Q), speedFor(R * 0.85, o.drag, o.life), o, GOLD);
    } else if (type === "double") {
      const o = { drag: 1.7, grav: 40, life: 2.2, w: 2.2 };
      sphere(Math.round(150 * Q), speedFor(R, o.drag, o.life), o, [pal[0]]);
      sphere(Math.round(80 * Q), speedFor(R * 0.5, o.drag, o.life), o, [pal[1] || COL.white]);
    } else if (type === "ring") {
      const o = { drag: 1.7, grav: 35, life: 2.3, w: 2.4 };
      const v0 = speedFor(R, o.drag, o.life);
      const tilt = rand(0.3, 1), rot = rand(0, TAU);
      const n = Math.round(110 * Q);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        const [vx, vy] = rotv(Math.cos(a) * v0, Math.sin(a) * v0 * tilt, rot);
        addParticle(x, y, vx, vy, { ...o, col: pal[0] });
      }
    } else if (type === "saturn") {
      const o = { drag: 1.7, grav: 35, life: 2.3, w: 2.3 };
      sphere(Math.round(80 * Q), speedFor(R * 0.5, o.drag, o.life), o, [pal[0]]);
      const v0 = speedFor(R, o.drag, o.life);
      const tilt = rand(0.2, 0.4), rot = rand(-0.5, 0.5);
      const n = Math.round(100 * Q);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        const [vx, vy] = rotv(Math.cos(a) * v0, Math.sin(a) * v0 * tilt, rot);
        addParticle(x, y, vx, vy, { ...o, col: pal[1] || COL.white });
      }
    } else if (type === "star") {
      const o = { drag: 1.7, grav: 30, life: 2.3, w: 2.5 };
      const v0 = speedFor(R, o.drag, o.life);
      const rot = rand(0, TAU);
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const a = rot + (i / 10) * TAU;
        const r = i % 2 ? 0.42 : 1;
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      const per = Math.max(8, Math.round(15 * Q));
      for (let i = 0; i < 10; i++) {
        const p0 = pts[i], p1 = pts[(i + 1) % 10];
        for (let k = 0; k < per; k++) {
          const u = k / per;
          addParticle(x, y, (p0[0] + (p1[0] - p0[0]) * u) * v0, (p0[1] + (p1[1] - p0[1]) * u) * v0, { ...o, col: pal[0] });
        }
      }
    } else if (type === "heart") {
      const o = { drag: 1.7, grav: 30, life: 2.3, w: 2.5 };
      const v0 = speedFor(R, o.drag, o.life);
      const n = Math.round(120 * Q);
      for (let i = 0; i < n; i++) {
        const t = (i / n) * TAU;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        addParticle(x, y, (hx / 17) * v0, (hy / 17) * v0, { ...o, col: pal[0] });
      }
    } else if (type === "spiral") {
      const o = { drag: 1.7, grav: 30, life: 2.4, w: 2.2 };
      const v0 = speedFor(R, o.drag, o.life);
      const rot = rand(0, TAU), dir = Math.random() < 0.5 ? 1 : -1;
      const n = Math.round(150 * Q);
      for (let i = 0; i < n; i++) {
        const u = i / n;
        const a = rot + dir * u * TAU * 2.3;
        const s = 0.2 + 0.8 * u;
        addParticle(x, y, Math.cos(a) * s * v0, Math.sin(a) * s * v0, { ...o, col: pick(pal) });
      }
    } else if (type === "crossette") {
      const o = { drag: 1.2, grav: 30, life: 1.3, w: 2.8, split: true };
      sphere(Math.round(22 * Q) + 6, speedFor(R * 0.6, o.drag, o.life), o, pal);
    }
  }

  function explode(r) {
    if (particles.length < 4600) burst(r.tx, r.ty, r.type, r.pal);
  }

  /* ---------- heart made of glowing particles ---------- */
  const hearts = [];
  let heartOn = false, heartT0 = 0;
  const glowSprite = document.createElement("canvas");
  glowSprite.width = glowSprite.height = 256;
  {
    const g = glowSprite.getContext("2d");
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, "rgba(255,150,190,0.55)");
    gr.addColorStop(0.45, "rgba(255,190,150,0.18)");
    gr.addColorStop(1, "rgba(255,150,190,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
  }
  let hS = 10, hCx = 0, hCy = 0;

  function buildHeart() {
    hearts.length = 0;
    hS = Math.min(W * 0.7, H * 0.55) / 32;
    hCx = W / 2;
    hCy = H * 0.4;
    const n = Math.round(3200 * Q);
    const colors = ["#f6e3a6", "#d9b66a", "#f4a9c0", "#ff8fb3", "#ffffff", "#ffd9e3"];

    const hx = (t) => 16 * Math.pow(Math.sin(t), 3);
    const hy = (t) => 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    const poly = [];
    for (let i = 0; i < 240; i++) poly.push([hx((i / 240) * TAU), hy((i / 240) * TAU)]);
    const inside = (x, y) => {
      let ins = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
      }
      return ins;
    };

    for (let i = 0; i < n; i++) {
      let px, py;
      if (Math.random() < 0.28) {
        const t = rand(0, TAU);
        px = hx(t); py = hy(t);
      } else {
        do { px = rand(-16, 16); py = rand(-17, 12.5); } while (!inside(px, py));
      }
      const ang = rand(0, TAU);
      hearts.push({
        tx: px * hS,
        ty: -(py + 2.5) * hS,
        sx: Math.cos(ang), sy: Math.sin(ang),
        sr: rand(0.55, 1.1) * Math.max(W, H) * 0.6,
        delay: rand(0, 1),
        dur: rand(1.2, 2),
        size: rand(1.3, 3),
        color: pick(colors),
        tw: rand(1.5, 4),
        ph: rand(0, TAU),
      });
    }
  }

  function drawHeart(time) {
    const ready = clamp((time - 0.8) / 2, 0, 1);
    const beat = 1 + 0.045 * Math.pow(Math.max(0, Math.sin(time * 2.4)), 6);

    const gs = hS * 74 * beat;
    hc.globalAlpha = 0.5 * ready;
    hc.drawImage(glowSprite, hCx - gs / 2, hCy - gs / 2, gs, gs);

    for (const p of hearts) {
      const e0 = clamp((time - p.delay) / p.dur, 0, 1);
      if (e0 <= 0) continue;
      const e = 1 - Math.pow(1 - e0, 3);
      const swirl = (1 - e) * 1.3;
      const cs = Math.cos(swirl), sn = Math.sin(swirl);
      const bx = p.sx * cs - p.sy * sn, by = p.sx * sn + p.sy * cs;
      const x = hCx + bx * p.sr * (1 - e) + p.tx * e * beat + Math.sin(time * p.tw + p.ph) * 1.3 * e;
      const y = hCy + by * p.sr * (1 - e) + p.ty * e * beat + Math.cos(time * p.tw + p.ph) * 1.3 * e;
      hc.globalAlpha = clamp(e0 * 1.4, 0, 1) * (0.55 + 0.45 * Math.sin(time * p.tw * 1.7 + p.ph));
      hc.fillStyle = p.color;
      hc.fillRect(x - p.size / 2, y - p.size / 2, p.size, p.size);
    }
    hc.globalAlpha = 1;
  }

  /* ---------- the automatic show ---------- */
  let running = false, last = 0, el = 0;
  let events = [];

  function buildShow() {
    events = [];
    const add = (t, f) => events.push({ t, f });
    let xi = 0;
    const xs = [0.2, 0.8, 0.5, 0.32, 0.68, 0.12, 0.88, 0.42, 0.58, 0.26, 0.74, 0.5];
    const nextX = () => W * clamp(xs[xi++ % xs.length] + rand(-0.05, 0.05), 0.08, 0.92);
    const shell = (t, type, y) =>
      add(t, () => {
        const ty2 = type || pick(TYPES);
        const pal = ty2 === "willow" ? GOLD : pickPal();
        launch(nextX(), H * (y !== undefined ? y : rand(0.16, 0.45)), ty2, pal);
      });

    // from the very first second: a big salvo
    for (let i = 0; i < 7; i++) shell(0.2 + i * 0.13);

    // main show: shells all the time, and a big salvo every few seconds
    let t = 1.4;
    let nextSalvo = 4;
    while (t < SHOW_SECONDS) {
      if (t >= nextSalvo) {
        for (let i = 0; i < 6; i++) shell(t + i * 0.14);
        nextSalvo += rand(3.2, 4.4);
        t += 1.2;
      } else {
        shell(t);
        t += rand(0.28, 0.6);
      }
    }

    // finale: lots of shells in a short time
    const fin = SHOW_SECONDS + 0.5;
    for (let i = 0; i < 28; i++) shell(fin + i * 0.12);

    // heart appears
    const heartAt = fin + 5;
    add(heartAt, () => {
      $("fwNote").classList.remove("show");
      buildHeart();
      heartOn = true;
      heartT0 = el;
    });
    add(heartAt + 2.2, () => $("bdayText").classList.add("show"));

    // calm, colourful fireworks on the sides while the heart is on screen
    for (let t2 = heartAt + 1; t2 < heartAt + HEART_SECONDS - 2; t2 += rand(1, 1.6)) {
      const side = Math.random() < 0.5 ? rand(0.08, 0.22) : rand(0.78, 0.92);
      add(t2, () => launch(W * side, H * rand(0.16, 0.4), pick(["peony", "ring", "chrysanthemum", "star", "spiral"]), pickPal()));
    }

    // then the card
    add(heartAt + HEART_SECONDS, () => {
      show("card");
      setTimeout(() => { running = false; }, 2200);
    });

    events.sort((a, b) => a.t - b.t);
  }

  function loop(t) {
    if (!running) return;
    const dt = Math.min((t - last) / 1000, 0.05);
    last = t;
    el += dt;

    while (events.length && events[0].t <= el) events.shift().f();

    // the top canvas is cleared every frame (flashes and the heart live here)
    hc.clearRect(0, 0, W, H);
    hc.globalCompositeOperation = "lighter";

    // fade the old frame a little (this makes the glowing trails)
    c.globalCompositeOperation = "destination-out";
    c.fillStyle = `rgba(0,0,0,${1 - Math.exp(-dt * 5.5)})`;
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = "lighter";
    c.lineCap = "round";

    // rockets going up
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.t += dt;
      const p = clamp(r.t / r.dur, 0, 1);
      const e = 1 - (1 - p) * (1 - p);
      r.x = r.x0 + (r.tx - r.x0) * e;
      r.y = r.y0 + (r.ty - r.y0) * e;
      if (particles.length < 3800) {
        for (let k = 0; k < 3; k++) {
          addParticle(r.x, r.y, rand(-14, 14), rand(10, 50),
            { life: rand(0.35, 0.75), drag: 1.5, grav: 30, col: [40, 100, 76], w: 1.5, kind: 1 });
        }
      }
      c.globalAlpha = 1;
      c.fillStyle = "#fff3cf";
      c.beginPath();
      c.arc(r.x, r.y, 2.2, 0, TAU);
      c.fill();
      if (p >= 1) {
        explode(r);
        rockets.splice(i, 1);
      }
    }

    // flashes of light when a firework explodes
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i];
      f.age += dt;
      if (f.age > 0.5) { flashes.splice(i, 1); continue; }
      const a = 0.13 * (1 - f.age / 0.5);
      const rad = Math.min(W, H) * 0.38;
      const g = hc.createRadialGradient(f.x, f.y, 0, f.x, f.y, rad);
      g.addColorStop(0, `hsla(${f.col[0]},${f.col[1]}%,${f.col[2]}%,${a})`);
      g.addColorStop(1, `hsla(${f.col[0]},${f.col[1]}%,${f.col[2]}%,0)`);
      hc.globalAlpha = 1;
      hc.fillStyle = g;
      hc.fillRect(f.x - rad, f.y - rad, rad * 2, rad * 2);
    }

    // sparks
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        if (p.crackle && Math.random() < 0.5) {
          for (let k = 0; k < 2; k++) {
            addParticle(p.x, p.y, rand(-35, 35), rand(-35, 35),
              { life: rand(0.35, 0.7), drag: 3, grav: 30, col: [48, 100, 85], w: 1.3, kind: 2 });
          }
        }
        if (p.split) {
          const a0 = rand(0, TAU);
          for (let k = 0; k < 4; k++) {
            const a = a0 + (k / 4) * TAU;
            addParticle(p.x, p.y, Math.cos(a) * 140, Math.sin(a) * 140,
              { life: 0.9, drag: 2, grav: 40, col: [p.h, p.s, p.l], w: 2, kind: 2 });
          }
        }
        particles[i] = particles[particles.length - 1];
        particles.pop();
        continue;
      }
      const d = Math.exp(-p.drag * dt);
      p.vx *= d;
      p.vy = p.vy * d + p.grav * dt;
      p.px = p.x; p.py = p.y;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      const k = p.age / p.life;
      let a = Math.pow(1 - k, 0.7);
      if (k > 0.7 && p.kind !== 1) a *= 0.45 + 0.55 * Math.random(); // twinkle when dying
      c.globalAlpha = 1;
      c.strokeStyle = `hsla(${p.h},${p.s}%,${Math.min(96, p.l + (1 - k) * 18)}%,${a})`;
      c.lineWidth = p.w;
      c.beginPath();
      c.moveTo(p.px, p.py);
      c.lineTo(p.x, p.y);
      c.stroke();
    }

    if (heartOn) drawHeart(el - heartT0);

    requestAnimationFrame(loop);
  }

  function startShow() {
    if (running) return;
    resizeAll();
    buildShow();
    running = true;
    el = 0;
    requestAnimationFrame((t) => { last = t; loop(t); });
    setTimeout(() => $("fwNote").classList.add("show"), 1500);
  }

  window.addEventListener("resize", () => {
    if (running || hearts.length) resizeAll();
    if (flRun) resizeFlowers();
    fitLetter();
  });
  resizeAll();

  /* =====================================================
     3. CARD + FLOWERS (one frame)
     tap the card: open -> tap again: it closes, slides aside and the flowers bloom
     tap the little card: it comes back and opens, the flowers hide
  ===================================================== */
  const cardScene = scenes.card;
  const cardEl = $("card");
  const coverEl = $("cover");
  const cardHint = $("cardHint");
  const flWrap = $("flWrap");
  let cardState = "closed"; // closed | open | aside
  let cardBusy = false;
  let hintTimer = null;

  function setCardHint(text, delay) {
    clearTimeout(hintTimer);
    cardHint.classList.add("hide");
    if (!text) return;
    hintTimer = setTimeout(() => {
      cardHint.textContent = text;
      cardHint.classList.remove("hide");
    }, delay);
  }

  function openCard() {
    cardEl.classList.add("open");
    coverEl.classList.add("open");
  }
  function closeCard() {
    cardEl.classList.remove("open");
    coverEl.classList.remove("open");
  }

  cardEl.addEventListener("click", () => {
    if (cardBusy) return;
    cardBusy = true;

    if (cardState === "closed") {
      // first time: open the card
      openCard();
      cardState = "open";
      setCardHint("tap the card to close", 9000);
      setTimeout(() => { cardBusy = false; }, 1800);

    } else if (cardState === "open") {
      // close the card, then it slides aside and the flowers appear
      closeCard();
      setCardHint(null);
      setTimeout(() => {
        cardScene.classList.add("aside");
        startFlowers();
        flWrap.classList.add("on");
        cardState = "aside";
        setCardHint("tap the card to read it again", 6500);
      }, 1500);
      setTimeout(() => { cardBusy = false; }, 3200);

    } else {
      // the little card is tapped: flowers hide, the card comes back and opens
      setCardHint(null);
      flWrap.classList.remove("on");
      cardScene.classList.remove("aside");
      stopFlowers();
      setTimeout(() => {
        openCard();
        cardState = "open";
        setCardHint("tap the card to close", 9000);
      }, 1200);
      setTimeout(() => { cardBusy = false; }, 3000);
    }
  });

  // makes the whole message fit the card without scrolling (it stops shrinking at 15px)
  function fitLetter() {
    const paper = $("paper");
    let fs = 24;
    paper.style.fontSize = fs + "px";
    while (fs > 15 && paper.scrollHeight > paper.clientHeight + 1) {
      fs -= 0.5;
      paper.style.fontSize = fs + "px";
    }
  }
  fitLetter();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitLetter);

  /* =====================================================
     FLOWERS (night sky bouquet)
  ===================================================== */
  const flc = $("fl");
  const f2 = flc.getContext("2d");
  let fW = 0, fH = 0, U = 500;
  let flRun = false, flLast = 0, flT = 0, flStop = null;
  let flReady = false;
  const ease = (v) => 1 - Math.pow(1 - v, 3);

  const SPR = {};          // pre-drawn pictures (flowers, buds, moon, petals, glow)
  let stars = [], flies = [], petals = [], items = [], reeds = [], lowStems = [], sparks = [];

  // tiny halftone dots punched out of a picture (gives the soft dotted look)
  function halftone(g, size, alpha) {
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = `rgba(0,0,0,${alpha})`;
    for (let y = 1; y < size; y += 4) {
      for (let x = ((y / 4) % 2) * 2 + 1; x < size; x += 4) {
        g.beginPath();
        g.arc(x, y, 1.1, 0, TAU);
        g.fill();
      }
    }
    g.globalCompositeOperation = "source-over";
  }

  // one petal shape with a little notch at the tip (like a cherry blossom)
  function petalPath(g) {
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(-0.5, -0.2, -0.68, -0.75, -0.3, -0.98);
    g.quadraticCurveTo(-0.12, -1.05, 0, -0.88);
    g.quadraticCurveTo(0.12, -1.05, 0.3, -0.98);
    g.bezierCurveTo(0.68, -0.75, 0.5, -0.2, 0, 0);
    g.closePath();
  }

  function makeCanvas(w, h) {
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    return cv;
  }

  function flowerSprite(light, mid, deep) {
    const S = 192, cv = makeCanvas(S, S), g = cv.getContext("2d");
    g.translate(S / 2, S / 2);
    for (let k = 0; k < 5; k++) {
      g.save();
      g.rotate((k / 5) * TAU);
      g.scale(84, 84);
      const gr = g.createRadialGradient(0, 0, 0.02, 0, -0.35, 1.0);
      gr.addColorStop(0, deep);
      gr.addColorStop(0.4, mid);
      gr.addColorStop(1, light);
      petalPath(g);
      g.fillStyle = gr;
      g.fill();
      g.lineWidth = 0.02;
      g.strokeStyle = "rgba(120,30,70,0.28)";
      g.stroke();
      g.beginPath();
      g.moveTo(0, -0.05); g.lineTo(0, -0.6);
      g.lineWidth = 0.015;
      g.strokeStyle = "rgba(140,40,80,0.3)";
      g.stroke();
      g.restore();
    }
    const cg = g.createRadialGradient(0, 0, 0, 0, 0, 13);
    cg.addColorStop(0, "#fff3c4");
    cg.addColorStop(1, "#c9953f");
    g.fillStyle = cg;
    g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.fill();
    g.fillStyle = "#f6e3a6";
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * TAU;
      g.beginPath(); g.arc(Math.cos(a) * 17, Math.sin(a) * 17, 2.2, 0, TAU); g.fill();
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    halftone(g, S, 0.17);
    return cv;
  }

  function budSprite() {
    const S = 96, cv = makeCanvas(S, S), g = cv.getContext("2d");
    g.translate(S / 2, S / 2);
    const gr = g.createRadialGradient(0, 8, 2, 0, 0, 34);
    gr.addColorStop(0, "#f7a3c0");
    gr.addColorStop(1, "#a83c64");
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(0, 34);
    g.bezierCurveTo(-30, 12, -22, -28, 0, -34);
    g.bezierCurveTo(22, -28, 30, 12, 0, 34);
    g.fill();
    g.fillStyle = "#f6e3a6";
    g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fill();
    g.setTransform(1, 0, 0, 1, 0, 0);
    halftone(g, S, 0.15);
    return cv;
  }

  function moonSprite() {
    const S = 512, cv = makeCanvas(S, S), g = cv.getContext("2d");
    g.save();
    g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, TAU); g.clip();
    const gr = g.createRadialGradient(S * 0.42, S * 0.4, 20, S / 2, S / 2, S / 2);
    gr.addColorStop(0, "#f3e6dc");
    gr.addColorStop(0.65, "#b9a09a");
    gr.addColorStop(1, "#7e6663");
    g.fillStyle = gr;
    g.fillRect(0, 0, S, S);
    let seed = 7;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 22; i++) {
      const x = r() * S, y = r() * S, rad = 12 + r() * 50;
      g.fillStyle = `rgba(80,52,58,${0.12 + r() * 0.16})`;
      g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
      g.strokeStyle = "rgba(255,240,235,0.1)";
      g.lineWidth = 2;
      g.beginPath(); g.arc(x - 2, y - 2, rad, 0, TAU); g.stroke();
    }
    g.restore();
    halftone(g, S, 0.1);
    return cv;
  }

  function petalSprite() {
    const S = 64, cv = makeCanvas(S, S), g = cv.getContext("2d");
    g.translate(S / 2, S * 0.9);
    g.scale(54, 54);
    const gr = g.createLinearGradient(0, 0, 0, -1);
    gr.addColorStop(0, "#d9648e");
    gr.addColorStop(1, "#ffd3e1");
    petalPath(g);
    g.fillStyle = gr;
    g.fill();
    return cv;
  }

  function glowSpr() {
    const cv = makeCanvas(64, 64), g = cv.getContext("2d");
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,236,170,1)");
    gr.addColorStop(0.3, "rgba(255,214,130,0.35)");
    gr.addColorStop(1, "rgba(255,214,130,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return cv;
  }

  function buildFlowers() {
    SPR.flowers = [
      flowerSprite("#ffd0df", "#f08fb0", "#c4527c"),
      flowerSprite("#ffe6ee", "#f7a8c2", "#d46c92"),
      flowerSprite("#ffc2d6", "#e5799f", "#b3426c"),
      flowerSprite("#fff1f5", "#f9c0d2", "#e58aa8"),
    ];
    SPR.bud = budSprite();
    SPR.moon = moonSprite();
    SPR.petal = petalSprite();
    SPR.glow = glowSpr();

    stars = Array.from({ length: 150 }, () => ({
      x: Math.random(), y: Math.random() * 0.95, s: rand(0.6, 1.8),
      ph: rand(0, TAU), sp: rand(0.6, 2),
    }));
    flies = Array.from({ length: 16 }, () => ({
      x: Math.random(), y: rand(0.2, 0.95), ph: rand(0, TAU), sp: rand(0.2, 0.5), r: rand(0.02, 0.05),
    }));
    petals = Array.from({ length: 36 }, (_, i) => ({
      delay: 3.5 + i * 0.18, s: rand(10, 22), ph: rand(0, TAU),
      vx: rand(-10, 30), vy: rand(22, 60), spin: rand(-1.5, 1.5), rot: rand(0, TAU),
      x: 0, y: -100, init: false,
    }));

    // the flowers of the bouquet (positions are in "units", the bouquet is about 1 unit tall)
    items = [];
    const N = 30;
    for (let i = 0; i < N; i++) {
      const a = i * 2.39996;
      const rad = Math.sqrt((i + 0.5) / N);
      const x = Math.cos(a) * rad * 0.31 + rand(-0.015, 0.015);
      let y = -0.7 + Math.sin(a) * rad * 0.25;
      if (y > -0.6) y = -0.6 + (y + 0.6) * 0.45; // flatten the bottom of the dome
      items.push({
        x, y,
        size: 0.14 * rand(0.82, 1.15),
        d: rand(0, 3.5),
        v: Math.floor(Math.random() * 4),
        rot: rand(0, TAU), ph: rand(0, TAU),
        ax: rand(-0.02, 0.02),
      });
    }
    items.sort((a, b) => a.y - b.y); // top ones first, lower ones in front

    reeds = Array.from({ length: 9 }, (_, i) => {
      const a = -1 + (i / 8) * 2 + rand(-0.1, 0.1);
      return { tx: Math.sin(a) * 0.47, ty: -0.36 - Math.cos(a) * rand(0.6, 0.72), bend: rand(-0.06, 0.06), d: i * 0.14 };
    });
    lowStems = Array.from({ length: 6 }, () => ({ x0: rand(-0.02, 0.02), x1: rand(-0.06, 0.06) }));
    sparks = Array.from({ length: 14 }, () => ({ i: Math.floor(Math.random() * N), ph: rand(0, TAU), sp: rand(0.8, 1.6) }));
    flReady = true;
  }

  function resizeFlowers() {
    const d = Math.min(window.devicePixelRatio || 1, 2);
    fW = window.innerWidth;
    fH = window.innerHeight;
    U = Math.min(fH * 0.8, fW * 1.25);
    flc.width = Math.round(fW * d);
    flc.height = Math.round(fH * d);
    f2.setTransform(d, 0, 0, d, 0, 0);
  }

  // point along a stem (a gentle curve from the ribbon to the flower)
  function stemPoint(it, s) {
    const ax = it.ax, ay = -0.27;
    const cx = ax + (it.x - ax) * 0.15, cy = ay + (it.y - ay) * 0.55;
    const k = 1 - s;
    return {
      x: k * k * ax + 2 * k * s * cx + s * s * it.x,
      y: k * k * ay + 2 * k * s * cy + s * s * it.y,
    };
  }

  function drawRibbon(g, t, a) {
    g.save();
    g.translate(0, -0.25);
    const sc = 0.6 + 0.4 * a;
    g.scale(sc, sc);
    g.globalAlpha = a;
    const sway = Math.sin(t * 1.1) * 0.01;
    g.lineCap = "round";
    for (const side of [-1, 1]) { // tails
      g.beginPath();
      g.moveTo(0, 0.01);
      g.bezierCurveTo(side * 0.05, 0.06, side * (0.07 + sway), 0.11, side * (0.11 + sway * 2), 0.2);
      g.lineWidth = 0.024; g.strokeStyle = "#c9953f"; g.stroke();
      g.lineWidth = 0.009; g.strokeStyle = "#f6e3a6"; g.stroke();
    }
    for (const side of [-1, 1]) { // loops
      g.beginPath();
      g.ellipse(side * 0.075, -0.012, 0.078, 0.042, side * -0.4, 0, TAU);
      g.lineWidth = 0.022; g.strokeStyle = "#c9953f"; g.stroke();
      g.lineWidth = 0.008; g.strokeStyle = "#f6e3a6"; g.stroke();
    }
    const kg = g.createRadialGradient(-0.006, -0.006, 0, 0, 0, 0.03);
    kg.addColorStop(0, "#fff1bd");
    kg.addColorStop(1, "#a98235");
    g.fillStyle = kg;
    g.beginPath(); g.arc(0, 0, 0.026, 0, TAU); g.fill();
    g.restore();
  }

  function drawWrap(g, a) {
    g.save();
    g.translate(0, -0.2);
    const sc = 0.55 + 0.45 * a;
    g.scale(sc, sc);
    g.translate(0, 0.2);
    g.globalAlpha = a;
    const rim = [];
    for (let k = 0; k <= 24; k++) rim.push([-0.35 + 0.7 * (k / 24), -0.62 - 0.03 * Math.sin(k * 1.15) - 0.012 * Math.sin(k * 2.9)]);
    g.beginPath();
    g.moveTo(rim[0][0], rim[0][1]);
    for (const [x, y] of rim) g.lineTo(x, y);
    g.quadraticCurveTo(0.3, -0.38, 0.03, -0.2);
    g.lineTo(-0.03, -0.2);
    g.quadraticCurveTo(-0.3, -0.38, rim[0][0], rim[0][1]);
    g.closePath();
    const gr = g.createLinearGradient(0, -0.65, 0, -0.2);
    gr.addColorStop(0, "rgba(255,236,242,0.16)");
    gr.addColorStop(1, "rgba(255,236,242,0.05)");
    g.fillStyle = gr;
    g.fill();
    g.lineWidth = 0.003;
    g.strokeStyle = "rgba(255,240,244,0.5)";
    g.stroke();
    g.strokeStyle = "rgba(255,236,242,0.28)";
    g.lineWidth = 0.0022;
    g.beginPath();
    for (let k = 0; k < rim.length; k += 2) {
      g.moveTo(rim[k][0], rim[k][1]);
      g.lineTo(rim[k][0] * 0.1, -0.2);
    }
    g.stroke();
    g.restore();
  }

  function flFrame(now) {
    if (!flRun) return;
    const dt = Math.min((now - flLast) / 1000, 0.05);
    flLast = now;
    flT += dt;
    const t = flT;
    const g = f2;
    g.clearRect(0, 0, fW, fH);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";

    // stars
    const sf = clamp(t / 2, 0, 1);
    g.fillStyle = "#fff";
    for (const s of stars) {
      g.globalAlpha = sf * (0.2 + 0.7 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph)));
      g.fillRect(s.x * fW, s.y * fH, s.s, s.s);
    }

    const bx = fW / 2 + 0.06 * U;
    const baseY = fH * 0.925;

    // moon
    const mA = ease(clamp((t - 0.3) / 3, 0, 1));
    const mx = bx - 0.26 * U, my = baseY - 0.84 * U, mr = 0.2 * U;
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = mA * 0.5;
    g.drawImage(SPR.glow, mx - mr * 2.4, my - mr * 2.4, mr * 4.8, mr * 4.8);
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = mA * 0.9;
    g.drawImage(SPR.moon, mx - mr, my - mr, mr * 2, mr * 2);

    // fireflies
    g.globalCompositeOperation = "lighter";
    for (const f of flies) {
      const fx = (f.x + Math.sin(t * f.sp + f.ph) * 0.05) * fW;
      const fy = (f.y + Math.cos(t * f.sp * 0.8 + f.ph) * 0.04) * fH;
      const r = f.r * U * (0.8 + 0.2 * Math.sin(t * 2 + f.ph));
      g.globalAlpha = sf * (0.3 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.5 + f.ph * 2)));
      g.drawImage(SPR.glow, fx - r, fy - r, r * 2, r * 2);
    }
    g.globalCompositeOperation = "source-over";

    // the bouquet
    const rise = (1 - ease(clamp(t / 2.4, 0, 1))) * 0.5;
    g.save();
    g.translate(bx, baseY + rise * U);
    g.rotate(-0.13 + 0.012 * Math.sin(t * 0.8));
    g.scale(U, U);
    g.lineCap = "round";

    g.strokeStyle = "rgba(150,98,96,0.95)";
    g.lineWidth = 0.0048;
    for (const s of lowStems) {
      g.beginPath(); g.moveTo(s.x0, -0.27); g.lineTo(s.x1, 0.02); g.stroke();
    }

    // dried grass behind the flowers
    for (const r of reeds) {
      const gr = ease(clamp((t - 0.8 - r.d) / 2.2, 0, 1));
      if (gr <= 0) continue;
      const tx = r.tx * gr, ty = -0.27 + (r.ty + 0.27) * gr;
      g.strokeStyle = "rgba(176,138,106,0.9)";
      g.lineWidth = 0.003;
      g.beginPath();
      g.moveTo(0, -0.27);
      g.quadraticCurveTo(r.bend + tx * 0.3, -0.27 + (ty + 0.27) * 0.6, tx, ty);
      g.stroke();
      if (gr > 0.6) {
        g.globalAlpha = (gr - 0.6) / 0.4;
        g.strokeStyle = "rgba(236,212,170,0.9)";
        g.lineWidth = 0.0022;
        g.beginPath();
        for (let f = 0; f < 14; f++) {
          const py = ty + (f / 14) * 0.09;
          const side = f % 2 ? 1 : -1;
          g.moveTo(tx - r.bend * 0.2, py);
          g.lineTo(tx - r.bend * 0.2 + side * 0.022, py - 0.035);
        }
        g.stroke();
        g.globalAlpha = 1;
      }
    }

    // stems of the flowers
    g.strokeStyle = "rgba(150,98,96,0.95)";
    g.lineWidth = 0.0042;
    for (const it of items) {
      const gr = ease(clamp((t - (1.2 + it.d * 0.55)) / 2, 0, 1));
      it.g = gr;
      if (gr <= 0) continue;
      g.beginPath();
      g.moveTo(it.ax, -0.27);
      for (let k = 1; k <= 10; k++) {
        const p = stemPoint(it, (gr * k) / 10);
        g.lineTo(p.x, p.y);
      }
      g.stroke();
    }

    // flowers (bud first, then they open)
    for (const it of items) {
      if (it.g <= 0.05) continue;
      const p = stemPoint(it, it.g);
      const b = ease(clamp((t - (1.2 + it.d * 0.55 + 1.7)) / 1.8, 0, 1));
      g.save();
      g.translate(p.x, p.y);
      g.rotate(it.rot + 0.06 * Math.sin(t * 0.9 + it.ph));
      if (b < 1) {
        const bs = it.size * (0.3 + 0.25 * it.g);
        g.globalAlpha = (1 - b) * Math.min(1, it.g * 1.5);
        g.drawImage(SPR.bud, -bs / 2, -bs / 2, bs, bs);
      }
      if (b > 0) {
        const s = it.size * (0.3 + 0.7 * b);
        g.globalAlpha = b;
        g.drawImage(SPR.flowers[it.v], -s / 2, -s / 2, s, s);
      }
      g.restore();
    }
    g.globalAlpha = 1;

    // see-through wrap and ribbon
    const wA = ease(clamp((t - 3.6) / 2.4, 0, 1));
    if (wA > 0) drawWrap(g, wA);
    const rA = ease(clamp((t - 4.6) / 1.6, 0, 1));
    if (rA > 0) drawRibbon(g, t, rA);

    // little sparkles on the flowers
    if (t > 6) {
      g.strokeStyle = "#fff";
      g.lineWidth = 0.0025;
      for (const sp of sparks) {
        const it = items[sp.i];
        const a = Math.pow(Math.max(0, Math.sin(t * sp.sp + sp.ph)), 10);
        if (a < 0.05) continue;
        const Ln = 0.03 * a;
        g.globalAlpha = a;
        g.beginPath();
        g.moveTo(it.x - Ln, it.y); g.lineTo(it.x + Ln, it.y);
        g.moveTo(it.x, it.y - Ln); g.lineTo(it.x, it.y + Ln);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    g.restore();

    // falling petals
    for (const p of petals) {
      if (t < p.delay) continue;
      if (!p.init) {
        p.init = true;
        p.x = bx + rand(-0.3, 0.2) * U;
        p.y = baseY - rand(0.5, 1.0) * U;
      }
      p.x += (p.vx + Math.sin(t * 1.2 + p.ph) * 18) * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      if (p.y > fH + 30 || p.x > fW + 30) {
        p.x = rand(-0.1, 1) * fW;
        p.y = -30;
      }
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.globalAlpha = Math.min(1, (t - p.delay) / 1.5) * 0.9;
      g.drawImage(SPR.petal, -p.s / 2, -p.s * 0.9, p.s, p.s);
      g.restore();
    }
    g.globalAlpha = 1;

    requestAnimationFrame(flFrame);
  }

  function startFlowers() {
    if (!flReady) buildFlowers();
    resizeFlowers();
    clearTimeout(flStop);
    flT = 0;
    petals.forEach((p) => { p.init = false; });
    if (!flRun) {
      flRun = true;
      requestAnimationFrame((t) => { flLast = t; flFrame(t); });
    }
  }
  function stopFlowers() {
    clearTimeout(flStop);
    flStop = setTimeout(() => { flRun = false; }, 2000);
  }
})();