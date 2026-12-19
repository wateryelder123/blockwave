/* Blockwave Realtime Multiplayer (Supabase Presence + Broadcast). */
(function () {
  "use strict";

  const sb = () => (window.BWCloud && window.BWCloud.client) || null;

  const Multiplayer = {
    lobbyChannel: null,
    roomChannel: null,
    currentRoom: null,
    onlineUsers: {},   // lower(username) -> { id, username, game, gameTitle, ts }
    peers: {},         // id -> { id, username, equipped, x, y, z, yaw, moving, grounded, ts }
    _sendTimer: null,
    _lastState: null,

    /* ---------------------- Global lobby presence ---------------------- */
    connectLobby() {
      const client = sb();
      if (!client || !window.Store || !Store.current) return;
      if (this.lobbyChannel) return;

      const ch = client.channel("blockwave_lobby", {
        config: { presence: { key: Store.current.id } }
      });

      ch.on("presence", { event: "sync" }, () => {
        const state = ch.presenceState();
        const map = {};
        Object.values(state).forEach(entries => {
          (entries || []).forEach(p => {
            if (p && p.username) map[p.username.toLowerCase()] = p;
          });
        });
        this.onlineUsers = map;
        window.dispatchEvent(new CustomEvent("bw:presence", { detail: { online: map } }));
      });

      ch.subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await ch.track({
            id: Store.current.id,
            username: Store.current.username,
            game: this.currentRoom || null,
            gameTitle: this._roomTitle || null,
            equipped: (Store.state && Store.state.equipped) || {}
          });
        }
      });
      this.lobbyChannel = ch;
    },

    disconnectLobby() {
      const client = sb();
      if (this.lobbyChannel && client) {
        try { client.removeChannel(this.lobbyChannel); } catch (e) {}
      }
      this.lobbyChannel = null;
      this.onlineUsers = {};
    },

    async updatePresenceGame(roomKey, gameTitle) {
      if (!this.lobbyChannel || !Store.current) return;
      try {
        await this.lobbyChannel.track({
          id: Store.current.id,
          username: Store.current.username,
          game: roomKey || null,
          gameTitle: gameTitle || null,
          equipped: (Store.state && Store.state.equipped) || {}
        });
      } catch (e) {}
    },

    getOnlineStatus(username) {
      if (!username) return null;
      return this.onlineUsers[String(username).toLowerCase()] || null;
    },

    getPlayingCount(roomKey) {
      let count = 0;
      Object.values(this.onlineUsers || {}).forEach(p => {
        if (p && p.game === roomKey) count++;
      });
      return count;
    },

    /* ------------------------- In-game 3D room ------------------------- */
    joinRoom(roomKey, gameTitle, onPeersChanged) {
      const client = sb();
      if (!client || !Store.current) return;
      if (this.currentRoom === roomKey && this.roomChannel) return;
      this.leaveRoom();

      this.currentRoom = roomKey;
      this._roomTitle = gameTitle || roomKey;
      this.peers = {};
      this.updatePresenceGame(roomKey, this._roomTitle);

      const ch = client.channel("bw_room_" + roomKey, {
        config: {
          broadcast: { self: false },
          presence: { key: Store.current.id }
        }
      });

      ch.on("broadcast", { event: "pos" }, ({ payload }) => {
        if (!payload || !payload.id || payload.id === Store.current.id) return;
        this.peers[payload.id] = Object.assign({}, this.peers[payload.id] || {}, payload, { ts: Date.now() });
        if (typeof onPeersChanged === "function") onPeersChanged(this.peers);
      });

      ch.on("broadcast", { event: "chat" }, ({ payload }) => {
        if (!payload || !payload.text) return;
        const clean = window.BWFilter ? window.BWFilter.cleanText(payload.text) : payload.text;
        window.dispatchEvent(new CustomEvent("bw:gamechat", {
          detail: { username: payload.username || "Player", text: clean, isSelf: payload.id === Store.current.id }
        }));
      });

      ch.on("broadcast", { event: "fish" }, ({ payload }) => {
        if (!payload || !payload.id || payload.id === Store.current.id) return;
        window.dispatchEvent(new CustomEvent("bw:fishcaught", { detail: payload }));
      });

      ch.on("presence", { event: "leave" }, ({ leftPresences }) => {
        (leftPresences || []).forEach(p => {
          if (p && p.id && this.peers[p.id]) delete this.peers[p.id];
        });
        if (typeof onPeersChanged === "function") onPeersChanged(this.peers);
      });

      ch.subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await ch.track({ id: Store.current.id, username: Store.current.username });
          // announce presence immediately
          if (this._lastState) this.sendPosition(this._lastState, true);
        }
      });

      this.roomChannel = ch;
    },

    leaveRoom() {
      const client = sb();
      if (this.roomChannel && client) {
        try { client.removeChannel(this.roomChannel); } catch (e) {}
      }
      this.roomChannel = null;
      this.currentRoom = null;
      this._roomTitle = null;
      this.peers = {};
      this._lastState = null;
      this.updatePresenceGame(null, null);
    },

    sendPosition(st, force) {
      this._lastState = st;
      if (!this.roomChannel || !Store.current) return;
      const now = Date.now();
      if (!force && this._lastSent && now - this._lastSent < 75) return;
      this._lastSent = now;
      this.roomChannel.send({
        type: "broadcast",
        event: "pos",
        payload: {
          id: Store.current.id,
          username: Store.current.username,
          equipped: (Store.state && Store.state.equipped) || {},
          x: Number(st.x.toFixed(2)),
          y: Number(st.y.toFixed(2)),
          z: Number(st.z.toFixed(2)),
          yaw: Number((st.yaw || 0).toFixed(2)),
          score: Number(st.score || 0),
          moving: !!st.moving,
          grounded: st.grounded !== false,
          sitting: !!st.sitting,
          sitPose: Number(st.sitPose || 0),
          fishing: !!st.fishing
        }
      });
    },

    sendRoomChat(rawText) {
      if (!this.roomChannel || !Store.current) return null;
      const text = String(rawText || "").trim().slice(0, 200);
      if (!text) return null;
      const clean = window.BWFilter ? window.BWFilter.cleanText(text) : text;
      const payload = { id: Store.current.id, username: Store.current.username, text: clean, ts: Date.now() };
      this.roomChannel.send({ type: "broadcast", event: "chat", payload });
      window.dispatchEvent(new CustomEvent("bw:gamechat", { detail: { username: payload.username, text: clean, isSelf: true } }));
      return clean;
    },

    sendFishCaught(fishName, color, x, y, z) {
      if (!this.roomChannel || !Store.current) return;
      this.roomChannel.send({
        type: "broadcast",
        event: "fish",
        payload: { id: Store.current.id, username: Store.current.username, name: fishName, color, x, y, z }
      });
    },

    peerCount() {
      return Object.keys(this.peers).length + (this.roomChannel ? 1 : 0);
    }
  };

  window.Multiplayer = Multiplayer;
})();
