/* Blockwave app controller: auth flow, navigation, profile menu, toasts. */
(function () {
  "use strict";

  const D = window.BWData;

  const App = {
    view: "home",
    genreFilter: "all",
    searchQuery: "",
    _lastWallet: { coins: null, gems: null },
    _welcomeShown: false,

    /* ------------------------------- toasts ----------------------------- */
    toast(message, type, icon) {
      const stack = document.getElementById("toastStack");
      const el = document.createElement("div");
      el.className = `toast ${type || "info"}`;
      el.innerHTML = `<span class="t-ico">${Icons.svg(icon || (type === "success" ? "check" : type === "error" ? "info" : "sparkles"))}</span><span>${message}</span>`;
      stack.appendChild(el);
      while (stack.children.length > 4) stack.firstElementChild.remove();
      setTimeout(() => {
        el.classList.add("out");
        setTimeout(() => el.remove(), 320);
      }, 3300);
    },

    burstConfetti(count) {
      const layer = document.getElementById("confettiLayer");
      const colors = ["#7a5cff", "#4f8cff", "#4fe3e0", "#ffd34d", "#ff7ae6", "#5ce0a5", "#ff8a5c"];
      for (let i = 0; i < (count || 24); i++) {
        const p = document.createElement("i");
        p.className = "confetti";
        p.style.left = Math.random() * 100 + "vw";
        p.style.background = colors[i % colors.length];
        p.style.setProperty("--drift", (Math.random() * 160 - 80) + "px");
        p.style.setProperty("--rot", (Math.random() * 900 - 450) + "deg");
        p.style.animationDuration = (1.5 + Math.random() * 1.1) + "s";
        p.style.animationDelay = (Math.random() * 0.25) + "s";
        p.style.width = (6 + Math.random() * 6) + "px";
        p.style.height = (9 + Math.random() * 9) + "px";
        layer.appendChild(p);
        setTimeout(() => p.remove(), 2900);
      }
    },

    /* ------------------------------- wallet ----------------------------- */
    bumpWallet() {
      document.querySelectorAll(".currency").forEach(el => {
        el.classList.remove("bump");
        void el.offsetWidth;
        el.classList.add("bump");
      });
    },

    refreshWallet() {
      if (!Store.state) return;
      const { coins, gems } = Store.state;
      const map = { coinCount: coins, catCoins: coins, gameCoins: coins, phCoins: coins, gemCount: gems, catGems: gems, gameGems: gems, phGems: gems };
      for (const id in map) {
        const el = document.getElementById(id);
        if (el && el.textContent !== String(map[id])) {
          el.textContent = map[id];
          el.classList.remove("bump");
          void el.offsetWidth;
          el.classList.add("bump");
        }
      }
    },

    /* ------------------------------- chrome ----------------------------- */
    refreshChrome() {
      if (!Store.current || !Store.state) return;
      const st = Store.state, u = Store.current;
      document.getElementById("profileName").textContent = u.username;
      document.getElementById("menuName").textContent = u.username;
      document.getElementById("menuEmail").textContent = u.email;
      document.getElementById("heroName").textContent = u.username;
      document.getElementById("menuSince").textContent = "Member since " + new Date(u.createdAt).toLocaleDateString(undefined, { month: "short", year: "numeric" });
      document.getElementById("menuRuns").textContent = st.runs || 0;
      document.getElementById("menuWins").textContent = st.wins || 0;
      document.getElementById("profileStreak").innerHTML = `${Icons.svg("flame")} ${st.streak || 0} day streak`;
      this.refreshWallet();
    },

    refreshAll() {
      if (!Store.current || !Store.state) return;
      this.refreshChrome();
      if (this.view !== "play") {
        this.renderHomePlatform();
        window.Catalog.render();
      }
      window.Rewards.render();
      window.Game.onStateChange();
      if (window.DevConsole) window.DevConsole.syncAccess();
      if (window.GamesHub && this.view === "play") window.GamesHub.refreshWallet();
    },

    /* ------------------------- Roblox-style Home ------------------------- */
    _gameThumbSvg(g) {
      const accent = g.accent || "#7a5cff";
      const id = g.id || "g";
      const art = {
        flood: `<defs><linearGradient id="gt_${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d1747"/><stop offset=".6" stop-color="#2c4e9a"/><stop offset="1" stop-color="#0ea5e9"/></linearGradient></defs><rect width="320" height="180" fill="url(#gt_${id})"/><rect x="42" y="108" width="90" height="16" rx="4" fill="#e0a45f"/><rect x="165" y="76" width="96" height="16" rx="4" fill="#e0a45f"/><rect x="195" y="42" width="22" height="34" rx="4" fill="#3b82f6"/><rect x="197" y="24" width="18" height="18" rx="4" fill="#f2c3a2"/><path d="M0 138 Q40 122 80 138 T160 138 T240 138 T320 138 V180 H0 Z" fill="#38bdf8" opacity=".85"/><circle cx="88" cy="88" r="9" fill="#ffd34d"/>`,
        simulator: `<defs><linearGradient id="gt_${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#062c2b"/><stop offset="1" stop-color="#0f766e"/></linearGradient></defs><rect width="320" height="180" fill="url(#gt_${id})"/><circle cx="160" cy="92" r="56" fill="none" stroke="#4fe3e0" stroke-width="3" opacity=".45"/><circle cx="105" cy="70" r="11" fill="#ffd34d"/><circle cx="220" cy="115" r="10" fill="#ffd34d"/><polygon points="160,52 178,76 160,100 142,76" fill="#4fe3e0"/><polygon points="225,46 238,62 225,78 212,62" fill="#7de8ff"/><polygon points="90,122 102,136 90,150 78,136" fill="#7de8ff"/>`,
        obby: `<defs><linearGradient id="gt_${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e40af"/><stop offset="1" stop-color="#60a5fa"/></linearGradient></defs><rect width="320" height="180" fill="url(#gt_${id})"/><rect x="30" y="132" width="66" height="14" rx="4" fill="#fb923c"/><rect x="108" y="102" width="64" height="14" rx="4" fill="#34d399"/><rect x="184" y="72" width="64" height="14" rx="4" fill="#a78bfa"/><rect x="234" y="38" width="52" height="14" rx="4" fill="#facc15"/><rect x="252" y="16" width="16" height="22" rx="3" fill="#ffd34d"/><circle cx="72" cy="52" r="18" fill="#ffffff" opacity=".2"/>`,
        tycoon: `<defs><linearGradient id="gt_${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2c1654"/><stop offset="1" stop-color="#92400e"/></linearGradient></defs><rect width="320" height="180" fill="url(#gt_${id})"/><rect x="36" y="110" width="210" height="22" rx="4" fill="#334155"/><rect x="52" y="64" width="46" height="32" rx="5" fill="#f0b429"/><rect x="116" y="64" width="46" height="32" rx="5" fill="#2e9be6"/><rect x="228" y="78" width="64" height="62" rx="8" fill="#10b981"/><circle cx="145" cy="106" r="8" fill="#ffd34d"/><circle cx="185" cy="106" r="8" fill="#ffd34d"/><circle cx="208" cy="106" r="7" fill="#4fe3e0"/>`,
        arena: `<defs><linearGradient id="gt_${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#170a3b"/><stop offset="1" stop-color="#a21caf"/></linearGradient></defs><rect width="320" height="180" fill="url(#gt_${id})"/><rect x="40" y="128" width="240" height="12" rx="4" fill="#e879f9" opacity=".8"/><rect x="64" y="82" width="38" height="46" rx="4" fill="#312e81"/><rect x="218" y="82" width="38" height="46" rx="4" fill="#312e81"/><rect x="128" y="66" width="64" height="14" rx="4" fill="#4f8cff"/><circle cx="160" cy="44" r="11" fill="#4fe3e0"/><rect x="110" y="118" width="28" height="10" rx="3" fill="#34d399"/><rect x="182" y="118" width="28" height="10" rx="3" fill="#34d399"/>`,
        hangout: `<defs><linearGradient id="gt_${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1d52"/><stop offset=".6" stop-color="#f97316"/><stop offset="1" stop-color="#fbbf24"/></linearGradient></defs><rect width="320" height="180" fill="url(#gt_${id})"/><rect x="24" y="126" width="272" height="54" rx="8" fill="#3ca370"/><rect x="52" y="72" width="14" height="56" fill="#6b4423"/><rect x="34" y="42" width="50" height="36" rx="6" fill="#22c55e"/><rect x="232" y="66" width="52" height="62" rx="4" fill="#b57c4a"/><polygon points="160,82 178,126 142,126" fill="#ff7a2f"/><circle cx="160" cy="112" r="9" fill="#fde047"/>`,
        parkour: `<defs><linearGradient id="gt_${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f2c59"/><stop offset="1" stop-color="#38bdf8"/></linearGradient></defs><rect width="320" height="180" fill="url(#gt_${id})"/><rect x="28" y="136" width="46" height="12" rx="4" fill="#ff4d6d"/><rect x="78" y="116" width="46" height="12" rx="4" fill="#ff9a3d"/><rect x="128" y="96" width="46" height="12" rx="4" fill="#ffd34d"/><rect x="178" y="76" width="46" height="12" rx="4" fill="#34d399"/><rect x="228" y="56" width="46" height="12" rx="4" fill="#a78bfa"/><circle cx="252" cy="34" r="11" fill="#ffd34d"/>`
      };
      const inner = art[id] || `<defs><linearGradient id="gt_${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14183a"/><stop offset="1" stop-color="${accent}"/></linearGradient></defs><rect width="320" height="180" fill="url(#gt_${id})"/><rect x="44" y="116" width="84" height="16" rx="4" fill="#5b9bff"/><rect x="148" y="88" width="76" height="16" rx="4" fill="#34d399"/><rect x="218" y="54" width="64" height="16" rx="4" fill="#ffd34d"/><circle cx="186" cy="64" r="9" fill="#ffd34d"/><polygon points="86,92 96,104 86,116 76,104" fill="#4fe3e0"/>`;
      return `<svg class="gc-thumb-svg" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${inner}</svg>`;
    },

    _gameCardHtml(g, isCustom) {
      const badgeCls = isCustom ? "community" : (g.badgeClass || "");
      const badgeTxt = isCustom ? "COMMUNITY" : (g.badge || "PLAY");
      const rating = isCustom ? (g.plays ? Math.min(99, Math.round((g.likes || 0) / Math.max(1, g.plays) * 100)) : 95) : (g.rating || 92);
      const roomKey = isCustom ? `custom_${g.id}` : g.id;
      const liveCount = (window.Multiplayer && window.Multiplayer.getPlayingCount) ? window.Multiplayer.getPlayingCount(roomKey) : 0;
      const players = `${liveCount} playing`;
      const esc = (s) => String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
      return `<div class="game-card" data-launch="${isCustom ? "custom" : g.id}" ${isCustom ? `data-ugid="${esc(g.id)}"` : ""} role="button" tabindex="0">
        <div class="gc-thumb">
          ${this._gameThumbSvg(g)}
          <span class="gc-badge ${badgeCls}">${esc(badgeTxt)}</span>
          <div class="gc-play-overlay"><span class="gc-play-pill">${Icons.svg("play")} Play</span></div>
        </div>
        <div class="gc-body">
          <div class="gc-title">${esc(g.title)}</div>
          <div class="gc-sub">${esc(isCustom ? `By ${g.author || "Player"} · ${g.desc || ""}` : (g.tagline || g.desc || ""))}</div>
          <div class="gc-meta">
            <span class="gc-stats">
              <span class="gc-stat rating">${Icons.svg("thumbsUp")}${rating}%</span>
              <span class="gc-stat">${Icons.svg(isCustom ? "play" : "users")}${esc(players)}</span>
            </span>
            <span class="gc-genre">${esc(g.genre || (g.mode === "collector" ? "Rush" : "Obby"))}</span>
          </div>
          ${isCustom ? `<div class="gc-actions-row">
            <button class="gc-mini-btn" data-uglike="${esc(g.id)}">${Icons.svg("heart")} ${g.likes || 0}</button>
            <button class="gc-mini-btn" data-ugedit="${esc(g.id)}">${Icons.svg("edit")} Edit</button>
          </div>` : ""}
        </div>
      </div>`;
    },

    renderHomePlatform() {
      if (!Store.state) return;
      // Welcome avatar
      const wav = document.getElementById("homeWelcomeAvatar");
      if (wav && window.Avatar) Avatar.render(wav, Avatar.lookFor(Store.state.equipped));

      // Friends strip (0 until you add other registered users!)
      const crewEl = document.getElementById("crewStrip");
      const crewCnt = document.getElementById("crewOnlineCount");
      if (crewEl) {
        const friends = Store.getFriendRecords ? Store.getFriendRecords() : [];
        if (crewCnt) crewCnt.textContent = `${friends.length} friend${friends.length === 1 ? "" : "s"}`;
        if (!friends.length) {
          crewEl.innerHTML = `<div class="muted" style="font-size:13px;padding:8px 4px">You have 0 friends yet. Create another account or enter a username above to add a friend!</div>`;
        } else {
          crewEl.innerHTML = friends.map(f => {
            const live = window.Multiplayer ? window.Multiplayer.getOnlineStatus(f.username) : null;
            const inGame = live && live.game;
            const dotCls = inGame ? "ingame" : (live ? "online" : "");
            const statusText = inGame ? `Playing ${live.gameTitle || live.game}` : (live ? "Online" : "Offline");
            return `<div class="crew-card" title="${f.username} — ${statusText}">
              <span class="crew-av-wrap"><span data-friend-av="${f.username}"></span><i class="crew-dot ${dotCls}"></i></span>
              <span class="crew-name">${f.username}</span>
              <span class="crew-status${inGame ? " ingame" : ""}">${statusText}</span>
              <div style="display:flex;gap:4px;margin-top:2px;flex-wrap:wrap;justify-content:center">
                ${inGame ? `<button class="gc-mini-btn" data-joinfriend="${live.game}" style="font-size:10px;padding:2px 6px;background:rgba(16,185,129,.25);border-color:rgba(16,185,129,.55);color:#6ee7b7">Join</button>` : ""}
                <button class="gc-mini-btn" data-chatfriend="${f.id}" data-chatname="${f.username}" style="position:relative;font-size:10px;padding:2px 6px">Chat${(this._unreadMap && this._unreadMap[f.id]) ? `<span class="notif-badge" style="top:-7px;right:-7px;min-width:15px;height:15px;font-size:9px">${this._unreadMap[f.id]}</span>` : ""}</button>
                <button class="gc-mini-btn" data-rmfriend="${f.username}" style="font-size:10px;padding:2px 6px">×</button>
              </div>
            </div>`;
          }).join("");
          crewEl.querySelectorAll("[data-friend-av]").forEach(slot => {
            const rec = friends.find(x => x.username === slot.dataset.friendAv);
            if (rec && window.Avatar) Avatar.render(slot, Avatar.lookFor(rec.equipped || {}));
          });
          crewEl.querySelectorAll("[data-joinfriend]").forEach(btn => {
            btn.addEventListener("click", () => {
              const g = btn.dataset.joinfriend;
              if (g.startsWith("custom_")) window.GamesHub.open("custom", g.slice(7));
              else window.GamesHub.open(g);
            });
          });
          crewEl.querySelectorAll("[data-chatfriend]").forEach(btn => {
            btn.addEventListener("click", () => this.openChat(btn.dataset.chatfriend, btn.dataset.chatname));
          });
          crewEl.querySelectorAll("[data-rmfriend]").forEach(btn => {
            btn.addEventListener("click", async () => {
              const name = btn.dataset.rmfriend;
              await Store.removeFriend(name);
              this.toast(`Removed ${name} from friends.`, "info");
            });
          });
        }
      }

      // Friend Requests box
      this.renderFriendRequests();

      // Continue row
      const contSec = document.getElementById("continueSection");
      const contGrid = document.getElementById("continueGrid");
      const recent = (Store.state.recentGames || []).slice(0, 4);
      const userGames = Store.getUserGames();
      if (contSec && contGrid) {
        const cards = recent.map(id => {
          const off = (D.GAMES || []).find(g => g.id === id);
          if (off) return this._gameCardHtml(off, false);
          const ug = userGames.find(g => g.id === id);
          if (ug) return this._gameCardHtml(ug, true);
          return "";
        }).filter(Boolean);
        contSec.hidden = cards.length === 0;
        contGrid.innerHTML = cards.join("");
        this._bindGameCards(contGrid);
      }

      // Discover grid
      const disc = document.getElementById("discoverGrid");
      if (disc) {
        const q = this.searchQuery.toLowerCase();
        const gf = this.genreFilter;
        const official = (D.GAMES || []).map(g => ({ g, isCustom: false }));
        const community = userGames.map(g => ({ g, isCustom: true }));
        const all = (gf === "community" ? community : official.concat(community)).filter(({ g, isCustom }) => {
          const matchGenre = gf === "all" || (gf === "community" && isCustom) || (g.genreKey === gf) || (g.genre || "").toLowerCase() === gf;
          const matchQ = !q || (g.title || "").toLowerCase().includes(q) || (g.desc || "").toLowerCase().includes(q) || (g.author || "").toLowerCase().includes(q);
          return matchGenre && matchQ;
        });
        disc.innerHTML = all.length
          ? all.map(({ g, isCustom }) => this._gameCardHtml(g, isCustom)).join("")
          : `<div class="empty-state" style="grid-column:1/-1">No games match "${q || gf}". Try another filter or create one!</div>`;
        this._bindGameCards(disc);
      }

      // Community Creations grid
      const comm = document.getElementById("communityGrid");
      const commCnt = document.getElementById("communityCount");
      if (comm) {
        if (commCnt) commCnt.textContent = `${userGames.length} game${userGames.length === 1 ? "" : "s"}`;
        comm.innerHTML = userGames.map(g => this._gameCardHtml(g, true)).join("");
        this._bindGameCards(comm);
      }
    },

    _getVisits(id, isCustom, g) {
      if (isCustom) return (g && g.plays) || 0;
      try {
        const m = JSON.parse(localStorage.getItem("blockwave_visits_v1") || "{}");
        return m[id] || 0;
      } catch (e) { return 0; }
    },
    _bumpVisit(id, isCustom) {
      if (isCustom) return;
      try {
        const m = JSON.parse(localStorage.getItem("blockwave_visits_v1") || "{}");
        m[id] = (m[id] || 0) + 1;
        localStorage.setItem("blockwave_visits_v1", JSON.stringify(m));
      } catch (e) {}
    },
    openGameDetails(mode, ugid) {
      const isCustom = mode === "custom";
      const g = isCustom ? Store.getUserGame(ugid) : (D.GAMES || []).find(x => x.id === mode);
      if (!g) { window.GamesHub.open(mode, ugid); return; }
      const modal = document.getElementById("gameDetailsModal");
      if (!modal) { window.GamesHub.open(mode, ugid); return; }
      const roomKey = isCustom ? `custom_${g.id}` : g.id;
      const liveCount = (window.Multiplayer && window.Multiplayer.getPlayingCount) ? window.Multiplayer.getPlayingCount(roomKey) : 0;
      const visits = this._getVisits(g.id, isCustom, g);
      document.getElementById("gdTitle").textContent = g.title || "Game";
      document.getElementById("gdThumb").innerHTML = this._gameThumbSvg(g);
      document.getElementById("gdDesc").textContent = g.desc || g.tagline || "";
      document.getElementById("gdPlaying").textContent = liveCount;
      document.getElementById("gdVisits").textContent = visits.toLocaleString();
      document.getElementById("gdGenre").textContent = g.genre || (g.mode === "collector" ? "Rush" : "Obby");
      const playBtn = document.getElementById("gdPlayBtn");
      playBtn.onclick = () => {
        modal.hidden = true;
        this._bumpVisit(g.id, isCustom);
        window.GamesHub.open(mode, ugid);
      };
      modal.hidden = false;
    },

    _bindGameCards(root) {
      root.querySelectorAll("[data-uglike]").forEach(btn => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          Store.likeUserGame(btn.dataset.uglike);
          this.renderHomePlatform();
        });
      });
      root.querySelectorAll("[data-ugedit]").forEach(btn => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          window.Creator.loadGame(btn.dataset.ugedit);
          this.go("create");
        });
      });
      root.querySelectorAll(".game-card").forEach(card => {
        const launch = () => {
          this.openGameDetails(card.dataset.launch, card.dataset.ugid);
        };
        card.addEventListener("click", launch);
        card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); launch(); } });
      });
    },

    /* ------------------------------ home maps --------------------------- */
    renderHomeMaps() {
      const el = document.getElementById("homeMaps");
      if (!el) return;
      el.innerHTML = D.MAPS.map(m => {
        const grad = `linear-gradient(180deg, ${m.sky[0]} 0%, ${m.sky[1]} 38%, ${m.sky[2]} 72%, ${m.sky[3]} 100%)`;
        return `<button class="strip-map" data-map="${m.id}" title="Play ${m.name} — ${m.tagline}">
          <span class="sm-sky" style="background:${grad}"></span>
          <span class="sm-wave" style="background:${m.waterTop}"></span>
          <span class="sm-ico">${Icons.svg(m.icon)}</span>
          <span class="sm-body"><b>${m.name}</b><small>${m.difficulty} · ${m.tagline}</small></span>
        </button>`;
      }).join("");
      el.querySelectorAll("[data-map]").forEach(btn => {
        btn.addEventListener("click", () => {
          this.go("game");
          window.Game.selectMap(btn.dataset.map);
        });
      });
    },

    _unreadMap: {},
    renderFriendRequests() {
      const incoming = Store.getIncomingRequests ? Store.getIncomingRequests() : [];
      const outgoing = Store.getOutgoingRequests ? Store.getOutgoingRequests() : [];
      const b1 = document.getElementById("inboxBadge");
      const b2 = document.getElementById("reqBadge2");
      [b1, b2].forEach(b => {
        if (!b) return;
        b.textContent = incoming.length;
        b.hidden = incoming.length === 0;
      });
      // inline preview box (if any) stays hidden now that Inbox drawer handles requests cleanly
      const box = document.getElementById("friendRequestsBox");
      if (box) box.hidden = true;
      this.renderInbox();
    },

    openInbox() {
      const drawer = document.getElementById("inboxDrawer");
      if (!drawer) return;
      drawer.hidden = false;
      if (Store.syncFriendRequests) Store.syncFriendRequests();
      this.renderInbox();
    },
    closeInbox() {
      const drawer = document.getElementById("inboxDrawer");
      if (drawer) drawer.hidden = true;
    },
    renderInbox() {
      const list = document.getElementById("inboxList");
      if (!list) return;
      const incoming = Store.getIncomingRequests ? Store.getIncomingRequests() : [];
      const outgoing = Store.getOutgoingRequests ? Store.getOutgoingRequests() : [];
      if (!incoming.length && !outgoing.length) {
        list.innerHTML = `<div class="muted" style="font-size:12.5px;text-align:center;margin:auto">Your inbox is empty — send a friend request above!</div>`;
        return;
      }
      const inHtml = incoming.map(r => `<div class="req-row" style="padding:10px;border-radius:12px;background:rgba(122,92,255,0.14);border:1px solid rgba(157,140,255,0.35)">
        <span><b>${r.username}</b><br><small class="muted">Friend Request</small></span>
        <span class="req-actions">
          <button class="dev-btn active" data-accreq="${r.id}">Accept</button>
          <button class="dev-btn danger" data-decreq="${r.id}">Decline</button>
        </span>
      </div>`).join("");
      const outHtml = outgoing.map(r => `<div class="req-row" style="padding:10px;border-radius:12px;background:rgba(255,255,255,0.05);border:1px solid var(--stroke)">
        <span class="muted">Sent to <b>${r.username}</b><br><small>Pending...</small></span>
        <button class="dev-btn" data-decreq="${r.id}">Cancel</button>
      </div>`).join("");
      list.innerHTML = inHtml + outHtml;
      list.querySelectorAll("[data-accreq]").forEach(btn => {
        btn.addEventListener("click", async () => {
          await Store.acceptFriendRequest(btn.dataset.accreq);
          this.toast("Friend request accepted!", "success", "users");
        });
      });
      list.querySelectorAll("[data-decreq]").forEach(btn => {
        btn.addEventListener("click", async () => {
          await Store.declineFriendRequest(btn.dataset.decreq);
          this.toast("Friend request removed.", "info");
        });
      });
    },

    async refreshUnreadBadges() {
      if (!Store.current || !Store.getUnreadCounts) return;
      const counts = await Store.getUnreadCounts();
      this._unreadMap = counts || {};
      const total = Object.values(this._unreadMap).reduce((a, b) => a + b, 0);
      const mb = document.getElementById("msgBadge");
      if (mb) { mb.textContent = total; mb.hidden = total === 0; }
      if (this.view === "home") this.renderHomePlatform();
    },

    /* ------------------------------ Messages Drawer ----------------------------- */
    _chatFriendId: null,
    _chatTimer: null,
    openChat(friendId, friendName) {
      const drawer = document.getElementById("chatDrawer");
      if (!drawer) return;
      drawer.hidden = false;
      const friends = Store.getFriendRecords ? Store.getFriendRecords() : [];
      const bar = document.getElementById("chatFriendsBar");
      if (friendId) this._chatFriendId = friendId;
      else if (!this._chatFriendId && friends.length) this._chatFriendId = friends[0].id;
      if (this._chatFriendId && Store.markThreadRead) {
        Store.markThreadRead(this._chatFriendId);
        if (this._unreadMap) delete this._unreadMap[this._chatFriendId];
        this.refreshUnreadBadges();
      }
      bar.innerHTML = friends.length
        ? friends.map(f => {
            const u = (this._unreadMap && this._unreadMap[f.id]) || 0;
            return `<button class="chat-friend-pill${f.id === this._chatFriendId ? " active" : ""}" data-cfid="${f.id}" data-cfname="${f.username}">${f.username}${u ? `<span class="notif-badge" style="top:-6px;right:-6px;min-width:15px;height:15px;font-size:9px">${u}</span>` : ""}</button>`;
          }).join("")
        : `<span class="muted" style="font-size:12px">Add a friend first to chat!</span>`;
      bar.querySelectorAll("[data-cfid]").forEach(b => {
        b.addEventListener("click", () => this.openChat(b.dataset.cfid, b.dataset.cfname));
      });
      const active = friends.find(f => f.id === this._chatFriendId);
      document.getElementById("chatTitle").textContent = active ? `Chat · ${active.username}` : "Messages";
      this._refreshChat();
      if (this._chatTimer) clearInterval(this._chatTimer);
      this._chatTimer = setInterval(() => {
        if (!drawer.hidden && this._chatFriendId) {
          Store.markThreadRead(this._chatFriendId);
          this._refreshChat();
        }
      }, 4000);
    },
    closeChat() {
      const drawer = document.getElementById("chatDrawer");
      if (drawer) drawer.hidden = true;
      if (this._chatTimer) { clearInterval(this._chatTimer); this._chatTimer = null; }
    },
    async _refreshChat() {
      const box = document.getElementById("chatMessages");
      if (!box || !this._chatFriendId || !Store.current) return;
      const msgs = await Store.loadMessages(this._chatFriendId);
      if (!msgs.length) {
        box.innerHTML = `<div class="muted" style="font-size:12.5px;text-align:center;margin:auto">No messages yet — say hi!</div>`;
        return;
      }
      const esc = (s) => String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
      box.innerHTML = msgs.map(m => `<div class="chat-msg ${m.from_id === Store.current.id ? "me" : "them"}">${esc(m.body)}</div>`).join("");
      box.scrollTop = box.scrollHeight;
    },

    /* ------------------------------ navigation -------------------------- */
    go(view) {
      if (!Store.current) return;
      const views = ["home", "catalog", "rewards", "game", "play", "create"];
      if (!views.includes(view)) view = "home";
      if (this.view === "game" && view !== "game") window.Game.onLeave();
      if (this.view === "play" && view !== "play" && window.GamesHub) window.GamesHub.leave();
      this.view = view;
      document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === "view-" + view));
      document.querySelectorAll(".navlink").forEach(n => n.classList.toggle("active", n.dataset.nav === view));
      this.closeProfile();
      if (view === "game") window.Game.onEnter();
      if (view === "create" && window.Creator) window.Creator.open();
      if (view === "home") this.renderHomePlatform();
      window.scrollTo({ top: 0, behavior: "smooth" });
    },

    closeProfile() {
      const menu = document.getElementById("profileMenu");
      const chip = document.getElementById("profileChip");
      if (!menu || menu.hidden) return;
      menu.hidden = true;
      chip.setAttribute("aria-expanded", "false");
    },

    /* -------------------------------- auth ------------------------------ */
    _resetPwToggles() {
      document.querySelectorAll(".pw-toggle").forEach(btn => {
        const input = document.getElementById(btn.dataset.pw);
        if (input) input.type = "password";
        btn.innerHTML = Icons.svg("eye");
        btn.setAttribute("aria-label", "Show password");
      });
    },

    setAuthTab(tab) {
      const isLogin = tab !== "signup";
      document.querySelectorAll(".auth-tab").forEach(t => t.classList.toggle("active", (t.dataset.authtab === "signup") === !isLogin));
      document.querySelector(".auth-tabs").dataset.active = isLogin ? "login" : "signup";
      document.getElementById("loginForm").hidden = !isLogin;
      document.getElementById("signupForm").hidden = isLogin;
      document.getElementById("loginError").textContent = "";
      document.getElementById("signupError").textContent = "";
      document.querySelectorAll(".input-wrap.invalid").forEach(w => w.classList.remove("invalid"));
      this._resetPwToggles();
      const focusEl = isLogin ? document.getElementById("loginId") : document.getElementById("signupUser");
      setTimeout(() => { try { focusEl.focus({ preventScroll: true }); } catch (e) {} }, 60);
    },

    _setLoading(btn, loading) {
      const spin = btn.querySelector(".spin-ring");
      if (spin) spin.hidden = !loading;
      btn.disabled = loading;
      btn.style.opacity = loading ? "0.82" : "";
    },

    _showFormError(id, msg, inputs) {
      const err = document.getElementById(id);
      err.innerHTML = msg ? `<span>${msg}</span>` : "";
      err.classList.remove("show");
      void err.offsetWidth;
      if (msg) err.classList.add("show");
      (inputs || []).forEach(inp => {
        const wrap = inp.closest(".input-wrap");
        if (!wrap) return;
        wrap.classList.remove("invalid");
        if (msg) { void wrap.offsetWidth; wrap.classList.add("invalid"); }
      });
    },

    async _handleLogin(e) {
      e.preventDefault();
      const idEl = document.getElementById("loginId"), pwEl = document.getElementById("loginPass");
      const btn = document.getElementById("loginSubmit");
      const id = idEl.value.trim(), pw = pwEl.value;
      if (!id || !pw) {
        this._showFormError("loginError", "Enter your username/email and password.", [!id && idEl, !pw && pwEl].filter(Boolean));
        return;
      }
      this._showFormError("loginError", "", []);
      this._setLoading(btn, true);
      try {
        const rec = await Store.login(id, pw);
        this._setLoading(btn, false);
        pwEl.value = "";
        this._enterApp(`Welcome back, ${rec.username}!`);
      } catch (err) {
        this._setLoading(btn, false);
        this._showFormError("loginError", err.message || "Could not log in.", [pwEl]);
        pwEl.select();
      }
    },

    async _handleSignup(e) {
      e.preventDefault();
      const userEl = document.getElementById("signupUser"), emailEl = document.getElementById("signupEmail");
      const pwEl = document.getElementById("signupPass"), cfEl = document.getElementById("signupConfirm");
      const btn = document.getElementById("signupSubmit");
      const username = userEl.value.trim(), email = emailEl.value.trim(), pw = pwEl.value, cf = cfEl.value;
      const bad = [];
      if (!/^[A-Za-z0-9_]{3,16}$/.test(username)) bad.push(userEl);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) bad.push(emailEl);
      if (pw.length < 6) bad.push(pwEl);
      if (cf !== pw || !cf) bad.push(cfEl);
      if (bad.length) {
        const msg = bad.includes(userEl) ? "Username needs 3–16 letters, numbers or underscores."
          : bad.includes(emailEl) ? "Enter a valid email address."
          : bad.includes(pwEl) ? "Password must be at least 6 characters."
          : "Passwords do not match — try again.";
        this._showFormError("signupError", msg, bad);
        return;
      }
      this._showFormError("signupError", "", []);
      this._setLoading(btn, true);
      try {
        const rec = await Store.signup({ username, email, password: pw });
        this._setLoading(btn, false);
        document.getElementById("signupForm").reset();
        this._updatePwMeter("");
        this.burstConfetti(46);
        this._enterApp(`Welcome to Blockwave, ${rec.username}! 500 coins + 10 gems added to your account.`);
      } catch (err) {
        this._setLoading(btn, false);
        this._showFormError("signupError", err.message || "Could not create account.", []);
      }
    },

    _updatePwMeter(pw) {
      const meter = document.querySelector(".pw-meter");
      const label = document.getElementById("pwLabel");
      let score = 0;
      if (pw.length >= 6) score++;
      if (pw.length >= 10) score++;
      if (/[A-Z]/.test(pw) && /[a-z]/.test(pw) || /\d/.test(pw) && pw.length >= 8) score++;
      if (/[^A-Za-z0-9]/.test(pw) && pw.length >= 8) score++;
      if (!pw) score = 0;
      meter.dataset.score = String(score);
      label.textContent = !pw ? "Password strength" : ["Too short", "Weak", "Fair", "Good", "Strong"][score];
    },

    _enterApp(greeting) {
      document.getElementById("authScreen").classList.add("hidden");
      document.getElementById("appShell").classList.remove("hidden");
      this.view = "home";
      if (greeting) setTimeout(() => { if (Store.current) this.toast(greeting, "success", "sparkles"); }, 380);
      this.refreshAll();
      if (window.Multiplayer) window.Multiplayer.connectLobby();
      this.go("home");
      window.Rewards.startTicker();
      if (!this._welcomeShown && Store.state && window.Rewards.status().canClaim) {
        this._welcomeShown = true;
        setTimeout(() => {
          if (Store.current && window.Rewards.status().canClaim) this.toast("Daily reward is ready — open the Daily Rewards tab!", "gold", "gift");
        }, 1900);
      }
    },

    showAuth() {
      document.getElementById("appShell").classList.add("hidden");
      document.getElementById("authScreen").classList.remove("hidden");
      this.closeProfile();
      document.querySelectorAll(".input-wrap.invalid").forEach(w => w.classList.remove("invalid"));
      const loginErr = document.getElementById("loginError"), signupErr = document.getElementById("signupError");
      if (loginErr) loginErr.textContent = "";
      if (signupErr) signupErr.textContent = "";
      const look = Avatar.lookFor({});
      Avatar.render(document.getElementById("authAvatar"), look);
      this.setAuthTab("login");
    },

    logout() {
      if (window.Multiplayer) { window.Multiplayer.leaveRoom(); window.Multiplayer.disconnectLobby(); }
      Store.logout();
      window.Game.onLeave(true);
      this._welcomeShown = false;
      this.view = "home";
      document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === "view-home"));
      document.getElementById("loginPass").value = "";
      this.showAuth();
      this.toast("Logged out — progress saved to your account.", "info", "logout");
    },

    /* -------------------------------- boot ------------------------------ */
    bind() {
      // nav & profile buttons
      document.addEventListener("click", (e) => {
        const nav = e.target.closest("[data-nav]");
        if (nav) { this.go(nav.dataset.nav); return; }
        const pm = e.target.closest("#pmCustomize");
        if (pm) { this.closeProfile(); return; }
      });
      const chip = document.getElementById("profileChip");
      const menu = document.getElementById("profileMenu");
      chip.addEventListener("click", (e) => {
        e.stopPropagation();
        const open = menu.hidden;
        menu.hidden = !open;
        chip.setAttribute("aria-expanded", String(open));
      });
      document.addEventListener("click", (e) => {
        if (!e.target.closest(".profile-wrap")) this.closeProfile();
      });
      document.getElementById("logoutBtn").addEventListener("click", () => this.logout());

      // auth tabs / toggles
      document.querySelectorAll("[data-authtab]").forEach(btn => {
        btn.addEventListener("click", () => this.setAuthTab(btn.dataset.authtab));
      });
      document.querySelectorAll(".pw-toggle").forEach(btn => {
        btn.addEventListener("click", () => {
          const input = document.getElementById(btn.dataset.pw);
          const show = input.type === "password";
          input.type = show ? "text" : "password";
          btn.innerHTML = Icons.svg(show ? "eyeOff" : "eye");
          btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
        });
      });
      const signupPass = document.getElementById("signupPass");
      signupPass.addEventListener("input", () => this._updatePwMeter(signupPass.value));
      document.getElementById("loginForm").addEventListener("submit", (e) => this._handleLogin(e));
      document.getElementById("signupForm").addEventListener("submit", (e) => this._handleSignup(e));

      // clear invalid state on typing
      document.querySelectorAll(".field input").forEach(inp => {
        inp.addEventListener("input", () => {
          const wrap = inp.closest(".input-wrap");
          if (wrap) wrap.classList.remove("invalid");
        });
      });

      // keyboard
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") this.closeProfile();
      });

      // reactive state saves
      window.addEventListener("bw:state", () => {
        if (Store.current && this.view) this.refreshAll();
      });
      window.addEventListener("bw:games", () => {
        if (Store.current) this.renderHomePlatform();
      });
      window.addEventListener("bw:presence", () => {
        if (Store.current && this.view === "home") this.renderHomePlatform();
      });
      window.addEventListener("bw:requests", () => {
        if (Store.current) this.renderFriendRequests();
      });
      const openMsgBtn = document.getElementById("openMessagesBtn");
      if (openMsgBtn) openMsgBtn.addEventListener("click", () => this.openChat());
      const openInboxBtn = document.getElementById("inboxToggleBtn");
      if (openInboxBtn) openInboxBtn.addEventListener("click", () => this.openInbox());
      const openInboxBtn2 = document.getElementById("openInboxBtn2");
      if (openInboxBtn2) openInboxBtn2.addEventListener("click", () => this.openInbox());
      const closeInboxBtn = document.getElementById("inboxCloseBtn");
      if (closeInboxBtn) closeInboxBtn.addEventListener("click", () => this.closeInbox());
      const gdCloseBtn = document.getElementById("gdCloseBtn");
      if (gdCloseBtn) gdCloseBtn.addEventListener("click", () => { document.getElementById("gameDetailsModal").hidden = true; });
      const inboxSendForm = document.getElementById("inboxSendForm");
      if (inboxSendForm) {
        inboxSendForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          const inp = document.getElementById("inboxSendInput");
          const res = await Store.sendFriendRequest(inp.value);
          if (res.ok) {
            inp.value = "";
            this.toast(`Friend request sent to ${res.username}!`, "success", "users");
            this.renderInbox();
          } else {
            this.toast(res.message, "error", "info");
          }
        });
      }
      const closeChatBtn = document.getElementById("chatCloseBtn");
      if (closeChatBtn) closeChatBtn.addEventListener("click", () => this.closeChat());
      const chatForm = document.getElementById("chatForm");
      if (chatForm) {
        chatForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          const inp = document.getElementById("chatInput");
          if (!this._chatFriendId || !inp.value.trim()) return;
          const text = inp.value;
          inp.value = "";
          await Store.sendMessage(this._chatFriendId, text);
          this._refreshChat();
        });
      }
      setInterval(() => {
        if (Store.current) {
          if (Store.syncFriendRequests) Store.syncFriendRequests();
          this.refreshUnreadBadges();
        }
      }, 10000);

      // search & genre pills
      const search = document.getElementById("hubSearch");
      if (search) {
        search.addEventListener("input", () => {
          this.searchQuery = search.value;
          if (this.view !== "home") this.go("home");
          this.renderHomePlatform();
        });
      }
      const pills = document.getElementById("genrePills");
      if (pills) {
        pills.addEventListener("click", (e) => {
          const btn = e.target.closest("[data-genre]");
          if (!btn) return;
          this.genreFilter = btn.dataset.genre;
          pills.querySelectorAll(".genre-pill").forEach(p => p.classList.toggle("active", p === btn));
          this.renderHomePlatform();
        });
      }
      const addFriendForm = document.getElementById("addFriendForm");
      if (addFriendForm) {
        addFriendForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          const inp = document.getElementById("addFriendInput");
          const btn = addFriendForm.querySelector("button[type=submit]");
          if (btn) btn.disabled = true;
          try {
            const res = await Store.addFriend(inp.value);
            if (res.ok) {
              inp.value = "";
              this.toast(`Added ${res.username} as a friend!`, "success", "users");
            } else {
              this.toast(res.message, "error", "info");
            }
          } finally {
            if (btn) btn.disabled = false;
          }
        });
      }
    },

    boot() {
      Icons.hydrate();
      window.Catalog.init();
      window.Rewards.init();
      window.Game.init();
      if (window.GamesHub) window.GamesHub.init();
      if (window.InGameUI) window.InGameUI.init();
      if (window.Creator) window.Creator.init();
      if (window.DevConsole) window.DevConsole.init();
      this.renderHomeMaps();
      this.bind();

      // default look on the auth screen before anybody logs in
      Avatar.render(document.getElementById("authAvatar"), Avatar.lookFor({}));

      const finishBoot = (restored) => {
        if (restored) {
          document.getElementById("authScreen").classList.add("hidden");
          document.getElementById("appShell").classList.remove("hidden");
          this.refreshAll();
          if (window.Multiplayer) window.Multiplayer.connectLobby();
          window.Rewards.startTicker();
          this.toast(`Welcome back, ${restored.username}!`, "info", "sparkles");
        } else {
          this.showAuth();
        }
      };

      if (Store.restoreSessionAsync) {
        Store.restoreSessionAsync().then(finishBoot).catch(() => this.showAuth());
      } else {
        finishBoot(Store.restoreSession());
      }
    }
  };

  window.App = App;
  App.boot();
})();
