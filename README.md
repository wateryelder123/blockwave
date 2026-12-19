# Blockwave

**Blockwave** is an original, browser-based blocky playground — sign up, customize a blocky character from a 24-item catalog, keep a daily login streak, and play the flagship mini-game **Survive the Flood** across five maps.

Everything is plain HTML, CSS and JavaScript with no build step, no frameworks and no external assets. All icons, the character builder, the canvas renderer and the game itself are hand-written for this project.

> Fan-made original demo. Not affiliated with Roblox or any other platform.

---

## Run it

Requires **Python 3** (any recent version) and a modern browser.

### Windows (one click)

Double-click **`start.bat`**.

It starts a local server on port `8080` and opens `http://localhost:8080/` in your default browser. Pass a different port if you like: `start.bat 9000`.

### Any platform (manual)

```bash
cd blockwave
python -m http.server 8080
```

Then open <http://localhost:8080/>.

No install, no bundler, no network connection needed.

---

## Quick start

1. Open the app and choose **Sign Up**.
2. Pick a username, email and password (6+ characters, with a live strength meter).
3. New accounts start with **500 coins + 10 gems** and the default blocky look.
4. Claim your daily reward, browse the catalog, then hit **Play** and survive the flood.
5. Log out and back in at any time — your wallet, inventory, equipped look, streak, run stats and best times come back exactly as you left them.

---

## Features

### Accounts & local saving
- Sign-up and log-in with either **username or email**.
- Duplicate username/email checks, validation messages, show/hide password toggles, password strength meter.
- Passwords are never stored in plain text: each account gets a random salt and a salted **SHA-256** hash via WebCrypto (with an FNV fallback for non-secure contexts).
- Session restore on reload.
- Per-user data is saved automatically to `localStorage` under `blockwave_state_v1_<username>`:
  - coins, gems, owned items, equipped look
  - daily streak and last claim date
  - run count, win count, coins earned
  - personal best per flood map (win + fastest clear time, or furthest survival time)

> **Note:** This is a front-end demo. Accounts and progress live only in this browser's `localStorage` and are not synced to a server. Local auth is for demo purposes, not production security.

### Custom icon system
- 43 hand-drawn inline SVG symbols in `js/icons.js` (no icon fonts, no image files).
- `Icons.svg(name)` renders an icon, `Icons.hydrate()` fills `[data-icon]` placeholders on boot.
- Covers navigation, wallet, catalog categories, rewards, profile menu, map icons and game overlays.

### Custom blocky character & animations
- SVG character builder (`js/avatar.js`) with independently layered hats, faces, shirts, back gear and trail effects.
- Catalog preview animates idle bobbing, arm/leg sway, propeller spin, floating halo, flame flicker and hovering trail shapes (all custom CSS keyframes; respects `prefers-reduced-motion`).
- The same look is rendered on the home artwork, profile chip/menu and auth decoration.
- In **Survive the Flood**, the character is drawn on `<canvas>` from the equipped items, including animated back gear and particle trail effects while moving or airborne.

### Catalog — 24 items
Six categories across five equip slots (one item per slot):

| Category | Items |
| --- | --- |
| Hats (6) | Wave Cap, Cozy Beanie, Midnight Top Hat, Golden Crown, Cloud Halo, Zoom Propeller |
| Faces (5) | Sunny Smile, Cool Shades, Starstruck, Fired Up, Robo Visor |
| Shirts (5) | Wave Tee, Neon Hoodie, Lava Armor, Secret Agent Tux, Cosmic Hoodie |
| Back gear (4) | Explorer Pack, Turtle Shell, Turbo Jetpack, Sky Wings |
| Trails (4) | Bubble Trail, Flame Trail, Prism Trail, Stardust Trail |

- Four rarities: Common, Rare, Epic, Legendary.
- Prices in both **coins** and **gems**.
- Buy, auto-equip if the slot is empty, equip/unequip owned items, click equipped chips to remove them, **Reset look**, and **Randomize** from owned items.
- Filter by category, **Owned only**, and sort by Featured / Price ascending / Price descending / Rarity.
- Affordability checks with clear error toasts when coins or gems are short.
- Clicking a featured item on the home page jumps straight to its category in the catalog.

### Daily rewards
- Seven-day login streak track with increasing rewards:
  - Day 1: 100 coins
  - Day 2: 150 coins
  - Day 3: 200 coins + 2 gems
  - Day 4: 280 coins
  - Day 5: 350 coins + 5 gems
  - Day 6: 450 coins + 8 gems
  - Day 7: **800 coins + 25 gems** (Jackpot Chest)
- Claim from the Daily Rewards page or directly from the home page teaser.
- Missing a day resets the streak; after day 7 the track cycles back to day 1.
- Live countdown to the next claim (midnight), claimed/current/upcoming card states, confetti and wallet bump animations, and a nav dot when a reward is waiting.

### Survive the Flood — 5 maps
Climb seven rows of platforms while the flood rises, peaks, holds and finally drains. Reach the top or outlast the water to win.

| Map | Difficulty | Flood cycle (total) | Special | Win reward |
| --- | --- | --- | --- | --- |
| Sunset Docks | Easy | Rise 43s · Hold 6s · Drain 7s (**56s**) | Wide wooden piers, calm water | 40 coins + 1 gem |
| Clocktower Plaza | Medium | 37s · 6s · 7s (**50s**) | 2 moving platforms, narrower stone ledges | 55 coins + 1 gem |
| Neon Rooftops | Hard | 33s · 6s · 6s (**45s**) | 5 moving hover-barges | 70 coins + 2 gems |
| Frozen Harbor | Medium | 36s · 6s · 7s (**49s**) | Slippery ice platforms + snowfall | 60 coins + 1 gem |
| Molten Foundry | Insane | 29s · 5s · 5s (**39s**) | Fast "lava", tiny platforms, sweeping **geysers** that launch you upward | 90 coins + 3 gems |

**Gameplay details**
- Procedural-feeling platform layouts per map (seeded per map for consistent, tuned routes), with a layout tuned by min/max platform width and gap ranges.
- Smooth platforming feel: acceleration/friction, distinct ice handling, jump buffering, coyote time, double jump, moving platforms that carry the player, and a wide jump arc.
- Coins float above platforms and are collected on contact; each coin adds to your run total.
- Geysers telegraph with warnings, then fire a steam column that boosts the player upward when touched.
- Flood level, survival time, run coins, personal best and map are shown in the HUD with a flood-level meter that turns "hot" near peak danger.
- Win: keep your head above water until the flood drains. Payout = map win coins + gems + **2 bonus coins per collected coin**.
- Lose: the water overtakes you or you fall off the map. You still keep coins collected during the run.
- Personal bests: fastest clear time for winners, longest survival time for unfinished maps; "New Best" is flagged on the results screen.
- Each map has its own animated skyline, palette, weather particles and water style.

**Controls**

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move left / right | `A` / `D` or `←` / `→` | On-screen ◀ ▶ buttons |
| Jump / double jump | `Space`, `W` or `↑` (press again in mid-air) | JUMP button |
| Pause / resume | `Esc` or `P` | — |
| Restart run | `R` | — |
| Keep climbing during idle overlay | Start Run button | Start Run button |

- Pause overlay offers **Resume** and **Restart Run**; results overlay offers **Play Again** and **Change Map**.
- Switching tabs/windows auto-pauses a live run.
- Touch controls appear on small/touch layouts alongside the canvas.

---

## Project structure

```
blockwave/
├─ index.html          App shell, auth screen, home, catalog, rewards, game, overlays
├─ start.bat           One-click Windows launcher (local server + opens browser)
├─ favicon.svg / .ico  Brand favicons
├─ css/
│  ├─ style.css        Design tokens, topbar, home, catalog, rewards, toasts, responsive
│  ├─ auth.css         Auth screen, form validation and animations
│  └─ game.css         Map picker, HUD, overlay, touch controls, responsive game layout
└─ js/
   ├─ icons.js         43-symbol SVG sprite + Icons.svg() / Icons.hydrate()
   ├─ data.js          Catalog, rewards, maps, rarities, slots
   ├─ store.js         Accounts, salted password hashing, sessions, per-user save state
   ├─ avatar.js        SVG blocky-character builder, item thumbnails, look resolution
   ├─ catalog.js       Catalog grid, filters/sort, buying, equipping, avatar refresh
   ├─ rewards.js       Daily streak logic, claim flow, countdown ticker
   ├─ render.js        Canvas renderer: backgrounds, platforms, water, character, particles
   ├─ game.js          Survive the Flood controller, physics, maps, HUD, overlays, loop
   └─ app.js           Auth flows, navigation, profile menu, toasts, confetti, boot
```

### Local storage keys

| Key | Contents |
| --- | --- |
| `blockwave_users_v1` | All local accounts: username, email, salt, hash, stats |
| `blockwave_session_v1` | Currently logged-in username |
| `blockwave_state_v1_<username>` | Per-user progress: wallet, items, look, streak, bests, stats |

To reset everything, clear site data / localStorage for the page, or run `localStorage.clear()` in the browser console and reload.

---

## Verification notes

The app was tested in a Chromium browser at desktop-ish width (800×600 viewport) through the full flow:

- Sign-up validation and successful account creation with the welcome pack.
- Logout, wrong-password error, unknown-account error, login by username/email, password clearing and session restore on reload.
- Daily reward claim directly from Home, reward card states, streak increment, wallet update, countdown, persistence and missed-day/streak-cycle edge cases via logic checks.
- Catalog category tabs, price sort, Owned-only filter, empty state, insufficient-funds error, auto-equip on empty slots, equip/unequip, avatar chips, Randomize and Reset look, plus home-item deep link.
- All five flood maps cleared end-to-end by a scripted input bot, verifying physics, moving platforms, coins, geysers, win payouts, gems, best times and result overlays.
- Loss path (drowning while idle), restart, pause/resume, auto-pause behavior and keyboard input in the live canvas.
- Screenshots reviewed for auth/home/catalog/rewards/game; responsive breakpoints for narrower viewports are implemented in CSS.
