/* Blockwave catalog: item grid, buying/equipping and live avatar preview. */
(function () {
  "use strict";

  const D = window.BWData;
  const RAR_BG = {
    common: ["#243063", "#111633"],
    rare: ["#123a66", "#0b1e46"],
    epic: ["#3b2069", "#1a103f"],
    legendary: ["#5b3c12", "#281a12"]
  };

  const Catalog = {
    category: "all",
    sort: "featured",
    ownedOnly: false,

    init() {
      this.tabsEl = document.getElementById("catalogTabs");
      this.gridEl = document.getElementById("catalogGrid");
      this.emptyEl = document.getElementById("catalogEmpty");
      this.sortEl = document.getElementById("catalogSort");
      this.ownedEl = document.getElementById("ownedOnly");
      this.homeEl = document.getElementById("homeCatalog");

      this.renderTabs();
      this.tabsEl.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-cat]");
        if (!btn) return;
        this.category = btn.dataset.cat;
        this.render();
      });
      this.gridEl.addEventListener("click", (e) => this._onGridClick(e));
      this.homeEl.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-item]");
        if (btn) this.openItem(btn.dataset.item);
      });
      this.sortEl.addEventListener("change", () => { this.sort = this.sortEl.value; this.renderGrid(); });
      this.ownedEl.addEventListener("change", () => { this.ownedOnly = this.ownedEl.checked; this.renderGrid(); });

      const eqList = document.getElementById("equippedList");
      eqList.addEventListener("click", (e) => {
        const chip = e.target.closest("[data-slot]");
        if (!chip) return;
        const slot = chip.dataset.slot;
        if (Store.state.equipped[slot]) {
          delete Store.state.equipped[slot];
          Store.save();
          window.App.refreshAll();
          window.App.toast("Item unequipped", "info");
        }
      });
      document.getElementById("unequipAllBtn").addEventListener("click", () => {
        Store.state.equipped = {};
        Store.save();
        window.App.refreshAll();
        window.App.toast("Avatar reset to the default look", "info", "refresh");
      });
      document.getElementById("randomizeBtn").addEventListener("click", () => {
        if (!Store.state.owned.length) { window.App.toast("Buy an item first to randomize your look", "error", "shop"); return; }
        const eq = {};
        for (const slot of D.SLOTS) {
          const pool = Store.state.owned.map(id => D.CATALOG.find(i => i.id === id)).filter(i => i && i.slot === slot);
          if (pool.length && Math.random() < 0.8) eq[slot] = pool[Math.floor(Math.random() * pool.length)].id;
        }
        Store.state.equipped = eq;
        Store.save();
        window.App.refreshAll();
        window.App.toast("Random look equipped!", "success", "sparkles");
      });
    },

    openItem(itemId) {
      const item = D.CATALOG.find(i => i.id === itemId);
      if (!item) return;
      this.category = item.category;
      this.ownedOnly = false;
      if (this.ownedEl) this.ownedEl.checked = false;
      this.render();
      window.App.go("catalog");
      window.scrollTo({ top: 0, behavior: "smooth" });
    },

    _onGridClick(e) {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const id = btn.dataset.id, action = btn.dataset.action;
      if (action === "buy") {
        const res = Store.buy(id);
        if (res.ok) {
          const nowEquipped = Store.state.equipped[res.item.slot] === res.item.id;
          window.App.toast(`${res.item.name} unlocked${nowEquipped ? " and equipped" : ""}!`, "success", "check");
          window.App.burstConfetti(18);
        } else {
          window.App.toast(res.message, "error", "lock");
          btn.animate([{ transform: "translateX(0)" }, { transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "translateX(0)" }], { duration: 260 });
          return;
        }
      } else if (action === "equip" || action === "unequip" || action === "toggle") {
        const res = Store.equip(id);
        if (res) {
          const item = D.CATALOG.find(i => i.id === id);
          const nowOn = Store.state.equipped[item.slot] === id;
          window.App.toast(`${item.name} ${nowOn ? "equipped" : "unequipped"}`, "info", item.slot === "hat" ? "hat" : item.slot === "trail" ? "trail" : "check");
        }
      }
      window.App.refreshAll();
    },

    renderTabs() {
      this.tabsEl.innerHTML = D.CATEGORIES.map(c => {
        const count = c.id === "all" ? D.CATALOG.length : D.CATALOG.filter(i => i.category === c.id).length;
        return `<button class="tab${this.category === c.id ? " active" : ""}" role="tab" data-cat="${c.id}" aria-selected="${this.category === c.id}">${Icons.svg(c.icon)}${c.label}<span style="opacity:.55;font-weight:700">${count}</span></button>`;
      }).join("");
    },

    filteredItems() {
      let items = D.CATALOG.filter(i => this.category === "all" || i.category === this.category);
      if (this.ownedOnly) items = items.filter(i => Store.owns(i.id));
      const rank = { common: 1, rare: 2, epic: 3, legendary: 4 };
      const val = i => i.price.currency === "coins" ? i.price.amount : i.price.amount * 40;
      const list = items.slice();
      if (this.sort === "price-asc") list.sort((a, b) => val(a) - val(b));
      else if (this.sort === "price-desc") list.sort((a, b) => val(b) - val(a));
      else if (this.sort === "rarity") list.sort((a, b) => rank[b.rarity] - rank[a.rarity]);
      else list.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
      return list;
    },

    renderGrid() {
      const items = this.filteredItems();
      this.emptyEl.hidden = items.length > 0;
      this.gridEl.innerHTML = items.map((item, idx) => {
        const rar = D.RARITY[item.rarity];
        const bg = RAR_BG[item.rarity] || RAR_BG.common;
        const owned = Store.owns(item.id);
        const equipped = Store.state && Store.state.equipped[item.slot] === item.id;
        const cur = item.price.currency;
        const balance = cur === "coins" ? Store.state.coins : Store.state.gems;
        const canAfford = balance >= item.price.amount;
        let btn;
        if (owned && equipped) btn = `<button class="card-btn equipped" data-action="unequip" data-id="${item.id}" title="Click to unequip">${Icons.svg("check")}Equipped</button>`;
        else if (owned) btn = `<button class="card-btn equip" data-action="equip" data-id="${item.id}">${Icons.svg("plus")}Equip</button>`;
        else btn = `<button class="card-btn buy" data-action="buy" data-id="${item.id}">${Icons.svg("bag")}Buy</button>`;
        return `<article class="item-card${equipped ? " equipped" : ""}" style="--rar:${rar.color};--rar-1:${bg[0]};--rar-2:${bg[1]};animation-delay:${Math.min(idx * 28, 320)}ms">
          <div class="item-thumb">
            <span class="rarity-chip">${rar.label}</span>
            ${owned ? `<span class="owned-mark" title="Owned">${Icons.svg("check")}</span>` : ""}
            ${Avatar.itemThumb(item)}
          </div>
          <div class="item-name">${item.name}</div>
          <p class="item-desc">${item.desc}</p>
          <div class="item-foot">
            <span class="price ${cur}${canAfford || owned ? "" : " cant"}" title="${cur === "coins" ? "Coins" : "Gems"}">${Icons.svg(cur === "coins" ? "coin" : "gem")}${item.price.amount}</span>
            ${btn}
          </div>
        </article>`;
      }).join("");
    },

    renderHome() {
      const featured = D.CATALOG.filter(i => i.featured).slice(0, 6);
      this.homeEl.innerHTML = featured.map(item => {
        const rar = D.RARITY[item.rarity];
        const bg = RAR_BG[item.rarity] || RAR_BG.common;
        const cur = item.price.currency;
        return `<button class="mini-item" data-item="${item.id}" style="--rar:${rar.color}" title="View ${item.name} in the catalog">
          <span class="mi-thumb" style="background:radial-gradient(circle at 50% 42%, rgba(255,255,255,.13), transparent 62%), linear-gradient(160deg, ${bg[0]}, ${bg[1]})">${Avatar.itemThumb(item)}</span>
          <b>${item.name}</b>
          <small style="color:${rar.color}">${rar.label}</small>
          <small>${Icons.svg(cur === "coins" ? "coin" : "gem")}${item.price.amount}</small>
        </button>`;
      }).join("");
    },

    updateAvatar() {
      const eq = Store.state ? Store.state.equipped : {};
      const look = Avatar.lookFor(eq);
      Avatar.render(document.getElementById("avatarPreview"), look);
      Avatar.render(document.getElementById("miniAvatar"), look, { animate: false });
      Avatar.render(document.getElementById("menuAvatar"), look, { animate: false });
      const authAv = document.getElementById("authAvatar");
      if (authAv) Avatar.render(authAv, look);

      let count = 0;
      const chips = D.SLOTS.map(slot => {
        const id = eq[slot];
        const item = id && D.CATALOG.find(i => i.id === id);
        if (!item) return "";
        count++;
        return `<button class="eq-chip" data-slot="${slot}" title="Click to unequip">${D.SLOT_LABELS[slot]} · ${item.name} ${Icons.svg("x")}</button>`;
      }).filter(Boolean);
      document.getElementById("avatarItemCount").textContent = `${count} equipped`;
      document.getElementById("equippedList").innerHTML = chips.length
        ? chips.join("")
        : `<span class="eq-chip empty">Nothing equipped yet — try the catalog!</span>`;
    },

    render() {
      this.renderTabs();
      if (this.sortEl) this.sortEl.value = this.sort;
      if (this.ownedEl) this.ownedEl.checked = this.ownedOnly;
      this.renderGrid();
      this.renderHome();
      this.updateAvatar();
    }
  };

  window.Catalog = Catalog;
})();
