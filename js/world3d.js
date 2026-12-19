/* Blockwave 3D Roblox-style World Engine (Three.js + Block3D). */
(function () {
  "use strict";

  const B = window.Block3D;
  const D = window.BWData;

  const SKY_COLORS = {
    sunset: { bg: 0x0c1328, fog: 0x162040, hemiTop: 0x8ea4d2, hemiBot: 0x132030 },
    neon: { bg: 0x0b0726, fog: 0x201050, hemiTop: 0x9b7aff, hemiBot: 0x09051a },
    sky: { bg: 0x3b82c4, fog: 0x7cb8e8, hemiTop: 0xe6f4ff, hemiBot: 0x255a8f },
    harbor: { bg: 0x1e3a6e, fog: 0x4f7bb3, hemiTop: 0xdff4ff, hemiBot: 0x152749 },
    foundry: { bg: 0x2b0e10, fog: 0x591b18, hemiTop: 0xffa66b, hemiBot: 0x1a0808 }
  };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  const World3D = {
    renderer: null,
    scene: null,
    camera: null,
    canvas: null,
    player: null,
    mode: null,
    meta: null,
    raf: null,
    lastTs: 0,
    elapsed: 0,
    active: false,

    // camera orbit
    camYaw: 0,
    camPitch: 0.42,
    camDist: 10.5,
    dragging: false,
    lastMX: 0,
    lastMY: 0,

    // physics
    px: 0, py: 2, pz: 0, vx: 0, vy: 0, vz: 0,
    spawnPos: { x: 0, y: 2, z: 0 },
    onGround: false, jumps: 2,
    facingYaw: 0,

    // world objects
    plats: [],
    pickups: [],
    drops: [],
    goalObj: null,
    lavaObj: null,
    magnetRing: null,
    remotePlayers: {},  // id -> { mesh, x, y, z, yaw, moving, grounded, eqKey }
    clouds: [],
    campfireFlames: [],
    campfireLight: null,
    chatBubbles: [],    // { sprite, targetMesh, age, maxAge }
    debris: [],         // Lego break-apart chunks
    fireflies: [],
    benches: [],
    isSitting: false,
    sitPose: 0,
    isFishing: false,
    fishTimer: 0,
    fishProgress: 0,
    bobber: null,
    rodMesh: null,
    fishLine: null,
    caughtFish: null,
    crackleTimer: 0,
    respawnTimer: 0,
    stepTimer: 0,
    keys: {},
    won: false,
    timer: 0,
    collected: 0,
    runCoins: 0,
    simSpawnTimer: 0,
    tycoonTimers: {},
    gemTimer: 0,
    _bound: false,

    available() {
      return !!(window.THREE && window.Block3D && window.Block3D.available());
    },

    init(canvas) {
      if (!this.available() || !canvas) return false;
      this.canvas = canvas;
      if (!this.renderer) {
        this.renderer = B.makeRenderer(canvas, { alpha: false });
        if (!this.renderer) return false;
      }
      this._bindInput();
      if (!this._chatBubbleBound) {
        this._chatBubbleBound = true;
        window.addEventListener("bw:gamechat", (e) => {
          if (!this.active) return;
          const d = e.detail || {};
          this.showChatBubble(d.username, d.text, !!d.isSelf);
          if (window.BWAudio && !d.isSelf) window.BWAudio.playChat();
        });
        window.addEventListener("bw:fishcaught", (e) => {
          if (!this.active || !this.scene) return;
          const d = e.detail || {};
          const rp = this.remotePlayers && this.remotePlayers[d.id];
          if (!rp) return;
          this._spawnJumpingFish(d.color || 0x38bdf8, d.x || rp.x, d.y || -1.8, (d.z || rp.z) + 5, rp.mesh);
          window.App.toast(`${d.username || "A player"} caught a ${d.name || "fish"}!`, "info");
        });
      }
      return true;
    },

    showChatBubble(username, text, isSelf) {
      if (!this.scene) return;
      const T = B.T;
      let targetMesh = isSelf ? this.player : null;
      if (!targetMesh && this.remotePlayers) {
        const peer = Object.values(window.Multiplayer ? window.Multiplayer.peers : {}).find(p => p && p.username === username);
        if (peer && this.remotePlayers[peer.id]) targetMesh = this.remotePlayers[peer.id].mesh;
      }
      if (!targetMesh) return;
      const c = document.createElement("canvas");
      c.width = 512; c.height = 112;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
      ctx.beginPath(); ctx.roundRect(16, 12, 480, 76, 22); ctx.fill();
      ctx.strokeStyle = "rgba(15, 23, 42, 0.18)"; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = "#0f172a";
      ctx.font = "700 28px Segoe UI, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const clipped = String(text || "").slice(0, 32);
      ctx.fillText(clipped, 256, 50);
      const tex = new T.CanvasTexture(c);
      const mat = new T.SpriteMaterial({ map: tex, transparent: true, opacity: 1, depthTest: false, depthWrite: false, fog: false });
      const sp = new T.Sprite(mat);
      sp.renderOrder = 1000;
      sp.scale.set(3.8, 0.85, 1);
      this.scene.add(sp);
      this.chatBubbles.push({ sprite: sp, targetMesh, age: 0, maxAge: 5.0 });
    },

    _bindInput() {
      if (this._bound) return;
      this._bound = true;

      window.addEventListener("keydown", (e) => {
        if (!this.active) return;
        if (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
        const k = e.key.toLowerCase();
        if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
        if (!this.keys[k] && (k === " " || k === "j")) {
          if (this.isSitting) { this.isSitting = false; }
          this._jump();
        }
        if (!this.keys[k] && k === "e") this._interact();
        if (!this.keys[k] && k === "q" && this.isSitting) {
          this.sitPose = (this.sitPose + 1) % 3;
          const names = ["Chill Sit", "Warm Hands", "Stargaze"];
          window.App.toast(`Pose: ${names[this.sitPose]}`, "info");
        }
        this.keys[k] = true;
        if (k === "r") this.restart();
      });
      window.addEventListener("keyup", (e) => {
        this.keys[e.key.toLowerCase()] = false;
      });
      window.addEventListener("mouseup", () => {
        this.dragging = false;
        if (document.pointerLockElement === this.canvas) {
          try { document.exitPointerLock(); } catch (e) {}
        }
      });
      window.addEventListener("mousemove", (e) => {
        if (!this.active) return;
        const locked = document.pointerLockElement === this.canvas;
        if (!locked && !this.dragging) return;
        const dx = locked ? (e.movementX || 0) : (e.clientX - this.lastMX);
        const dy = locked ? (e.movementY || 0) : (e.clientY - this.lastMY);
        this.lastMX = e.clientX;
        this.lastMY = e.clientY;
        const sens = 0.006 * (this.camSens || 1);
        this.camYaw -= dx * sens;
        this.camPitch = clamp(this.camPitch + dy * sens, -1.45, 1.48);
      });
      const attachCanvasEvents = () => {
        if (!this.canvas || this.canvas._w3dAttached) return;
        this.canvas._w3dAttached = true;
        this.canvas.addEventListener("mousedown", (e) => {
          this.dragging = true;
          this.lastMX = e.clientX;
          this.lastMY = e.clientY;
          // Lock cursor in place on right-click drag (true Roblox camera!)
          if (e.button === 2 && this.canvas.requestPointerLock) {
            try { this.canvas.requestPointerLock(); } catch (err) {}
          }
        });
        this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
        this.canvas.addEventListener("wheel", (e) => {
          if (!this.active) return;
          e.preventDefault();
          this.camDist = clamp(this.camDist + e.deltaY * 0.01, 4.2, 24);
        }, { passive: false });
      };
      this._attachCanvasEvents = attachCanvasEvents;
    },

    _jump() {
      const dev = (Store.state && Store.state.devFlags) || {};
      const jp = (this.meta && Number(this.meta.jumpPower)) || 1;
      if (this.respawnTimer > 0) return;
      if (this.onGround || this.jumps > 0 || dev.infiniteJump) {
        const isFirst = this.onGround;
        this.vy = 11.4 * jp;
        if (!this.onGround && !dev.infiniteJump) this.jumps--;
        this.onGround = false;
        if (window.BWAudio) {
          if (isFirst) window.BWAudio.playJump();
          else window.BWAudio.playDoubleJump();
        }
      }
    },

    open(mode, meta, canvas) {
      if (!this.init(canvas)) return false;
      if (this._attachCanvasEvents) this._attachCanvasEvents();
      this.mode = mode;
      this.meta = meta || {};
      this.active = true;
      this.keys = {};
      this.won = false;
      this.timer = 0;
      this.collected = 0;
      this.runCoins = 0;
      this.elapsed = 0;
      this.simSpawnTimer = 0;
      this.tycoonTimers = {};
      this.gemTimer = 0;
      this.plats = [];
      this.pickups = [];
      this.drops = [];
      this.goalObj = null;
      this.lavaObj = null;
      this.magnetRing = null;
      this.remotePlayers = {};

      this._buildScene();
      if (window.Multiplayer) {
        const roomKey = mode === "custom" && meta && meta.id ? `custom_${meta.id}` : mode;
        window.Multiplayer.joinRoom(roomKey, (meta && meta.title) || mode);
      }
      this.lastTs = performance.now();
      this._loop();
      return true;
    },

    stop() {
      this.active = false;
      if (this.raf) { cancelAnimationFrame(this.raf); this.raf = null; }
      if (document.pointerLockElement === this.canvas) {
        try { document.exitPointerLock(); } catch (e) {}
      }
      if (window.Multiplayer) window.Multiplayer.leaveRoom();
      this.remotePlayers = {};
      this.keys = {};
      this.dragging = false;
    },

    _makeNameSprite(name) {
      const T = B.T;
      const c = document.createElement("canvas");
      c.width = 256; c.height = 64;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "rgba(10, 14, 34, 0.72)";
      ctx.beginPath();
      ctx.roundRect(12, 10, 232, 44, 14);
      ctx.fill();
      ctx.strokeStyle = "rgba(79, 227, 224, 0.7)";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 24px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(name || "Player").slice(0, 16), 128, 33);
      const tex = new T.CanvasTexture(c);
      const mat = new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false });
      const sp = new T.Sprite(mat);
      sp.renderOrder = 999;
      sp.scale.set(2.4, 0.6, 1);
      sp.position.set(0, 2.55, 0);
      return sp;
    },

    _spawnJumpingFish(color, sx, sy, sz, targetMesh) {
      const T = B.T;
      const fg = new T.Group();
      fg.add(B.box(0.55, 0.34, 0.2, B.neon(color, 0.65), 0, 0, 0));
      const tail = new T.Mesh(new T.ConeGeometry(0.24, 0.36, 4), B.neon(color, 0.55));
      tail.rotation.z = Math.PI / 2; tail.position.set(-0.38, 0, 0); fg.add(tail);
      fg.position.set(sx, sy, sz);
      this.scene.add(fg);
      if (!this._jumpingFish) this._jumpingFish = [];
      this._jumpingFish.push({ mesh: fg, age: 0, sx, sy, sz, targetMesh });
    },

    _makeRemoteRod() {
      const T = B.T;
      const g = new T.Group();
      const pole = B.cyl(0.025, 0.045, 3.2, 8, B.std(0x8a5a3c, { roughness: 0.8 }), 0.35, 1.6, 1.1);
      pole.rotation.x = 0.72;
      g.add(pole);
      const bob = new T.Mesh(new T.SphereGeometry(0.22, 8, 8), B.neon(0xef4444, 1.0));
      bob.position.set(0.35, -2.0, 5.8);
      g.add(bob);
      const lGeo = new T.BufferGeometry().setFromPoints([
        new T.Vector3(0.35, 2.5, 2.1),
        new T.Vector3(0.35, -2.0, 5.8)
      ]);
      const line = new T.Line(lGeo, new T.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.75 }));
      g.add(line);
      return g;
    },

    _syncRemotePlayers(dt) {
      if (!window.Multiplayer || !this.scene) return;
      const peers = window.Multiplayer.peers || {};
      const activeIds = new Set(Object.keys(peers));

      // remove players who left
      Object.keys(this.remotePlayers).forEach(id => {
        if (!activeIds.has(id)) {
          const rp = this.remotePlayers[id];
          if (rp && rp.mesh) B.disposeObject(rp.mesh);
          delete this.remotePlayers[id];
        }
      });

      // add or smoothly update remote players
      Object.values(peers).forEach(p => {
        if (!p || !p.id) return;
        let rp = this.remotePlayers[p.id];
        const eqKey = JSON.stringify(p.equipped || {});
        if (!rp || rp.eqKey !== eqKey) {
          if (rp && rp.mesh) B.disposeObject(rp.mesh);
          const look = window.Avatar ? Avatar.lookFor(p.equipped || {}) : D.DEFAULT_LOOK;
          const mesh = B.buildCharacter(look, { noShadow: true });
          mesh.add(this._makeNameSprite(p.username));
          mesh.position.set(p.x || 0, p.y || 1, p.z || 0);
          this.scene.add(mesh);
          rp = { mesh, eqKey, x: p.x || 0, y: p.y || 1, z: p.z || 0, yaw: p.yaw || 0 };
          this.remotePlayers[p.id] = rp;
        }
        const k = Math.min(1, dt * 11);
        rp.x += ((p.x || 0) - rp.x) * k;
        rp.z += ((p.z || 0) - rp.z) * k;
        // snap quickly to Y when grounded to avoid mid-air levitation look
        const targetY = (p.y != null ? Number(p.y) : 0);
        const yRate = p.grounded ? Math.min(1, dt * 20) : Math.min(1, dt * 12);
        rp.y += (targetY - rp.y) * yRate;
        rp.yaw += ((p.yaw || 0) - rp.yaw) * k;
        rp.mesh.position.set(rp.x, rp.y, rp.z);
        rp.mesh.rotation.y = rp.yaw;
        const nameSp = rp.mesh.children.find(c => c.isSprite);
        if (nameSp) nameSp.visible = this.showNametags !== false;
        // Show/hide live 3D fishing rod + line + bobber on remote players!
        if (p.fishing) {
          if (!rp.rod) {
            rp.rod = this._makeRemoteRod();
            rp.mesh.add(rp.rod);
          }
          rp.rod.visible = true;
        } else if (rp.rod) {
          rp.rod.visible = false;
        }
        B.animateCharacter(rp.mesh, { time: this.elapsed, dt, moving: !!p.moving, grounded: p.grounded !== false, speed: p.moving ? 8 : 0, sitting: !!p.sitting, sitPose: p.sitPose || 0, fishing: !!p.fishing });
      });
    },

    restart() {
      if (!this.mode || !this.canvas) return;
      this.open(this.mode, this.meta, this.canvas);
    },

    _buildScene() {
      const T = B.T;
      if (this.scene) B.disposeObject(this.scene);
      const scene = new T.Scene();
      const skyKey = this.meta.theme || (this.mode === "simulator" ? "neon" : this.mode === "tycoon" ? "sunset" : "sky");
      const sky = SKY_COLORS[skyKey] || SKY_COLORS.sky;
      scene.background = new T.Color(sky.bg);
      scene.fog = new T.Fog(sky.fog, 28, 95);
      this.scene = scene;

      const cam = new T.PerspectiveCamera(58, 16 / 9, 0.2, 160);
      this.camera = cam;

      // calm moody lighting in Island Hangout so the ground isn't overly bright
      const isChill = this.mode === "hangout";
      const hemi = new T.HemisphereLight(sky.hemiTop, sky.hemiBot, isChill ? 0.45 : 0.9);
      scene.add(hemi);
      const sun = new T.DirectionalLight(isChill ? 0xffe4c4 : 0xffffff, isChill ? 0.5 : 1.0);
      sun.position.set(16, 28, 18);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.bias = -0.0004;
      sun.shadow.camera.near = 2;
      sun.shadow.camera.far = 110;
      const sc = 46;
      sun.shadow.camera.left = -sc; sun.shadow.camera.right = sc;
      sun.shadow.camera.top = sc; sun.shadow.camera.bottom = -sc;
      scene.add(sun);

      // cool rim light for richer atmospheric depth
      const rim = new T.DirectionalLight(0x93c5fd, 0.38);
      rim.position.set(-22, 14, -20);
      scene.add(rim);

      // fluffy drifting 3D clouds
      this.clouds = [];
      const cloudMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0.0, transparent: true, opacity: 0.88 });
      for (let i = 0; i < 12; i++) {
        const cg = new T.Group();
        cg.add(B.box(6 + (i % 3) * 2.5, 1.4, 4 + (i % 2) * 1.5, cloudMat, 0, 0, 0));
        cg.add(B.box(3.5, 1.2, 3, cloudMat, 1.8, 0.9, 0.4));
        cg.add(B.box(3, 1.0, 2.5, cloudMat, -1.9, 0.7, -0.3));
        cg.position.set((Math.random() - 0.5) * 95, 22 + Math.random() * 12, (Math.random() - 0.5) * 95);
        scene.add(cg);
        this.clouds.push({ g: cg, spd: 0.4 + Math.random() * 0.5 });
      }
      this.campfireFlames = [];
      this.campfireLight = null;
      this.chatBubbles = [];
      this.debris = [];
      this.fireflies = [];
      this.benches = [];
      this.isSitting = false;
      this.sitPose = 0;
      this.isFishing = false;
      this.bobber = null;
      this.rodMesh = null;
      this.fishLine = null;
      this.caughtFish = null;
      this.fishTimer = 0;
      this.fishProgress = 0;
      this.crackleTimer = 0;
      this.respawnTimer = 0;
      this.stepTimer = 0;

      // player 3D character using equipped look!
      const look = window.Avatar ? Avatar.lookFor(Store.state ? Store.state.equipped : {}) : D.DEFAULT_LOOK;
      this.player = B.buildCharacter(look);
      scene.add(this.player);

      if (this.mode === "simulator") this._buildSimulator();
      else if (this.mode === "tycoon") this._buildTycoon();
      else if (this.mode === "obby") this._buildObby();
      else if (this.mode === "arena") this._buildArena();
      else if (this.mode === "hangout") this._buildHangout();
      else if (this.mode === "parkour") this._buildParkour();
      else if (this.mode === "custom") this._buildCustom(this.meta.objects || []);

      this.player.position.set(this.px, this.py, this.pz);
    },

    _addPlat(x, y, z, w, h, d, color, extra) {
      const mat = B.std(color, { roughness: 0.65 });
      const mesh = B.box(w, h, d, mat, x, y, z);
      B.shadows(mesh, true, true);
      this.scene.add(mesh);
      const rec = Object.assign({ mesh, x, y, z, w, h, d, baseX: x, baseZ: z }, extra || {});
      this.plats.push(rec);
      return rec;
    },

    _addPickup(x, y, z, isGem) {
      const T = B.T;
      const mesh = isGem
        ? new T.Mesh(new T.OctahedronGeometry(0.42, 0), B.neon(0x4fe3e0, 0.9))
        : new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 0.14, 16), B.neon(0xffd34d, 0.65));
      if (!isGem) mesh.rotation.x = Math.PI / 2;
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      const rec = { mesh, x, y, z, baseY: y, isGem, got: false };
      this.pickups.push(rec);
      return rec;
    },

    _addGoal(x, y, z) {
      const T = B.T;
      const g = new T.Group();
      const gold = new T.MeshStandardMaterial({ color: 0xffd34d, emissive: 0xffb703, emissiveIntensity: 0.55, metalness: 0.75, roughness: 0.25 });
      g.add(B.cyl(0.55, 0.35, 0.65, 16, gold, 0, 0.7, 0));
      g.add(B.cyl(0.18, 0.18, 0.45, 12, gold, 0, 0.28, 0));
      g.add(B.box(0.8, 0.2, 0.8, gold, 0, 0.05, 0));
      g.position.set(x, y, z);
      this.scene.add(g);
      this.goalObj = { mesh: g, x, y, z };
    },

    _buildSimulator() {
      const T = B.T;
      this._addPlat(0, -0.5, 0, 34, 1, 34, 0x16213e);
      const grid = new T.GridHelper(34, 17, 0x4fe3e0, 0x263859);
      grid.position.y = 0.02;
      this.scene.add(grid);

      // neon rim
      const rimM = B.neon(0x4fe3e0, 0.7);
      this.scene.add(B.box(34.4, 0.25, 0.35, rimM, 0, 0.15, -17));
      this.scene.add(B.box(34.4, 0.25, 0.35, rimM, 0, 0.15, 17));
      this.scene.add(B.box(0.35, 0.25, 34.4, rimM, -17, 0.15, 0));
      this.scene.add(B.box(0.35, 0.25, 34.4, rimM, 17, 0.15, 0));

      // magnet ring around player
      const ringGeo = new T.RingGeometry(1.8, 2.05, 36);
      const ringMat = new T.MeshBasicMaterial({ color: 0x4fe3e0, side: T.DoubleSide, transparent: true, opacity: 0.45 });
      const ring = new T.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.06;
      this.scene.add(ring);
      this.magnetRing = ring;

      for (let i = 0; i < 20; i++) {
        this._addPickup((Math.random() - 0.5) * 28, 0.7, (Math.random() - 0.5) * 28, Math.random() < 0.12);
      }

      this.px = 0; this.py = 0.5; this.pz = 0;
      this.spawnPos = { x: 0, y: 1, z: 0 };
      this.camYaw = 0; this.camPitch = 0.48; this.camDist = 11.5;
    },

    _buildObby() {
      const T = B.T;
      // glowing lava / void floor far below
      const lava = B.box(90, 0.5, 90, B.neon(0xff4d2e, 0.8), 0, -5, -18);
      this.scene.add(lava);
      this.lavaObj = { y: -4.75 };

      const colors = [0x3b82f6, 0x34d399, 0xfb923c, 0xa78bfa, 0xf472b6, 0x38bdf8, 0xfacc15];
      this._addPlat(0, 0, 0, 7, 1, 7, 0x4f8cff);
      let x = 0, y = 0.8, z = -6.5;
      for (let i = 0; i < 12; i++) {
        const isMoving = i === 3 || i === 7 || i === 10;
        const isBounce = i === 5 || i === 9;
        const c = isBounce ? 0x34d399 : (isMoving ? 0xa78bfa : colors[i % colors.length]);
        this._addPlat(x, y, z, isBounce ? 4.2 : 4.5, 0.8, 4.2, c, {
          moving: isMoving, amp: isMoving ? 3.8 : 0, spd: 1.6 + (i % 3) * 0.25,
          bounce: isBounce, cp: i === 4 || i === 8
        });
        if (i % 2 === 0) this._addPickup(x, y + 1.15, z, i === 6);
        x += (i % 2 === 0 ? 1 : -1) * 3.0;
        y += isBounce ? 2.4 : 1.05;
        z -= 5.8;
      }
      this._addPlat(x, y, z, 8, 1.2, 8, 0xffd34d);
      this._addGoal(x, y + 0.6, z);

      this.px = 0; this.py = 1.2; this.pz = 0;
      this.spawnPos = { x: 0, y: 1.2, z: 0 };
      this.camYaw = 0; this.camPitch = 0.38; this.camDist = 11.5;
    },

    _buildTycoon() {
      this._addPlat(0, -0.5, 0, 32, 1, 24, 0x1e293b);
      // conveyor belt
      this._addPlat(0, 0.2, -3, 20, 0.4, 2.8, 0x334155);
      // collector vault
      this._addPlat(11, 1.1, -3, 3.2, 2.2, 4.0, 0x10b981);

      // dropper machines
      (D.TYCOON_DROPPERS || []).forEach((dr, i) => {
        const cnt = (Store.state.tycoon && Store.state.tycoon.droppers[dr.id]) || 0;
        const x = -8 + i * 4.2;
        const col = cnt > 0 ? new B.T.Color(dr.accent).getHex() : 0x475569;
        this._addPlat(x, 2.2, -3, 2.4, 1.6, 2.4, col);
      });

      if (this.mode === "tycoon") {
        this.px = 0; this.py = 1.2; this.pz = 5;
        this.spawnPos = { x: 0, y: 1.2, z: 5 };
      }
      this.camYaw = 0.25; this.camPitch = 0.5; this.camDist = 14;
    },

    _buildArena() {
      const T = B.T;
      this._addPlat(0, -0.5, 0, 42, 1, 42, 0x111633);
      const grid = new T.GridHelper(42, 21, 0xe879f9, 0x262052);
      grid.position.y = 0.02;
      this.scene.add(grid);
      const rimM = B.neon(0xe879f9, 0.85);
      this.scene.add(B.box(42.4, 1.4, 0.5, rimM, 0, 0.7, -21));
      this.scene.add(B.box(42.4, 1.4, 0.5, rimM, 0, 0.7, 21));
      this.scene.add(B.box(0.5, 1.4, 42.4, rimM, -21, 0.7, 0));
      this.scene.add(B.box(0.5, 1.4, 42.4, rimM, 21, 0.7, 0));
      // cover pillars & elevated sniper deck
      [[-9, -9], [9, -9], [-9, 9], [9, 9]].forEach(([x, z]) => {
        this._addPlat(x, 2.2, z, 3.2, 4.4, 3.2, 0x2e1f5e);
      });
      this._addPlat(0, 3.2, 0, 7, 0.8, 7, 0x4f8cff);
      // 4 corner bounce pads!
      [[-14, 0], [14, 0], [0, -14], [0, 14]].forEach(([x, z]) => {
        this._addPlat(x, 0.25, z, 3.6, 0.5, 3.6, 0x34d399, { bounce: true });
      });
      for (let i = 0; i < 14; i++) {
        this._addPickup((Math.random() - 0.5) * 32, 1.2 + (i % 3) * 1.4, (Math.random() - 0.5) * 32, i % 4 === 0);
      }
      this.px = 0; this.py = 4.2; this.pz = 0;
      this.spawnPos = { x: 0, y: 4.2, z: 0 };
      this.camYaw = 0; this.camPitch = 0.44; this.camDist = 12;
    },

    _buildHangout() {
      const T = B.T;
      // wide calm deep-ocean surrounding the island
      const ocean = new T.Mesh(
        new T.PlaneGeometry(300, 300),
        new T.MeshStandardMaterial({ color: 0x0b4a6f, roughness: 0.25, metalness: 0.4, transparent: true, opacity: 0.92 })
      );
      ocean.rotation.x = -Math.PI / 2; ocean.position.y = -2.2;
      this.scene.add(ocean);

      // 260 twinkling 3D stars overhead!
      const starGeo = new T.BufferGeometry();
      const starPos = new Float32Array(260 * 3);
      for (let i = 0; i < 260; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * 0.42 * Math.PI;
        const rad = 85 + Math.random() * 30;
        starPos[i * 3] = Math.sin(theta) * Math.cos(phi) * rad;
        starPos[i * 3 + 1] = Math.sin(phi) * rad + 18;
        starPos[i * 3 + 2] = Math.cos(theta) * Math.cos(phi) * rad;
      }
      starGeo.setAttribute("position", new T.BufferAttribute(starPos, 3));
      const starMat = new T.PointsMaterial({ color: 0xfff8dc, size: 0.75, transparent: true, opacity: 0.9, fog: false });
      this.scene.add(new T.Points(starGeo, starMat));

      // EXPANDED 116x116 calm twilight island (darker rich grass so it never looks washed out!)
      this._addPlat(0, -0.8, 0, 116, 1.6, 116, 0x1e5638);
      this._addPlat(0, -1.85, 0, 126, 0.9, 126, 0x9c8256);
      this._addPlat(0, -2.9, 0, 110, 1.6, 110, 0x4f3524);

      // Detailed stone-ring campfire with crossed logs + layered animated flames!
      const stoneM = B.std(0x475569, { roughness: 0.92 });
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const st = new T.Mesh(new T.DodecahedronGeometry(0.42, 0), stoneM);
        st.position.set(Math.cos(a) * 1.9, 0.22, Math.sin(a) * 1.9);
        this.scene.add(st);
      }
      const logM = B.std(0x4a2f1b, { roughness: 0.95 });
      const log1 = B.box(2.4, 0.32, 0.36, logM, 0, 0.22, 0); log1.rotation.y = 0.6; this.scene.add(log1);
      const log2 = B.box(2.4, 0.32, 0.36, logM, 0, 0.22, 0); log2.rotation.y = -0.7; this.scene.add(log2);
      const flame1 = new T.Mesh(new T.ConeGeometry(0.85, 1.85, 7), B.neon(0xff5722, 1.45));
      flame1.position.set(0, 1.05, 0); this.scene.add(flame1);
      const flame2 = new T.Mesh(new T.ConeGeometry(0.5, 1.35, 7), B.neon(0xfde047, 1.65));
      flame2.position.set(0, 0.88, 0); this.scene.add(flame2);
      this.campfireFlames = [flame1, flame2];
      const fireLight = new T.PointLight(0xff8a3d, 2.8, 38);
      fireLight.position.set(0, 3.0, 0); this.scene.add(fireLight);
      this.campfireLight = fireLight;

      // Sittable wooden log benches around campfire
      this.benches = [];
      [[-4.4, 0], [4.4, 0], [0, -4.4], [0, 4.4]].forEach(([x, z]) => {
        const isX = Math.abs(x) > 0;
        this._addPlat(x, 0.38, z, isX ? 1.15 : 4.2, 0.76, isX ? 4.2 : 1.15, 0x6c3e20);
        this.benches.push({ x, y: 0.76, z });
      });

      // Longer wooden fishing pier extending out over the calm ocean + warm lanterns
      this._addPlat(0, 0.08, 36, 7.5, 0.3, 44, 0x7c4d1f);
      const lanM = B.neon(0xfef08a, 1.4);
      [22, 32, 42, 52].forEach(z => {
        [-3.3, 3.3].forEach(x => {
          this.scene.add(B.box(0.32, 2.5, 0.32, logM, x, 1.25, z));
          this.scene.add(B.box(0.5, 0.5, 0.5, lanM, x, 2.65, z));
        });
      });
      const pierLight = new T.PointLight(0xfde047, 1.4, 24);
      pierLight.position.set(0, 3.5, 50); this.scene.add(pierLight);

      // Multi-level Lookout Tower
      this._addPlat(-22, 2.2, -18, 7, 0.7, 7, 0x8a5a3c);
      this._addPlat(-22, 5.4, -18, 7, 0.7, 7, 0xa16d47);
      this._addPlat(-22, 8.6, -18, 7.5, 0.7, 7.5, 0xd97706);
      this._addPlat(-16.5, 0.4, -18, 3.6, 0.6, 3.6, 0x10b981, { bounce: true });

      // Layered oak & pine trees around the wide island
      const trunkM = B.std(0x4f321b, { roughness: 0.94 });
      const leaf1 = B.std(0x14532d, { roughness: 0.86 });
      const leaf2 = B.std(0x166534, { roughness: 0.85 });
      [[18, -18], [28, -10], [24, 18], [-28, 14], [-34, 4], [14, -30], [-10, -34], [32, 2], [-30, -28], [18, 26], [40, -22], [-38, 26]].forEach(([x, z], idx) => {
        this.scene.add(B.box(1.15, 4.2, 1.15, trunkM, x, 2.1, z));
        if (idx % 2 === 0) {
          this.scene.add(B.box(4.6, 2.2, 4.6, leaf1, x, 4.6, z));
          this.scene.add(B.box(3.2, 1.8, 3.2, leaf2, x, 6.2, z));
        } else {
          const c1 = new T.Mesh(new T.ConeGeometry(2.6, 4.2, 7), leaf1);
          c1.position.set(x, 4.8, z); this.scene.add(c1);
          const top = new T.Mesh(new T.ConeGeometry(1.9, 3.4, 7), leaf2);
          top.position.set(x, 6.8, z); this.scene.add(top);
        }
      });

      // Cozy shore rocks & floating lily pads (shared geometries = zero lag!)
      const lilyGeo = new T.CylinderGeometry(1.1, 1.1, 0.06, 10);
      const lilyMat = B.std(0x15803d, { roughness: 0.8 });
      [[-10, 26], [-13, 30], [11, 28], [14, 34], [-9, 44], [10, 46]].forEach(([x, z]) => {
        const lp = new T.Mesh(lilyGeo, lilyMat);
        lp.position.set(x, -2.14, z);
        this.scene.add(lp);
      });

      // Decorative rocks
      const rockGeo = new T.DodecahedronGeometry(1.1, 0);
      [[-8, 12], [9, 10], [-14, 2], [11, -7], [22, -4], [-18, 24]].forEach(([x, z]) => {
        const rk = new T.Mesh(rockGeo, stoneM);
        rk.position.set(x, 0.55, z); this.scene.add(rk);
      });

      // 36 glowing drifting fireflies around the island!
      this.fireflies = [];
      const ffMat = new T.MeshBasicMaterial({ color: 0xfef08a, fog: false });
      const ffGeo = new T.SphereGeometry(0.11, 6, 6);
      for (let i = 0; i < 36; i++) {
        const m = new T.Mesh(ffGeo, ffMat);
        const bx = (Math.random() - 0.5) * 68;
        const bz = (Math.random() - 0.5) * 68;
        const by = 1.0 + Math.random() * 4.5;
        m.position.set(bx, by, bz);
        this.scene.add(m);
        this.fireflies.push({ m, bx, by, bz, ph: Math.random() * Math.PI * 2, spd: 0.6 + Math.random() * 0.9 });
      }

      // spawn safely above ground so frame-1 gravity lands cleanly
      this.px = 0; this.py = 1.2; this.pz = 10;
      this.spawnPos = { x: 0, y: 1.2, z: 10 };
      this.camYaw = 0; this.camPitch = 0.34; this.camDist = 12;
    },

    _interact() {
      if (this.mode !== "hangout") return;
      if (this.isSitting) {
        this.isSitting = false;
        window.App.toast("Stood up.", "info");
        return;
      }
      if (this.isFishing) {
        if (this.fishTimer <= 0) {
          // Tap E to fill the catch bar!
          this.fishProgress = Math.min(100, (this.fishProgress || 0) + 22);
          if (window.BWAudio) window.BWAudio.playSplash();
          if (this.fishProgress < 100) return;

          // Bar hit 100% — CATCH the fish!
          const fishTypes = [
            { name: "Sunset Trout", color: 0xf97316 },
            { name: "Glow Koi", color: 0x38bdf8 },
            { name: "Golden Bass", color: 0xfacc15 },
            { name: "Coral Snapper", color: 0xfb7185 }
          ];
          const caught = fishTypes[Math.floor(Math.random() * fishTypes.length)];
          const bonus = 15 + Math.floor(Math.random() * 25);
          Store.state.coins += bonus;
          Store.state.coinsEarned = (Store.state.coinsEarned || 0) + bonus;
          if (Math.random() < 0.25) Store.state.gems += 1;
          Store.save();
          if (window.BWAudio) window.BWAudio.playCatch();
          window.App.toast(`Caught a ${caught.name}! (+${bonus} coins)`, "success", "trophy");

          const startX = this.bobber ? this.bobber.position.x : this.px;
          const startY = this.bobber ? this.bobber.position.y : -1.8;
          const startZ = this.bobber ? this.bobber.position.z : this.pz + 5.5;
          this._spawnJumpingFish(caught.color, startX, startY, startZ, this.player);
          if (window.Multiplayer && window.Multiplayer.sendFishCaught) {
            window.Multiplayer.sendFishCaught(caught.name, caught.color, startX, startY, startZ);
          }
        }
        if (this.bobber) { this.scene.remove(this.bobber); this.bobber = null; }
        if (this.rodMesh) { this.scene.remove(this.rodMesh); this.rodMesh = null; }
        if (this.fishLine) { this.scene.remove(this.fishLine); this.fishLine = null; }
        this.fishProgress = 0;
        this.isFishing = false;
        return;
      }
      // Check near a campfire bench to sit
      for (const b of (this.benches || [])) {
        if (Math.hypot(this.px - b.x, this.pz - b.z) < 2.6) {
          this.isSitting = true;
          this.sitPose = Math.floor(Math.random() * 3);
          this.px = b.x; this.py = b.y; this.pz = b.z;
          this.vx = this.vy = this.vz = 0;
          this.facingYaw = Math.atan2(-b.x, -b.z);
          window.App.toast("Sitting! Press Q to switch pose · E/Space to stand.", "info");
          return;
        }
      }
      // Check near the wooden fishing pier over the ocean
      if (this.pz > 38 && Math.abs(this.px) < 4.5) {
        const T = B.T;
        this.isFishing = true;
        this.fishProgress = 0;
        // Truly randomized bite time (1.8s – 9.5s)
        this.fishTimer = 1.8 + Math.random() * 7.7;
        const bob = new T.Mesh(new T.SphereGeometry(0.24, 10, 8), B.neon(0xef4444, 1.0));
        bob.position.set(this.px, -2.05, this.pz + 6.0);
        this.scene.add(bob);
        this.bobber = bob;
        // 3D fishing rod
        const rod = new T.Group();
        const pole = B.cyl(0.025, 0.045, 3.2, 8, B.std(0x8a5a3c, { roughness: 0.8 }), 0, 1.3, 1.1);
        pole.rotation.x = 0.72;
        rod.add(pole);
        this.scene.add(rod);
        this.rodMesh = rod;
        // Visible fishing line
        const lGeo = new T.BufferGeometry().setFromPoints([
          new T.Vector3(this.px, this.py + 2.2, this.pz + 2.1),
          bob.position.clone()
        ]);
        const line = new T.Line(lGeo, new T.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.75 }));
        this.scene.add(line);
        this.fishLine = line;
        if (window.BWAudio) window.BWAudio.playSplash();
        window.App.toast("Fishing line cast! Wait for a bite...", "info");
      }
    },

    _buildParkour() {
      const colors = [0xff4d6d, 0xff9a3d, 0xffd34d, 0x34d399, 0x38bdf8, 0x818cf8, 0xe879f9];
      this._addPlat(0, 0, 0, 7, 1, 7, 0xffffff);
      let ang = 0, y = 1.0;
      const rad = 8.5;
      for (let i = 0; i < 16; i++) {
        ang += 0.52;
        y += 1.25;
        const x = Math.cos(ang) * rad;
        const z = Math.sin(ang) * rad;
        const isBounce = i % 5 === 4;
        const isMoving = i % 4 === 2;
        this._addPlat(x, y, z, 4.2, 0.75, 4.2, isBounce ? 0x34d399 : colors[i % colors.length], {
          bounce: isBounce, moving: isMoving, amp: isMoving ? 2.4 : 0, spd: 1.5, cp: i % 4 === 0
        });
        if (i % 2 === 0) this._addPickup(x, y + 1.15, z, i % 6 === 0);
      }
      this._addPlat(0, y + 1.8, 0, 7.5, 1.2, 7.5, 0xffd34d);
      this._addGoal(0, y + 2.5, 0);
      this.px = 0; this.py = 1.2; this.pz = 0;
      this.spawnPos = { x: 0, y: 1.2, z: 0 };
      this.camYaw = 0; this.camPitch = 0.4; this.camDist = 12;
    },

    _buildCustom(objects) {
      // Convert 2D studio layout (960x540) into a 3D side-scrolling-style playable arena!
      const sx = 0.042, sy = 0.036;
      const toX = (x) => (x - 480) * sx;
      const toY = (y) => (500 - y) * sy;

      let sp = { x: 0, y: 3, z: 0 };
      objects.forEach(o => {
        if (o.type === "plat" || o.type === "moving" || o.type === "bounce") {
          const w = Math.max(1.5, (o.w || 100) * sx);
          const h = Math.max(0.6, (o.h || 20) * sy);
          const x = toX(o.x + (o.w || 100) / 2);
          const y = toY(o.y + (o.h || 20) / 2);
          const col = o.type === "bounce" ? 0x34d399 : (o.type === "moving" ? 0xa78bfa : 0x5b9bff);
          this._addPlat(x, y, 0, w, h, 4.6, col, {
            moving: o.type === "moving", amp: (o.amp || 50) * sx, spd: o.spd || 1.6,
            bounce: o.type === "bounce"
          });
        } else if (o.type === "lava") {
          const w = Math.max(2, (o.w || 100) * sx);
          const x = toX(o.x + (o.w || 100) / 2);
          const y = toY(o.y + (o.h || 20) / 2);
          const lava = B.box(w, 0.7, 5, B.neon(0xff4d2e, 0.85), x, y, 0);
          this.scene.add(lava);
          this.plats.push({ mesh: lava, x, y, z: 0, w, h: 0.7, d: 5, lava: true });
        } else if (o.type === "coin" || o.type === "gem") {
          this._addPickup(toX(o.x), toY(o.y), 0, o.type === "gem");
        } else if (o.type === "spawn") {
          sp = { x: toX(o.x), y: toY(o.y) + 0.8, z: 0 };
        } else if (o.type === "goal") {
          this._addGoal(toX(o.x), toY(o.y), 0);
        }
      });

      this.px = sp.x; this.py = sp.y; this.pz = sp.z;
      this.spawnPos = { x: sp.x, y: sp.y, z: sp.z };
      this.camYaw = 0; this.camPitch = 0.25; this.camDist = 13.5;
    },

    _loop() {
      if (!this.active) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - this.lastTs) / 1000);
      this.lastTs = now;
      this.elapsed += dt;
      this._update(dt);
      this._render();
      this.raf = requestAnimationFrame(() => this._loop());
    },

    _update(dt) {
      // update Lego break-apart debris
      if (this.debris && this.debris.length) {
        for (let i = this.debris.length - 1; i >= 0; i--) {
          const d = this.debris[i];
          d.age += dt;
          d.vy -= 24 * dt;
          d.mesh.position.x += d.vx * dt;
          d.mesh.position.y += d.vy * dt;
          d.mesh.position.z += d.vz * dt;
          d.mesh.rotation.x += d.rx * dt;
          d.mesh.rotation.y += d.ry * dt;
          if (d.mesh.position.y < 0.15) {
            d.mesh.position.y = 0.15;
            d.vy = Math.abs(d.vy) * 0.35;
            d.vx *= 0.78; d.vz *= 0.78;
          }
          if (d.age > 1.35) {
            this.scene.remove(d.mesh);
            d.mesh.geometry.dispose();
            d.mesh.material.dispose();
            this.debris.splice(i, 1);
          }
        }
      }
      if (this.respawnTimer > 0) {
        this.respawnTimer -= dt;
        if (this.respawnTimer <= 0) {
          this.px = this.spawnPos.x; this.py = this.spawnPos.y; this.pz = this.spawnPos.z;
          this.vx = this.vy = this.vz = 0;
          if (this.player) this.player.visible = true;
        }
        return;
      }

      if (!this.won) this.timer += dt;
      const dev = (Store.state && Store.state.devFlags) || {};
      const simUps = (Store.state && Store.state.simUpgrades) || {};

      // camera-relative movement (Roblox style!)
      let f = 0, r = 0;
      if (this.keys["w"] || this.keys["arrowup"]) f += 1;
      if (this.keys["s"] || this.keys["arrowdown"]) f -= 1;
      if (this.keys["d"] || this.keys["arrowright"]) r += 1;
      if (this.keys["a"] || this.keys["arrowleft"]) r -= 1;

      const baseSpd = (this.mode === "simulator" ? 9.5 + (simUps.speed || 0) * 0.7 : 9.0) * (dev.speedBoost || 1);
      const fwdX = -Math.sin(this.camYaw), fwdZ = -Math.cos(this.camYaw);
      const rightX = Math.cos(this.camYaw), rightZ = -Math.sin(this.camYaw);
      let mx = fwdX * f + rightX * r;
      let mz = fwdZ * f + rightZ * r;
      const mlen = Math.hypot(mx, mz);
      const moving = mlen > 0.05;
      if (moving) {
        if (this.isSitting) this.isSitting = false;
        mx /= mlen; mz /= mlen;
        // crisp Roblox-style acceleration (zero icy sliding!)
        this.vx = mx * baseSpd;
        this.vz = mz * baseSpd;
        const tgtYaw = Math.atan2(mx, mz);
        let diff = tgtYaw - this.facingYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.facingYaw += diff * Math.min(1, dt * 16);
      } else {
        // instant crisp stop — no sliding!
        this.vx = 0;
        this.vz = 0;
      }

      // footstep SFX while running on ground
      if (moving && this.onGround) {
        this.stepTimer += dt;
        if (this.stepTimer >= 0.28) {
          this.stepTimer = 0;
          if (window.BWAudio) window.BWAudio.playStep();
        }
      } else {
        this.stepTimer = 0.18;
      }

      // moving platforms
      this.plats.forEach(p => {
        if (p.moving) {
          const prevX = p.x;
          p.x = p.baseX + Math.sin(this.elapsed * (p.spd || 1.6)) * (p.amp || 3.5);
          p.mesh.position.x = p.x;
          p.dx = p.x - prevX;
        }
      });

      const grav = 28 * (Number(this.meta.gravity) || 1);
      this.vy = Math.max(-32, this.vy - grav * dt);

      const prevY = this.py;
      this.px += this.vx * dt;
      this.pz += this.vz * dt;
      this.py += this.vy * dt;
      this.onGround = false;

      // platform collisions
      for (const p of this.plats) {
        const hw = p.w / 2 + 0.32, hd = p.d / 2 + 0.32;
        const top = p.y + p.h / 2;
        if (Math.abs(this.px - p.x) <= hw && Math.abs(this.pz - p.z) <= hd) {
          if (p.lava && !dev.godMode && this.py <= top + 0.15 && this.py >= p.y - p.h) {
            this._respawn();
            return;
          }
          if (this.vy <= 0 && prevY >= top - 1.0 && this.py <= top + 0.08 && this.py >= top - 1.35) {
            this.py = top;
            if (p.bounce) {
              this.vy = 16.5 * (Number(this.meta.jumpPower) || 1);
              this.jumps = 1;
              if (window.BWAudio) window.BWAudio.playBounce();
            } else {
              this.vy = 0;
              this.onGround = true;
              this.jumps = 1;
              if (p.moving && p.dx) this.px += p.dx;
              if (p.cp) this.spawnPos = { x: p.x, y: top + 0.5, z: p.z };
            }
          }
        }
      }

      // animate drifting clouds, campfire flames & auto-fading 3D chat bubbles!
      if (this.clouds && this.clouds.length) {
        this.clouds.forEach(c => {
          c.g.position.x += c.spd * dt;
          if (c.g.position.x > 65) c.g.position.x = -65;
        });
      }
      if (this.campfireFlames && this.campfireFlames.length) {
        this.campfireFlames.forEach((fl, i) => {
          const s = 0.88 + Math.sin(this.elapsed * (11 + i * 5)) * 0.16;
          fl.scale.set(s, 0.9 + Math.cos(this.elapsed * (9 + i * 4)) * 0.18, s);
          fl.rotation.y += dt * (i === 0 ? 1.5 : -2.2);
        });
      }
      if (this.campfireLight) {
        this.campfireLight.intensity = 2.0 + Math.sin(this.elapsed * 14) * 0.35;
      }
      if (this.chatBubbles && this.chatBubbles.length) {
        for (let i = this.chatBubbles.length - 1; i >= 0; i--) {
          const b = this.chatBubbles[i];
          b.age += dt;
          if (b.age >= b.maxAge) {
            this.scene.remove(b.sprite);
            b.sprite.material.dispose();
            this.chatBubbles.splice(i, 1);
          } else {
            b.sprite.position.set(b.targetMesh.position.x, b.targetMesh.position.y + 3.25, b.targetMesh.position.z);
            if (b.age > 3.6) b.sprite.material.opacity = Math.max(0, 1 - (b.age - 3.6) / 1.4);
          }
        }
      }

      // animate glowing fireflies, calm campfire crackle, fishing bobber & prompt pill!
      if (this.fireflies && this.fireflies.length) {
        this.fireflies.forEach(f => {
          f.m.position.x = f.bx + Math.sin(this.elapsed * f.spd + f.ph) * 1.4;
          f.m.position.y = f.by + Math.cos(this.elapsed * f.spd * 1.2 + f.ph) * 0.7;
          f.m.position.z = f.bz + Math.cos(this.elapsed * f.spd * 0.9 + f.ph) * 1.4;
        });
      }
      // (campfire crackle noise removed per feedback)
      // keep 3D fishing rod, line & jumping caught fish animated!
      if (this.rodMesh) {
        this.rodMesh.position.set(this.px + 0.35, this.py + 0.3, this.pz);
        this.rodMesh.rotation.y = this.facingYaw;
      }
      if (this.fishLine && this.bobber) {
        const pos = this.fishLine.geometry.attributes.position;
        const tipX = this.px + Math.sin(this.facingYaw) * 2.0 + 0.25;
        const tipZ = this.pz + Math.cos(this.facingYaw) * 2.0;
        pos.setXYZ(0, tipX, this.py + 2.55, tipZ);
        pos.setXYZ(1, this.bobber.position.x, this.bobber.position.y, this.bobber.position.z);
        pos.needsUpdate = true;
      }
      if (this._jumpingFish && this._jumpingFish.length) {
        for (let i = this._jumpingFish.length - 1; i >= 0; i--) {
          const cf = this._jumpingFish[i];
          cf.age += dt;
          const t = Math.min(1, cf.age / 0.85);
          const arc = Math.sin(t * Math.PI) * 3.2;
          const tx = cf.targetMesh ? cf.targetMesh.position.x : this.px;
          const ty = (cf.targetMesh ? cf.targetMesh.position.y : this.py) + 2.6;
          const tz = cf.targetMesh ? cf.targetMesh.position.z : this.pz;
          cf.mesh.position.set(cf.sx + (tx - cf.sx) * t, cf.sy + (ty - cf.sy) * t + arc, cf.sz + (tz - cf.sz) * t);
          cf.mesh.rotation.y += dt * 7;
          cf.mesh.rotation.z = Math.sin(cf.age * 16) * 0.35;
          if (cf.age > 2.3) {
            this.scene.remove(cf.mesh);
            this._jumpingFish.splice(i, 1);
          }
        }
      }

      if (this.isFishing && this.bobber) {
        const fb = document.getElementById("igFishBar");
        if (this.fishTimer > 0) {
          this.fishTimer -= dt;
          this.bobber.position.y = -2.05 + Math.sin(this.elapsed * 3) * 0.08;
          if (fb) fb.hidden = true;
          if (this.fishTimer <= 0) {
            this.fishProgress = 12;
            if (window.BWAudio) window.BWAudio.playSplash();
            window.App.toast("A fish is biting! Tap E to fill the bar!", "gold", "trophy");
          }
        } else {
          this.bobber.position.y = -2.05 + Math.sin(this.elapsed * 18) * 0.25;
          this.fishProgress = Math.max(0, (this.fishProgress || 0) - dt * 10);
          if (fb) {
            fb.hidden = false;
            const pct = Math.round(this.fishProgress);
            document.getElementById("igFishPct").textContent = pct + "%";
            document.getElementById("igFishFill").style.width = pct + "%";
          }
        }
      } else {
        const fb = document.getElementById("igFishBar");
        if (fb && !fb.hidden) fb.hidden = true;
      }
      const promptEl = document.getElementById("igInteractPrompt");
      if (promptEl) {
        let pText = "";
        if (this.mode === "hangout") {
          if (this.isSitting) pText = "Q: Switch Sit Pose · E / Space: Stand";
          else if (this.isFishing) pText = this.fishTimer <= 0 ? "Press E to reel in fish!" : "Waiting for a bite... (E to cancel)";
          else if (this.pz > 38 && Math.abs(this.px) < 4.5) pText = "Press E to Fish";
          else if ((this.benches || []).some(b => Math.hypot(this.px - b.x, this.pz - b.z) < 2.6)) pText = "Press E to Sit";
        }
        promptEl.hidden = !pText;
        if (pText) promptEl.textContent = pText;
      }

      // bounds for simulator / tycoon
      if (this.mode === "simulator") {
        this.px = clamp(this.px, -16, 16);
        this.pz = clamp(this.pz, -16, 16);
        if (this.py < 0) { this.py = 0; this.vy = 0; this.onGround = true; this.jumps = 1; }
        if (this.magnetRing) {
          this.magnetRing.position.set(this.px, 0.06, this.pz);
          const sc = 1 + (simUps.magnet || 0) * 0.16;
          this.magnetRing.scale.setScalar(sc);
        }
        this._updateSimPickups(dt, simUps);
      } else if (this.mode === "tycoon") {
        this.px = clamp(this.px, -15, 15);
        this.pz = clamp(this.pz, -11, 11);
        if (this.py < 0) { this.py = 0; this.vy = 0; this.onGround = true; this.jumps = 1; }
        this._updateTycoon3D(dt);
      } else if (this.mode === "hangout" || this.mode === "arena") {
        const lim = this.mode === "hangout" ? 56 : 20;
        this.px = clamp(this.px, -lim, lim);
        this.pz = clamp(this.pz, -lim, lim);
        if (this.py < 0) { this.py = 0; this.vy = 0; this.onGround = true; this.jumps = 1; }
        this._updateObbyPickups(dt);
      } else {
        // obby & custom fall check
        if ((this.lavaObj && this.py < this.lavaObj.y && !dev.godMode) || this.py < -16) {
          this._respawn();
          return;
        }
        this._updateObbyPickups(dt);
      }

      // goal check
      if (this.goalObj && !this.won) {
        this.goalObj.mesh.rotation.y += dt * 1.6;
        if (Math.hypot(this.px - this.goalObj.x, this.pz - this.goalObj.z) < 1.8 && Math.abs(this.py - this.goalObj.y) < 2.2) {
          this._win();
        }
      }

      // player-to-player collision (bump into friends instead of phasing through!)
      if (this.remotePlayers) {
        const minDist = 0.96;
        Object.values(this.remotePlayers).forEach(rp => {
          if (!rp) return;
          if (Math.abs(this.py - rp.y) > 1.8) return;
          const dx = this.px - rp.x;
          const dz = this.pz - rp.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.001 && d < minDist) {
            const push = (minDist - d);
            this.px += (dx / d) * push * 0.7;
            this.pz += (dz / d) * push * 0.7;
          }
        });
      }

      // update player transform & animation
      this.player.position.set(this.px, this.py, this.pz);
      this.player.rotation.y = this.facingYaw;
      B.animateCharacter(this.player, { time: this.elapsed, dt, moving, grounded: this.onGround, speed: Math.hypot(this.vx, this.vz), sitting: this.isSitting, sitPose: this.sitPose, fishing: this.isFishing });

      // broadcast position + sync live remote players!
      if (window.Multiplayer) {
        window.Multiplayer.sendPosition({ x: this.px, y: this.py, z: this.pz, yaw: this.facingYaw, score: this.runCoins, moving, grounded: this.onGround, sitting: this.isSitting, sitPose: this.sitPose, fishing: this.isFishing });
      }
      this._syncRemotePlayers(dt);

      // update HUD stats
      const s1 = document.getElementById("phStat1");
      const s2 = document.getElementById("phStat2");
      const s3 = document.getElementById("phStat3");
      if (window.Multiplayer && s3) {
        const cnt = window.Multiplayer.peerCount();
        document.getElementById("phStat3Label").textContent = "SERVER";
        s3.textContent = `${cnt} online`;
      }
      if (this.mode === "obby" || this.mode === "custom") {
        if (s1) s1.textContent = this.timer.toFixed(1) + "s";
        if (s2) s2.textContent = `${this.collected}/${this.pickups.length}`;
      } else if (this.mode === "simulator") {
        if (s1) s1.textContent = this.pickups.filter(p => !p.got).length;
        if (s2) s2.textContent = this.runCoins.toLocaleString();
      } else if (this.mode === "tycoon") {
        if (s2) s2.textContent = this.runCoins.toLocaleString();
      }
    },

    _updateSimPickups(dt, simUps) {
      const magnet = 2.2 + (simUps.magnet || 0) * 0.48;
      const val = 1 + (simUps.value || 0);
      let gotAny = false;
      for (let i = this.pickups.length - 1; i >= 0; i--) {
        const p = this.pickups[i];
        p.mesh.rotation.y += dt * 2.5;
        p.mesh.position.y = p.baseY + Math.sin(this.elapsed * 3.5 + i) * 0.16;
        const d = Math.hypot(p.x - this.px, p.z - this.pz);
        if (d < magnet * 1.4) {
          p.x += (this.px - p.x) * Math.min(1, dt * 8);
          p.z += (this.pz - p.z) * Math.min(1, dt * 8);
          p.mesh.position.x = p.x; p.mesh.position.z = p.z;
        }
        if (d < magnet * 0.68) {
          this.scene.remove(p.mesh);
          this.pickups.splice(i, 1);
          if (p.isGem) { Store.state.gems += 1; if (window.BWAudio) window.BWAudio.playGem(); }
          else { Store.state.coins += val; Store.state.coinsEarned = (Store.state.coinsEarned || 0) + val; this.runCoins += val; if (window.BWAudio) window.BWAudio.playCoin(); }
          gotAny = true;
        }
      }
      if (gotAny) { Store.save(); if (window.GamesHub) window.GamesHub._renderSimSide(); }
      this.simSpawnTimer += dt;
      if (this.simSpawnTimer >= 0.45 && this.pickups.length < 22 + (simUps.luck || 0)) {
        this.simSpawnTimer = 0;
        const isGem = Math.random() < (0.08 + (simUps.luck || 0) * 0.025);
        this._addPickup((Math.random() - 0.5) * 28, 0.7, (Math.random() - 0.5) * 28, isGem);
      }
    },

    _updateObbyPickups(dt) {
      let gotAny = false;
      for (const p of this.pickups) {
        if (p.got) continue;
        p.mesh.rotation.y += dt * 2.5;
        p.mesh.position.y = p.baseY + Math.sin(this.elapsed * 3 + p.x) * 0.15;
        if (Math.hypot(p.x - this.px, p.z - this.pz) < 1.3 && Math.abs(p.y - (this.py + 0.8)) < 1.6) {
          p.got = true;
          this.scene.remove(p.mesh);
          this.collected++;
          if (p.isGem) { Store.state.gems += 1; if (window.BWAudio) window.BWAudio.playGem(); }
          else { Store.state.coins += 5; this.runCoins += 5; if (window.BWAudio) window.BWAudio.playCoin(); }
          gotAny = true;
        }
      }
      if (gotAny) Store.save();
    },

    _updateTycoon3D(dt) {
      const T = B.T;
      const list = D.TYCOON_DROPPERS || [];
      let earned = false;
      list.forEach((dr, i) => {
        const cnt = (Store.state.tycoon && Store.state.tycoon.droppers[dr.id]) || 0;
        if (cnt <= 0) return;
        this.tycoonTimers[dr.id] = (this.tycoonTimers[dr.id] || 0) + dt;
        if (this.tycoonTimers[dr.id] >= dr.interval) {
          this.tycoonTimers[dr.id] = 0;
          const x = -8 + i * 4.2;
          const m = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.14, 12), B.neon(dr.accent, 0.7));
          m.position.set(x, 0.75, -3);
          this.scene.add(m);
          this.drops.push({ mesh: m, x, val: dr.value * cnt, isGem: false });
        }
        if (dr.kind === "gem" && cnt > 0) {
          this.gemTimer += dt;
          if (this.gemTimer >= (dr.gemEvery || 14)) {
            this.gemTimer = 0;
            const x = -8 + i * 4.2;
            const m = new T.Mesh(new T.OctahedronGeometry(0.36, 0), B.neon(0x4fe3e0, 0.9));
            m.position.set(x, 0.85, -3);
            this.scene.add(m);
            this.drops.push({ mesh: m, x, val: cnt, isGem: true });
          }
        }
      });
      for (let i = this.drops.length - 1; i >= 0; i--) {
        const d = this.drops[i];
        d.x += dt * 4.6;
        d.mesh.position.x = d.x;
        d.mesh.rotation.y += dt * 3;
        if (d.x >= 9.8) {
          this.scene.remove(d.mesh);
          this.drops.splice(i, 1);
          if (d.isGem) Store.state.gems += d.val;
          else { Store.state.coins += d.val; this.runCoins += d.val; Store.state.coinsEarned = (Store.state.coinsEarned || 0) + d.val; }
          earned = true;
        }
      }
      if (earned) { Store.save(); if (window.GamesHub) window.GamesHub._renderTycoonSide(); }
    },

    _respawn() {
      if (this.respawnTimer > 0) return;
      // Explode character into tumbling Lego-like chunks!
      if (this.scene && this.player) {
        const T = B.T;
        const look = window.Avatar ? Avatar.lookFor(Store.state ? Store.state.equipped : {}) : D.DEFAULT_LOOK;
        const colors = [
          (look.shirt && look.shirt.color) || "#3b82f6",
          look.skin || "#f2c3a2",
          look.pants || "#1d2440",
          look.shoes || "#eef2ff",
          (look.hat && look.hat.color) || "#0ea5e9"
        ];
        for (let i = 0; i < 14; i++) {
          const sz = 0.22 + Math.random() * 0.24;
          const m = new T.Mesh(
            new T.BoxGeometry(sz, sz * (0.7 + Math.random() * 0.8), sz),
            B.std(colors[i % colors.length], { roughness: 0.6 })
          );
          m.position.set(this.px + (Math.random() - 0.5) * 0.6, this.py + 0.5 + Math.random() * 1.4, this.pz + (Math.random() - 0.5) * 0.6);
          this.scene.add(m);
          const ang = Math.random() * Math.PI * 2;
          const spd = 2.5 + Math.random() * 4.5;
          this.debris.push({
            mesh: m,
            vx: Math.cos(ang) * spd,
            vy: 4.5 + Math.random() * 5.5,
            vz: Math.sin(ang) * spd,
            rx: (Math.random() - 0.5) * 14,
            ry: (Math.random() - 0.5) * 14,
            age: 0
          });
        }
        this.player.visible = false;
      }
      if (window.BWAudio) window.BWAudio.playOofBreak();
      this.respawnTimer = 0.9;
      this.vx = this.vy = this.vz = 0;
      window.App.toast("Oof! Respawning...", "info");
    },

    _win() {
      this.won = true;
      const rc = this.meta.rewardCoins || 120;
      const rg = this.meta.rewardGems || 3;
      Store.state.coins += rc;
      Store.state.gems += rg;
      Store.state.wins = (Store.state.wins || 0) + 1;
      Store.state.coinsEarned = (Store.state.coinsEarned || 0) + rc;
      Store.save();
      window.App.burstConfetti(48);
      window.App.toast(`3D Clear! +${rc} coins +${rg} gems! Press R to play again.`, "gold", "trophy");
    },

    _render() {
      if (!this.renderer || !this.scene || !this.camera) return;
      B.fitRenderer(this.renderer, this.camera, this.canvas);

      // smooth orbit camera behind player (can go super low, never clips under the floor!)
      const cx = this.px + Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
      let cy = this.py + 2.1 + Math.sin(this.camPitch) * this.camDist;
      const cz = this.pz + Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
      if (this.mode === "hangout" || this.mode === "arena" || this.mode === "simulator" || this.mode === "tycoon") {
        cy = Math.max(0.45, cy);
      }
      this.camera.position.set(cx, cy, cz);
      this.camera.lookAt(this.px, this.py + 1.4, this.pz);

      this.renderer.render(this.scene, this.camera);
    }
  };

  window.World3D = World3D;
})();
