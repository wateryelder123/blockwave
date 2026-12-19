/* Blockwave accounts + per-user progress saved in localStorage. */
(function () {
  "use strict";

  const USERS_KEY = "blockwave_users_v1";
  const SESSION_KEY = "blockwave_session_v1";
  const STATE_PREFIX = "blockwave_state_v1_";
  const USER_GAMES_KEY = "blockwave_user_games_v1";

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage full / blocked */ }
  }

  function defaultState() {
    return {
      coins: 500, gems: 10, owned: [], equipped: {},
      streak: 0, lastClaim: null, best: {},
      runs: 0, wins: 0, coinsEarned: 0, createdAt: Date.now(), welcome: true,
      friends: [],
      simUpgrades: { value: 0, speed: 0, magnet: 0, luck: 0 },
      tycoon: { droppers: { coin: 0, fast: 0, gem: 0, mega: 0 }, totalMinted: 0 },
      obbyBest: { time: null, clears: 0 },
      recentGames: [],
      devFlags: { godMode: false, speedBoost: 1, infiniteJump: false }
    };
  }

  function normalize(state) {
    const base = defaultState();
    const out = Object.assign(base, state || {});
    if (!Array.isArray(out.owned)) out.owned = [];
    if (!out.equipped || typeof out.equipped !== "object") out.equipped = {};
    if (!out.best || typeof out.best !== "object") out.best = {};
    if (!Array.isArray(out.friends)) out.friends = base.friends;
    out.simUpgrades = Object.assign({ value: 0, speed: 0, magnet: 0, luck: 0 }, out.simUpgrades || {});
    out.tycoon = Object.assign({ droppers: {}, totalMinted: 0 }, out.tycoon || {});
    out.tycoon.droppers = Object.assign({ coin: 0, fast: 0, gem: 0, mega: 0 }, out.tycoon.droppers || {});
    out.obbyBest = Object.assign({ time: null, clears: 0 }, out.obbyBest || {});
    if (!Array.isArray(out.recentGames)) out.recentGames = [];
    out.devFlags = Object.assign({ godMode: false, speedBoost: 1, infiniteJump: false }, out.devFlags || {});
    out.coins = Math.max(0, Math.floor(Number(out.coins) || 0));
    out.gems = Math.max(0, Math.floor(Number(out.gems) || 0));
    out.streak = Math.max(0, Math.floor(Number(out.streak) || 0));
    return out;
  }

  function starterUserGames() {
    return [
      {
        id: "ug_starter_neon_run",
        title: "Neon Bounce Park",
        author: "WaveRider",
        desc: "A bouncy starter obby built in Blockwave Studio! Hit the spring pads and dodge the lava floor.",
        genre: "obby",
        mode: "obby",
        theme: "neon",
        accent: "#ff7ae6",
        gravity: 1,
        jumpPower: 1.05,
        rewardCoins: 45,
        rewardGems: 1,
        plays: 142,
        likes: 128,
        published: true,
        createdAt: Date.now() - 86400000 * 2,
        updatedAt: Date.now() - 86400000,
        objects: [
          { type: "plat", x: 30, y: 460, w: 170, h: 22 },
          { type: "spawn", x: 85, y: 420 },
          { type: "bounce", x: 250, y: 440, w: 96, h: 18 },
          { type: "coin", x: 298, y: 310 },
          { type: "plat", x: 390, y: 290, w: 130, h: 20 },
          { type: "gem", x: 455, y: 252 },
          { type: "lava", x: 220, y: 525, w: 540, h: 35 },
          { type: "moving", x: 560, y: 250, w: 110, h: 20, amp: 55, spd: 1.6 },
          { type: "coin", x: 615, y: 210 },
          { type: "plat", x: 740, y: 210, w: 170, h: 22 },
          { type: "goal", x: 825, y: 162 }
        ]
      }
    ];
  }

  const Store = {
    current: null,       // { username, email, createdAt }
    state: null,
    _key() { return STATE_PREFIX + (this.current ? this.current.username.toLowerCase() : "guest"); },

    users() { return readJSON(USERS_KEY, {}); },

    /* ------------------------- password hashing ------------------------- */
    _salt() {
      if (window.crypto && crypto.getRandomValues) {
        const a = new Uint8Array(12); crypto.getRandomValues(a);
        return Array.from(a, b => b.toString(16).padStart(2, "0")).join("");
      }
      return Math.random().toString(36).slice(2) + Date.now().toString(36);
    },
    async _hash(password, salt) {
      const text = salt + "::blockwave::" + password;
      if (window.crypto && crypto.subtle) {
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
        return Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, "0")).join("");
      }
      // Fallback for non-secure contexts (very old browsers)
      let h1 = 0x811c9dc5, h2 = 0x1000193;
      for (let i = 0; i < text.length; i++) {
        h1 = Math.imul(h1 ^ text.charCodeAt(i), 0x01000193) >>> 0;
        h2 = Math.imul(h2 + text.charCodeAt(i), 0x85ebca6b) >>> 0;
      }
      return "fb" + h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
    },

    /* ------------------------------ session ----------------------------- */
    restoreSession() {
      const sess = readJSON(SESSION_KEY, null);
      if (!sess || !sess.username) { this.current = null; this.state = null; return null; }
      const rec = this.users()[sess.username.toLowerCase()];
      if (!rec) { localStorage.removeItem(SESSION_KEY); return null; }
      this.current = { username: rec.username, email: rec.email, createdAt: rec.createdAt };
      this.state = normalize(readJSON(this._key(), null));
      return this.current;
    },

    async signup({ username, email, password }) {
      username = String(username || "").trim();
      email = String(email || "").trim();
      password = String(password || "");
      if (!/^[A-Za-z0-9_]{3,16}$/.test(username))
        throw new Error("Username must be 3–16 characters (letters, numbers, underscores).");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        throw new Error("Please enter a valid email address.");
      if (password.length < 6)
        throw new Error("Password must be at least 6 characters long.");
      const users = this.users();
      const key = username.toLowerCase();
      if (users[key]) throw new Error("That username is already taken. Try another one.");
      if (Object.values(users).some(u => u.email.toLowerCase() === email.toLowerCase()))
        throw new Error("An account with that email already exists. Try logging in.");
      const salt = this._salt();
      const hash = await this._hash(password, salt);
      users[key] = {
        username, email, salt, hash, createdAt: Date.now(),
        stats: { logins: 1, lastLogin: Date.now() }
      };
      writeJSON(USERS_KEY, users);
      localStorage.setItem(SESSION_KEY, JSON.stringify({ username: key }));
      this.current = { username, email, createdAt: users[key].createdAt };
      this.state = defaultState();
      this.save();
      return this.current;
    },

    async login(identifier, password) {
      identifier = String(identifier || "").trim();
      password = String(password || "");
      const users = this.users();
      const key = identifier.toLowerCase();
      let rec = users[key];
      if (!rec) rec = Object.values(users).find(u => u.email.toLowerCase() === key);
      if (!rec) throw new Error("No account found with that username or email.");
      const hash = await this._hash(password, rec.salt);
      if (hash !== rec.hash) throw new Error("Incorrect password. Please try again.");
      rec.stats = Object.assign({ logins: 0, lastLogin: 0 }, rec.stats, {
        logins: ((rec.stats && rec.stats.logins) || 0) + 1, lastLogin: Date.now()
      });
      users[rec.username.toLowerCase()] = rec;
      writeJSON(USERS_KEY, users);
      localStorage.setItem(SESSION_KEY, JSON.stringify({ username: rec.username.toLowerCase() }));
      this.current = { username: rec.username, email: rec.email, createdAt: rec.createdAt };
      this.state = normalize(readJSON(this._key(), null));
      return rec;
    },

    logout() {
      localStorage.removeItem(SESSION_KEY);
      this.current = null;
      this.state = null;
    },

    save() {
      if (!this.current || !this.state) return;
      writeJSON(this._key(), this.state);
      window.dispatchEvent(new CustomEvent("bw:state", { detail: { source: "save" } }));
    },

    /* --------------------------- state helpers -------------------------- */
    addCurrency(coins, gems) {
      if (!this.state) return;
      this.state.coins = Math.max(0, this.state.coins + Math.floor(coins || 0));
      this.state.gems = Math.max(0, this.state.gems + Math.floor(gems || 0));
      this.save();
    },
    setCurrency(coins, gems) {
      if (!this.state) return;
      if (coins != null) this.state.coins = Math.max(0, Math.floor(Number(coins) || 0));
      if (gems != null) this.state.gems = Math.max(0, Math.floor(Number(gems) || 0));
      this.save();
    },
    recordRecent(gameId) {
      if (!this.state || !gameId) return;
      this.state.recentGames = [gameId].concat(this.state.recentGames.filter(id => id !== gameId)).slice(0, 8);
      this.save();
    },
    /* ------------------------------ friends ----------------------------- */
    addFriend(username) {
      if (!this.current || !this.state) return { ok: false, message: "Log in first." };
      const target = String(username || "").trim();
      if (!target) return { ok: false, message: "Enter a username." };
      const key = target.toLowerCase();
      if (key === this.current.username.toLowerCase())
        return { ok: false, message: "You cannot add yourself." };
      const users = this.users();
      const rec = users[key];
      if (!rec) return { ok: false, message: `No user named "${target}" found in this browser's datastore.` };
      if (!Array.isArray(this.state.friends)) this.state.friends = [];
      if (this.state.friends.includes(key))
        return { ok: false, message: `${rec.username} is already your friend.` };
      this.state.friends.push(key);
      this.save();
      return { ok: true, username: rec.username };
    },
    removeFriend(username) {
      if (!this.state || !Array.isArray(this.state.friends)) return;
      const key = String(username || "").toLowerCase();
      this.state.friends = this.state.friends.filter(f => f !== key);
      this.save();
    },
    getFriendRecords() {
      if (!this.state || !Array.isArray(this.state.friends)) return [];
      const users = this.users();
      return this.state.friends.map(key => {
        const rec = users[key];
        if (!rec) return null;
        const st = readJSON(STATE_PREFIX + key, null);
        return { username: rec.username, equipped: (st && st.equipped) || {} };
      }).filter(Boolean);
    },
    /* ------------------------- user-created games ----------------------- */
    getUserGames() {
      const saved = readJSON(USER_GAMES_KEY, null);
      if (!Array.isArray(saved)) {
        const seed = starterUserGames();
        writeJSON(USER_GAMES_KEY, seed);
        return seed;
      }
      return saved;
    },
    getUserGame(id) {
      return this.getUserGames().find(g => g.id === id) || null;
    },
    saveUserGame(game) {
      const list = this.getUserGames();
      const now = Date.now();
      const rec = Object.assign({
        id: "ug_" + now.toString(36) + "_" + Math.random().toString(36).slice(2, 6),
        title: "Untitled Game",
        author: this.current ? this.current.username : "Guest",
        desc: "A custom Blockwave creation.",
        genre: "obby",
        mode: "obby",
        theme: "sunset",
        accent: "#7a5cff",
        gravity: 1,
        jumpPower: 1,
        rewardCoins: 40,
        rewardGems: 1,
        plays: 0,
        likes: 0,
        published: true,
        objects: [],
        createdAt: now,
        updatedAt: now
      }, game || {});
      rec.updatedAt = now;
      const idx = list.findIndex(g => g.id === rec.id);
      if (idx >= 0) list[idx] = rec;
      else list.unshift(rec);
      writeJSON(USER_GAMES_KEY, list);
      window.dispatchEvent(new CustomEvent("bw:games", { detail: { id: rec.id } }));
      return rec;
    },
    deleteUserGame(id) {
      const list = this.getUserGames().filter(g => g.id !== id);
      writeJSON(USER_GAMES_KEY, list);
      if (this.state && Array.isArray(this.state.recentGames)) {
        this.state.recentGames = this.state.recentGames.filter(gid => gid !== id);
        this.save();
      }
      window.dispatchEvent(new CustomEvent("bw:games", { detail: { deleted: id } }));
    },
    bumpUserGamePlays(id) {
      const list = this.getUserGames();
      const g = list.find(x => x.id === id);
      if (g) { g.plays = (g.plays || 0) + 1; writeJSON(USER_GAMES_KEY, list); }
    },
    likeUserGame(id) {
      const list = this.getUserGames();
      const g = list.find(x => x.id === id);
      if (g) { g.likes = (g.likes || 0) + 1; writeJSON(USER_GAMES_KEY, list); window.dispatchEvent(new CustomEvent("bw:games", { detail: { liked: id } })); return g.likes; }
      return 0;
    },
    owns(id) { return !!this.state && this.state.owned.includes(id); },
    equip(itemId) {
      const item = window.BWData.CATALOG.find(i => i.id === itemId);
      if (!item || !this.state || !this.owns(itemId)) return false;
      if (this.state.equipped[item.slot] === itemId) delete this.state.equipped[item.slot];
      else this.state.equipped[item.slot] = itemId;
      this.save();
      return true;
    },
    buy(itemId) {
      const item = window.BWData.CATALOG.find(i => i.id === itemId);
      if (!item || !this.state) return { ok: false, message: "Item not found." };
      if (this.owns(itemId)) return { ok: false, message: "You already own this item." };
      const cur = item.price.currency;
      if (this.state[cur] < item.price.amount)
        return { ok: false, message: `Not enough ${cur}. You need ${item.price.amount - this.state[cur]} more.` };
      this.state[cur] -= item.price.amount;
      this.state.owned.push(itemId);
      if (!this.state.equipped[item.slot]) this.state.equipped[item.slot] = itemId;
      this.save();
      return { ok: true, item };
    }
  };

  window.Store = Store;
})();
