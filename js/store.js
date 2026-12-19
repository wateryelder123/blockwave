/* Blockwave accounts, real-time cloud datastore (Supabase) + local cache. */
(function () {
  "use strict";

  const STATE_PREFIX = "blockwave_state_v1_";
  const USER_GAMES_KEY = "blockwave_user_games_v1";

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage full */ }
  }
  function sb() { return (window.BWCloud && window.BWCloud.client) || null; }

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
    if (!Array.isArray(out.friends)) out.friends = [];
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

  function rowToState(row, localFallback) {
    const base = normalize(localFallback);
    if (!row) return base;
    return normalize({
      coins: row.coins,
      gems: row.gems,
      owned: row.owned || [],
      equipped: row.equipped || {},
      streak: row.streak || 0,
      lastClaim: row.last_claim || null,
      best: row.best || {},
      runs: row.runs || 0,
      wins: row.wins || 0,
      coinsEarned: row.coins_earned || 0,
      createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
      simUpgrades: row.sim_upgrades || base.simUpgrades,
      tycoon: row.tycoon || base.tycoon,
      obbyBest: row.obby_best || base.obbyBest,
      recentGames: row.recent_games || [],
      friends: base.friends,
      devFlags: base.devFlags
    });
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

  function gameRowToObj(r) {
    return {
      id: r.id,
      ownerId: r.owner_id,
      author: r.author,
      title: r.title,
      desc: r.description || "",
      genre: r.genre || "obby",
      mode: r.mode || "obby",
      theme: r.theme || "sunset",
      accent: r.accent || "#7a5cff",
      gravity: r.gravity || 1,
      jumpPower: r.jump_power || 1.05,
      rewardCoins: r.reward_coins || 45,
      rewardGems: r.reward_gems || 1,
      plays: r.plays || 0,
      likes: r.likes || 0,
      published: r.published !== false,
      objects: Array.isArray(r.objects) ? r.objects : [],
      createdAt: r.created_at ? new Date(r.created_at).getTime() : Date.now(),
      updatedAt: r.updated_at ? new Date(r.updated_at).getTime() : Date.now()
    };
  }

  const Store = {
    current: null,     // { id, username, email, createdAt }
    state: null,
    isAdmin: false,    // Loaded strictly from Supabase public.profiles.is_admin!
    _friendRecords: [],
    _incomingRequests: [],
    _outgoingRequests: [],
    _cloudGames: null,
    _saveTimer: null,

    _key() { return STATE_PREFIX + (this.current ? this.current.username.toLowerCase() : "guest"); },

    /* ------------------------- cloud session ----------------------------- */
    async restoreSessionAsync() {
      const client = sb();
      if (!client) return null;
      const { data, error } = await client.auth.getSession();
      if (error || !data || !data.session || !data.session.user) {
        this.current = null; this.state = null; this.isAdmin = false;
        return null;
      }
      await this._loadProfile(data.session.user);
      await Promise.all([this.syncFriends(), this.syncFriendRequests(), this.syncGames()]);
      return this.current;
    },

    restoreSession() { return null; },

    async _loadProfile(user) {
      const client = sb();
      const { data: prof } = await client
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (!prof) {
        const fallbackName = (user.user_metadata && user.user_metadata.username) || (user.email || "user").split("@")[0].replace(/[^A-Za-z0-9_]/g, "").slice(0, 16) || "Bloxer";
        const newRow = { id: user.id, username: fallbackName, email: user.email };
        const { data: created } = await client.from("profiles").insert(newRow).select().maybeSingle();
        if (created) {
          this.current = { id: user.id, username: created.username, email: created.email || user.email, createdAt: new Date(created.created_at).getTime() };
          this.isAdmin = !!created.is_admin;
          this.state = rowToState(created, null);
        } else {
          this.current = { id: user.id, username: fallbackName, email: user.email, createdAt: Date.now() };
          this.isAdmin = false;
          this.state = defaultState();
        }
      } else {
        this.current = { id: user.id, username: prof.username, email: prof.email || user.email, createdAt: new Date(prof.created_at).getTime() };
        this.isAdmin = !!prof.is_admin;
        this.state = rowToState(prof, readJSON(STATE_PREFIX + prof.username.toLowerCase(), null));
      }
      writeJSON(this._key(), this.state);
      if (window.DevConsole) window.DevConsole.syncAccess();
    },

    async signup({ username, email, password }) {
      const client = sb();
      if (!client) throw new Error("Cloud datastore is not available right now. Please refresh.");
      username = String(username || "").trim();
      email = String(email || "").trim().toLowerCase();
      password = String(password || "");

      if (!/^[A-Za-z0-9_]{3,16}$/.test(username))
        throw new Error("Username must be 3–16 characters (letters, numbers, underscores).");
      if (window.BWFilter && !window.BWFilter.isUsernameAllowed(username))
        throw new Error("That username is not allowed by Blockwave's safety filter.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        throw new Error("Please enter a valid email address.");
      if (password.length < 6)
        throw new Error("Password must be at least 6 characters long.");

      // Global case-insensitive username uniqueness check!
      const { data: existing } = await client
        .from("profiles")
        .select("id")
        .ilike("username", username)
        .maybeSingle();
      if (existing) throw new Error("That username is already taken! Usernames cannot be reused.");

      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: { data: { username } }
      });
      if (error) throw new Error(error.message || "Could not create account.");
      if (!data.session) {
        throw new Error("Account created! Please check your email to confirm (or disable 'Confirm email' in Supabase Auth settings for instant sign-in).");
      }

      // Create global profile row
      const { error: pErr } = await client.from("profiles").insert({
        id: data.user.id,
        username,
        email
      });
      if (pErr && !String(pErr.message || "").includes("duplicate")) {
        throw new Error(pErr.message || "Could not create player profile.");
      }

      await this._loadProfile(data.user);
      await Promise.all([this.syncFriends(), this.syncFriendRequests(), this.syncGames()]);
      return this.current;
    },

    async login(identifier, password) {
      const client = sb();
      if (!client) throw new Error("Cloud datastore is not available right now. Please refresh.");
      identifier = String(identifier || "").trim();
      password = String(password || "");

      let email = identifier;
      if (!identifier.includes("@")) {
        const { data: prof } = await client
          .from("profiles")
          .select("email, username")
          .ilike("username", identifier)
          .maybeSingle();
        if (!prof || !prof.email) throw new Error(`No account found with username "${identifier}".`);
        email = prof.email;
      }

      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message || "Incorrect email/username or password.");
      await this._loadProfile(data.user);
      await Promise.all([this.syncFriends(), this.syncFriendRequests(), this.syncGames()]);
      return this.current;
    },

    async logout() {
      const client = sb();
      if (client) {
        try { await client.auth.signOut(); } catch (e) {}
      }
      this.current = null;
      this.state = null;
      this.isAdmin = false;
      this._friendRecords = [];
      this._incomingRequests = [];
      this._outgoingRequests = [];
      if (window.DevConsole) window.DevConsole.syncAccess();
    },

    save() {
      if (!this.current || !this.state) return;
      writeJSON(this._key(), this.state);
      window.dispatchEvent(new CustomEvent("bw:state", { detail: { source: "save" } }));
      this._queueCloudSave();
    },

    _queueCloudSave() {
      if (!sb() || !this.current || !this.state) return;
      if (this._saveTimer) clearTimeout(this._saveTimer);
      this._saveTimer = setTimeout(() => this.flushCloudSave(), 450);
    },

    async flushCloudSave() {
      const client = sb();
      if (!client || !this.current || !this.state) return;
      const st = this.state;
      try {
        await client.from("profiles").update({
          coins: st.coins,
          gems: st.gems,
          owned: st.owned,
          equipped: st.equipped,
          streak: st.streak,
          last_claim: st.lastClaim,
          best: st.best,
          runs: st.runs,
          wins: st.wins,
          coins_earned: st.coinsEarned || 0,
          sim_upgrades: st.simUpgrades,
          tycoon: st.tycoon,
          obby_best: st.obbyBest,
          recent_games: st.recentGames
        }).eq("id", this.current.id);
      } catch (e) {
        console.warn("Cloud save error:", e);
      }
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

    /* ------------------------------ friends (cloud!) ----------------------------- */
    async syncFriends() {
      const client = sb();
      if (!client || !this.current) { this._friendRecords = []; return []; }
      try {
        const { data: rows } = await client
          .from("friends")
          .select("friend_id")
          .eq("user_id", this.current.id);
        const ids = (rows || []).map(r => r.friend_id);
        if (!ids.length) {
          this._friendRecords = [];
          this.state.friends = [];
          window.dispatchEvent(new CustomEvent("bw:state", { detail: { source: "friends" } }));
          return [];
        }
        const { data: profs } = await client
          .from("profiles")
          .select("id, username, equipped")
          .in("id", ids);
        this._friendRecords = (profs || []).map(p => ({
          id: p.id,
          username: p.username,
          equipped: p.equipped || {}
        }));
        this.state.friends = this._friendRecords.map(f => f.username.toLowerCase());
        window.dispatchEvent(new CustomEvent("bw:state", { detail: { source: "friends" } }));
        return this._friendRecords;
      } catch (e) {
        console.warn("Friend sync failed:", e);
        return this._friendRecords;
      }
    },

    async syncFriendRequests() {
      const client = sb();
      if (!client || !this.current) { this._incomingRequests = []; this._outgoingRequests = []; return; }
      try {
        const { data: rows } = await client
          .from("friend_requests")
          .select("id, from_id, to_id, status, created_at")
          .eq("status", "pending")
          .or(`to_id.eq.${this.current.id},from_id.eq.${this.current.id}`);
        const list = rows || [];
        const needIds = Array.from(new Set(list.flatMap(r => [r.from_id, r.to_id])));
        let profMap = {};
        if (needIds.length) {
          const { data: profs } = await client.from("profiles").select("id, username, equipped").in("id", needIds);
          (profs || []).forEach(p => { profMap[p.id] = p; });
        }
        this._incomingRequests = list
          .filter(r => r.to_id === this.current.id)
          .map(r => ({ id: r.id, fromId: r.from_id, username: (profMap[r.from_id] && profMap[r.from_id].username) || "Player", equipped: (profMap[r.from_id] && profMap[r.from_id].equipped) || {} }));
        this._outgoingRequests = list
          .filter(r => r.from_id === this.current.id)
          .map(r => ({ id: r.id, toId: r.to_id, username: (profMap[r.to_id] && profMap[r.to_id].username) || "Player" }));
        window.dispatchEvent(new CustomEvent("bw:requests", {}));
      } catch (e) {
        console.warn("Request sync error:", e);
      }
    },

    getIncomingRequests() { return this._incomingRequests || []; },
    getOutgoingRequests() { return this._outgoingRequests || []; },

    async addFriend(username) {
      return this.sendFriendRequest(username);
    },

    async sendFriendRequest(username) {
      const client = sb();
      if (!client || !this.current || !this.state) return { ok: false, message: "Log in first." };
      const target = String(username || "").trim();
      if (!target) return { ok: false, message: "Enter a username." };
      if (target.toLowerCase() === this.current.username.toLowerCase())
        return { ok: false, message: "You cannot add yourself." };

      const { data: prof, error } = await client
        .from("profiles")
        .select("id, username, equipped")
        .ilike("username", target)
        .maybeSingle();
      if (error) return { ok: false, message: error.message };
      if (!prof) return { ok: false, message: `No player named "${target}" found.` };

      if (this._friendRecords.some(f => f.id === prof.id))
        return { ok: false, message: `${prof.username} is already your friend.` };
      if (this._outgoingRequests.some(r => r.toId === prof.id))
        return { ok: false, message: `Friend request to ${prof.username} is already pending.` };
      if (this._incomingRequests.some(r => r.fromId === prof.id))
        return { ok: false, message: `${prof.username} already sent you a request — accept it below!` };

      const { error: insErr } = await client
        .from("friend_requests")
        .insert({ from_id: this.current.id, to_id: prof.id, status: "pending" });
      if (insErr) return { ok: false, message: insErr.message || "Could not send request." };

      await this.syncFriendRequests();
      return { ok: true, username: prof.username };
    },

    async acceptFriendRequest(reqId) {
      const client = sb();
      if (!client || !this.current) return { ok: false };
      const { error } = await client.rpc("accept_friend_request", { req_id: reqId });
      if (error) {
        const req = this._incomingRequests.find(r => r.id === reqId);
        if (req) {
          await client.from("friends").upsert({ user_id: this.current.id, friend_id: req.fromId });
          await client.from("friend_requests").delete().eq("id", reqId);
        }
      }
      await Promise.all([this.syncFriends(), this.syncFriendRequests()]);
      return { ok: true };
    },

    async declineFriendRequest(reqId) {
      const client = sb();
      if (!client || !this.current) return;
      await client.from("friend_requests").delete().eq("id", reqId);
      await this.syncFriendRequests();
    },

    async getUnreadCounts() {
      const client = sb();
      if (!client || !this.current) return {};
      try {
        const readMap = readJSON("blockwave_msg_read_v1_" + this.current.id, {});
        const { data } = await client
          .from("messages")
          .select("from_id, created_at")
          .eq("to_id", this.current.id)
          .order("created_at", { ascending: false })
          .limit(100);
        const counts = {};
        (data || []).forEach(m => {
          const lastRead = readMap[m.from_id] || 0;
          if (new Date(m.created_at).getTime() > lastRead) {
            counts[m.from_id] = (counts[m.from_id] || 0) + 1;
          }
        });
        return counts;
      } catch (e) { return {}; }
    },
    markThreadRead(friendId) {
      if (!this.current || !friendId) return;
      const key = "blockwave_msg_read_v1_" + this.current.id;
      const readMap = readJSON(key, {});
      readMap[friendId] = Date.now();
      writeJSON(key, readMap);
    },
    async loadMessages(friendId) {
      const client = sb();
      if (!client || !this.current || !friendId) return [];
      const { data } = await client
        .from("messages")
        .select("id, from_id, to_id, body, created_at")
        .or(`and(from_id.eq.${this.current.id},to_id.eq.${friendId}),and(from_id.eq.${friendId},to_id.eq.${this.current.id})`)
        .order("created_at", { ascending: true })
        .limit(80);
      return data || [];
    },

    async sendMessage(friendId, body) {
      const client = sb();
      let text = String(body || "").trim().slice(0, 500);
      if (window.BWFilter) text = window.BWFilter.cleanText(text);
      if (!client || !this.current || !friendId || !text) return null;
      const { data, error } = await client
        .from("messages")
        .insert({ from_id: this.current.id, to_id: friendId, body: text })
        .select()
        .single();
      if (error) return null;
      return data;
    },

    async removeFriend(username) {
      const client = sb();
      if (!this.current) return;
      const target = this._friendRecords.find(f => f.username.toLowerCase() === String(username || "").toLowerCase());
      if (client && target) {
        await client.from("friends").delete().eq("user_id", this.current.id).eq("friend_id", target.id);
      }
      this._friendRecords = this._friendRecords.filter(f => f.username.toLowerCase() !== String(username || "").toLowerCase());
      if (this.state) this.state.friends = this._friendRecords.map(f => f.username.toLowerCase());
      this.save();
    },

    getFriendRecords() {
      return this._friendRecords || [];
    },

    /* ------------------------- user-created games (cloud!) ----------------------- */
    async syncGames() {
      const client = sb();
      if (!client) return this.getUserGames();
      try {
        const { data } = await client
          .from("user_games")
          .select("*")
          .order("updated_at", { ascending: false });
        const cloud = (data || []).map(gameRowToObj);
        this._cloudGames = cloud.length ? cloud : starterUserGames();
        writeJSON(USER_GAMES_KEY, this._cloudGames);
        window.dispatchEvent(new CustomEvent("bw:games", { detail: { source: "cloud" } }));
        return this._cloudGames;
      } catch (e) {
        return this.getUserGames();
      }
    },

    getUserGames() {
      if (Array.isArray(this._cloudGames)) return this._cloudGames;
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
      const now = Date.now();
      const rec = Object.assign({
        id: "ug_" + now.toString(36) + "_" + Math.random().toString(36).slice(2, 6),
        ownerId: this.current ? this.current.id : null,
        title: "Untitled Game",
        author: this.current ? this.current.username : "Guest",
        desc: "A custom Blockwave creation.",
        genre: "obby",
        mode: "obby",
        theme: "sunset",
        accent: "#7a5cff",
        gravity: 1,
        jumpPower: 1.05,
        rewardCoins: 45,
        rewardGems: 1,
        plays: 0,
        likes: 0,
        published: true,
        objects: [],
        createdAt: now,
        updatedAt: now
      }, game || {});
      rec.updatedAt = now;

      const list = this.getUserGames().slice();
      const idx = list.findIndex(g => g.id === rec.id);
      if (idx >= 0) list[idx] = rec;
      else list.unshift(rec);
      this._cloudGames = list;
      writeJSON(USER_GAMES_KEY, list);
      window.dispatchEvent(new CustomEvent("bw:games", { detail: { id: rec.id } }));

      const client = sb();
      if (client && this.current) {
        client.from("user_games").upsert({
          id: rec.id,
          owner_id: this.current.id,
          author: rec.author,
          title: rec.title,
          description: rec.desc,
          genre: rec.genre,
          mode: rec.mode,
          theme: rec.theme,
          accent: rec.accent,
          gravity: rec.gravity,
          jump_power: rec.jumpPower,
          reward_coins: rec.rewardCoins,
          reward_gems: rec.rewardGems,
          plays: rec.plays,
          likes: rec.likes,
          published: rec.published,
          objects: rec.objects,
          updated_at: new Date(now).toISOString()
        }).then(() => {}).catch(e => console.warn("Game save error:", e));
      }
      return rec;
    },

    deleteUserGame(id) {
      const list = this.getUserGames().filter(g => g.id !== id);
      this._cloudGames = list;
      writeJSON(USER_GAMES_KEY, list);
      if (this.state && Array.isArray(this.state.recentGames)) {
        this.state.recentGames = this.state.recentGames.filter(gid => gid !== id);
        this.save();
      }
      const client = sb();
      if (client && this.current) {
        client.from("user_games").delete().eq("id", id).eq("owner_id", this.current.id).then(() => {});
      }
      window.dispatchEvent(new CustomEvent("bw:games", { detail: { deleted: id } }));
    },

    bumpUserGamePlays(id) {
      const list = this.getUserGames();
      const g = list.find(x => x.id === id);
      if (g) {
        g.plays = (g.plays || 0) + 1;
        this._cloudGames = list;
        writeJSON(USER_GAMES_KEY, list);
        const client = sb();
        if (client) client.from("user_games").update({ plays: g.plays }).eq("id", id).then(() => {});
      }
    },

    likeUserGame(id) {
      const list = this.getUserGames();
      const g = list.find(x => x.id === id);
      if (g) {
        g.likes = (g.likes || 0) + 1;
        this._cloudGames = list;
        writeJSON(USER_GAMES_KEY, list);
        const client = sb();
        if (client) client.from("user_games").update({ likes: g.likes }).eq("id", id).then(() => {});
        window.dispatchEvent(new CustomEvent("bw:games", { detail: { liked: id } }));
        return g.likes;
      }
      return 0;
    },

    /* --------------------------- catalog helpers -------------------------- */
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
