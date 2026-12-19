/* Blockwave Studio: interactive user game creator & publisher. */
(function () {
  "use strict";

  const W = 960, H = 540, GRID = 20;
  const THEME_BG = {
    sunset: ["#1d1747", "#7b3b79", "#ff8a66", "#ffc17a"],
    neon: ["#070716", "#161044", "#44177a", "#a326a8"],
    sky: ["#0f2c59", "#1e5aa8", "#4d9de0", "#a6e1fa"],
    harbor: ["#0d1b3d", "#25457f", "#5a86c4", "#b9dcf5"],
    foundry: ["#160a0c", "#3d1215", "#7a2118", "#e2552b"]
  };

  function snap(v) { return Math.round(v / GRID) * GRID; }

  const Creator = {
    tool: "plat",
    activeId: null,
    draft: null,
    hover: null,

    init() {
      this.canvas = document.getElementById("studioCanvas");
      this.ctx = this.canvas ? this.canvas.getContext("2d") : null;
      this.listEl = document.getElementById("studioList");
      this.titleEl = document.getElementById("stTitle");
      this.descEl = document.getElementById("stDesc");
      this.themeEl = document.getElementById("stTheme");
      this.modeEl = document.getElementById("stMode");
      this.gravEl = document.getElementById("stGravity");
      this.countEl = document.getElementById("studioObjCount");
      this.gameCountEl = document.getElementById("studioGameCount");

      if (!this.canvas) return;

      // tool buttons
      document.getElementById("studioTools").addEventListener("click", (e) => {
        const btn = e.target.closest("[data-tool]");
        if (!btn) return;
        this.tool = btn.dataset.tool;
        document.querySelectorAll("#studioTools .tool-btn").forEach(b => b.classList.toggle("active", b === btn));
      });

      // canvas events
      this.canvas.addEventListener("mousemove", (e) => {
        const pt = this._canvasPt(e);
        this.hover = { x: snap(pt.x), y: snap(pt.y) };
        this.draw();
      });
      this.canvas.addEventListener("mouseleave", () => { this.hover = null; this.draw(); });
      this.canvas.addEventListener("click", (e) => {
        const pt = this._canvasPt(e);
        if (this.tool === "erase") this._eraseAt(pt.x, pt.y);
        else this._placeAt(snap(pt.x), snap(pt.y));
      });
      this.canvas.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        const pt = this._canvasPt(e);
        this._eraseAt(pt.x, pt.y);
      });

      // metadata bindings
      [this.titleEl, this.descEl, this.themeEl, this.modeEl, this.gravEl].forEach(el => {
        el.addEventListener("input", () => this._syncMeta());
        el.addEventListener("change", () => { this._syncMeta(); this.draw(); });
      });

      // action buttons
      document.getElementById("studioNewBtn").addEventListener("click", () => this.newGame());
      document.getElementById("studioSaveBtn").addEventListener("click", () => this.save(true));
      document.getElementById("studioTestBtn").addEventListener("click", () => {
        const saved = this.save(false);
        window.GamesHub.open("custom", saved.id);
      });
      document.getElementById("studioClearBtn").addEventListener("click", () => {
        if (!this.draft) return;
        this.draft.objects = [
          { type: "plat", x: 40, y: 460, w: 160, h: 22 },
          { type: "spawn", x: 100, y: 412 }
        ];
        this.draw();
      });
      document.getElementById("studioDupBtn").addEventListener("click", () => {
        if (!this.draft) return;
        const copy = JSON.parse(JSON.stringify(this.draft));
        delete copy.id;
        copy.title = (copy.title || "Game") + " (Copy)";
        copy.plays = 0; copy.likes = 0;
        const saved = Store.saveUserGame(copy);
        this.loadGame(saved.id);
        this.renderList();
        window.App.toast("Game duplicated!", "info", "copy");
      });
      document.getElementById("studioDelBtn").addEventListener("click", () => {
        if (!this.activeId) return;
        Store.deleteUserGame(this.activeId);
        window.App.toast("Game deleted.", "info", "trash");
        const rem = Store.getUserGames();
        if (rem.length) this.loadGame(rem[0].id);
        else this.newGame();
        this.renderList();
      });
      document.getElementById("studioExportBtn").addEventListener("click", () => this.exportJSON());
      document.getElementById("studioImportBtn").addEventListener("click", () => document.getElementById("studioImportFile").click());
      document.getElementById("studioImportFile").addEventListener("change", (e) => this.importJSON(e));

      window.addEventListener("bw:games", () => this.renderList());
      this.open();
    },

    open() {
      const list = Store.getUserGames();
      if (!this.draft) {
        if (list.length) this.loadGame(list[0].id);
        else this.newGame(true);
      }
      this.renderList();
      this.draw();
    },

    newGame(silent) {
      this.activeId = null;
      this.draft = {
        title: "My New Obby",
        author: Store.current ? Store.current.username : "Player",
        desc: "Built in Blockwave Studio!",
        genre: "obby",
        mode: "obby",
        theme: "sunset",
        accent: "#7a5cff",
        gravity: 1,
        jumpPower: 1.05,
        rewardCoins: 45,
        rewardGems: 1,
        published: true,
        objects: [
          { type: "plat", x: 40, y: 460, w: 160, h: 22 },
          { type: "spawn", x: 100, y: 412 },
          { type: "plat", x: 260, y: 400, w: 140, h: 20 },
          { type: "coin", x: 330, y: 360 },
          { type: "bounce", x: 460, y: 420, w: 100, h: 18 },
          { type: "plat", x: 640, y: 280, w: 180, h: 22 },
          { type: "goal", x: 730, y: 236 }
        ]
      };
      this._pushMetaToInputs();
      this.draw();
      this.renderList();
      if (!silent) window.App.toast("Started a new blank game!", "info", "plus");
    },

    loadGame(id) {
      const g = Store.getUserGame(id);
      if (!g) return;
      this.activeId = g.id;
      this.draft = JSON.parse(JSON.stringify(g));
      this._pushMetaToInputs();
      this.draw();
      this.renderList();
    },

    _pushMetaToInputs() {
      if (!this.draft) return;
      this.titleEl.value = this.draft.title || "";
      this.descEl.value = this.draft.desc || "";
      this.themeEl.value = this.draft.theme || "sunset";
      this.modeEl.value = this.draft.mode || "obby";
      this.gravEl.value = String(this.draft.gravity || 1);
    },

    _syncMeta() {
      if (!this.draft) return;
      this.draft.title = this.titleEl.value.trim() || "Untitled Game";
      this.draft.desc = this.descEl.value.trim() || "A custom Blockwave creation.";
      this.draft.theme = this.themeEl.value || "sunset";
      this.draft.mode = this.modeEl.value || "obby";
      this.draft.genre = this.draft.mode === "collector" ? "simulator" : "obby";
      this.draft.gravity = Number(this.gravEl.value) || 1;
    },

    save(showToast) {
      this._syncMeta();
      if (!this.draft.author) this.draft.author = Store.current ? Store.current.username : "Player";
      this.draft.published = true;
      const saved = Store.saveUserGame(this.draft);
      this.activeId = saved.id;
      this.draft.id = saved.id;
      this.renderList();
      if (showToast) window.App.toast(`Saved & published "${saved.title}"!`, "success", "check");
      return saved;
    },

    exportJSON() {
      this._syncMeta();
      const blob = new Blob([JSON.stringify(this.draft, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(this.draft.title || "blockwave-game").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json`;
      a.click();
      URL.revokeObjectURL(url);
      window.App.toast("Exported game JSON!", "success", "download");
    },

    importJSON(e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const data = JSON.parse(String(r.result || "{}"));
          if (!data || !Array.isArray(data.objects)) throw new Error("Invalid file");
          delete data.id;
          data.author = Store.current ? Store.current.username : "Player";
          const saved = Store.saveUserGame(data);
          this.loadGame(saved.id);
          window.App.toast(`Imported "${saved.title}"!`, "success", "upload");
        } catch (err) {
          window.App.toast("Could not import JSON file.", "error");
        }
      };
      r.readAsText(file);
      e.target.value = "";
    },

    _canvasPt(e) {
      const r = this.canvas.getBoundingClientRect();
      return {
        x: (e.clientX - r.left) * (W / r.width),
        y: (e.clientY - r.top) * (H / r.height)
      };
    },

    _placeAt(x, y) {
      if (!this.draft) return;
      const t = this.tool;
      if (t === "spawn" || t === "goal") {
        this.draft.objects = this.draft.objects.filter(o => o.type !== t);
        this.draft.objects.push({ type: t, x, y });
      } else if (t === "coin" || t === "gem") {
        this.draft.objects.push({ type: t, x, y });
      } else if (t === "plat") {
        this.draft.objects.push({ type: "plat", x: x - 60, y: y - 10, w: 120, h: 20 });
      } else if (t === "moving") {
        this.draft.objects.push({ type: "moving", x: x - 50, y: y - 10, w: 100, h: 20, amp: 55, spd: 1.8 });
      } else if (t === "bounce") {
        this.draft.objects.push({ type: "bounce", x: x - 40, y: y - 9, w: 80, h: 18 });
      } else if (t === "lava") {
        this.draft.objects.push({ type: "lava", x: x - 60, y: y - 12, w: 120, h: 24 });
      }
      this.draw();
    },

    _eraseAt(x, y) {
      if (!this.draft) return;
      for (let i = this.draft.objects.length - 1; i >= 0; i--) {
        const o = this.draft.objects[i];
        if (o.w && o.h) {
          if (x >= o.x - 6 && x <= o.x + o.w + 6 && y >= o.y - 6 && y <= o.y + o.h + 6) {
            this.draft.objects.splice(i, 1);
            this.draw();
            return;
          }
        } else if (Math.hypot(x - o.x, y - o.y) < 26) {
          this.draft.objects.splice(i, 1);
          this.draw();
          return;
        }
      }
    },

    renderList() {
      if (!this.listEl) return;
      const games = Store.getUserGames();
      if (this.gameCountEl) this.gameCountEl.textContent = games.length;
      this.listEl.innerHTML = games.map(g => `
        <div class="studio-game-item${g.id === this.activeId ? " active" : ""}" data-sgid="${g.id}">
          <b>${escapeHtml(g.title)}</b>
          <small>${escapeHtml(g.author || "Player")} · ${(g.objects || []).length} objs · ${g.plays || 0} plays</small>
        </div>`).join("");
      this.listEl.querySelectorAll("[data-sgid]").forEach(el => {
        el.addEventListener("click", () => this.loadGame(el.dataset.sgid));
      });
    },

    draw() {
      const ctx = this.ctx;
      if (!ctx || !this.draft) return;
      const colors = THEME_BG[this.draft.theme] || THEME_BG.sunset;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      // grid
      ctx.strokeStyle = "rgba(255,255,255,0.06)";
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += GRID) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += GRID) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

      // objects
      (this.draft.objects || []).forEach(o => {
        if (o.type === "plat") {
          ctx.fillStyle = "#5b9bff"; ctx.fillRect(o.x, o.y, o.w, o.h);
          ctx.fillStyle = "#cfe4ff"; ctx.fillRect(o.x, o.y, o.w, 4);
        } else if (o.type === "moving") {
          ctx.fillStyle = "#a78bfa"; ctx.fillRect(o.x, o.y, o.w, o.h);
          ctx.strokeStyle = "rgba(255,255,255,0.45)";
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(o.x - (o.amp || 50), o.y, o.w + (o.amp || 50) * 2, o.h);
          ctx.setLineDash([]);
        } else if (o.type === "bounce") {
          ctx.fillStyle = "#34d399"; ctx.fillRect(o.x, o.y, o.w, o.h);
        } else if (o.type === "lava") {
          ctx.fillStyle = "#ef4444"; ctx.fillRect(o.x, o.y, o.w, o.h);
          ctx.fillStyle = "#fb923c"; ctx.fillRect(o.x, o.y, o.w, 5);
        } else if (o.type === "coin") {
          ctx.fillStyle = "#ffd34d"; ctx.beginPath(); ctx.arc(o.x, o.y, 10, 0, Math.PI * 2); ctx.fill();
        } else if (o.type === "gem") {
          ctx.fillStyle = "#4fe3e0";
          ctx.beginPath(); ctx.moveTo(o.x, o.y - 12); ctx.lineTo(o.x + 10, o.y); ctx.lineTo(o.x, o.y + 12); ctx.lineTo(o.x - 10, o.y); ctx.closePath(); ctx.fill();
        } else if (o.type === "spawn") {
          ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(o.x, o.y, 12, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#0f172a"; ctx.font = "bold 9px sans-serif"; ctx.textAlign = "center"; ctx.fillText("S", o.x, o.y + 3);
        } else if (o.type === "goal") {
          ctx.fillStyle = "#ffd34d"; ctx.fillRect(o.x - 12, o.y - 14, 24, 20);
          ctx.fillStyle = "#0f172a"; ctx.font = "bold 9px sans-serif"; ctx.textAlign = "center"; ctx.fillText("WIN", o.x, o.y);
        }
      });

      // ghost preview
      if (this.hover && this.tool !== "erase") {
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = "#fff";
        if (this.tool === "plat" || this.tool === "lava") ctx.fillRect(this.hover.x - 60, this.hover.y - 10, 120, 20);
        else if (this.tool === "moving") ctx.fillRect(this.hover.x - 50, this.hover.y - 10, 100, 20);
        else if (this.tool === "bounce") ctx.fillRect(this.hover.x - 40, this.hover.y - 9, 80, 18);
        else { ctx.beginPath(); ctx.arc(this.hover.x, this.hover.y, 11, 0, Math.PI * 2); ctx.fill(); }
        ctx.globalAlpha = 1;
      }

      if (this.countEl) this.countEl.textContent = `${(this.draft.objects || []).length} objects`;
    }
  };

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  window.Creator = Creator;
})();
