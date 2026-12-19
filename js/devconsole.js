/* Blockwave Dev Console: currency editor, inventory cheats, gameplay flags & CLI. */
(function () {
  "use strict";

  const D = window.BWData;

  const DevConsole = {
    el: null,
    logEl: null,
    toggleBtn: null,
    openState: false,

    isAuthorized() {
      // Locked strictly to Supabase database column public.profiles.is_admin!
      return !!(window.Store && window.Store.current && window.Store.isAdmin === true);
    },

    syncAccess() {
      const ok = !!Store.current && this.isAuthorized();
      if (this.toggleBtn) this.toggleBtn.hidden = !ok;
      if (!ok && this.openState) this.close();
    },

    init() {
      this.el = document.getElementById("devConsole");
      this.logEl = document.getElementById("devLog");
      this.toggleBtn = document.getElementById("devConsoleToggle");
      if (!this.el) return;

      if (this.toggleBtn) this.toggleBtn.addEventListener("click", () => this.toggle());
      document.getElementById("devCloseBtn").addEventListener("click", () => this.close());
      this.syncAccess();

      // hotkeys: `, Ctrl+Shift+D, or Escape to close
      window.addEventListener("keydown", (e) => {
        if (!Store.current) return;
        if (e.key === "Escape" && this.openState) {
          this.close();
          return;
        }
        if (!this.isAuthorized()) return;
        const inInput = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
        if ((e.key === "`" && !inInput) || (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "d")) {
          e.preventDefault();
          this.toggle();
        }
      });

      // tabs
      this.el.querySelectorAll("[data-devtab]").forEach(btn => {
        btn.addEventListener("click", () => {
          const tab = btn.dataset.devtab;
          this.el.querySelectorAll("[data-devtab]").forEach(b => b.classList.toggle("active", b === btn));
          this.el.querySelectorAll("[data-devpane]").forEach(p => { p.hidden = p.dataset.devpane !== tab; });
        });
      });

      // currency buttons
      const cIn = document.getElementById("devCoinsInput");
      const gIn = document.getElementById("devGemsInput");
      document.getElementById("devSetCoins").addEventListener("click", () => {
        const v = Math.max(0, Math.floor(Number(cIn.value) || 0));
        Store.setCurrency(v, null);
        this.log(`Set coins = ${v.toLocaleString()}`, "ok");
      });
      document.getElementById("devAddCoins").addEventListener("click", () => {
        const v = Math.floor(Number(cIn.value) || 0);
        Store.addCurrency(v, 0);
        this.log(`Added ${v.toLocaleString()} coins (now ${Store.state.coins.toLocaleString()})`, "ok");
      });
      document.getElementById("devZeroCoins").addEventListener("click", () => {
        Store.setCurrency(0, null);
        this.log("Coins reset to 0", "warn");
      });
      this.el.querySelectorAll("[data-coinadd]").forEach(btn => {
        btn.addEventListener("click", () => {
          const n = Number(btn.dataset.coinadd) || 0;
          Store.addCurrency(n, 0);
          this.log(`+${n.toLocaleString()} coins -> ${Store.state.coins.toLocaleString()}`, "ok");
        });
      });

      document.getElementById("devSetGems").addEventListener("click", () => {
        const v = Math.max(0, Math.floor(Number(gIn.value) || 0));
        Store.setCurrency(null, v);
        this.log(`Set gems = ${v.toLocaleString()}`, "ok");
      });
      document.getElementById("devAddGems").addEventListener("click", () => {
        const v = Math.floor(Number(gIn.value) || 0);
        Store.addCurrency(0, v);
        this.log(`Added ${v.toLocaleString()} gems (now ${Store.state.gems.toLocaleString()})`, "ok");
      });
      document.getElementById("devZeroGems").addEventListener("click", () => {
        Store.setCurrency(null, 0);
        this.log("Gems reset to 0", "warn");
      });
      this.el.querySelectorAll("[data-gemadd]").forEach(btn => {
        btn.addEventListener("click", () => {
          const n = Number(btn.dataset.gemadd) || 0;
          Store.addCurrency(0, n);
          this.log(`+${n.toLocaleString()} gems -> ${Store.state.gems.toLocaleString()}`, "ok");
        });
      });

      // account buttons
      document.getElementById("devUnlockAll").addEventListener("click", () => this.unlockAll());
      document.getElementById("devClearItems").addEventListener("click", () => {
        Store.state.owned = [];
        Store.state.equipped = {};
        Store.save();
        this.log("Cleared all owned & equipped items.", "warn");
      });
      document.getElementById("devResetDaily").addEventListener("click", () => {
        Store.state.lastClaim = null;
        Store.save();
        this.log("Daily reward cooldown reset! You can claim again.", "ok");
      });
      document.getElementById("devSetStreak7").addEventListener("click", () => {
        Store.state.streak = 6;
        Store.state.lastClaim = null;
        Store.save();
        this.log("Streak set to Day 7 ready to claim!", "ok");
      });
      document.getElementById("devExportState").addEventListener("click", () => {
        const blob = new Blob([JSON.stringify(Store.state, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `blockwave-save-${Store.current.username}.json`;
        a.click();
        URL.revokeObjectURL(url);
        this.log("Exported account save JSON.", "ok");
      });
      document.getElementById("devResetState").addEventListener("click", () => {
        Store.state.coins = 500; Store.state.gems = 10;
        Store.state.owned = []; Store.state.equipped = {};
        Store.state.streak = 0; Store.state.lastClaim = null;
        Store.state.simUpgrades = { value: 0, speed: 0, magnet: 0, luck: 0 };
        Store.state.tycoon = { droppers: { coin: 0, fast: 0, gem: 0, mega: 0 }, totalMinted: 0 };
        Store.save();
        this.log("Account state reset to starter defaults.", "warn");
      });

      // cheats
      document.getElementById("devToggleGod").addEventListener("click", () => {
        Store.state.devFlags.godMode = !Store.state.devFlags.godMode;
        Store.save();
        this.syncUI();
        this.log(`God Mode: ${Store.state.devFlags.godMode ? "ON" : "OFF"}`, "ok");
      });
      document.getElementById("devToggleInfJump").addEventListener("click", () => {
        Store.state.devFlags.infiniteJump = !Store.state.devFlags.infiniteJump;
        Store.save();
        this.syncUI();
        this.log(`Infinite Jump: ${Store.state.devFlags.infiniteJump ? "ON" : "OFF"}`, "ok");
      });
      this.el.querySelectorAll("[data-speed]").forEach(btn => {
        btn.addEventListener("click", () => {
          const s = Number(btn.dataset.speed) || 1;
          Store.state.devFlags.speedBoost = s;
          Store.save();
          this.syncUI();
          this.log(`Speed multiplier set to ${s}x`, "ok");
        });
      });
      document.getElementById("devGiveSimCash").addEventListener("click", () => {
        (D.SIM_UPGRADES || []).forEach(u => { Store.state.simUpgrades[u.id] = u.max; });
        Store.save();
        if (window.GamesHub && window.GamesHub.mode === "simulator") window.GamesHub._renderSimSide();
        this.log("All Gem Rush Simulator upgrades maxed!", "ok");
      });
      document.getElementById("devGiveTycoon").addEventListener("click", () => {
        (D.TYCOON_DROPPERS || []).forEach(dr => { Store.state.tycoon.droppers[dr.id] = (Store.state.tycoon.droppers[dr.id] || 0) + 5; });
        Store.save();
        if (window.GamesHub && window.GamesHub.mode === "tycoon") window.GamesHub._renderTycoonSide();
        this.log("Added +5 of every Block Tycoon dropper!", "ok");
      });

      // CLI form
      const form = document.getElementById("devCliForm");
      const input = document.getElementById("devCliInput");
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const cmd = input.value.trim();
        if (!cmd) return;
        input.value = "";
        this.exec(cmd);
      });

      this.log("Blockwave Dev Console ready. Type 'help' for commands.", "info");
    },

    toggle() {
      if (this.openState) this.close();
      else this.open();
    },

    open() {
      if (!Store.current || !this.el || !this.isAuthorized()) return;
      this.openState = true;
      this.el.hidden = false;
      this.syncUI();
      setTimeout(() => { try { document.getElementById("devCliInput").focus(); } catch (e) {} }, 40);
    },

    close() {
      this.openState = false;
      if (this.el) this.el.hidden = true;
    },

    syncUI() {
      if (!Store.state) return;
      const dev = Store.state.devFlags || {};
      const god = document.getElementById("devToggleGod");
      const inf = document.getElementById("devToggleInfJump");
      if (god) { god.textContent = `God Mode: ${dev.godMode ? "ON" : "OFF"}`; god.classList.toggle("active", !!dev.godMode); }
      if (inf) { inf.textContent = `Infinite Jump: ${dev.infiniteJump ? "ON" : "OFF"}`; inf.classList.toggle("active", !!dev.infiniteJump); }
      this.el.querySelectorAll("[data-speed]").forEach(b => {
        b.classList.toggle("active", Number(b.dataset.speed) === (dev.speedBoost || 1));
      });
    },

    unlockAll() {
      Store.state.owned = D.CATALOG.map(i => i.id);
      Store.save();
      this.log(`Unlocked all ${D.CATALOG.length} catalog items!`, "ok");
      window.App.toast(`All ${D.CATALOG.length} catalog items unlocked!`, "success", "sparkles");
    },

    log(msg, type) {
      if (!this.logEl) return;
      const line = document.createElement("div");
      line.className = `dev-log-entry ${type || ""}`;
      line.textContent = msg;
      this.logEl.appendChild(line);
      while (this.logEl.children.length > 80) this.logEl.firstElementChild.remove();
      this.logEl.scrollTop = this.logEl.scrollHeight;
    },

    exec(raw) {
      this.log(`> ${raw}`, "cmd");
      const parts = raw.trim().split(/\s+/);
      const cmd = (parts[0] || "").toLowerCase();
      const arg = parts[1];
      const n = Number(arg);

      if (cmd === "help") {
        this.log("Commands: coins <n>, addcoins <n>, gems <n>, addgems <n>, give all, streak <n>, resetdaily, god on|off, infjump on|off, speed <n>, clear", "info");
      } else if (cmd === "coins" && !isNaN(n)) {
        Store.setCurrency(n, null); this.log(`Coins set to ${Store.state.coins.toLocaleString()}`, "ok");
      } else if ((cmd === "addcoins" || cmd === "ac") && !isNaN(n)) {
        Store.addCurrency(n, 0); this.log(`Added ${n.toLocaleString()} coins -> ${Store.state.coins.toLocaleString()}`, "ok");
      } else if (cmd === "gems" && !isNaN(n)) {
        Store.setCurrency(null, n); this.log(`Gems set to ${Store.state.gems.toLocaleString()}`, "ok");
      } else if ((cmd === "addgems" || cmd === "ag") && !isNaN(n)) {
        Store.addCurrency(0, n); this.log(`Added ${n.toLocaleString()} gems -> ${Store.state.gems.toLocaleString()}`, "ok");
      } else if (cmd === "give" && (arg || "").toLowerCase() === "all") {
        this.unlockAll();
      } else if (cmd === "streak" && !isNaN(n)) {
        Store.state.streak = Math.max(0, Math.floor(n)); Store.save(); this.log(`Streak set to ${Store.state.streak}`, "ok");
      } else if (cmd === "resetdaily") {
        Store.state.lastClaim = null; Store.save(); this.log("Daily cooldown reset!", "ok");
      } else if (cmd === "god") {
        Store.state.devFlags.godMode = arg ? arg.toLowerCase() === "on" : !Store.state.devFlags.godMode;
        Store.save(); this.syncUI(); this.log(`God Mode: ${Store.state.devFlags.godMode ? "ON" : "OFF"}`, "ok");
      } else if (cmd === "infjump") {
        Store.state.devFlags.infiniteJump = arg ? arg.toLowerCase() === "on" : !Store.state.devFlags.infiniteJump;
        Store.save(); this.syncUI(); this.log(`Infinite Jump: ${Store.state.devFlags.infiniteJump ? "ON" : "OFF"}`, "ok");
      } else if (cmd === "speed" && !isNaN(n)) {
        Store.state.devFlags.speedBoost = Math.max(0.5, Math.min(5, n));
        Store.save(); this.syncUI(); this.log(`Speed set to ${Store.state.devFlags.speedBoost}x`, "ok");
      } else if (cmd === "clear") {
        this.logEl.innerHTML = "";
      } else {
        this.log(`Unknown command "${cmd}". Type 'help' for a list of commands.`, "err");
      }
    }
  };

  window.DevConsole = DevConsole;
})();
