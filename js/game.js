/* Blockwave — "Survive the Flood" game controller. */
(function () {
  "use strict";

  const D = window.BWData;
  const W = 960, H = 560, PW = 34, PH = 46;
  const GRAV = 2100, MOVE = 268, JUMP = -710, DJUMP = -660;
  const ROW_GAP = 62, START_ROW_Y = 486, ROWS = 7;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmtTime = (t) => (Math.round(t * 10) / 10).toFixed(1) + "s";

  const Game = {
    state: "idle",            // idle | playing | paused | over
    mapId: "docks", map: null,
    platforms: [], coins: [], geysers: [], particles: [], weather: [],
    player: null, waterY: 610, pct: 0, time: 0, animT: 0, runCoins: 0,
    keys: { left: false, right: false }, touch: { left: false, right: false },
    jumpBuf: 0, trailAcc: 0, _geoAt: -9, _airTime: 0, _lastTs: 0, _lastResult: null,

    /* ============================== setup ============================== */
    init() {
      this.canvas = document.getElementById("gameCanvas");
      this.ctx = this.canvas.getContext("2d");
      this.overlay = document.getElementById("gameOverlay");
      this.card = document.getElementById("overlayCard");
      this.playLabel = document.getElementById("overlayPlayLabel");
      this.secondaryBtn = document.getElementById("overlaySecondaryBtn");
      this.toastEl = document.getElementById("gameToast");
      this.pickerEl = document.getElementById("mapPicker");
      this.tipEl = document.getElementById("mapTip");
      this.subtitleEl = document.getElementById("gameSubtitle");
      this.waterTrack = document.querySelector(".hud-water-track");

      this.pickerEl.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-map]");
        if (btn) this.selectMap(btn.dataset.map);
      });
      document.getElementById("overlayMaps").addEventListener("click", (e) => {
        const btn = e.target.closest("[data-omap]");
        if (btn) this.selectMap(btn.dataset.omap);
      });
      document.getElementById("overlayPlayBtn").addEventListener("click", () => {
        if (this.state === "paused") this.resume();
        else this.startRun(this.mapId);
      });
      this.secondaryBtn.addEventListener("click", () => {
        if (this.state === "idle") window.App.go("home");
        else if (this.state === "paused") this.startRun(this.mapId);
        else if (this.state === "over") this.showIntro();
      });

      // touch controls
      document.querySelectorAll("[data-touch]").forEach(btn => {
        const key = btn.dataset.touch;
        const down = (e) => {
          e.preventDefault();
          btn.classList.add("down");
          if (key === "jump") { if (this.state === "playing") this.queueJump(); }
          else this.touch[key] = true;
        };
        const up = () => { btn.classList.remove("down"); if (key !== "jump") this.touch[key] = false; };
        btn.addEventListener("pointerdown", down);
        btn.addEventListener("pointerup", up);
        btn.addEventListener("pointercancel", up);
        btn.addEventListener("pointerleave", up);
        btn.addEventListener("contextmenu", (e) => e.preventDefault());
      });

      // keyboard
      document.addEventListener("keydown", (e) => this.onKeyDown(e));
      document.addEventListener("keyup", (e) => this.onKeyUp(e));
      window.addEventListener("blur", () => {
        this.keys.left = this.keys.right = false;
        this.touch.left = this.touch.right = false;
        if (this.state === "playing" && window.App && window.App.view === "game") this.pause();
      });

      this.mapId = D.MAPS[0].id;
      this.map = D.MAPS[0];
      this.buildMap();
      this.showIntro();
      this.renderMapPicker();
      this._lastTs = performance.now();
      requestAnimationFrame((ts) => this.loop(ts));
    },

    /* ============================== map build ============================== */
    buildMap() {
      const map = this.map;
      const rng = Render.rng((Render.hash(map.id) ^ 0x51ed270b) >>> 0);
      const L = map.layout;
      const plats = [];
      let prev = null;
      for (let row = 0; row < ROWS; row++) {
        const y = START_ROW_Y - row * ROW_GAP;
        let w, x, placed = false;
        if (row === 0) {
          w = Math.max(L.minW + rng() * (L.maxW - L.minW), 210);
          x = clamp(W / 2 - w / 2 + (rng() - 0.5) * 130, 60, W - 60 - w);
          placed = true;
        } else {
          for (let tries = 0; tries < 100 && !placed; tries++) {
            let cw = L.minW + rng() * (L.maxW - L.minW);
            if (row === ROWS - 1) cw = Math.max(cw, Math.min(L.maxW, 132));
            const gap = L.gapMin + rng() * (L.gapMax - L.gapMin);
            const side = rng() < 0.5 ? 1 : -1;
            const cx = side > 0 ? prev.x + prev.w + gap : prev.x - gap - cw;
            if (cx >= 22 && cx + cw <= W - 22) { w = cw; x = cx; placed = true; }
          }
          if (!placed) {
            w = L.minW;
            const side = (prev.x + prev.w / 2) < W / 2 ? 1 : -1;
            x = side > 0 ? prev.x + prev.w + L.gapMin : prev.x - L.gapMin - w;
            x = clamp(x, 22, W - 22 - w);
          }
        }
        const p = { row, baseX: x, x, y, w, h: 18, ice: false, moving: null };
        plats.push(p);
        prev = p;
      }

      // moving platforms on rows 2..5
      const movable = plats.filter(p => p.row >= 2 && p.row <= 5);
      for (let i = movable.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [movable[i], movable[j]] = [movable[j], movable[i]]; }
      movable.slice(0, map.moving).forEach(p => {
        p.moving = { amp: 42 + rng() * 42, speed: 0.72 + rng() * 0.42, phase: rng() * Math.PI * 2 };
      });

      // ice (skipped on moving platforms)
      if (map.ice) {
        plats.forEach(p => { if (p.row >= 1 && p.row <= ROWS - 2 && !p.moving && rng() < 0.68) p.ice = true; });
      }

      // coins
      const coins = [];
      plats.forEach(p => {
        const n = p.row === 0 ? 1 : (rng() < 0.42 ? 2 : 1);
        for (let i = 0; i < n; i++) {
          let dx = ((0.2 + rng() * 0.6) * p.w) - p.w / 2;
          // keep the starting platform's coin away from the spawn point
          if (p.row === 0) dx = (rng() < 0.5 ? -1 : 1) * (p.w / 2 - 36);
          coins.push({
            plat: p, dx, x: 0,
            y: p.y - 34 - rng() * 22, phase: rng() * 6.28, taken: false
          });
        }
      });

      // geysers (foundry hazard/boost)
      const geysers = [];
      if (map.hazard === "geyser") {
        const cands = plats.filter(p => p.row >= 1 && p.row <= 5 && !p.moving);
        for (let i = cands.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [cands[i], cands[j]] = [cands[j], cands[i]]; }
        cands.slice(0, 3).forEach(p => {
          geysers.push({
            plat: p, off: (0.25 + rng() * 0.5) * p.w - p.w / 2, period: 4.0 + rng() * 1.4,
            phase: rng() * 5, baseY: p.y, x: p.x + p.w / 2, state: "idle", jetT: 0
          });
        });
      }

      const start = plats[0];
      this.platforms = plats;
      this.coins = coins;
      this.geysers = geysers;
      this.particles = [];
      this.weather = Render.makeWeather(map.particles);
      this.player = {
        x: start.x + start.w / 2 - PW / 2, y: start.y - PH, w: PW, h: PH, vx: 0, vy: 0,
        grounded: true, standing: start, jumpsUsed: 0, coyote: 0.1, facing: 1
      };
      this.time = 0; this.runCoins = 0; this.jumpBuf = 0; this.trailAcc = 0; this._airTime = 0; this._geoAt = -9;
      this.waterY = map.water.start; this.pct = 0;
      this.syncEntities();
    },

    syncEntities() {
      for (const c of this.coins) c.x = c.plat.x + c.plat.w / 2 + c.dx;
      for (const g of this.geysers) { g.x = g.plat.x + g.plat.w / 2 + g.off; g.baseY = g.plat.y; }
    },

    /* ============================== picker / overlays ============================== */
    bestLabel(id) {
      const b = Store.state && Store.state.best ? Store.state.best[id] : null;
      if (!b) return "—";
      return b.won ? "Cleared" : fmtTime(b.time);
    },

    renderMapPicker() {
      if (!this.pickerEl) return;
      this.pickerEl.innerHTML = D.MAPS.map(m => {
        const grad = `linear-gradient(180deg, ${m.sky[0]}, ${m.sky[2]} 72%, ${m.sky[3]})`;
        return `<button class="map-pick${m.id === this.mapId ? " active" : ""}" data-map="${m.id}" style="--w:${m.waterTop}" title="${m.name} — ${m.tagline}">
          <span class="mp-swatch" style="background:${grad}">${Icons.svg(m.icon)}</span>
          <span class="mp-info"><b>${m.name}</b><small><span class="diff-tag ${m.diffClass}">${m.difficulty}</span></small></span>
          <span class="mp-best">BEST<br>${this.bestLabel(m.id)}</span>
        </button>`;
      }).join("");
      if (this.subtitleEl && this.map) this.subtitleEl.textContent = `${this.map.name} — ${this.map.tagline}`;
      if (this.tipEl && this.map) this.tipEl.innerHTML = `<b>${this.map.name}</b>&nbsp;· ${this.map.tip}`;
    },

    _showOverlay() {
      this.overlay.classList.remove("hidden");
      this.card.style.animation = "none";
      void this.card.offsetWidth;
      this.card.style.animation = "";
    },
    _hideOverlay() { this.overlay.classList.add("hidden"); },

    _mapChips(clickable) {
      return D.MAPS.map(m => {
        const label = `<span class="dot" style="--c:${m.accent}"></span><b>${m.name}</b>`;
        if (clickable) return `<button class="ov-map-chip" data-omap="${m.id}" style="${m.id === this.mapId ? "border-color:" + m.accent + ";background:rgba(255,255,255,.12)" : ""}">${label}</button>`;
        return `<span class="ov-map-chip">${label}</span>`;
      }).join("");
    },

    showIntro() {
      this.state = "idle";
      this.keys.left = this.keys.right = false;
      this.syncEntities();
      const map = this.map;
      document.getElementById("overlayKicker").textContent = "SURVIVE THE FLOOD";
      document.getElementById("overlayTitle").textContent = map.name;
      document.getElementById("overlayText").textContent = `${map.tip} Move with A/D or ←/→, jump with Space/W (press again mid-air for a double jump), grab coins and stay above the water until the flood drains.`;
      document.getElementById("overlayMaps").innerHTML = "";
      document.getElementById("overlayMaps").style.display = "none";
      document.getElementById("overlayReward").hidden = true;
      this.playLabel.textContent = "Start Run";
      this.secondaryBtn.textContent = "Back to Hub";
      this._showOverlay();
      this.updateHud();
    },

    showPause() {
      document.getElementById("overlayKicker").textContent = "PAUSED";
      document.getElementById("overlayTitle").textContent = "Take a breather";
      document.getElementById("overlayText").textContent = `You're on ${this.map.name} at ${fmtTime(this.time)} with ${this.runCoins} coin${this.runCoins === 1 ? "" : "s"} collected. The flood will wait — press Esc to resume.`;
      document.getElementById("overlayMaps").innerHTML = "";
      document.getElementById("overlayMaps").style.display = "none";
      document.getElementById("overlayReward").hidden = true;
      this.playLabel.textContent = "Resume";
      this.secondaryBtn.textContent = "Restart Run";
      this._showOverlay();
    },

    showResult() {
      const map = this.map, r = this._lastResult;
      document.getElementById("overlayKicker").textContent = r.win ? "FLOOD SURVIVED" : "SWEPT AWAY";
      const badge = r.win
        ? `<span class="ov-badge win">${Icons.svg("trophy")} Victory${r.newBest ? " · New Best" : ""}</span>`
        : `<span class="ov-badge lose">${Icons.svg("info")} Round Over${r.newBest ? " · New Best" : ""}</span>`;
      document.getElementById("overlayTitle").innerHTML = `${badge}<br>${r.win ? `${map.name} cleared!` : "The water got you!"}`;
      const tip = r.win ? "The flood drained away — outstanding climbing." : map.tip;
      document.getElementById("overlayText").textContent = r.win
        ? `You held the high ground for ${fmtTime(r.time)} and collected ${r.collected} coin${r.collected === 1 ? "" : "s"} along the way.`
        : `You survived ${fmtTime(r.time)} and grabbed ${r.collected} coin${r.collected === 1 ? "" : "s"} before going under. ${tip}`;
      document.getElementById("overlayMaps").style.display = "";
      document.getElementById("overlayMaps").innerHTML = `<span class="ov-map-chip"><span class="dot" style="--c:${map.accent}"></span><b>${map.name}</b>&nbsp;· ${this.bestLabel(map.id)}</span>`;
      const rw = document.getElementById("overlayReward");
      rw.hidden = false;
      rw.innerHTML = `
        <div class="ov-stat coin"><small>Coins earned</small><b>${Icons.svg("coin")}+${r.payout.coins}</b></div>
        <div class="ov-stat gem"><small>Gems earned</small><b>${Icons.svg("gem")}+${r.payout.gems}</b></div>
        <div class="ov-stat time"><small>Survived</small><b>${fmtTime(r.time)}</b></div>
        <div class="ov-stat wide"><small>Personal best on ${map.name}</small><b>${this.bestLabel(map.id)}${r.win && r.payout.coins ? ` · +${r.collected * 2} bonus coins` : ""}</b></div>`;
      this.playLabel.textContent = "Play Again";
      this.secondaryBtn.textContent = "Change Map";
      this._showOverlay();
    },

    /* ============================== flow ============================== */
    selectMap(id) {
      const map = D.MAPS.find(m => m.id === id);
      if (!map) return;
      this.mapId = id; this.map = map;
      this.buildMap();
      this.showIntro();
      this.renderMapPicker();
    },

    onEnter() {
      if (!this.map) return;
      this.selectMap(this.mapId);
      this._lastTs = performance.now();
    },

    onLeave() {
      this.state = "idle";
      this.keys.left = this.keys.right = false;
      this.touch.left = this.touch.right = false;
      this.jumpBuf = 0;
    },

    onStateChange() {
      if (!this.map) return;
      this.renderMapPicker();
      this.updateHud();
    },

    startRun(id) {
      if (id && id !== this.mapId) { const m = D.MAPS.find(x => x.id === id); if (m) { this.mapId = id; this.map = m; } }
      this.buildMap();
      this.state = "playing";
      this._geoAt = -9;
      this._hideOverlay();
      this.updateHud();
      this.renderMapPicker();
      this.showGameToast(`${this.map.name} — climb!`, "");
      this._lastTs = performance.now();
      // bring the HUD + canvas fully into view so the run is playable without manual scrolling
      const shell = this.overlay && this.overlay.closest(".game-shell");
      if (shell && shell.scrollIntoView) {
        try { shell.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { shell.scrollIntoView(); }
      }
    },

    pause() {
      if (this.state !== "playing") return;
      this.state = "paused";
      this.jumpBuf = 0;
      this.showPause();
    },

    resume() {
      if (this.state !== "paused") return;
      this.state = "playing";
      this._hideOverlay();
      this._lastTs = performance.now();
    },

    queueJump() { this.jumpBuf = 0.14; },

    onKeyDown(e) {
      if (!window.App || App.view !== "game" || !Store.current) return;
      const tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const c = e.code;
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(c)) e.preventDefault();
      if (c === "KeyA" || c === "ArrowLeft") this.keys.left = true;
      else if (c === "KeyD" || c === "ArrowRight") this.keys.right = true;
      else if (c === "Space" || c === "KeyW" || c === "ArrowUp") { if (!e.repeat && this.state === "playing") this.queueJump(); }
      else if (c === "Escape") { if (this.state === "playing") this.pause(); else if (this.state === "paused") this.resume(); }
      else if (c === "KeyR") { if (this.state === "playing" || this.state === "paused" || this.state === "over" || this.state === "idle") { if (!e.repeat) this.startRun(this.mapId); } }
      else if (c === "KeyP") { if (this.state === "playing") this.pause(); else if (this.state === "paused") this.resume(); }
    },

    onKeyUp(e) {
      const c = e.code;
      if (c === "KeyA" || c === "ArrowLeft") this.keys.left = false;
      else if (c === "KeyD" || c === "ArrowRight") this.keys.right = false;
    },

    showGameToast(text, cls) {
      if (!this.toastEl) return;
      this.toastEl.textContent = text;
      this.toastEl.className = `game-toast show ${cls || ""}`;
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => { this.toastEl.className = "game-toast"; }, 1900);
    },

    /* ============================== water / HUD ============================== */
    totalTime() { const w = this.map.water; return w.rise + w.hold + w.drain; },

    computeWater() {
      const w = this.map.water, t = this.time;
      let y;
      if (t <= w.rise) y = w.start + (w.peak - w.start) * (t / w.rise);
      else if (t <= w.rise + w.hold) y = w.peak;
      else y = w.peak + (w.start - w.peak) * clamp((t - w.rise - w.hold) / w.drain, 0, 1);
      this.waterY = y;
      this.pct = clamp((w.start - y) / (w.start - w.peak), 0, 1) * 100;
    },

    updateHud() {
      if (!this.map) return;
      const set = (id, v) => { const el = document.getElementById(id); if (el && el.textContent !== String(v)) el.textContent = v; };
      set("hudMap", this.map.name);
      set("hudTime", fmtTime(this.time));
      set("hudCoins", this.runCoins);
      set("hudBest", this.bestLabel(this.map.id));
      const pct = Math.round(this.pct);
      set("hudWaterPct", pct + "%");
      const fill = document.getElementById("hudWaterFill");
      if (fill) fill.style.width = this.pct.toFixed(1) + "%";
      if (this.waterTrack) this.waterTrack.classList.toggle("hot", this.pct > 72);
    },

    /* ============================== particles ============================== */
    spawnDust(x, y, n) {
      for (let i = 0; i < (n || 6); i++) {
        this.particles.push({
          kind: "dust", x: x + (Math.random() - 0.5) * 20, y: y - 2, vx: (Math.random() - 0.5) * 70,
          vy: -10 - Math.random() * 40, life: 0.35, max: 0.35, size: 3 + Math.random() * 3, color: "#ffffff"
        });
      }
    },
    spawnRing(x, y, color) {
      this.particles.push({ kind: "ring", x, y, vx: 0, vy: 0, life: 0.32, max: 0.32, size: 10, color: color || "#ffffff" });
    },
    spawnPop(x, y, text) {
      this.particles.push({ kind: "pop", x, y, vx: 0, vy: -54, life: 0.7, max: 0.7, size: 14, color: "#ffe08a", text: text || "+1" });
    },

    updateParticles(dt) {
      for (const p of this.particles) {
        p.life -= dt;
        if (p.kind === "pop") { p.y += p.vy * dt; continue; }
        if (p.kind === "ring" || p.kind === "dust") { p.x += p.vx * dt; p.y += p.vy * dt; if (p.kind === "dust") p.vy += 60 * dt; continue; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.kind === "trail" && p.style === "flame") p.vy -= 70 * dt;
        if (p.kind === "trail" && p.style === "bubbles") p.vy -= 40 * dt;
      }
      if (this.particles.length > 140) this.particles.splice(0, this.particles.length - 140);
      this.particles = this.particles.filter(p => p.life > 0);
    },

    drawParticles(ctx) {
      for (const p of this.particles) {
        const k = clamp(p.life / p.max, 0, 1);
        ctx.save();
        if (p.kind === "ring") {
          const r = p.size + (1 - k) * 26;
          ctx.globalAlpha = k * 0.8; ctx.strokeStyle = p.color; ctx.lineWidth = 3 * k + 1;
          ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
        } else if (p.kind === "pop") {
          ctx.globalAlpha = Math.min(1, k * 2); ctx.fillStyle = p.color; ctx.font = "800 15px Segoe UI, sans-serif";
          ctx.textAlign = "center"; ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = 6;
          ctx.fillText(p.text, p.x, p.y);
        } else if (p.kind === "dust") {
          ctx.globalAlpha = k * 0.55; ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.4 - k * 0.4), 0, Math.PI * 2); ctx.fill();
        } else if (p.kind === "trail") {
          ctx.globalAlpha = k * 0.9;
          if (p.style === "stars") {
            ctx.translate(p.x, p.y); ctx.rotate(p.life * 4); ctx.fillStyle = p.color;
            const s = p.size * (0.6 + k * 0.7);
            ctx.beginPath();
            for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? s * 0.36 : s; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
            ctx.closePath(); ctx.fill();
          } else if (p.style === "flame") {
            const grd = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.size * 1.8);
            grd.addColorStop(0, "#fff3b0"); grd.addColorStop(0.45, p.color); grd.addColorStop(1, "rgba(255,80,30,0)");
            ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 1.8, 0, Math.PI * 2); ctx.fill();
          } else if (p.style === "prism") {
            ctx.fillStyle = `hsl(${(p.hue + this.animT * 140) % 360} 95% 66%)`;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 0.8, 0, Math.PI * 2); ctx.fill();
          } else {
            ctx.strokeStyle = p.color; ctx.lineWidth = 1.8; ctx.fillStyle = "rgba(255,255,255,.25)";
            ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.7 + (1 - k) * 0.5), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          }
        }
        ctx.restore();
      }
    },

    /* ============================== update ============================== */
    update(dt) {
      const map = this.map, p = this.player, w = map.water;
      this.time += dt;
      if (this.time >= this.totalTime()) { this.time = this.totalTime(); this.computeWater(); this.endRun(true); return; }
      this.computeWater();

      // platforms + carried player
      for (const pl of this.platforms) {
        if (!pl.moving) continue;
        const nx = clamp(pl.baseX + Math.sin(this.time * pl.moving.speed + pl.moving.phase) * pl.moving.amp, 10, W - 10 - pl.w);
        const dx = nx - pl.x; pl.x = nx;
        if (p.standing === pl && p.grounded) p.x = clamp(p.x + dx, 6, W - 6 - p.w);
      }
      this.syncEntities();

      // geyser states
      for (const g of this.geysers) {
        const ct = (this.time + g.phase) % g.period;
        if (ct < 0.95) { g.state = "warn"; g.jetT = 0; }
        else if (ct < 0.95 + 0.85) { g.state = "jet"; g.jetT = ct - 0.95; }
        else { g.state = "idle"; g.jetT = 0; }
      }

      // movement input
      const left = this.keys.left || this.touch.left, right = this.keys.right || this.touch.right;
      const dir = (right ? 1 : 0) - (left ? 1 : 0);
      const onIce = p.grounded && p.standing && p.standing.ice;
      const accel = p.grounded ? (onIce ? 1100 : 3100) : 1900;
      if (dir !== 0) {
        p.vx += dir * accel * dt;
        const over = Math.abs(p.vx) - MOVE;
        if (over > 0) p.vx -= Math.sign(p.vx) * Math.min(over, (onIce ? 240 : 1400) * dt);
        p.facing = dir;
      } else {
        p.vx *= Math.exp(-(onIce ? 1.7 : 15) * dt);
        if (Math.abs(p.vx) < 4) p.vx = 0;
      }

      // jump + coyote + buffer
      p.coyote = p.grounded ? 0.1 : Math.max(0, p.coyote - dt);
      if (!p.grounded && p.coyote <= 0 && p.jumpsUsed === 0) p.jumpsUsed = 1;
      this.jumpBuf = Math.max(0, this.jumpBuf - dt);
      if (this.jumpBuf > 0) {
        if (p.grounded || p.coyote > 0) {
          p.vy = JUMP; p.grounded = false; p.standing = null; p.jumpsUsed = 1; p.coyote = 0; this.jumpBuf = 0;
          this.spawnDust(p.x + p.w / 2, p.y + p.h, 6);
        } else if (p.jumpsUsed < 2) {
          p.vy = DJUMP; p.jumpsUsed = 2; this.jumpBuf = 0;
          this.spawnRing(p.x + p.w / 2, p.y + p.h, "#bfe9ff");
          this.spawnDust(p.x + p.w / 2, p.y + p.h, 4);
        }
      }

      // physics
      p.vy = Math.min(p.vy + GRAV * dt, 1500);
      const prevBottom = p.y + p.h;
      p.x = clamp(p.x + p.vx * dt, 6, W - 6 - p.w);
      p.y += p.vy * dt;
      p.grounded = false;
      let landed = null;
      if (p.vy >= 0) {
        const bottom = p.y + p.h;
        for (const pl of this.platforms) {
          if (prevBottom <= pl.y + 2 && bottom >= pl.y && p.x + p.w > pl.x + 3 && p.x < pl.x + pl.w - 3) {
            if (!landed || pl.y < landed.y) landed = pl;
          }
        }
      }
      if (landed) {
        if (this._airTime > 0.22) this.spawnDust(p.x + p.w / 2, landed.y, 5);
        p.y = landed.y - p.h; p.vy = 0; p.grounded = true; p.standing = landed; p.jumpsUsed = 0; this._airTime = 0;
      } else {
        p.standing = null; this._airTime += dt;
      }

      // geyser boost
      if (this.geysers.length) {
        const cx = p.x + p.w / 2, bottom = p.y + p.h;
        for (const g of this.geysers) {
          if (g.state !== "jet" || this.time - this._geoAt < 0.5) continue;
          if (Math.abs(cx - g.x) < 27 && bottom > g.baseY - 165 && bottom < g.baseY + 14) {
            p.vy = -930; p.grounded = false; p.standing = null; p.jumpsUsed = 1; this._geoAt = this.time;
            this.spawnRing(cx, bottom, "#ffb347"); this.spawnRing(cx, bottom, "#ffe08a");
            this.showGameToast("Geyser boost!", "gold");
            break;
          }
        }
      }

      // coins
      const pcx = p.x + p.w / 2, pcy = p.y + p.h / 2;
      for (const c of this.coins) {
        if (c.taken) continue;
        if (Math.abs(c.x - pcx) < 24 && Math.abs(c.y - pcy) < 30) {
          c.taken = true; this.runCoins++;
          this.spawnPop(c.x, c.y - 6, "+1");
          this.updateHud();
        }
      }

      // trails
      const look = Avatar.lookFor(Store.state ? Store.state.equipped : {});
      if (look.trail && (Math.abs(p.vx) > 35 || !p.grounded)) {
        this.trailAcc += dt;
        if (this.trailAcc > 0.045) {
          this.trailAcc = 0;
          this.particles.push({
            kind: "trail", style: look.trail.style, color: look.trail.color || "#8fd8ff", hue: Math.random() * 360,
            x: pcx - p.facing * 13 + (Math.random() - 0.5) * 12, y: p.y + p.h - 8 - Math.random() * 28,
            vx: -p.facing * (26 + Math.random() * 26), vy: (Math.random() - 0.5) * 30 - 8,
            life: 0.48, max: 0.48, size: 3.4 + Math.random() * 3.4
          });
        }
      }
      this.updateParticles(dt);
      this.updateHud();

      // lose conditions
      if (this.waterY < p.y + p.h * 0.35 || p.y > H + 70) this.endRun(false);
    },

    endRun(win) {
      if (this.state !== "playing") return;
      this.state = "over";
      const st = Store.state, map = this.map, mid = map.id;
      const collected = this.runCoins;
      const payout = win
        ? { coins: map.reward.winCoins + collected * 2, gems: map.reward.winGems }
        : { coins: collected, gems: 0 };
      const prev = st.best ? st.best[mid] : null;
      let newBest = false;
      if (win) { if (!prev || !prev.won || this.time < prev.time - 0.05) newBest = true; }
      else if (!prev || (!prev.won && this.time > prev.time + 0.05)) newBest = true;
      if (!st.best) st.best = {};
      if (newBest) st.best[mid] = { won: !!win, time: Math.round(this.time * 10) / 10 };
      st.runs = (st.runs || 0) + 1;
      if (win) st.wins = (st.wins || 0) + 1;
      st.coins = (st.coins || 0) + payout.coins;
      st.gems = (st.gems || 0) + payout.gems;
      st.coinsEarned = (st.coinsEarned || 0) + payout.coins;
      this._lastResult = { win, payout, collected, time: this.time, newBest, mapId: mid };
      Store.save(); // dispatches bw:state → App.refreshAll
      this.showResult();
      if (win) {
        window.App.burstConfetti(70);
        window.App.toast(`${map.name} cleared! +${payout.coins} coins${payout.gems ? ` +${payout.gems} gems` : ""}`, "gold", "trophy");
      } else if (payout.coins > 0) {
        window.App.toast(`Swept away — you still keep +${payout.coins} coins from your run.`, "info", "coin");
      } else {
        window.App.toast("Swept away! Grab coins on your next climb.", "error", "info");
      }
    },

    /* ============================== render loop ============================== */
    loop(ts) {
      requestAnimationFrame((t) => this.loop(t));
      const raw = (ts - this._lastTs) / 1000;
      this._lastTs = ts;
      const dt = clamp(raw, 0, 0.034);
      const active = window.App && App.view === "game";
      if (!active) return;
      this.animT += dt;
      if (this.state === "playing") this.update(dt);
      else if (this.state === "idle") this.updateParticles(dt);
      this.draw(dt);
    },

    draw(dt) {
      const ctx = this.ctx, map = this.map, p = this.player, t = this.animT;
      if (!map || !p) return;
      ctx.clearRect(0, 0, W, H);
      Render.drawBackground(ctx, map, t);

      for (const pl of this.platforms) Render.drawPlatform(ctx, pl, map, t);
      for (const g of this.geysers) Render.drawGeyser(ctx, g, t);
      for (const c of this.coins) Render.drawCoin(ctx, c, t);
      this.drawParticles(ctx);

      const look = Avatar.lookFor(Store.state ? Store.state.equipped : {});
      const moving = Math.abs(p.vx) > 28 && p.grounded;
      Render.drawCharacter(ctx, p.x + p.w / 2, p.y + p.h, look, {
        facing: p.facing, time: t, moving, grounded: p.grounded, idleBob: !moving
      });

      Render.drawWater(ctx, map, this.waterY, t);
      Render.drawWeather(ctx, map.particles, this.weather, dt, t);
      Render.drawVignette(ctx);
    }
  };

  window.Game = Game;
})();
