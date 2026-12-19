/* Blockwave Games Hub: Gem Rush Simulator, Sky Steps Obby, Block Tycoon & Custom User Games. */
(function () {
  "use strict";

  const D = window.BWData;
  const W = 960, H = 540;

  const THEMES = {
    sunset: { sky: ["#1d1747", "#7b3b79", "#ff8a66", "#ffc17a"], plat: "#e0a45f", platSide: "#94582b", edge: "#ffd39a" },
    neon: { sky: ["#070716", "#161044", "#44177a", "#a326a8"], plat: "#2b2866", platSide: "#15123a", edge: "#3ef2ff" },
    sky: { sky: ["#0f2c59", "#1e5aa8", "#4d9de0", "#a6e1fa"], plat: "#5ec49f", platSide: "#2a7f62", edge: "#d4ffe9" },
    harbor: { sky: ["#0d1b3d", "#25457f", "#5a86c4", "#b9dcf5"], plat: "#dff4ff", platSide: "#7fb2db", edge: "#ffffff" },
    foundry: { sky: ["#160a0c", "#3d1215", "#7a2118", "#e2552b"], plat: "#5b4a47", platSide: "#2b2020", edge: "#ff8a3d" }
  };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function drawSky(ctx, themeName, t) {
    const th = THEMES[themeName] || THEMES.sunset;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    th.sky.forEach((c, i) => g.addColorStop(i / (th.sky.length - 1), c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // subtle drifting stars / clouds
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    for (let i = 0; i < 18; i++) {
      const x = ((i * 97 + t * (6 + (i % 4) * 2)) % (W + 40)) - 20;
      const y = (i * 53) % (H * 0.65);
      const r = (i % 3) + 1.4;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    return th;
  }

  function drawPlayer(ctx, x, y, w, h, facing, look, bob) {
    const L = look || D.DEFAULT_LOOK;
    const shirt = (L.shirt && L.shirt.color) || "#3b82f6";
    const skin = L.skin || "#f2c3a2";
    const pants = L.pants || "#1d2440";
    ctx.save();
    ctx.translate(x + w / 2, y + h);
    ctx.scale(facing || 1, 1);
    const by = bob || 0;
    // shadow
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath(); ctx.ellipse(0, 2, w * 0.55, 5, 0, 0, Math.PI * 2); ctx.fill();
    // legs
    ctx.fillStyle = pants;
    ctx.fillRect(-10, -14 + by, 8, 14);
    ctx.fillRect(2, -14 + by, 8, 14);
    // torso
    ctx.fillStyle = shirt;
    ctx.fillRect(-12, -33 + by, 24, 20);
    // head
    ctx.fillStyle = skin;
    ctx.fillRect(-10, -52 + by, 20, 20);
    // eyes
    ctx.fillStyle = "#1b1615";
    ctx.fillRect(1, -45 + by, 3, 5);
    ctx.fillRect(6, -45 + by, 3, 5);
    // hat
    if (L.hat) {
      ctx.fillStyle = L.hat.color || "#ff4d5e";
      ctx.fillRect(-12, -58 + by, 24, 8);
      if (L.hat.style === "crown") {
        ctx.beginPath();
        ctx.moveTo(-11, -55 + by); ctx.lineTo(-7, -64 + by); ctx.lineTo(0, -57 + by);
        ctx.lineTo(7, -64 + by); ctx.lineTo(11, -55 + by); ctx.closePath();
        ctx.fill();
      } else if (L.hat.style === "halo") {
        ctx.strokeStyle = L.hat.color || "#7de8ff";
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(0, -64 + by, 12, 4, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (L.hat.style === "tophat") {
        ctx.fillRect(-8, -72 + by, 16, 16);
      }
    }
    ctx.restore();
  }

  function drawCoin(ctx, x, y, r, t, isGem) {
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 4 + x * 0.05) * 4);
    if (isGem) {
      ctx.fillStyle = "#4fe3e0";
      ctx.shadowColor = "#4fe3e0"; ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(0, -r - 2); ctx.lineTo(r, 0); ctx.lineTo(0, r + 2); ctx.lineTo(-r, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#d9ffff";
      ctx.beginPath(); ctx.moveTo(0, -r + 2); ctx.lineTo(r * 0.45, 0); ctx.lineTo(0, r * 0.3); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = "#ffd34d";
      ctx.shadowColor = "#ffb703"; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff3b0";
      ctx.beginPath(); ctx.arc(-r * 0.25, -r * 0.25, r * 0.35, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function makeObbyLevel() {
    return [
      { type: "plat", x: 30, y: 465, w: 130, h: 22 },
      { type: "spawn", x: 75, y: 420 },
      { type: "plat", x: 195, y: 430, w: 95, h: 20, cp: 1 },
      { type: "coin", x: 242, y: 392 },
      { type: "moving", x: 325, y: 390, w: 95, h: 18, amp: 48, spd: 1.8 },
      { type: "plat", x: 465, y: 345, w: 95, h: 20, cp: 2 },
      { type: "gem", x: 512, y: 305 },
      { type: "bounce", x: 590, y: 395, w: 80, h: 18 },
      { type: "coin", x: 630, y: 265 },
      { type: "plat", x: 685, y: 245, w: 100, h: 20, cp: 3 },
      { type: "moving", x: 540, y: 185, w: 90, h: 18, amp: 65, spd: 2.1 },
      { type: "plat", x: 380, y: 145, w: 105, h: 20 },
      { type: "coin", x: 432, y: 108 },
      { type: "bounce", x: 270, y: 185, w: 76, h: 18 },
      { type: "plat", x: 70, y: 115, w: 145, h: 22 },
      { type: "goal", x: 130, y: 66 },
      { type: "lava", x: 0, y: 516, w: 960, h: 28 }
    ];
  }

  const GamesHub = {
    mode: null,        // "simulator" | "obby" | "tycoon" | "custom"
    use3D: true,
    customGame: null,
    raf: null,
    lastTime: 0,
    elapsed: 0,
    keys: {},
    particles: [],
    floaters: [],
    _bound: false,

    init() {
      this.canvas = document.getElementById("playHubCanvas");
      this.canvas3D = document.getElementById("playHub3DCanvas");
      this.modeToggleBtn = document.getElementById("phModeToggle");
      this.modeLabel = document.getElementById("phModeLabel");
      this.ctx = this.canvas ? this.canvas.getContext("2d") : null;
      this.sideEl = document.getElementById("phSide");
      this.layoutEl = document.getElementById("phLayout");
      this.editBtn = document.getElementById("phEditBtn");
      this.restartBtn = document.getElementById("phRestartBtn");

      if (!this._bound) {
        this._bound = true;
        window.addEventListener("keydown", (e) => {
          if (window.App.view !== "play") return;
          if (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
          const k = e.key.toLowerCase();
          if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
          if (!this.keys[k] && (k === " " || k === "w" || k === "arrowup")) this._onJumpPress();
          this.keys[k] = true;
          if (k === "r") this.restart();
        });
        window.addEventListener("keyup", (e) => { this.keys[e.key.toLowerCase()] = false; });
        if (this.restartBtn) this.restartBtn.addEventListener("click", () => this.restart());
        if (this.modeToggleBtn) this.modeToggleBtn.addEventListener("click", () => {
          this.use3D = !this.use3D;
          this.restart();
        });
        const fsBtn = document.getElementById("phFullscreenBtn");
        if (fsBtn) fsBtn.addEventListener("click", () => this.toggleFullscreen());
        window.addEventListener("keydown", (e) => {
          if (window.App.view !== "play") return;
          const inInput = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
          if (!inInput && e.key.toLowerCase() === "f") {
            e.preventDefault();
            this.toggleFullscreen();
          }
        });
        if (this.editBtn) this.editBtn.addEventListener("click", () => {
          if (this.customGame && window.Creator) {
            window.Creator.loadGame(this.customGame.id);
            window.App.go("create");
          }
        });
      }
    },

    open(mode, customGameId) {
      if (!Store.current) return;
      if (mode === "flood") {
        Store.recordRecent("flood");
        window.App.go("game");
        return;
      }
      this.mode = mode;
      this.customGame = mode === "custom" ? Store.getUserGame(customGameId) : null;
      if (mode === "custom" && !this.customGame) {
        window.App.toast("Custom game not found.", "error");
        return;
      }
      Store.recordRecent(mode === "custom" ? this.customGame.id : mode);
      if (mode === "custom") Store.bumpUserGamePlays(this.customGame.id);

      this.particles = [];
      this.floaters = [];
      this.elapsed = 0;
      this.keys = {};
      this.editBtn.hidden = mode !== "custom";

      if (mode === "simulator") this._setupSimulator();
      else if (mode === "obby") this._setupPlatformer(makeObbyLevel(), { theme: "sky", title: "Sky Steps Obby", desc: "Leap across drifting platforms to reach the golden trophy!", rewardCoins: 120, rewardGems: 3, mode: "obby" });
      else if (mode === "tycoon") this._setupTycoon();
      else if (mode === "arena") this._setHud("Laser Arena 3D", "Neon cyber arena with jump pads & energy orbs!", "MODE", "ARENA", "ORBS", "0", "SERVER", "1 online", null, "Jump on green launch pads!");
      else if (mode === "hangout") this._setHud("Island Hangout 3D", "Chill sunset island — relax by the campfire & climb the tower!", "MODE", "SOCIAL", "COINS", "0", "SERVER", "1 online", null, "Click Chat to message friends!");
      else if (mode === "parkour") this._setHud("Rainbow Parkour 3D", "Climb the giant spiral rainbow tower to the golden crown!", "TIME", "0.0s", "COINS", "0", "SERVER", "1 online", null, "Jump carefully around the spiral!");
      else if (mode === "custom") this._setupPlatformer(this.customGame.objects || [], this.customGame);

      if (mode === "arena" || mode === "hangout" || mode === "parkour") {
        this.layoutEl.classList.add("no-side");
        this.sideEl.innerHTML = "";
      }

      window.App.go("play");
      this.refreshWallet();

      const can3D = (this.use3D || mode === "arena" || mode === "hangout" || mode === "parkour") && window.World3D && window.World3D.available() && this.canvas3D;
      if (this.modeLabel) this.modeLabel.textContent = can3D ? "3D ON" : "2D ON";
      if (can3D) {
        if (this.raf) { cancelAnimationFrame(this.raf); this.raf = null; }
        this.canvas.hidden = true;
        this.canvas3D.hidden = false;
        const metaMap = {
          obby: { theme: "sky", title: "Sky Steps Obby", rewardCoins: 120, rewardGems: 3 },
          arena: { theme: "neon", title: "Laser Arena 3D", rewardCoins: 80, rewardGems: 2 },
          hangout: { theme: "sunset", title: "Island Hangout 3D", rewardCoins: 0, rewardGems: 0 },
          parkour: { theme: "sky", title: "Rainbow Parkour 3D", rewardCoins: 150, rewardGems: 4 }
        };
        const meta = mode === "custom" ? this.customGame : (metaMap[mode] || { title: mode });
        const ok = window.World3D.open(mode, meta, this.canvas3D);
        if (ok) {
          document.getElementById("phControlsHint").innerHTML = '<span><kbd>WASD</kbd> Move</span><span><kbd>Mouse Drag</kbd> Look Around</span><span><kbd>Scroll</kbd> Zoom</span><span><kbd>Space</kbd> Jump (×2)</span><span><kbd>R</kbd> Restart</span>';
          return;
        }
      }
      if (window.World3D) window.World3D.stop();
      if (this.canvas3D) this.canvas3D.hidden = true;
      this.canvas.hidden = false;
      this.lastTime = performance.now();
      this._startLoop();
    },

    leave() {
      if (this.raf) { cancelAnimationFrame(this.raf); this.raf = null; }
      if (window.World3D) window.World3D.stop();
      this.keys = {};
    },

    toggleFullscreen() {
      const stage = document.querySelector(".playhub-stage");
      if (!stage) return;
      if (!document.fullscreenElement) {
        (stage.requestFullscreen || stage.webkitRequestFullscreen || (() => {})).call(stage);
      } else {
        (document.exitFullscreen || document.webkitExitFullscreen || (() => {})).call(document);
      }
    },

    restart() {
      if (!this.mode) return;
      this.open(this.mode, this.customGame ? this.customGame.id : null);
    },

    refreshWallet() {
      if (!Store.state) return;
      const c = document.getElementById("phCoins");
      const g = document.getElementById("phGems");
      if (c) c.textContent = Store.state.coins;
      if (g) g.textContent = Store.state.gems;
    },

    _setHud(title, sub, s1l, s1, s2l, s2, s3l, s3, hint, tip) {
      document.getElementById("phTitle").textContent = title;
      document.getElementById("phSubtitle").textContent = sub;
      document.getElementById("phStat1Label").textContent = s1l;
      document.getElementById("phStat1").textContent = s1;
      document.getElementById("phStat2Label").textContent = s2l;
      document.getElementById("phStat2").textContent = s2;
      document.getElementById("phStat3Label").textContent = s3l;
      document.getElementById("phStat3").textContent = s3;
      if (hint) document.getElementById("phControlsHint").innerHTML = hint;
      if (tip != null) document.getElementById("phTip").textContent = tip;
    },

    _spawnFloater(x, y, text, color) {
      this.floaters.push({ x, y, text, color: color || "#ffd34d", life: 0.9 });
    },

    _startLoop() {
      if (this.raf) cancelAnimationFrame(this.raf);
      const tick = (now) => {
        if (window.App.view !== "play") { this.raf = null; return; }
        const dt = Math.min(0.05, (now - this.lastTime) / 1000);
        this.lastTime = now;
        this.elapsed += dt;
        this._update(dt);
        this._render();
        this.raf = requestAnimationFrame(tick);
      };
      this.raf = requestAnimationFrame(tick);
    },

    _onJumpPress() {
      if ((this.mode === "obby" || this.mode === "custom") && this.platState) {
        const p = this.platState.player;
        const dev = (Store.state && Store.state.devFlags) || {};
        const jp = (this.platState.meta.jumpPower || 1);
        if (p.onGround || p.jumps > 0 || dev.infiniteJump) {
          p.vy = -510 * jp;
          if (!p.onGround && !dev.infiniteJump) p.jumps--;
          p.onGround = false;
        }
      }
    },

    /* ========================= GEM RUSH SIMULATOR ========================= */
    _setupSimulator() {
      this.layoutEl.classList.remove("no-side");
      this.simState = {
        px: W / 2, py: H / 2, facing: 1,
        sessionCoins: 0, sessionGems: 0,
        items: [], spawnTimer: 0
      };
      for (let i = 0; i < 16; i++) this._simSpawnItem();
      this._renderSimSide();
      this._setHud(
        "Gem Rush Simulator",
        "Sprint around the lab collecting coins & gems. Buy upgrades to snowball your haul!",
        "PICKUPS", "0", "RUN COINS", "0", "MAGNET", "56px",
        '<span><kbd>WASD</kbd> / <kbd>Arrows</kbd> Move</span><span>Auto-collect inside your glowing ring!</span>',
        "Tip: Upgrade Coin Magnet and Gem Luck first."
      );
    },
    _simCost(u) {
      const lvl = (Store.state.simUpgrades && Store.state.simUpgrades[u.id]) || 0;
      return Math.round(u.base * Math.pow(u.growth, lvl));
    },
    _simSpawnItem() {
      const luckLvl = (Store.state.simUpgrades && Store.state.simUpgrades.luck) || 0;
      const isGem = Math.random() < (0.08 + luckLvl * 0.025);
      this.simState.items.push({
        x: 50 + Math.random() * (W - 100),
        y: 60 + Math.random() * (H - 120),
        isGem,
        r: isGem ? 11 : 9
      });
    },
    _renderSimSide() {
      const ups = D.SIM_UPGRADES || [];
      this.sideEl.innerHTML = `<div class="panel-head" style="margin-bottom:4px"><h2>Lab Upgrades</h2></div>` +
        ups.map(u => {
          const lvl = (Store.state.simUpgrades && Store.state.simUpgrades[u.id]) || 0;
          const maxed = lvl >= u.max;
          const cost = this._simCost(u);
          const can = !maxed && Store.state.coins >= cost;
          return `<div class="upgrade-card">
            <div class="uc-top">
              <div class="uc-info"><span class="uc-ico">${Icons.svg(u.icon)}</span><div><div class="uc-name">${u.name}</div><div class="uc-desc">${u.desc}</div></div></div>
              <span class="uc-lvl">Lv ${lvl}/${u.max}</span>
            </div>
            <button class="uc-btn" data-simup="${u.id}" ${can ? "" : "disabled"}>${maxed ? "MAXED" : `${Icons.svg("coin")} ${cost.toLocaleString()}`}</button>
          </div>`;
        }).join("");
      this.sideEl.querySelectorAll("[data-simup]").forEach(btn => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.simup;
          const u = ups.find(x => x.id === id);
          if (!u) return;
          const lvl = Store.state.simUpgrades[id] || 0;
          const cost = this._simCost(u);
          if (lvl >= u.max || Store.state.coins < cost) return;
          Store.state.coins -= cost;
          Store.state.simUpgrades[id] = lvl + 1;
          Store.save();
          window.App.toast(`Upgraded ${u.name} to Lv ${lvl + 1}!`, "success", "sparkles");
          this._renderSimSide();
        });
      });
    },
    _updateSim(dt) {
      const s = this.simState;
      const ups = Store.state.simUpgrades || {};
      const dev = (Store.state && Store.state.devFlags) || {};
      const spd = (240 + (ups.speed || 0) * 24) * (dev.speedBoost || 1);
      const magnet = 56 + (ups.magnet || 0) * 20;
      const val = 1 + (ups.value || 0);
      let dx = 0, dy = 0;
      if (this.keys["a"] || this.keys["arrowleft"]) dx -= 1;
      if (this.keys["d"] || this.keys["arrowright"]) dx += 1;
      if (this.keys["w"] || this.keys["arrowup"]) dy -= 1;
      if (this.keys["s"] || this.keys["arrowdown"]) dy += 1;
      if (dx !== 0) s.facing = dx > 0 ? 1 : -1;
      if (dx && dy) { dx *= 0.7071; dy *= 0.7071; }
      s.px = clamp(s.px + dx * spd * dt, 30, W - 30);
      s.py = clamp(s.py + dy * spd * dt, 40, H - 30);

      let collected = false;
      for (let i = s.items.length - 1; i >= 0; i--) {
        const it = s.items[i];
        const dist = Math.hypot(it.x - s.px, it.y - s.py);
        if (dist < magnet * 1.45) {
          it.x += (s.px - it.x) * Math.min(1, dt * 8);
          it.y += (s.py - it.y) * Math.min(1, dt * 8);
        }
        if (dist < magnet * 0.62) {
          s.items.splice(i, 1);
          if (it.isGem) {
            Store.state.gems += 1;
            s.sessionGems += 1;
            this._spawnFloater(it.x, it.y, "+1 GEM", "#4fe3e0");
          } else {
            Store.state.coins += val;
            Store.state.coinsEarned = (Store.state.coinsEarned || 0) + val;
            s.sessionCoins += val;
            this._spawnFloater(it.x, it.y, `+${val}`, "#ffd34d");
          }
          collected = true;
        }
      }
      if (collected) { Store.save(); this._renderSimSide(); }

      const maxItems = 18 + (ups.luck || 0) * 2;
      s.spawnTimer += dt;
      if (s.spawnTimer >= 0.45 && s.items.length < maxItems) {
        s.spawnTimer = 0;
        this._simSpawnItem();
      }
      document.getElementById("phStat1").textContent = s.items.length;
      document.getElementById("phStat2").textContent = s.sessionCoins.toLocaleString();
      document.getElementById("phStat3").textContent = `${magnet}px`;
    },

    /* ========================= BLOCK TYCOON ========================= */
    _setupTycoon() {
      this.layoutEl.classList.remove("no-side");
      this.tycoonState = {
        drops: [], timers: { coin: 0, fast: 0, gem: 0, mega: 0 }, gemTimer: 0, sessionEarned: 0
      };
      this._renderTycoonSide();
      this._setHud(
        "Block Tycoon",
        "Build droppers on your base — coins roll down the conveyor straight into your vault!",
        "DROPPERS", this._tycoonTotal(), "COLLECTED", "0", "RATE/MIN", "~" + this._tycoonRate(),
        '<span>Click <b>Mint +5 Coins</b> for instant cash or buy automated droppers on the right!</span>',
        "Tip: Gem Press produces gems every 14 seconds."
      );
    },
    _tycoonTotal() {
      const d = (Store.state.tycoon && Store.state.tycoon.droppers) || {};
      return Object.values(d).reduce((a, b) => a + (b || 0), 0);
    },
    _tycoonRate() {
      const d = (Store.state.tycoon && Store.state.tycoon.droppers) || {};
      return (D.TYCOON_DROPPERS || []).reduce((sum, dr) => sum + ((d[dr.id] || 0) * (60 / dr.interval) * dr.value), 0) | 0;
    },
    _tycoonCost(dr) {
      const count = (Store.state.tycoon.droppers && Store.state.tycoon.droppers[dr.id]) || 0;
      return Math.round(dr.cost * Math.pow(dr.growth, count));
    },
    _renderTycoonSide() {
      const list = D.TYCOON_DROPPERS || [];
      this.sideEl.innerHTML = `<button class="btn btn-primary btn-block" id="tycoonMintBtn">${Icons.svg("coin")} Mint +5 Coins</button>
        <div class="panel-head" style="margin:6px 0 2px"><h2>Droppers</h2></div>` +
        list.map(dr => {
          const cnt = Store.state.tycoon.droppers[dr.id] || 0;
          const cost = this._tycoonCost(dr);
          const can = Store.state.coins >= cost;
          return `<div class="upgrade-card">
            <div class="uc-top">
              <div class="uc-info"><span class="uc-ico" style="color:${dr.accent}">${Icons.svg(dr.icon)}</span><div><div class="uc-name">${dr.name}</div><div class="uc-desc">${dr.desc}</div></div></div>
              <span class="uc-lvl">x${cnt}</span>
            </div>
            <button class="uc-btn" data-drop="${dr.id}" ${can ? "" : "disabled"}>${Icons.svg("coin")} ${cost.toLocaleString()}</button>
          </div>`;
        }).join("");
      const mintBtn = document.getElementById("tycoonMintBtn");
      if (mintBtn) mintBtn.addEventListener("click", () => {
        Store.state.coins += 5;
        Store.state.coinsEarned = (Store.state.coinsEarned || 0) + 5;
        this.tycoonState.sessionEarned += 5;
        this.tycoonState.drops.push({ x: 180, y: 265, val: 5, isGem: false, color: "#ffd34d" });
        Store.save();
        this._renderTycoonSide();
      });
      this.sideEl.querySelectorAll("[data-drop]").forEach(btn => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.drop;
          const dr = list.find(x => x.id === id);
          if (!dr) return;
          const cost = this._tycoonCost(dr);
          if (Store.state.coins < cost) return;
          Store.state.coins -= cost;
          Store.state.tycoon.droppers[id] = (Store.state.tycoon.droppers[id] || 0) + 1;
          Store.save();
          window.App.toast(`Built ${dr.name} #${Store.state.tycoon.droppers[id]}!`, "success", "check");
          this._renderTycoonSide();
        });
      });
    },
    _updateTycoon(dt) {
      const ts = this.tycoonState;
      const list = D.TYCOON_DROPPERS || [];
      let earnedNow = false;
      list.forEach((dr, idx) => {
        const cnt = Store.state.tycoon.droppers[dr.id] || 0;
        if (cnt <= 0) return;
        ts.timers[dr.id] = (ts.timers[dr.id] || 0) + dt;
        if (ts.timers[dr.id] >= dr.interval) {
          ts.timers[dr.id] = 0;
          const val = dr.value * cnt;
          ts.drops.push({ x: 180 + idx * 140, y: 255, val, isGem: false, color: dr.accent });
        }
        if (dr.kind === "gem" && cnt > 0) {
          ts.gemTimer += dt;
          if (ts.gemTimer >= (dr.gemEvery || 14)) {
            ts.gemTimer = 0;
            ts.drops.push({ x: 180 + idx * 140, y: 250, val: cnt, isGem: true, color: "#4fe3e0" });
          }
        }
      });
      for (let i = ts.drops.length - 1; i >= 0; i--) {
        const d = ts.drops[i];
        d.x += dt * 195;
        if (d.x >= 795) {
          ts.drops.splice(i, 1);
          if (d.isGem) {
            Store.state.gems += d.val;
            this._spawnFloater(795, 250, `+${d.val} GEM`, "#4fe3e0");
          } else {
            Store.state.coins += d.val;
            Store.state.coinsEarned = (Store.state.coinsEarned || 0) + d.val;
            ts.sessionEarned += d.val;
            this._spawnFloater(795, 250, `+${d.val}`, "#ffd34d");
          }
          earnedNow = true;
        }
      }
      if (earnedNow) { Store.save(); this._renderTycoonSide(); }
      document.getElementById("phStat1").textContent = this._tycoonTotal();
      document.getElementById("phStat2").textContent = ts.sessionEarned.toLocaleString();
      document.getElementById("phStat3").textContent = "~" + this._tycoonRate();
    },

    /* ========================= OBBY & CUSTOM PLATFORMER ========================= */
    _setupPlatformer(rawObjects, meta) {
      this.layoutEl.classList.add("no-side");
      this.sideEl.innerHTML = "";
      const objects = JSON.parse(JSON.stringify(rawObjects || []));
      objects.forEach(o => { if (o.type === "moving") o.baseX = o.x; });
      const spawn = objects.find(o => o.type === "spawn") || { x: 80, y: 400 };
      const totalCoins = objects.filter(o => o.type === "coin" || o.type === "gem").length;
      this.platState = {
        meta: meta || {},
        objects,
        spawnX: spawn.x, spawnY: spawn.y,
        player: { x: spawn.x, y: spawn.y, w: 26, h: 48, vx: 0, vy: 0, onGround: false, jumps: 2, facing: 1 },
        collected: 0, totalCoins, runCoins: 0, runGems: 0, won: false, timer: 0
      };
      this._setHud(
        meta.title || "Custom Game",
        meta.desc || "Reach the goal!",
        "TIME", "0.0s", "COLLECTED", `0/${totalCoins}`, "MODE", (meta.mode === "collector" ? "COIN RUSH" : "OBBY"),
        '<span><kbd>A</kbd><kbd>D</kbd> / <kbd>←</kbd><kbd>→</kbd> Move</span><span><kbd>Space</kbd> / <kbd>W</kbd> Jump (×2)</span><span><kbd>R</kbd> Restart</span>',
        meta.author ? `Created by ${meta.author}` : "Reach the golden trophy!"
      );
    },
    _updatePlatformer(dt) {
      const ps = this.platState;
      const p = ps.player;
      const dev = (Store.state && Store.state.devFlags) || {};
      if (!ps.won) ps.timer += dt;

      // moving platforms
      ps.objects.forEach(o => {
        if (o.type === "moving") {
          const prevX = o.x;
          o.x = (o.baseX || 0) + Math.sin(this.elapsed * (o.spd || 1.8)) * (o.amp || 50);
          o.dx = o.x - prevX;
        }
      });

      const spd = 285 * (dev.speedBoost || 1);
      let move = 0;
      if (this.keys["a"] || this.keys["arrowleft"]) move -= 1;
      if (this.keys["d"] || this.keys["arrowright"]) move += 1;
      if (move !== 0) p.facing = move > 0 ? 1 : -1;
      p.vx = move * spd;

      const grav = 1280 * (Number(ps.meta.gravity) || 1);
      p.vy = Math.min(850, p.vy + grav * dt);

      const prevBottom = p.y + p.h;
      p.x = clamp(p.x + p.vx * dt, 0, W - p.w);
      p.y += p.vy * dt;
      p.onGround = false;

      // collisions
      for (const o of ps.objects) {
        if (o.type === "plat" || o.type === "moving" || o.type === "bounce") {
          const w = o.w || 100, h = o.h || 20;
          if (p.x + p.w > o.x && p.x < o.x + w) {
            if (p.vy >= 0 && prevBottom <= o.y + 12 && p.y + p.h >= o.y) {
              p.y = o.y - p.h;
              if (o.type === "bounce") {
                p.vy = -710 * (ps.meta.jumpPower || 1);
                p.jumps = 1;
                this._spawnFloater(p.x + p.w / 2, p.y, "BOING!", "#34d399");
              } else {
                p.vy = 0;
                p.onGround = true;
                p.jumps = 1;
                if (o.type === "moving" && o.dx) p.x = clamp(p.x + o.dx, 0, W - p.w);
                if (o.cp) { ps.spawnX = o.x + w / 2 - p.w / 2; ps.spawnY = o.y - p.h - 4; }
              }
            }
          }
        } else if (o.type === "lava" && !dev.godMode) {
          const w = o.w || 100, h = o.h || 24;
          if (p.x + p.w > o.x + 4 && p.x < o.x + w - 4 && p.y + p.h > o.y + 4 && p.y < o.y + h) {
            this._respawnPlayer();
            return;
          }
        } else if ((o.type === "coin" || o.type === "gem") && !o.got) {
          if (Math.hypot((p.x + p.w / 2) - o.x, (p.y + p.h / 2) - o.y) < 30) {
            o.got = true;
            ps.collected += 1;
            if (o.type === "gem") { ps.runGems += 1; Store.state.gems += 1; this._spawnFloater(o.x, o.y, "+1 GEM", "#4fe3e0"); }
            else { ps.runCoins += 5; Store.state.coins += 5; this._spawnFloater(o.x, o.y, "+5", "#ffd34d"); }
            Store.save();
            if (ps.meta.mode === "collector" && ps.collected >= ps.totalCoins && !ps.won) this._winPlatformer();
          }
        } else if (o.type === "goal" && !ps.won) {
          if (Math.hypot((p.x + p.w / 2) - o.x, (p.y + p.h / 2) - o.y) < 38) {
            this._winPlatformer();
          }
        }
      }

      if (p.y > H + 80) this._respawnPlayer();
      document.getElementById("phStat1").textContent = ps.timer.toFixed(1) + "s";
      document.getElementById("phStat2").textContent = `${ps.collected}/${ps.totalCoins}`;
    },
    _respawnPlayer() {
      const ps = this.platState;
      ps.player.x = ps.spawnX; ps.player.y = ps.spawnY; ps.player.vx = 0; ps.player.vy = 0;
      this._spawnFloater(ps.spawnX, ps.spawnY - 12, "RESPAWN!", "#fb7185");
    },
    _winPlatformer() {
      const ps = this.platState;
      ps.won = true;
      const rc = ps.meta.rewardCoins || 50;
      const rg = ps.meta.rewardGems || 1;
      Store.state.coins += rc;
      Store.state.gems += rg;
      Store.state.wins = (Store.state.wins || 0) + 1;
      Store.state.coinsEarned = (Store.state.coinsEarned || 0) + rc;
      if (this.mode === "obby") {
        const prev = Store.state.obbyBest.time;
        Store.state.obbyBest.clears = (Store.state.obbyBest.clears || 0) + 1;
        if (prev == null || ps.timer < prev) Store.state.obbyBest.time = Number(ps.timer.toFixed(2));
      }
      Store.save();
      window.App.burstConfetti(42);
      window.App.toast(`Cleared ${ps.meta.title}! +${rc} coins +${rg} gems`, "gold", "trophy");
    },

    _update(dt) {
      if (this.mode === "simulator") this._updateSim(dt);
      else if (this.mode === "tycoon") this._updateTycoon(dt);
      else if (this.mode === "obby" || this.mode === "custom") this._updatePlatformer(dt);
      for (let i = this.floaters.length - 1; i >= 0; i--) {
        const f = this.floaters[i];
        f.y -= dt * 36;
        f.life -= dt;
        if (f.life <= 0) this.floaters.splice(i, 1);
      }
    },

    _render() {
      const ctx = this.ctx;
      if (!ctx) return;
      const look = window.Avatar ? Avatar.lookFor(Store.state ? Store.state.equipped : {}) : D.DEFAULT_LOOK;

      if (this.mode === "simulator") {
        drawSky(ctx, "sky", this.elapsed);
        // lab floor grid
        ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = "rgba(79, 227, 224, 0.14)";
        ctx.lineWidth = 1;
        for (let x = 0; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        for (let y = 0; y < H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        const s = this.simState;
        const magnet = 56 + ((Store.state.simUpgrades && Store.state.simUpgrades.magnet) || 0) * 20;
        // magnet ring
        ctx.strokeStyle = "rgba(79, 227, 224, 0.35)";
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(s.px, s.py - 12, magnet * 0.65, 0, Math.PI * 2); ctx.stroke();
        // items
        s.items.forEach(it => drawCoin(ctx, it.x, it.y, it.r, this.elapsed, it.isGem));
        drawPlayer(ctx, s.px - 13, s.py - 42, 26, 48, s.facing, look, Math.sin(this.elapsed * 8) * 1.5);
      } else if (this.mode === "tycoon") {
        drawSky(ctx, "sunset", this.elapsed);
        // floor
        ctx.fillStyle = "#161b33";
        ctx.fillRect(0, 310, W, H - 310);
        // conveyor belt
        ctx.fillStyle = "#262f52";
        ctx.fillRect(100, 265, 700, 42);
        ctx.strokeStyle = "#4f8cff";
        ctx.lineWidth = 3;
        const offset = (this.elapsed * 120) % 40;
        for (let x = 100 + offset; x < 790; x += 40) {
          ctx.beginPath(); ctx.moveTo(x, 268); ctx.lineTo(x + 12, 286); ctx.lineTo(x, 304); ctx.stroke();
        }
        // dropper machines
        (D.TYCOON_DROPPERS || []).forEach((dr, i) => {
          const cnt = Store.state.tycoon.droppers[dr.id] || 0;
          const x = 140 + i * 140;
          ctx.fillStyle = cnt > 0 ? dr.accent : "#334155";
          ctx.fillRect(x, 185, 82, 52);
          ctx.fillStyle = "#0f172a";
          ctx.fillRect(x + 26, 237, 30, 14);
          ctx.fillStyle = "#fff";
          ctx.font = "bold 12px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(dr.name.split(" ")[0], x + 41, 208);
          ctx.fillText(`x${cnt}`, x + 41, 226);
        });
        // collector vault
        ctx.fillStyle = "#10b981";
        ctx.fillRect(790, 215, 115, 98);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 15px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("VAULT", 848, 260);
        ctx.font = "12px Segoe UI, sans-serif";
        ctx.fillText("AUTO BANK", 848, 280);
        // drops
        this.tycoonState.drops.forEach(d => drawCoin(ctx, d.x, d.y, d.isGem ? 11 : 9, this.elapsed, d.isGem));
      } else if (this.mode === "obby" || this.mode === "custom") {
        const ps = this.platState;
        const th = drawSky(ctx, ps.meta.theme || "sky", this.elapsed);
        ps.objects.forEach(o => {
          if (o.type === "plat" || o.type === "moving") {
            const w = o.w || 100, h = o.h || 20;
            ctx.fillStyle = th.platSide; ctx.fillRect(o.x, o.y + 4, w, h);
            ctx.fillStyle = o.type === "moving" ? "#a78bfa" : th.plat; ctx.fillRect(o.x, o.y, w, h - 4);
            ctx.fillStyle = th.edge; ctx.fillRect(o.x, o.y, w, 4);
          } else if (o.type === "bounce") {
            const w = o.w || 80, h = o.h || 18;
            ctx.fillStyle = "#059669"; ctx.fillRect(o.x, o.y + 4, w, h - 4);
            ctx.fillStyle = "#34d399"; ctx.fillRect(o.x, o.y, w, 8);
          } else if (o.type === "lava") {
            const w = o.w || 100, h = o.h || 24;
            ctx.fillStyle = "#dc2626"; ctx.fillRect(o.x, o.y, w, h);
            ctx.fillStyle = "#fb923c"; ctx.fillRect(o.x, o.y, w, 6);
          } else if ((o.type === "coin" || o.type === "gem") && !o.got) {
            drawCoin(ctx, o.x, o.y, o.type === "gem" ? 11 : 9, this.elapsed, o.type === "gem");
          } else if (o.type === "goal") {
            ctx.fillStyle = "#ffd34d";
            ctx.shadowColor = "#ffd34d"; ctx.shadowBlur = 16;
            ctx.fillRect(o.x - 12, o.y - 14, 24, 20);
            ctx.fillRect(o.x - 4, o.y + 6, 8, 12);
            ctx.fillRect(o.x - 12, o.y + 16, 24, 6);
            ctx.shadowBlur = 0;
          }
        });
        const p = ps.player;
        drawPlayer(ctx, p.x, p.y, p.w, p.h, p.facing, look, p.onGround && Math.abs(p.vx) > 5 ? Math.sin(this.elapsed * 14) * 2 : 0);
        if (ps.won) {
          ctx.fillStyle = "rgba(8,11,28,0.68)";
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = "#ffd34d";
          ctx.font = "800 38px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("YOU WIN!", W / 2, H / 2 - 14);
          ctx.fillStyle = "#f2f4ff";
          ctx.font = "600 18px Segoe UI, sans-serif";
          ctx.fillText(`Time: ${ps.timer.toFixed(1)}s · Press R to play again`, W / 2, H / 2 + 24);
        }
      }

      // floaters
      ctx.textAlign = "center";
      ctx.font = "800 15px Segoe UI, sans-serif";
      this.floaters.forEach(f => {
        ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 1.4));
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
      });
      ctx.globalAlpha = 1;
    }
  };

  window.GamesHub = GamesHub;
})();
