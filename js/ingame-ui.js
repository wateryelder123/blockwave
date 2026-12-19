/* Blockwave In-Game UI: Tab Playerlist, Esc Settings Menu & Filtered Live Chat. */
(function () {
  "use strict";

  const SETTINGS_KEY = "blockwave_ig_settings_v1";

  function loadSettings() {
    try {
      return Object.assign({ volume: 70, sensitivity: 1, nametags: true }, JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}"));
    } catch (e) { return { volume: 70, sensitivity: 1, nametags: true }; }
  }
  function saveSettings(s) {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch (e) {}
  }
  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  const InGameUI = {
    settings: loadSettings(),
    plistOpen: true,
    escOpen: false,
    _refreshTimer: null,

    init() {
      this.plistEl = document.getElementById("igPlayerlist");
      this.escEl = document.getElementById("igEscMenu");
      this.chatLogEl = document.getElementById("igChatLog");
      this.chatForm = document.getElementById("igChatForm");
      this.chatInput = document.getElementById("igChatInput");

      this.applySettings();

      // keyboard shortcuts inside play view
      window.addEventListener("keydown", (e) => {
        if (!window.App || window.App.view !== "play") return;
        const inInput = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);

        if (e.key === "Tab") {
          e.preventDefault();
          this.togglePlayerlist();
        } else if (e.key === "Escape") {
          if (inInput) { document.activeElement.blur(); return; }
          e.preventDefault();
          this.toggleEscMenu();
        } else if (e.key === "/" && !inInput && !this.escOpen) {
          e.preventDefault();
          if (this.chatInput) this.chatInput.focus();
        }
      });

      // chat submit
      if (this.chatForm) {
        this.chatForm.addEventListener("submit", (e) => {
          e.preventDefault();
          const text = this.chatInput.value.trim();
          if (!text) return;
          this.chatInput.value = "";
          if (window.Multiplayer && window.Multiplayer.roomChannel) {
            window.Multiplayer.sendRoomChat(text);
          } else {
            const clean = window.BWFilter ? window.BWFilter.cleanText(text) : text;
            this.appendChat(Store.current ? Store.current.username : "You", clean, true);
          }
          this.chatInput.blur();
        });
      }

      window.addEventListener("bw:gamechat", (e) => {
        const d = e.detail || {};
        this.appendChat(d.username || "Player", d.text || "", !!d.isSelf);
      });

      // Escape menu controls
      const vol = document.getElementById("igVolRange");
      const sens = document.getElementById("igSensRange");
      const tags = document.getElementById("igNametagsToggle");
      if (vol) {
        vol.value = String(this.settings.volume);
        document.getElementById("igVolVal").textContent = this.settings.volume + "%";
        vol.addEventListener("input", () => {
          this.settings.volume = Number(vol.value);
          document.getElementById("igVolVal").textContent = this.settings.volume + "%";
          saveSettings(this.settings);
          this.applySettings();
        });
      }
      if (sens) {
        sens.value = String(this.settings.sensitivity);
        document.getElementById("igSensVal").textContent = Number(this.settings.sensitivity).toFixed(1) + "×";
        sens.addEventListener("input", () => {
          this.settings.sensitivity = Number(sens.value);
          document.getElementById("igSensVal").textContent = this.settings.sensitivity.toFixed(1) + "×";
          saveSettings(this.settings);
          this.applySettings();
        });
      }
      if (tags) {
        tags.checked = this.settings.nametags !== false;
        tags.addEventListener("change", () => {
          this.settings.nametags = tags.checked;
          saveSettings(this.settings);
          this.applySettings();
        });
      }

      const btnResume = document.getElementById("igResumeBtn");
      const btnReset = document.getElementById("igResetCharBtn");
      const btnLeave = document.getElementById("igLeaveGameBtn");
      if (btnResume) btnResume.addEventListener("click", () => this.toggleEscMenu(false));
      if (btnReset) btnReset.addEventListener("click", () => {
        this.toggleEscMenu(false);
        if (window.World3D && window.World3D.active) window.World3D._respawn();
        else if (window.GamesHub) window.GamesHub.restart();
      });
      if (btnLeave) btnLeave.addEventListener("click", () => {
        this.toggleEscMenu(false);
        window.App.go("home");
      });

      this._refreshTimer = setInterval(() => {
        if (window.App && window.App.view === "play") this.renderPlayerlists();
      }, 1000);
    },

    applySettings() {
      if (window.World3D) {
        window.World3D.camSens = Number(this.settings.sensitivity) || 1;
        window.World3D.showNametags = this.settings.nametags !== false;
      }
      window.BW_VOLUME = (Number(this.settings.volume) || 0) / 100;
      if (window.BWAudio) window.BWAudio.updateVolume();
    },

    togglePlayerlist(force) {
      this.plistOpen = typeof force === "boolean" ? force : !this.plistOpen;
      if (this.plistEl) this.plistEl.hidden = !this.plistOpen;
      if (this.plistOpen) this.renderPlayerlists();
    },

    toggleEscMenu(force) {
      this.escOpen = typeof force === "boolean" ? force : !this.escOpen;
      if (this.escEl) this.escEl.hidden = !this.escOpen;
      if (this.escOpen) this.renderPlayerlists();
    },

    appendChat(username, text, isSelf) {
      if (!this.chatLogEl) return;
      const line = document.createElement("div");
      line.className = "ig-chat-line" + (isSelf ? " self" : "");
      line.innerHTML = `<b>${esc(username)}:</b> ${esc(text)}`;
      this.chatLogEl.appendChild(line);
      while (this.chatLogEl.children.length > 35) this.chatLogEl.firstElementChild.remove();
      this.chatLogEl.scrollTop = this.chatLogEl.scrollHeight;
    },

    renderPlayerlists() {
      const players = [];
      if (Store.current) {
        players.push({
          username: Store.current.username,
          score: (window.World3D && window.World3D.active) ? (window.World3D.runCoins || 0) : 0,
          isSelf: true
        });
      }
      if (window.Multiplayer && window.Multiplayer.peers) {
        Object.values(window.Multiplayer.peers).forEach(p => {
          if (p && p.username) players.push({ username: p.username, score: p.score || 0, isSelf: false });
        });
      }
      players.sort((a, b) => b.score - a.score);

      const friendSet = new Set(
        ((window.Store && Store.getFriendRecords) ? Store.getFriendRecords() : [])
          .map(f => String(f.username || "").toLowerCase())
      );

      const rows = players.map(p => {
        const isFriend = !p.isSelf && friendSet.has(String(p.username || "").toLowerCase());
        const canAdd = !p.isSelf && !isFriend;
        return `<div class="ig-pl-row${p.isSelf ? " self" : ""}" ${canAdd ? `data-plfriend="${esc(p.username)}" style="cursor:pointer" title="Click to send friend request to ${esc(p.username)}"` : ""}>
          <span class="ig-pl-name"><i class="crew-dot online" style="position:static;width:8px;height:8px;border:0"></i>${esc(p.username)}${canAdd ? ' <small style="opacity:.6;font-size:10px">+Add</small>' : (isFriend ? ' <small style="color:#5ce0a5;font-size:10px">Friend</small>' : "")}</span>
          <span class="ig-pl-score">${p.score.toLocaleString()}</span>
        </div>`;
      }).join("");

      const bindAdd = (el) => {
        if (!el) return;
        el.innerHTML = rows || `<div class="muted" style="font-size:12px">Just you!</div>`;
        el.querySelectorAll("[data-plfriend]").forEach(row => {
          row.addEventListener("click", async () => {
            const target = row.dataset.plfriend;
            const res = await Store.sendFriendRequest(target);
            if (res.ok) window.App.toast(`Friend request sent to ${res.username}!`, "success", "users");
            else window.App.toast(res.message, "info");
          });
        });
      };
      bindAdd(document.getElementById("igPlayerlistBody"));
      bindAdd(document.getElementById("igEscPlayers"));
    }
  };

  window.InGameUI = InGameUI;
})();
