/* Blockwave daily login rewards: 7-day streak, claim logic and countdown. */
(function () {
  "use strict";

  const D = window.BWData;
  const TITLES = ["Starter Coins", "Pocket Change", "Gem Bonus", "Coin Stash", "Gem Haul", "Big Bundle", "Jackpot Chest"];

  function pad(n) { return String(n).padStart(2, "0"); }
  function dayKey(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
  function parseKey(k) {
    const [y, m, d] = String(k).split("-").map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  }
  function dayDiff(fromKey, toKey) {
    const a = parseKey(fromKey), b = parseKey(toKey);
    return Math.round((b - a) / 86400000);
  }
  function nextMidnight() {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 0, 0);
  }
  function fmtCountdown(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return h > 0 ? `${h}h ${pad(m)}m ${pad(sec)}s` : `${m}m ${pad(sec)}s`;
  }

  const Rewards = {
    _lastDayKey: null,

    status() {
      const st = Store.state;
      const today = dayKey(new Date());
      const last = st.lastClaim;
      let streak = st.streak || 0;
      const canClaim = last !== today;
      if (last && last !== today && dayDiff(last, today) > 1) streak = 0; // streak broken
      const nextDay = (streak % 7) + 1;
      const claimedTodayDay = canClaim ? 0 : (((streak - 1) % 7) + 1);
      const claimedThrough = canClaim ? nextDay - 1 : claimedTodayDay;
      return { today, last, streak, canClaim, nextDay, claimedThrough, claimedTodayDay };
    },

    secondsToNext() {
      return Math.max(0, Math.floor((nextMidnight() - Date.now()) / 1000));
    },

    claim() {
      const s = this.status();
      if (!s.canClaim) return null;
      const st = Store.state;
      const newStreak = s.streak + 1;
      const dayIdx = ((newStreak - 1) % 7) + 1;
      const reward = D.REWARDS[dayIdx - 1];
      st.coins += reward.coins;
      st.gems += reward.gems;
      st.streak = newStreak;
      st.lastClaim = s.today;
      st.coinsEarned = (st.coinsEarned || 0) + reward.coins;
      Store.save();
      return { reward, dayIdx, streak: newStreak };
    },

    init() {
      this.gridEl = document.getElementById("rewardGrid");
      this.teaserEl = document.getElementById("teaserDays");
      this.claimBtn = document.getElementById("claimRewardBtn");
      this.claimLabel = document.getElementById("claimBtnLabel");
      this.claimBtn.addEventListener("click", () => this._doClaim());
      const teaserBtn = document.getElementById("teaserBtn");
      if (teaserBtn) teaserBtn.addEventListener("click", () => {
        if (Store.state && this.status().canClaim) this._doClaim();
        else window.App.go("rewards");
      });
    },

    _doClaim() {
      const res = this.claim();
      if (!res) return false;
      const r = res.reward;
      window.App.burstConfetti(34);
      window.App.toast(`Day ${res.dayIdx} claimed! +${r.coins} coins${r.gems ? ` +${r.gems} gems` : ""}`, "gold", r.jackpot ? "crown" : "gift");
      window.App.bumpWallet();
      window.App.refreshAll();
      this.playClaimAnim(res.dayIdx);
      if (res.dayIdx === 7) window.App.burstConfetti(50);
      return true;
    },

    playClaimAnim(dayIdx) {
      const card = this.gridEl.querySelector(`[data-day="${dayIdx}"]`);
      if (!card) return;
      card.animate([
        { transform: "scale(1) rotate(0deg)" },
        { transform: "scale(1.12) rotate(-2deg)" },
        { transform: "scale(0.97) rotate(1deg)" },
        { transform: "scale(1) rotate(0deg)" }
      ], { duration: 520, easing: "cubic-bezier(.34,1.56,.64,1)" });
    },

    _dayCard(r) {
      return `<div class="reward-day" data-day="${r.day}">
        <div class="rd-num">Day ${r.day}</div>
        <div class="rd-icon">${Icons.svg(r.icon)}</div>
        <h4>${TITLES[r.day - 1] || "Reward"}</h4>
        <div class="rd-reward">
          <span class="c">${Icons.svg("coin")}+${r.coins} coins</span>
          ${r.gems ? `<span class="g">${Icons.svg("gem")}+${r.gems} gems</span>` : `<span style="color:var(--dim)">no gems</span>`}
        </div>
      </div>`;
    },

    render() {
      if (!this.gridEl || !Store.state) return;
      const s = this.status();
      this._lastDayKey = s.today;

      // ---- full rewards page ----
      this.gridEl.innerHTML = D.REWARDS.map(r => {
        const classes = ["reward-day"];
        if (r.jackpot) classes.push("jackpot");
        if (r.day <= s.claimedThrough) classes.push("claimed");
        else if (s.canClaim && r.day === s.nextDay) classes.push("today");
        else classes.push("future");
        const html = this._dayCard(r);
        return html.replace('class="reward-day"', `class="${classes.join(" ")}"`);
      }).join("");

      // ---- claim button + hint ----
      const hint = document.getElementById("rewardHint");
      const timer = document.getElementById("rewardTimer");
      if (s.canClaim) {
        this.claimBtn.disabled = false;
        this.claimLabel.textContent = `Claim Day ${s.nextDay} Reward`;
        if (hint) hint.innerHTML = `${Icons.svg("sparkles")}Day ${s.nextDay} reward is ready — ${s.streak > 0 ? `keep your ${s.streak}-day streak going!` : "start your streak today!"}`;
        if (timer) timer.textContent = "Ready now";
      } else {
        this.claimBtn.disabled = true;
        this.claimLabel.textContent = "Claimed — come back tomorrow";
        if (hint) hint.innerHTML = `${Icons.svg("check")}Nice! Day ${s.claimedTodayDay} is claimed. Streak: ${s.streak} day${s.streak === 1 ? "" : "s"}.`;
        if (timer) timer.textContent = fmtCountdown(nextMidnight() - Date.now());
      }
      const streakCount = document.getElementById("streakCount");
      if (streakCount) streakCount.textContent = s.streak;

      // ---- home teaser ----
      if (this.teaserEl) {
        this.teaserEl.innerHTML = D.REWARDS.map(r => {
          const cls = ["td"];
          if (r.jackpot) cls.push("jackpot");
          if (r.day <= s.claimedThrough) cls.push("done");
          else if (s.canClaim && r.day === s.nextDay) cls.push("today");
          return `<div class="${cls.join(" ")}" title="Day ${r.day}: ${r.label}"><small>D${r.day}</small>${Icons.svg(r.day <= s.claimedThrough ? "check" : r.icon)}</div>`;
        }).join("");
      }
      const ts = document.getElementById("teaserStreak");
      if (ts) ts.textContent = s.streak;
      const sub = document.getElementById("teaserSub");
      if (sub) sub.textContent = s.canClaim
        ? `Day ${s.nextDay} reward is ready to claim!`
        : `Next reward in ${fmtCountdown(nextMidnight() - Date.now())} — keep the streak alive.`;
      const btn = document.getElementById("teaserBtn");
      if (btn) btn.innerHTML = `${s.canClaim ? "Claim Reward" : "Open Rewards"} ${Icons.svg("arrowRight")}`;
      const dot = document.getElementById("rewardDot");
      if (dot) dot.hidden = !s.canClaim;

      // profile menu mini stats
      const menuStreak = document.getElementById("menuStreak");
      if (menuStreak) menuStreak.textContent = s.streak;
    },

    tick() {
      if (!Store.state) return;
      const s = this.status();
      if (s.today !== this._lastDayKey) { this.render(); return; }
      if (!s.canClaim) {
        const text = fmtCountdown(nextMidnight() - Date.now());
        const timer = document.getElementById("rewardTimer");
        if (timer) timer.textContent = text;
        const sub = document.getElementById("teaserSub");
        if (sub) sub.textContent = `Next reward in ${text} — keep the streak alive.`;
      }
    },

    startTicker() {
      if (this._ticker) return;
      this._ticker = setInterval(() => this.tick(), 1000);
    }
  };

  window.Rewards = Rewards;
})();
