/* Blockwave static data: catalog, daily rewards and flood maps. */
(function () {
  "use strict";

  const RARITY = {
    common: { label: "Common", color: "#64748b", rank: 1 },
    rare: { label: "Rare", color: "#0b7bd6", rank: 2 },
    epic: { label: "Epic", color: "#c2258a", rank: 3 },
    legendary: { label: "Legendary", color: "#b26a00", rank: 4 }
  };

  const CATEGORIES = [
    { id: "all", label: "All Items", icon: "bag" },
    { id: "hair", label: "Hair", icon: "sparkles" },
    { id: "hats", label: "Hats", icon: "hat" },
    { id: "accessories", label: "Accessories", icon: "star" },
    { id: "faces", label: "Faces", icon: "smile" },
    { id: "shirts", label: "Shirts", icon: "shirt" },
    { id: "back", label: "Back", icon: "backpack" },
    { id: "trails", label: "Trails", icon: "trail" }
  ];

  const CATALOG = [
    // ---------------- HATS ----------------
    { id: "cap", name: "Wave Cap", category: "hats", slot: "hat", rarity: "common", price: { currency: "coins", amount: 150 }, featured: true,
      desc: "A sporty red cap with a crisp white brim. Classic starter flex.",
      look: { style: "cap", color: "#ff4d5e", accent: "#ffffff" } },
    { id: "beanie", name: "Cozy Beanie", category: "hats", slot: "hat", rarity: "common", price: { currency: "coins", amount: 220 }, featured: false,
      desc: "Soft teal knit with a folded cuff. Perfect for chilly harbors.",
      look: { style: "beanie", color: "#1fb6a6", accent: "#d9fff8" } },
    { id: "top_hat", name: "Midnight Top Hat", category: "hats", slot: "hat", rarity: "rare", price: { currency: "coins", amount: 650 }, featured: true,
      desc: "Tall, purple and terribly fancy. For gentle-blocks about town.",
      look: { style: "tophat", color: "#3b2a6b", accent: "#b69cff" } },
    { id: "crown", name: "Golden Crown", category: "hats", slot: "hat", rarity: "epic", price: { currency: "gems", amount: 25 }, featured: true,
      desc: "Solid gold with a pink jewel. Rule the leaderboard in style.",
      look: { style: "crown", color: "#ffd34d", accent: "#ff7ad9" } },
    { id: "halo", name: "Cloud Halo", category: "hats", slot: "hat", rarity: "legendary", price: { currency: "gems", amount: 60 }, featured: true,
      desc: "A glowing ring that floats above your head. Impossible to lose.",
      look: { style: "halo", color: "#7de8ff", accent: "#ffffff" } },
    { id: "propeller", name: "Zoom Propeller", category: "hats", slot: "hat", rarity: "rare", price: { currency: "gems", amount: 18 }, featured: false,
      desc: "It spins. It does not help you fly. It does look awesome.",
      look: { style: "propeller", color: "#ff9a3d", accent: "#4f8cff" } },
    { id: "hat_viking", name: "Viking Helm", category: "hats", slot: "hat", rarity: "rare", price: { currency: "coins", amount: 460 }, featured: false,
      desc: "Iron horned helmet forged for fearless obby climbers.",
      look: { style: "viking", color: "#64748b", accent: "#f8fafc" } },
    { id: "hat_wizard", name: "Star Wizard Hat", category: "hats", slot: "hat", rarity: "epic", price: { currency: "gems", amount: 26 }, featured: true,
      desc: "Tall midnight-blue hat covered in golden magic stars.",
      look: { style: "wizard", color: "#312e81", accent: "#ffd34d" } },

    // ---------------- FACES ----------------
    { id: "smile", name: "Sunny Smile", category: "faces", slot: "face", rarity: "common", price: { currency: "coins", amount: 100 }, featured: false,
      desc: "A bright, friendly grin that says 'I've got this'.",
      look: { style: "smile" } },
    { id: "shades", name: "Cool Shades", category: "faces", slot: "face", rarity: "rare", price: { currency: "coins", amount: 420 }, featured: true,
      desc: "Mirror lenses with electric blue reflections. Too cool for water.",
      look: { style: "shades", color: "#15151f", accent: "#5ad1ff" } },
    { id: "starry", name: "Starstruck", category: "faces", slot: "face", rarity: "epic", price: { currency: "gems", amount: 20 }, featured: false,
      desc: "Golden stars for eyes. Every round feels like a victory.",
      look: { style: "star", color: "#ffd34d" } },
    { id: "fired", name: "Fired Up", category: "faces", slot: "face", rarity: "rare", price: { currency: "coins", amount: 350 }, featured: false,
      desc: "Determined brows and a battle-ready frown. Bring on the flood.",
      look: { style: "angry", color: "#ff5b4d" } },
    { id: "visor", name: "Robo Visor", category: "faces", slot: "face", rarity: "legendary", price: { currency: "gems", amount: 45 }, featured: true,
      desc: "A scanning neon visor. It sees water levels in slow motion.",
      look: { style: "visor", color: "#39ffd0" } },
    { id: "face_wink", name: "Cheeky Wink", category: "faces", slot: "face", rarity: "common", price: { currency: "coins", amount: 110 }, featured: false,
      desc: "A playful wink that says 'ez obby'.",
      look: { style: "wink" } },
    { id: "face_surprised", name: "Whoa!", category: "faces", slot: "face", rarity: "common", price: { currency: "coins", amount: 120 }, featured: false,
      desc: "Wide eyes and an O-mouth for massive jumps.",
      look: { style: "surprised" } },
    { id: "face_cat", name: ":3 Kitty", category: "faces", slot: "face", rarity: "rare", price: { currency: "coins", amount: 240 }, featured: false,
      desc: "Cute whiskers and a classic :3 smile.",
      look: { style: "cat" } },
    { id: "face_glitch", name: "Cyber Glitch", category: "faces", slot: "face", rarity: "epic", price: { currency: "gems", amount: 19 }, featured: true,
      desc: "Digital pixel eyes crackling with neon energy.",
      look: { style: "glitch", color: "#0ea5e9" } },
    { id: "face_gold", name: "Midas Smirk", category: "faces", slot: "face", rarity: "legendary", price: { currency: "gems", amount: 40 }, featured: false,
      desc: "Solid gold sparkling eyes with an unstoppable grin.",
      look: { style: "gold", color: "#fbbf24" } },

    // ---------------- SHIRTS ----------------
    { id: "wave_tee", name: "Wave Tee", category: "shirts", slot: "shirt", rarity: "common", price: { currency: "coins", amount: 120 }, featured: true,
      desc: "Sky-blue tee with a bold white wave crest. A fan favorite.",
      look: { style: "tee", color: "#3b82f6", accent: "#ffffff" } },
    { id: "hoodie", name: "Neon Hoodie", category: "shirts", slot: "shirt", rarity: "rare", price: { currency: "coins", amount: 520 }, featured: false,
      desc: "Charcoal hoodie with glowing aqua drawstrings and trim.",
      look: { style: "hoodie", color: "#1f2937", accent: "#37f2c9" } },
    { id: "lava_armor", name: "Lava Armor", category: "shirts", slot: "shirt", rarity: "epic", price: { currency: "gems", amount: 22 }, featured: true,
      desc: "Cracked obsidian plates with molten orange seams. Very warm.",
      look: { style: "armor", color: "#3a1a14", accent: "#ff7a2f" } },
    { id: "tux", name: "Secret Agent Tux", category: "shirts", slot: "shirt", rarity: "epic", price: { currency: "coins", amount: 780 }, featured: false,
      desc: "Sharp black suit, white shirt and a tiny bow tie. Shaken, not stirred.",
      look: { style: "tux", color: "#141726", accent: "#f5f5f5" } },
    { id: "cosmic", name: "Cosmic Hoodie", category: "shirts", slot: "shirt", rarity: "legendary", price: { currency: "gems", amount: 55 }, featured: true,
      desc: "Deep-space fabric speckled with stars and a magenta nebula swirl.",
      look: { style: "cosmic", color: "#2b1b66", accent: "#ff7ae6" } },

    // ---------------- BACK ----------------
    { id: "backpack", name: "Explorer Pack", category: "back", slot: "back", rarity: "common", price: { currency: "coins", amount: 260 }, featured: false,
      desc: "A sturdy leather backpack with a rolled-up map pocket.",
      look: { style: "backpack", color: "#b5652e", accent: "#ffd9a0" } },
    { id: "turtle", name: "Turtle Shell", category: "back", slot: "back", rarity: "common", price: { currency: "coins", amount: 300 }, featured: false,
      desc: "A patterned green shell. Not waterproof, but very stylish.",
      look: { style: "shell", color: "#3fa65a", accent: "#1e6b38" } },
    { id: "jetpack", name: "Turbo Jetpack", category: "back", slot: "back", rarity: "rare", price: { currency: "coins", amount: 640 }, featured: true,
      desc: "Twin steel thrusters with fiery exhaust. Pure zoom energy.",
      look: { style: "jetpack", color: "#9ca7bd", accent: "#ff8a3d" } },
    { id: "wings", name: "Sky Wings", category: "back", slot: "back", rarity: "epic", price: { currency: "gems", amount: 30 }, featured: true,
      desc: "Feathered wings of cloud-white and sky-blue. Glide in spirit.",
      look: { style: "wings", color: "#e9efff", accent: "#8fb4ff" } },
    { id: "back_cape", name: "Royal Cape", category: "back", slot: "back", rarity: "epic", price: { currency: "gems", amount: 24 }, featured: true,
      desc: "Sweeping crimson velvet cape trimmed with gold.",
      look: { style: "cape", color: "#be123c", accent: "#ffd34d" } },
    { id: "back_sword", name: "Pixel Blade", category: "back", slot: "back", rarity: "rare", price: { currency: "coins", amount: 480 }, featured: false,
      desc: "Strapped across your back — sharp look, zero weight.",
      look: { style: "sword", color: "#38bdf8", accent: "#fbbf24" } },
    { id: "back_guitar", name: "Rocket Guitar", category: "back", slot: "back", rarity: "rare", price: { currency: "coins", amount: 520 }, featured: false,
      desc: "Electric neon guitar built for Sunset Island jam sessions.",
      look: { style: "guitar", color: "#ec4899", accent: "#fde047" } },
    { id: "back_shield", name: "Wave Shield", category: "back", slot: "back", rarity: "epic", price: { currency: "gems", amount: 24 }, featured: false,
      desc: "Glowing ocean-blue shield embossed with the Blockwave crest.",
      look: { style: "shield", color: "#0284c7", accent: "#7de8ff" } },
    { id: "back_shadow_blade", name: "Ember Greatsword", category: "back", slot: "back", rarity: "legendary", price: { currency: "gems", amount: 180 }, featured: true,
      desc: "ULTRA RARE — Giant molten greatsword with a glowing ember edge in 3D.",
      look: { style: "greatsword", color: "#1e293b", accent: "#ff5722" } },

    // ---------------- HAIR ----------------
    { id: "hair_spiky", name: "Spiky Hero Hair", category: "hair", slot: "hair", rarity: "common", price: { currency: "coins", amount: 120 }, featured: true,
      desc: "Classic blocky spikes with tons of main-character energy.",
      look: { style: "spiky", color: "#3b2419", accent: "#6e4733" } },
    { id: "hair_bob", name: "Wave Bob", category: "hair", slot: "hair", rarity: "common", price: { currency: "coins", amount: 140 }, featured: false,
      desc: "Clean, sleek bob cut with soft ocean highlights.",
      look: { style: "bob", color: "#22345c", accent: "#6292e8" } },
    { id: "hair_curly", name: "Cloud Afro", category: "hair", slot: "hair", rarity: "rare", price: { currency: "coins", amount: 280 }, featured: false,
      desc: "Voluminous curly puff that bounces with every jump.",
      look: { style: "afro", color: "#2d1d16", accent: "#543a2e" } },
    { id: "hair_ponytail", name: "Blaze Ponytail", category: "hair", slot: "hair", rarity: "rare", price: { currency: "coins", amount: 320 }, featured: true,
      desc: "Swept-back flame-red ponytail tied with a gold scrunchy.",
      look: { style: "ponytail", color: "#c93b2b", accent: "#ffd34d" } },
    { id: "hair_anime", name: "Neon Spikes", category: "hair", slot: "hair", rarity: "epic", price: { currency: "gems", amount: 18 }, featured: true,
      desc: "Gravity-defying electric cyan spikes that glow in the dark.",
      look: { style: "spiky", color: "#0ea5e9", accent: "#7de8ff" } },
    { id: "hair_galaxy", name: "Cosmic Flow", category: "hair", slot: "hair", rarity: "legendary", price: { currency: "gems", amount: 42 }, featured: true,
      desc: "Long shimmering violet hair dusted with starlight.",
      look: { style: "bob", color: "#5b21b6", accent: "#ff7ae6" } },

    // ---------------- ACCESSORIES ----------------
    { id: "acc_headphones", name: "DJ Headphones", category: "accessories", slot: "accessory", rarity: "rare", price: { currency: "coins", amount: 390 }, featured: true,
      desc: "Bass-boosted cyan headphones for vibing in the obby.",
      look: { style: "headphones", color: "#1e293b", accent: "#4fe3e0" } },
    { id: "acc_scarf", name: "Winter Scarf", category: "accessories", slot: "accessory", rarity: "common", price: { currency: "coins", amount: 160 }, featured: false,
      desc: "Cozy red-and-white striped scarf for Frozen Harbor.",
      look: { style: "scarf", color: "#e11d48", accent: "#ffe4e6" } },
    { id: "acc_catears", name: "Neon Cat Ears", category: "accessories", slot: "accessory", rarity: "epic", price: { currency: "gems", amount: 20 }, featured: true,
      desc: "Glowing pink cat-ear headband. Instant style boost.",
      look: { style: "catears", color: "#1f2937", accent: "#ff7ae6" } },
    { id: "acc_chain", name: "Gold Chain", category: "accessories", slot: "accessory", rarity: "rare", price: { currency: "coins", amount: 550 }, featured: false,
      desc: "Heavy chunky gold chain with a diamond pendant.",
      look: { style: "chain", color: "#ffd34d", accent: "#7de8ff" } },
    { id: "acc_bandana", name: "Pirate Bandana", category: "accessories", slot: "accessory", rarity: "common", price: { currency: "coins", amount: 180 }, featured: false,
      desc: "Tied crimson bandana for high-seas flood runners.",
      look: { style: "bandana", color: "#b91c1c", accent: "#fecaca" } },
    { id: "acc_horns", name: "Frost Horns", category: "accessories", slot: "accessory", rarity: "legendary", price: { currency: "gems", amount: 48 }, featured: true,
      desc: "Crystalline ice horns forged in the coldest peaks.",
      look: { style: "horns", color: "#7de8ff", accent: "#e0f7ff" } },
    { id: "acc_eyepatch", name: "Pirate Eyepatch", category: "accessories", slot: "accessory", rarity: "common", price: { currency: "coins", amount: 150 }, featured: false,
      desc: "Classic captain patch for surviving the high tide.",
      look: { style: "eyepatch", color: "#0f172a", accent: "#475569" } },
    { id: "acc_bowtie", name: "Ruby Bowtie", category: "accessories", slot: "accessory", rarity: "common", price: { currency: "coins", amount: 130 }, featured: false,
      desc: "Dapper crimson bowtie for fancy island hangouts.",
      look: { style: "bowtie", color: "#e11d48", accent: "#fda4af" } },
    { id: "acc_mask", name: "Cyber Mask", category: "accessories", slot: "accessory", rarity: "epic", price: { currency: "gems", amount: 22 }, featured: true,
      desc: "Sleek dark visor mask with glowing aqua vents.",
      look: { style: "mask", color: "#1e293b", accent: "#4fe3e0" } },
    { id: "acc_halo_ring", name: "Neon Aura Ring", category: "accessories", slot: "accessory", rarity: "legendary", price: { currency: "gems", amount: 52 }, featured: true,
      desc: "A floating energy halo orbiting right around your head.",
      look: { style: "auraring", color: "#a855f7", accent: "#7de8ff" } },
    { id: "acc_inferno_horns", name: "Inferno Horns", category: "accessories", slot: "accessory", rarity: "legendary", price: { currency: "gems", amount: 250 }, featured: true,
      desc: "ULTRA RARE — Blazing crimson horns with a LIVE orbiting fireball trail in 3D!",
      look: { style: "inferno_horns", color: "#dc2626", accent: "#fb923c", effect: "fireball" } },

    // ---------------- TRAILS ----------------
    { id: "bubbles", name: "Bubble Trail", category: "trails", slot: "trail", rarity: "common", price: { currency: "coins", amount: 180 }, featured: false,
      desc: "A stream of floating bubbles follows every jump you make.",
      look: { style: "bubbles", color: "#8fd8ff" } },
    { id: "flame", name: "Flame Trail", category: "trails", slot: "trail", rarity: "rare", price: { currency: "coins", amount: 540 }, featured: true,
      desc: "Leave a blazing ribbon of embers in your wake.",
      look: { style: "flame", color: "#ff8a2f" } },
    { id: "prism", name: "Prism Trail", category: "trails", slot: "trail", rarity: "epic", price: { currency: "gems", amount: 28 }, featured: false,
      desc: "A shimmering rainbow ribbon that cycles through every color.",
      look: { style: "prism", color: "#c084fc" } },
    { id: "stardust", name: "Stardust Trail", category: "trails", slot: "trail", rarity: "legendary", price: { currency: "gems", amount: 50 }, featured: true,
      desc: "Tiny golden stars twinkle behind you with every step.",
      look: { style: "stars", color: "#ffe07a" } }
  ];

  const SLOTS = ["hair", "hat", "accessory", "face", "shirt", "back", "trail"];
  const SLOT_LABELS = { hair: "Hair", hat: "Hat", accessory: "Accessory", face: "Face", shirt: "Shirt", back: "Back", trail: "Trail" };

  const DEFAULT_LOOK = {
    skin: "#f2c3a2", hair: null, pants: "#1d2440", shoes: "#eef2ff",
    shirt: { style: "tee", color: "#3b82f6", accent: "#ffffff" },
    face: { style: "smile" }, hat: null, accessory: null, back: null, trail: null
  };

  const REWARDS = [
    { day: 1, coins: 100, gems: 0, icon: "coin", label: "100 Coins" },
    { day: 2, coins: 150, gems: 0, icon: "coin", label: "150 Coins" },
    { day: 3, coins: 200, gems: 2, icon: "gem", label: "200 Coins + 2 Gems" },
    { day: 4, coins: 280, gems: 0, icon: "coin", label: "280 Coins" },
    { day: 5, coins: 350, gems: 5, icon: "gem", label: "350 Coins + 5 Gems" },
    { day: 6, coins: 450, gems: 8, icon: "sparkles", label: "450 Coins + 8 Gems" },
    { day: 7, coins: 800, gems: 25, icon: "crown", label: "800 Coins + 25 Gems", jackpot: true }
  ];

  const MAPS = [
    {
      id: "docks", name: "Sunset Docks", tagline: "Wide piers, gentle tide", difficulty: "Easy", diffClass: "easy", icon: "wind",
      tip: "Slow water and generous wooden piers. A great place to practice your double jump.",
      accent: "#ffb16b", sky: ["#1d1747", "#7b3b79", "#ff8a66", "#ffc17a"],
      far: "#2a1d52", mid: "#3d245f", waterTop: "#7ee8df", waterDeep: "#1c6f95", waterFoam: "#e6fffb",
      plat: { top: "#e0a45f", side: "#94582b", edge: "#ffd39a", stud: "#f3bd7c" },
      water: { start: 610, peak: 132, rise: 43, hold: 6, drain: 7 },
      layout: { minW: 150, maxW: 250, gapMin: 46, gapMax: 115, rows: 7 },
      moving: 0, ice: false, particles: "fireflies", hazard: null,
      reward: { winCoins: 40, winGems: 1 }
    },
    {
      id: "clocktower", name: "Clocktower Plaza", tagline: "Stone ledges, ticking clock", difficulty: "Medium", diffClass: "medium", icon: "clock",
      tip: "Narrow cobblestone ledges with two drifting clock-hand platforms. Keep moving upward.",
      accent: "#ffd98a", sky: ["#101436", "#2c2f73", "#6452a6", "#e59a8e"],
      far: "#1b1f4d", mid: "#2c2a63", waterTop: "#77c4ff", waterDeep: "#173a7a", waterFoam: "#e8f4ff",
      plat: { top: "#c9b79c", side: "#6e6253", edge: "#f3e6ce", stud: "#e4d4b8" },
      water: { start: 610, peak: 130, rise: 37, hold: 6, drain: 7 },
      layout: { minW: 96, maxW: 180, gapMin: 58, gapMax: 125, rows: 7 },
      moving: 2, ice: false, particles: "dust", hazard: null,
      reward: { winCoins: 55, winGems: 1 }
    },
    {
      id: "neon", name: "Neon Rooftops", tagline: "Hover-barges over a glowing city", difficulty: "Hard", diffClass: "hard", icon: "bolt",
      tip: "Narrow neon rooftops — many of them move. Watch the pattern before you leap.",
      accent: "#ff7ae6", sky: ["#070716", "#161044", "#44177a", "#a326a8"],
      far: "#0e0c2b", mid: "#1b1246", waterTop: "#ff7ae6", waterDeep: "#5b1aa8", waterFoam: "#ffe0ff",
      plat: { top: "#2b2866", side: "#15123a", edge: "#3ef2ff", stud: "#8f7bff" },
      water: { start: 610, peak: 128, rise: 33, hold: 6, drain: 6 },
      layout: { minW: 82, maxW: 150, gapMin: 66, gapMax: 128, rows: 7 },
      moving: 5, ice: false, particles: "stars", hazard: null,
      reward: { winCoins: 70, winGems: 2 }
    },
    {
      id: "harbor", name: "Frozen Harbor", tagline: "Slippery ice floes, snowfall", difficulty: "Medium", diffClass: "medium", icon: "snow",
      tip: "Ice platforms are slippery — tap the opposite direction to stop. Snowfall hides the next ledge.",
      accent: "#a8e8ff", sky: ["#0d1b3d", "#25457f", "#5a86c4", "#b9dcf5"],
      far: "#1b2f5c", mid: "#2e4a80", waterTop: "#c8f3ff", waterDeep: "#27609b", waterFoam: "#ffffff",
      plat: { top: "#dff4ff", side: "#7fb2db", edge: "#ffffff", stud: "#b8e4ff" },
      water: { start: 610, peak: 130, rise: 36, hold: 6, drain: 7 },
      layout: { minW: 104, maxW: 195, gapMin: 58, gapMax: 120, rows: 7 },
      moving: 2, ice: true, particles: "snow", hazard: null,
      reward: { winCoins: 60, winGems: 1 }
    },
    {
      id: "foundry", name: "Molten Foundry", tagline: "Rising lava, crumbling steel", difficulty: "Insane", diffClass: "insane", icon: "volcano",
      tip: "The lava climbs fast and the catwalks are tiny. Every second above it counts.",
      accent: "#ff7a3d", sky: ["#160a0c", "#3d1215", "#7a2118", "#e2552b"],
      far: "#200c0d", mid: "#381414", waterTop: "#ffb347", waterDeep: "#b3220f", waterFoam: "#ffe07a",
      plat: { top: "#5b4a47", side: "#2b2020", edge: "#ff8a3d", stud: "#8a6a5c" },
      water: { start: 610, peak: 126, rise: 29, hold: 5, drain: 5 },
      layout: { minW: 76, maxW: 140, gapMin: 70, gapMax: 132, rows: 7 },
      moving: 3, ice: false, particles: "embers", hazard: "geyser",
      reward: { winCoins: 90, winGems: 3 }
    }
  ];

  /* ---------------- friends: original Blockwave crew (bot personas) ---------------- */
  const CREW = [
    { id: "waverider", name: "WaveRider", online: true, status: { text: "Survive the Flood", icon: "gamepad", game: "flood" }, eq: { hat: "cap", shirt: "wave_tee", trail: "bubbles" } },
    { id: "pixelpam", name: "PixelPam", online: true, status: { text: "Gem Rush Simulator", icon: "gamepad", game: "simulator" }, eq: { hat: "beanie", face: "shades", shirt: "hoodie" } },
    { id: "turbotess", name: "TurboTess", online: true, status: { text: "Sky Steps Obby", icon: "gamepad", game: "obby" }, eq: { hat: "propeller", shirt: "cosmic", back: "wings", trail: "stardust" } },
    { id: "captainkelp", name: "CaptainKelp", online: true, status: { text: "Online", icon: "circle" }, eq: { hat: "top_hat", face: "shades", shirt: "tux", back: "jetpack" } },
    { id: "novabricks", name: "NovaBricks", online: true, status: { text: "Block Tycoon", icon: "gamepad", game: "tycoon" }, eq: { hat: "halo", face: "star", shirt: "cosmic", trail: "prism" } },
    { id: "echocrafter", name: "EchoCrafter", online: true, status: { text: "In Catalog", icon: "shop" }, eq: { hat: "beanie", face: "smile", shirt: "lava_armor" } },
    { id: "mossymilo", name: "MossyMilo", online: true, status: { text: "Daily Rewards", icon: "gift" }, eq: { hat: "cap", face: "star", shirt: "hoodie", trail: "flame" } },
    { id: "sunnyflo", name: "SunnyFlo", online: false, status: { text: "Offline · 2h ago", icon: "clock" }, eq: { hat: "halo", face: "smile", shirt: "cosmic" } },
    { id: "dizzydock", name: "DizzyDock", online: false, status: { text: "Offline · yesterday", icon: "clock" }, eq: { hat: "propeller", face: "shades", back: "backpack" } },
    { id: "boltbea", name: "BoltBea", online: true, status: { text: "Online", icon: "circle" }, eq: { hat: "crown", face: "visor", shirt: "lava_armor", back: "wings", trail: "flame" } },
    { id: "quietquartz", name: "QuietQuartz", online: false, status: { text: "Offline · 5h ago", icon: "clock" }, eq: { hat: "top_hat", face: "shades", shirt: "tux", trail: "prism" } },
    { id: "juniorjax", name: "JuniorJax", online: true, status: { text: "Survive the Flood", icon: "gamepad", game: "flood" }, eq: { hat: "cap", face: "smile", shirt: "wave_tee", trail: "bubbles" } }
  ];
  const STARTER_FRIENDS = ["waverider", "pixelpam", "turbotess", "captainkelp", "novabricks", "echocrafter", "mossymilo", "sunnyflo"];

  /* ---------------- 3D games hub ---------------- */
  const GAMES = [
    {
      id: "flood", title: "Survive the Flood", genre: "Survival", genreKey: "survival",
      tagline: "Outrun the rising water", rating: 96, players: "0", badge: "LIVE EVENT", badgeClass: "hot",
      desc: "Climb five storm-swept 3D arenas while the flood rises, peaks and drains. Double-jump, grab coins and ride geysers to the top.",
      reward: "Up to 90 coins + 3 gems per clear", accent: "#0b7bd6"
    },
    {
      id: "simulator", title: "Gem Rush Simulator", genre: "Simulator", genreKey: "simulator",
      tagline: "Vacuum up coins, buy upgrades, break the economy", rating: 92, players: "0", badge: "NEW", badgeClass: "new",
      desc: "Sprint around a floating 3D lab hoovering up coins and gems. Spend your haul on Bigger Bags, Turbo Boots, Coin Magnet and Gem Luck upgrades.",
      reward: "Every pickup pays real coins — gems too", accent: "#129d6b"
    },
    {
      id: "obby", title: "Sky Steps Obby", genre: "Obby", genreKey: "obby",
      tagline: "Climb the floating tower to the golden summit", rating: 89, players: "0", badge: "HOT", badgeClass: "new",
      desc: "Leap up 13 colorful, drifting platforms above the clouds. Time your double jumps, hit checkpoints and grab the trophy at the top.",
      reward: "First clear: 120 coins + 3 gems", accent: "#e8720c"
    },
    {
      id: "tycoon", title: "Block Tycoon", genre: "Tycoon", genreKey: "tycoon",
      tagline: "Build droppers, print coins, get rich", rating: 91, players: "0", badge: "CLASSIC", badgeClass: "new",
      desc: "Buy and upgrade coin droppers on your own floating 3D base. Loose coins drift right into your pockets — reinvest them and watch the numbers snowball.",
      reward: "Passive coin droppers — gems from the Gem Press", accent: "#c98a00"
    },
    {
      id: "arena", title: "Laser Arena 3D", genre: "Survival", genreKey: "survival",
      tagline: "Neon cyber arena with jump pads & energy orbs", rating: 94, players: "0", badge: "3D LIVE", badgeClass: "hot",
      desc: "Drop into a glowing 3D multiplayer arena! Bounce off launch pads, weave around neon cover pillars, collect energy orbs, and out-jump your friends.",
      reward: "Live energy orbs & multiplayer action", accent: "#e879f9"
    },
    {
      id: "hangout", title: "Island Hangout 3D", genre: "Hangout", genreKey: "hangout",
      tagline: "Chill sunset island with campfire & lookout tower", rating: 97, players: "0", badge: "SOCIAL", badgeClass: "new",
      desc: "Explore a cozy floating 3D sunset island with friends! Climb the lookout tower, relax by the glowing campfire, and show off your avatar.",
      reward: "Social hangout · live 3D multiplayer", accent: "#fb923c"
    },
    {
      id: "parkour", title: "Rainbow Parkour 3D", genre: "Obby", genreKey: "obby",
      tagline: "Climb the spiral rainbow tower in the clouds", rating: 95, players: "0", badge: "HOT", badgeClass: "hot",
      desc: "Sprint and leap up a giant 3D spiral rainbow tower with drifting platforms, speed jumps, and a golden crown at the summit!",
      reward: "Summit reward: 150 coins + 4 gems", accent: "#38bdf8"
    }
  ];

  /* ---------------- Gem Rush Simulator upgrades ---------------- */
  const SIM_UPGRADES = [
    { id: "value", name: "Bigger Bags", desc: "+1 coin per pickup", icon: "bag", base: 40, growth: 1.58, max: 30 },
    { id: "speed", name: "Turbo Boots", desc: "+10% move speed", icon: "bolt", base: 65, growth: 1.68, max: 20 },
    { id: "magnet", name: "Coin Magnet", desc: "+0.55 pickup range", icon: "heart", base: 90, growth: 1.72, max: 15 },
    { id: "luck", name: "Gem Luck", desc: "More pickups & gem drops", icon: "gem", base: 140, growth: 1.8, max: 15 }
  ];

  /* ---------------- Block Tycoon droppers ---------------- */
  const TYCOON_DROPPERS = [
    { id: "coin", name: "Coin Dropper", desc: "Drops a small stack every 2.4s", icon: "coin", cost: 60, growth: 1.82, interval: 2.4, value: 2, kind: "coin", accent: "#f0b429" },
    { id: "fast", name: "Turbo Dropper", desc: "Faster drops, bigger stacks", icon: "bolt", cost: 280, growth: 1.88, interval: 1.7, value: 5, kind: "coin", accent: "#2e9be6" },
    { id: "gem", name: "Gem Press", desc: "Presses coins + a gem every 14s", icon: "gem", cost: 700, growth: 1.95, interval: 3.2, value: 9, kind: "gem", gemEvery: 14, accent: "#1fb98a" },
    { id: "mega", name: "Mega Mint", desc: "Massive stacks — the endgame printer", icon: "crown", cost: 1600, growth: 2.0, interval: 1.3, value: 18, kind: "coin", accent: "#d6459a" }
  ];

  window.BWData = { RARITY, CATEGORIES, CATALOG, SLOTS, SLOT_LABELS, DEFAULT_LOOK, REWARDS, MAPS, CREW, STARTER_FRIENDS, GAMES, SIM_UPGRADES, TYCOON_DROPPERS };
})();
