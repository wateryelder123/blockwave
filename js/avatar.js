/* Blockwave avatar: fully custom SVG blocky character + catalog item art. */
(function () {
  "use strict";

  const D = window.BWData;

  function lookFor(equipped) {
    const look = JSON.parse(JSON.stringify(D.DEFAULT_LOOK));
    const eq = equipped || {};
    for (const slot of D.SLOTS) {
      const id = eq[slot];
      if (!id) continue;
      const item = D.CATALOG.find(i => i.id === id);
      if (item) look[slot] = Object.assign({}, item.look);
    }
    return look;
  }

  /* ---------- hair art, local origin = top-centre of head ---------- */
  function hairArt(h) {
    if (!h || typeof h !== "object") return "";
    const c = h.color || "#3b2419", a = h.accent || "#6e4733";
    switch (h.style) {
      case "spiky": return `
        <path d="M-42 22 L-40 0 L-32 -16 L-18 -8 L-10 -34 L4 -14 L16 -36 L26 -14 L40 -22 L42 22 Q28 8 16 14 Q0 2 -16 14 Q-28 6 -42 22 Z" fill="${c}"/>
        <path d="M-10 -34 L-4 -14 M16 -36 L22 -14" stroke="${a}" stroke-width="3" stroke-linecap="round"/>`;
      case "bob": return `
        <path d="M-44 62 Q-46 -22 0 -24 Q46 -22 44 62 L32 62 L30 14 Q14 2 0 12 Q-14 2 -30 14 L-32 62 Z" fill="${c}"/>
        <path d="M-24 -10 Q0 -18 24 -10" stroke="${a}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>`;
      case "afro": return `
        <circle cx="0" cy="-4" r="46" fill="${c}"/>
        <circle cx="-32" cy="8" r="22" fill="${c}"/>
        <circle cx="32" cy="8" r="22" fill="${c}"/>
        <circle cx="-18" cy="-22" r="14" fill="${a}" opacity=".45"/>`;
      case "ponytail": return `
        <path d="M28 -6 Q58 -14 60 22 Q60 44 46 56 Q44 26 28 16 Z" fill="${c}"/>
        <ellipse cx="32" cy="4" rx="7" ry="10" fill="${a}"/>
        <path d="M-42 20 Q-42 -24 0 -26 Q42 -24 42 20 Q20 4 0 10 Q-20 4 -42 20 Z" fill="${c}"/>`;
      default: return "";
    }
  }

  /* ---------- accessory art, local origin = centre of face ---------- */
  function accessoryArt(acc) {
    if (!acc) return "";
    const c = acc.color || "#1e293b", a = acc.accent || "#4fe3e0";
    switch (acc.style) {
      case "headphones": return `
        <path d="M-42 -4 Q-42 -48 0 -48 Q42 -48 42 -4" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/>
        <rect x="-50" y="-12" width="16" height="32" rx="7" fill="${c}" stroke="${a}" stroke-width="3"/>
        <rect x="34" y="-12" width="16" height="32" rx="7" fill="${c}" stroke="${a}" stroke-width="3"/>`;
      case "scarf": return `
        <rect x="-40" y="28" width="80" height="18" rx="8" fill="${c}"/>
        <rect x="-24" y="28" width="10" height="18" fill="${a}" opacity=".85"/>
        <rect x="8" y="28" width="10" height="18" fill="${a}" opacity=".85"/>
        <rect x="14" y="42" width="16" height="32" rx="6" fill="${c}"/>
        <rect x="14" y="54" width="16" height="6" fill="${a}" opacity=".85"/>`;
      case "catears": return `
        <path d="M-34 -32 L-24 -64 L-6 -38 Z" fill="${c}" stroke="${a}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M34 -32 L24 -64 L6 -38 Z" fill="${c}" stroke="${a}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M-26 -38 L-22 -54 L-12 -40 Z" fill="${a}" opacity=".9"/>
        <path d="M26 -38 L22 -54 L12 -40 Z" fill="${a}" opacity=".9"/>`;
      case "chain": return `
        <path d="M-24 38 Q0 64 24 38" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>
        <polygon points="0,48 9,58 0,68 -9,58" fill="${a}" stroke="#fff" stroke-width="1.5"/>`;
      case "bandana": return `
        <path d="M-40 -26 Q0 -18 40 -26 L40 -14 Q0 -6 -40 -14 Z" fill="${c}"/>
        <circle cx="-18" cy="-19" r="2.2" fill="${a}"/><circle cx="0" cy="-15" r="2.2" fill="${a}"/><circle cx="18" cy="-19" r="2.2" fill="${a}"/>
        <path d="M38 -20 L54 -14 L50 -4 L38 -14 Z" fill="${c}"/>`;
      case "horns": return `
        <path d="M-30 -28 Q-54 -44 -48 -72 Q-34 -52 -18 -36 Z" fill="${c}" stroke="${a}" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M30 -28 Q54 -44 48 -72 Q34 -52 18 -36 Z" fill="${c}" stroke="${a}" stroke-width="2.5" stroke-linejoin="round"/>`;
      case "eyepatch": return `
        <path d="M-38 -12 L38 -18" stroke="${a}" stroke-width="4"/>
        <rect x="-28" y="-15" width="22" height="19" rx="7" fill="${c}"/>`;
      case "bowtie": return `
        <polygon points="-20,38 -2,46 -20,56" fill="${c}" stroke="${a}" stroke-width="1.5"/>
        <polygon points="20,38 2,46 20,56" fill="${c}" stroke="${a}" stroke-width="1.5"/>
        <circle cx="0" cy="47" r="5" fill="${a}"/>`;
      case "mask": return `
        <rect x="-34" y="4" width="68" height="24" rx="8" fill="${c}" stroke="${a}" stroke-width="2.5"/>
        <path d="M-18 16 L-6 16 M6 16 L18 16" stroke="${a}" stroke-width="4" stroke-linecap="round"/>`;
      case "auraring": return `
        <ellipse cx="0" cy="-6" rx="52" ry="18" fill="none" stroke="${c}" stroke-width="5" opacity=".75"/>
        <ellipse cx="0" cy="-6" rx="46" ry="13" fill="none" stroke="${a}" stroke-width="2" opacity=".9"/>`;
      case "inferno_horns": return `
        <path d="M-28 -26 Q-58 -48 -52 -78 Q-32 -54 -14 -34 Z" fill="${c}" stroke="${a}" stroke-width="3"/>
        <path d="M28 -26 Q58 -48 52 -78 Q32 -54 14 -34 Z" fill="${c}" stroke="${a}" stroke-width="3"/>
        <circle cx="44" cy="-12" r="9" fill="#ff5722" opacity=".85"/><circle cx="44" cy="-12" r="5" fill="#fde047"/>`;
      default: return "";
    }
  }

  /* ---------- hat art, local origin = top-centre of head ---------- */
  function hatArt(h) {
    if (!h) return "";
    const c = h.color || "#7a5cff", a = h.accent || "#ffffff";
    switch (h.style) {
      case "cap": return `
        <path d="M-38 8 Q-38 -30 0 -32 Q38 -30 38 8 Z" fill="${c}"/>
        <path d="M0 -32 Q-6 -14 -4 8 M0 -32 Q8 -14 8 8" stroke="rgba(0,0,0,.18)" stroke-width="2.5" fill="none"/>
        <circle cx="0" cy="-31" r="4" fill="${c}"/>
        <path d="M-10 -8 Q-16 -20 -6 -26" stroke="rgba(255,255,255,.3)" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M4 6 Q38 2 54 12 Q56 20 44 21 Q22 15 2 16 Z" fill="${c}" stroke="rgba(0,0,0,.16)" stroke-width="2"/>
        <path d="M4 6 Q38 2 54 12" stroke="${a}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
      case "beanie": return `
        <path d="M-39 10 Q-39 -34 0 -36 Q39 -34 39 10 Z" fill="${c}"/>
        <circle cx="0" cy="-40" r="10" fill="${a}"/>
        <path d="M-22 -14 Q-14 -28 0 -30 M22 -14 Q16 -26 6 -30" stroke="rgba(255,255,255,.25)" stroke-width="4" fill="none" stroke-linecap="round"/>
        <rect x="-42" y="2" width="84" height="16" rx="8" fill="${a}"/>
        <path d="M-32 6v8M-22 6v8M-12 6v8M-2 6v8M8 6v8M18 6v8M28 6v8" stroke="rgba(0,0,0,.16)" stroke-width="2.4" stroke-linecap="round"/>`;
      case "tophat": return `
        <ellipse cx="0" cy="2" rx="54" ry="11" fill="${c}"/>
        <path d="M-31 2 L-34 -44 Q0 -52 34 -44 L31 2 Z" fill="${c}"/>
        <path d="M-33 -30 Q0 -37 33 -30 L32 -18 Q0 -25 -32 -18 Z" fill="${a}"/>
        <rect x="-12" y="-28" width="24" height="14" rx="3" fill="${c}" stroke="${a}" stroke-width="2.5"/>
        <path d="M-22 -38 L-24 -8" stroke="rgba(255,255,255,.22)" stroke-width="5" stroke-linecap="round"/>
        <ellipse cx="0" cy="-2" rx="48" ry="6" fill="rgba(0,0,0,.18)"/>`;
      case "crown": return `
        <path d="M-34 6 L-40 -30 L-19 -15 L0 -42 L19 -15 L40 -30 L34 6 Z" fill="${c}" stroke="#b8860b" stroke-width="3" stroke-linejoin="round"/>
        <path d="M-34 6 L34 6 L31 18 L-31 18 Z" fill="#f0b429" stroke="#b8860b" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="0" cy="-24" r="6" fill="${a}" stroke="#fff" stroke-width="2"/>
        <circle cx="-30" cy="-22" r="4.5" fill="#7de8ff" stroke="#fff" stroke-width="1.6"/>
        <circle cx="30" cy="-22" r="4.5" fill="#7de8ff" stroke="#fff" stroke-width="1.6"/>
        <circle cx="-16" cy="12" r="3.4" fill="#ff5b8a"/><circle cx="16" cy="12" r="3.4" fill="#7de8ff"/>
        <path d="M-28 -28 L-30 -6" stroke="rgba(255,255,255,.45)" stroke-width="3" stroke-linecap="round"/>`;
      case "halo": return `
        <ellipse class="av-halo" cx="0" cy="-30" rx="40" ry="12" fill="none" stroke="${c}" stroke-width="8"/>
        <ellipse cx="0" cy="-30" rx="40" ry="12" fill="none" stroke="#ffffff" stroke-width="2.6" opacity=".8"/>
        <ellipse cx="0" cy="-30" rx="52" ry="20" fill="${c}" opacity=".18"/>`;
      case "propeller": return `
        <path d="M-38 8 Q-38 -26 0 -28 Q38 -26 38 8 Z" fill="${c}"/>
        <path d="M-8 6 Q-14 -8 -4 -18" stroke="rgba(255,255,255,.32)" stroke-width="4" fill="none" stroke-linecap="round"/>
        <ellipse cx="0" cy="4" rx="48" ry="7" fill="${c}" stroke="rgba(0,0,0,.15)" stroke-width="2"/>
        <rect x="-3" y="-46" width="6" height="22" rx="3" fill="#5f6b85"/>
        <g class="av-prop" style="transform-origin:0px -46px"><ellipse cx="-22" cy="-46" rx="24" ry="6" fill="${a}"/><ellipse cx="22" cy="-46" rx="24" ry="6" fill="${a}" opacity=".85"/></g>
        <circle cx="0" cy="-46" r="5" fill="#ffffff" stroke="#5f6b85" stroke-width="2"/>`;
      case "viking": return `
        <path d="M-40 10 Q-40 -28 0 -30 Q40 -28 40 10 Z" fill="${c}" stroke="#334155" stroke-width="2"/>
        <rect x="-42" y="2" width="84" height="10" rx="5" fill="#475569"/>
        <path d="M-38 -8 Q-62 -20 -56 -44 Q-44 -26 -30 -18 Z" fill="${a}"/>
        <path d="M38 -8 Q62 -20 56 -44 Q44 -26 30 -18 Z" fill="${a}"/>`;
      case "wizard": return `
        <ellipse cx="0" cy="6" rx="56" ry="12" fill="${c}"/>
        <path d="M-34 6 L0 -58 L34 6 Z" fill="${c}"/>
        <circle cx="-6" cy="-16" r="4" fill="${a}"/><circle cx="10" cy="-28" r="3" fill="${a}"/><circle cx="2" cy="-42" r="2.5" fill="${a}"/>`;
      default: return "";
    }
  }

  /* ---------- face art, local origin = centre of face ---------- */
  function faceArt(f) {
    const s = (f && f.style) || "smile";
    if (s === "shades") {
      return `
        <rect x="-32" y="-15" width="27" height="20" rx="7" fill="${f.color || "#15151f"}"/>
        <rect x="5" y="-15" width="27" height="20" rx="7" fill="${f.color || "#15151f"}"/>
        <path d="M-5 -6 Q0 -10 5 -6" stroke="${f.color || "#15151f"}" stroke-width="4" fill="none"/>
        <path d="M-27 -11 L-16 -11 M10 -11 L21 -11" stroke="${f.accent || "#5ad1ff"}" stroke-width="3" stroke-linecap="round"/>
        <path d="M-8 16 Q0 23 10 16" stroke="#3a2a24" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    }
    if (s === "star") {
      const star = (x) => `<path transform="translate(${x},-3)" d="M0 -13 L3.8 -4.2 L13.2 -3.5 L6 2.4 L8.3 11.5 L0 6.6 L-8.3 11.5 L-6 2.4 L-13.2 -3.5 L-3.8 -4.2 Z" fill="${f.color || "#ffd34d"}" stroke="#c98a00" stroke-width="2" stroke-linejoin="round"/>`;
      return star(-17) + star(17) + `<ellipse cx="0" cy="17" rx="7" ry="8" fill="#7a3b2e"/><path d="M-3 21 Q0 19 3 21" stroke="#ff9a8a" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    }
    if (s === "angry") {
      return `
        <path d="M-28 -16 L-9 -8 M28 -16 L9 -8" stroke="#3a2a24" stroke-width="5" stroke-linecap="round"/>
        <ellipse cx="-17" cy="1" rx="5.5" ry="7" fill="#2a1f1c"/><ellipse cx="17" cy="1" rx="5.5" ry="7" fill="#2a1f1c"/>
        <circle cx="-15.5" cy="-1" r="2" fill="#fff"/><circle cx="18.5" cy="-1" r="2" fill="#fff"/>
        <path d="M-13 19 Q0 10 13 19" stroke="${f.color || "#ff5b4d"}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
    }
    if (s === "visor") {
      return `
        <rect x="-34" y="-14" width="68" height="22" rx="11" fill="#102523" stroke="${f.color || "#39ffd0"}" stroke-width="3"/>
        <path d="M-24 -3 L-15 -3 M-6 -3 L8 -3 M17 -3 L24 -3" stroke="${f.color || "#39ffd0"}" stroke-width="4" stroke-linecap="round"/>
        <rect x="-34" y="-14" width="68" height="8" rx="4" fill="rgba(255,255,255,.14)"/>
        <path d="M-7 18 L7 18" stroke="#3a2a24" stroke-width="4" stroke-linecap="round"/>`;
    }
    if (s === "wink") {
      return `<ellipse cx="-18" cy="-2" rx="6" ry="8.5" fill="#2c2420"/><path d="M10 -2 Q18 -9 26 -2" stroke="#2c2420" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M-14 16 Q0 27 14 16" stroke="#3a2a24" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
    }
    if (s === "surprised") {
      return `<ellipse cx="-18" cy="-4" rx="6.5" ry="9" fill="#2c2420"/><ellipse cx="18" cy="-4" rx="6.5" ry="9" fill="#2c2420"/><ellipse cx="0" cy="17" rx="8" ry="10" fill="#2c2420"/>`;
    }
    if (s === "cat") {
      return `<ellipse cx="-17" cy="-2" rx="5.5" ry="7.5" fill="#2c2420"/><ellipse cx="17" cy="-2" rx="5.5" ry="7.5" fill="#2c2420"/><path d="M-11 14 Q-5 22 0 14 Q5 22 11 14" stroke="#3a2a24" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    }
    if (s === "glitch") {
      return `<rect x="-28" y="-10" width="18" height="12" fill="${f.color || "#0ea5e9"}"/><rect x="10" y="-10" width="18" height="12" fill="#ec4899"/><path d="M-14 16 H14" stroke="#0f172a" stroke-width="4.5" stroke-linecap="round"/>`;
    }
    if (s === "gold") {
      return `<ellipse cx="-18" cy="-2" rx="6.5" ry="8.5" fill="${f.color || "#fbbf24"}" stroke="#92400e" stroke-width="2"/><ellipse cx="18" cy="-2" rx="6.5" ry="8.5" fill="${f.color || "#fbbf24"}" stroke="#92400e" stroke-width="2"/><path d="M-12 17 Q4 24 18 12" stroke="#92400e" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
    }
    return `
      <ellipse cx="-18" cy="-2" rx="6" ry="8.5" fill="#2c2420"/><ellipse cx="18" cy="-2" rx="6" ry="8.5" fill="#2c2420"/>
      <circle cx="-16" cy="-5" r="2.2" fill="#fff"/><circle cx="20" cy="-5" r="2.2" fill="#fff"/>
      <path d="M-15 15 Q0 28 15 15" stroke="#3a2a24" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      <path d="M-9 20 Q0 25 9 20" stroke="#c96a5a" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".7"/>`;
  }

  /* ---------- shirt art, local origin = torso centre (torso is 72x72) ---------- */
  function shirtBody(look) {
    const c = look.color || "#3b82f6", a = look.accent || "#ffffff", st = look.style || "tee";
    let fill = c, defs = "";
    if (st === "cosmic") {
      defs = `<defs><linearGradient id="cosmicG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#150d3d"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>`;
      fill = "url(#cosmicG)";
    }
    let extra = "";
    if (st === "tee") {
      extra = `<path d="M-34 8 Q-16 -6 0 8 Q16 22 34 8 L34 16 Q16 30 0 16 Q-16 2 -34 18 Z" fill="${a}" opacity=".95"/><path d="M-36 6 Q-18 -8 0 6 Q18 20 36 6" stroke="${a}" stroke-width="3.5" fill="none" opacity=".65"/>`;
    } else if (st === "hoodie") {
      extra = `<path d="M-26 -36 Q0 -14 26 -36 L22 -42 Q0 -24 -22 -42 Z" fill="rgba(255,255,255,.1)"/><path d="M-12 -26 L-14 6 M12 -26 L14 6" stroke="${a}" stroke-width="4" stroke-linecap="round"/><circle cx="-14" cy="8" r="3.4" fill="${a}"/><circle cx="14" cy="8" r="3.4" fill="${a}"/><path d="M-19 22 h38 v11 h-38 z" fill="none" stroke="${a}" stroke-width="3" opacity=".8"/><path d="M-36 30 h72" stroke="${a}" stroke-width="4" opacity=".6"/>`;
    } else if (st === "armor") {
      extra = `<path d="M-24 -36 L-12 -16 L-22 2 M24 -36 L12 -16 L22 2 M-10 36 L0 20 L10 36" stroke="${a}" stroke-width="3.5" fill="none" stroke-linejoin="round"/><circle cx="0" cy="-4" r="11" fill="${a}" opacity=".9"/><circle cx="0" cy="-4" r="6" fill="#fff6c8"/><path d="M-32 0 L-32 26 M32 0 L32 26" stroke="${a}" stroke-width="3" opacity=".55"/>`;
    } else if (st === "tux") {
      extra = `<path d="M-34 -36 L-10 -36 L0 -12 L10 -36 L34 -36 L18 2 L0 22 L-18 2 Z" fill="${a}" opacity=".95"/><path d="M-34 -36 L-14 -36 L0 -10 L-18 4 Z M34 -36 L14 -36 L0 -10 L18 4 Z" fill="#0d101c"/><path d="M-14 -14 L0 -8 L14 -14 L10 -4 L0 0 L-10 -4 Z" fill="${a}"/><path d="M-20 -12 L-15 -3 M20 -12 L15 -3" stroke="#0d101c" stroke-width="2.5"/><circle cx="0" cy="14" r="2.5" fill="${a}"/><circle cx="0" cy="24" r="2.5" fill="${a}"/>`;
    } else if (st === "cosmic") {
      extra = `<circle cx="-16" cy="-14" r="2.4" fill="${a}"/><circle cx="18" cy="-20" r="1.8" fill="#fff"/><circle cx="8" cy="6" r="2.2" fill="#8fe8ff"/><circle cx="-22" cy="18" r="1.6" fill="#fff"/><circle cx="22" cy="22" r="2" fill="${a}"/><path d="M-30 22 Q-6 0 30 -8" stroke="${a}" stroke-width="5" fill="none" opacity=".45" stroke-linecap="round"/><path d="M-20 30 Q4 12 26 10" stroke="#8fe8ff" stroke-width="3" fill="none" opacity=".5" stroke-linecap="round"/><path d="M-24 -26 Q-10 -14 2 -20" stroke="${a}" stroke-width="2.5" fill="none" opacity=".6" stroke-linecap="round"/>`;
    }
    return `${defs}<rect x="-36" y="-36" width="72" height="72" rx="10" fill="${fill}"/><rect x="-36" y="-36" width="72" height="14" rx="7" fill="rgba(255,255,255,.10)"/>${extra}`;
  }

  function sleeveFill(look) {
    return look.style === "cosmic" ? "url(#cosmicG)" : look.color;
  }

  /* ---------- back accessory art, local origin = torso centre ---------- */
  function backArt(b) {
    if (!b) return "";
    const c = b.color || "#b5652e", a = b.accent || "#ffd9a0";
    switch (b.style) {
      case "wings": {
        const wing = (m) => `<g transform="${m}"><path d="M-30 -26 C-58 -62 -86 -66 -98 -48 C-82 -44 -76 -30 -82 -18 C-64 -22 -52 -12 -56 2 C-42 -6 -32 0 -30 12 Z" fill="${c}" stroke="${a}" stroke-width="3" stroke-linejoin="round"/><path d="M-40 -26 C-58 -40 -74 -44 -86 -42 M-42 -12 C-58 -24 -70 -26 -80 -24 M-40 2 C-52 -6 -60 -8 -68 -8" stroke="${a}" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
        return wing("translate(0,0)") + wing("translate(-100,0) scale(-1,1) translate(-100,0)");
      }
      case "backpack": return `
        <rect x="-54" y="-52" width="108" height="96" rx="16" fill="${c}" stroke="rgba(0,0,0,.2)" stroke-width="3"/>
        <rect x="-54" y="-52" width="108" height="16" rx="8" fill="rgba(255,255,255,.16)"/>
        <rect x="-38" y="4" width="76" height="34" rx="9" fill="${a}" opacity=".65"/>
        <rect x="-56" y="-18" width="12" height="34" rx="5" fill="${a}" opacity=".7"/><rect x="44" y="-18" width="12" height="34" rx="5" fill="${a}" opacity=".7"/>
        <path d="M-8 -38 h16 M-8 -38 v14" stroke="${a}" stroke-width="3" stroke-linecap="round"/>`;
      case "shell": return `
        <ellipse cx="0" cy="0" rx="62" ry="50" fill="${c}" stroke="rgba(0,0,0,.25)" stroke-width="3"/>
        <path d="M0 -48 L0 48 M-30 -40 L30 40 M30 -40 L-30 40" stroke="${a}" stroke-width="4" opacity=".7"/>
        <ellipse cx="0" cy="0" rx="22" ry="17" fill="none" stroke="${a}" stroke-width="4" opacity=".8"/>
        <ellipse cx="-24" cy="-26" rx="12" ry="7" fill="rgba(255,255,255,.22)" transform="rotate(-30 -24 -26)"/>`;
      case "jetpack": {
        const tank = (x) => `<g transform="translate(${x},0)">
          <rect x="-16" y="-36" width="32" height="76" rx="15" fill="${c}" stroke="rgba(0,0,0,.22)" stroke-width="3"/>
          <rect x="-11" y="-28" width="8" height="44" rx="4" fill="rgba(255,255,255,.3)"/>
          <rect x="-13" y="36" width="26" height="9" rx="3" fill="#4a5568"/>
          <path class="av-flame" d="M-9 46 Q-3 66 0 58 Q3 70 9 46 Z" fill="${a}"/>
          <path d="M-8 -36 Q0 -46 8 -36 Z" fill="#4a5568"/></g>`;
        return tank(-46) + tank(46) + `<rect x="-34" y="-12" width="68" height="10" rx="5" fill="#4a5568" opacity=".7"/>`;
      }
      case "cape": return `
        <path d="M-34 -34 L34 -34 L58 64 Q0 52 -58 64 Z" fill="${c}" stroke="${a}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M-16 -34 L-26 52 M16 -34 L26 52" stroke="rgba(0,0,0,.18)" stroke-width="3"/>`;
      case "sword": return `
        <g transform="rotate(-38)">
          <rect x="-7" y="-76" width="14" height="72" rx="3" fill="${c}" stroke="#fff" stroke-width="2"/>
          <rect x="-20" y="-8" width="40" height="9" rx="4" fill="${a}"/>
          <rect x="-6" y="0" width="12" height="22" rx="3" fill="#475569"/>
        </g>`;
      case "guitar": return `
        <g transform="rotate(-28)">
          <rect x="-5" y="-74" width="10" height="58" rx="3" fill="#1e293b"/>
          <ellipse cx="0" cy="0" rx="24" ry="30" fill="${c}" stroke="${a}" stroke-width="3"/>
          <circle cx="0" cy="-2" r="9" fill="#0f172a"/>
        </g>`;
      case "shield": return `
        <path d="M-38 -36 L38 -36 L32 16 Q0 52 -32 16 Z" fill="${c}" stroke="${a}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M-18 -8 Q0 -22 18 -8 Q0 6 -18 -8 Z" fill="${a}" opacity=".9"/>`;
      case "greatsword": return `
        <g transform="rotate(-40)">
          <rect x="-10" y="-88" width="20" height="84" rx="4" fill="${c}" stroke="${a}" stroke-width="4"/>
          <rect x="-26" y="-8" width="52" height="11" rx="4" fill="${a}"/>
          <rect x="-7" y="2" width="14" height="24" rx="3" fill="#0f172a"/>
        </g>`;
      default: return "";
    }
  }

  /* ---------- trail decoration, local origin = bottom of feet ---------- */
  function trailArt(t, animate) {
    if (!t) return "";
    const c = t.color || "#8fd8ff", st = t.style;
    const cls = animate === false ? "" : "av-trail";
    if (st === "prism") {
      return `<g class="${cls}"><path d="M-34 6 Q-58 24 -78 16 Q-58 32 -30 22 Z" fill="#ff6b8a" opacity=".75"/><path d="M-28 0 Q-56 14 -84 2 Q-58 22 -24 14 Z" fill="#ffd34d" opacity=".7"/><path d="M-22 8 Q-44 36 -72 36 Q-44 44 -18 24 Z" fill="#5ad1ff" opacity=".65"/></g>`;
    }
    const pts = [[-28, 14, 9], [-48, 22, 7], [-64, 12, 5.5], [-38, 34, 5], [-76, 28, 4], [-54, 4, 4]];
    if (st === "stars") {
      return `<g class="${cls}">` + pts.map(([x, y, r], i) => `<path transform="translate(${x},${y}) scale(${r / 8}) rotate(${i * 25})" d="M0 -10 L2.9 -3.2 L10 -2.6 L4.6 1.8 L6.3 8.8 L0 5 L-6.3 8.8 L-4.6 1.8 L-10 -2.6 L-2.9 -3.2 Z" fill="${c}" opacity="${0.95 - i * 0.1}"/>`).join("") + `</g>`;
    }
    if (st === "flame") {
      return `<g class="${cls}"><path d="M-24 14 Q-44 28 -70 22 Q-54 36 -36 30 Q-50 44 -72 42 Q-42 52 -20 32 Z" fill="#ff5a2b" opacity=".8"/><path d="M-26 18 Q-42 28 -58 26 Q-44 36 -30 28 Z" fill="${c}" opacity=".9"/><circle cx="-66" cy="16" r="4" fill="#ffd34d" opacity=".8"/></g>`;
    }
    return `<g class="${cls}">` + pts.map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity=".26" stroke="${c}" stroke-width="2.2"/><circle cx="${x - r * .3}" cy="${y - r * .3}" r="${r * .28}" fill="#fff" opacity=".8"/>`).join("") + `</g>`;
  }

  /* ---------- full avatar (viewBox 0 0 200 260) ---------- */
  function build(look, opts) {
    const animate = !opts || opts.animate !== false;
    const L = look;
    const sleeve = sleeveFill(L);
    const arm = (m) => `<g class="${animate ? "av-arm" : ""}" transform="${m}">
        ${L.back && L.back.style === "armor" ? "" : ""}
        <rect x="-9" y="-4" width="18" height="46" rx="8" fill="${sleeve}" stroke="rgba(0,0,0,.10)" stroke-width="2"/>
        <rect x="-8" y="36" width="16" height="18" rx="7" fill="${L.skin}"/></g>`;
    const sleeveClass = (m) => `<g class="${animate ? "av-arm" : ""}" style="transform-origin: 0px 0px" transform="${m}">`;
    // arms pivot near the shoulder
    const armSvg = (side) => {
      const x = side < 0 ? -46 : 46;
      return `<g class="${animate ? "av-arm " + (side < 0 ? "av-arm-l" : "av-arm-r") : ""}" style="transform-origin:${x}px -26px">
        <rect x="${x - 10}" y="-32" width="20" height="46" rx="8" fill="${sleeve}" stroke="rgba(0,0,0,.10)" stroke-width="2"/>
        <rect x="${x - 9}" y="8" width="18" height="20" rx="8" fill="${L.skin}"/>
      </g>`;
    };
    const legSvg = (x) => `<g class="${animate ? "av-leg" : ""}" style="transform-origin:${x}px 34px">
        <rect x="${x - 13}" y="32" width="26" height="46" rx="5" fill="${L.pants}"/>
        <rect x="${x - 15}" y="68" width="30" height="14" rx="6" fill="${L.shoes}"/>
      </g>`;
    return `<svg class="avatar-svg" viewBox="0 0 200 262" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Blocky avatar">
      <defs>
        <radialGradient id="avShadow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
        <linearGradient id="skinShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".08"/></linearGradient>
      </defs>
      <ellipse cx="100" cy="240" rx="56" ry="12" fill="url(#avShadow)"/>
      <g class="${animate ? "av-bob" : ""}">
        <g transform="translate(100, 224)">${trailArt(L.trail, animate)}</g>
        <g transform="translate(100, 156)">
          ${backArt(L.back)}
          ${armSvg(-1)}${armSvg(1)}
          ${shirtBody(L.shirt)}
        </g>
        <g transform="translate(0, 150)">
          ${legSvg(79)}${legSvg(121)}
        </g>
        <rect x="62" y="50" width="76" height="72" rx="16" fill="${L.skin}"/>
        <rect x="62" y="50" width="76" height="72" rx="16" fill="url(#skinShade)" opacity=".5"/>
        <rect x="66" y="92" width="14" height="10" rx="4" fill="${L.skin}" opacity=".6"/>
        <g transform="translate(100, 86)">${faceArt(L.face)}</g>
        <g transform="translate(100, 50)">${hairArt(L.hair)}</g>
        <g transform="translate(100, 86)">${accessoryArt(L.accessory)}</g>
        <g transform="translate(100, 50)">${hatArt(L.hat)}</g>
      </g>
    </svg>`;
  }

  function render(el, equippedOrLook, opts) {
    if (!el) return;
    const isLook = equippedOrLook && equippedOrLook.shirt && equippedOrLook.skin;
    const look = isLook ? equippedOrLook : lookFor(equippedOrLook);
    el.innerHTML = build(look, opts);
  }

  /* ---------- small square thumbnail per catalog item ---------- */
  function itemThumb(item) {
    const lk = item.look, slot = item.slot;
    let inner = "";
    if (slot === "hair") {
      inner = `<rect x="30" y="32" width="60" height="58" rx="14" fill="#f2c3a2"/><g transform="translate(60, 42) scale(0.95)">${hairArt(lk)}</g>`;
    } else if (slot === "accessory") {
      inner = `<rect x="30" y="28" width="60" height="58" rx="14" fill="#f2c3a2"/><g transform="translate(60, 58) scale(0.95)">${accessoryArt(lk)}</g>`;
    } else if (slot === "hat") {
      inner = `<g transform="translate(60, 68) scale(1.22)">${hatArt(lk)}</g>`;
    } else if (slot === "face") {
      inner = `<rect x="26" y="20" width="68" height="76" rx="16" fill="#f2c3a2"/><rect x="26" y="20" width="68" height="76" rx="16" fill="url(#skinShade)" opacity=".5"/><g transform="translate(60, 56) scale(1.15)">${faceArt(lk)}</g>`;
    } else if (slot === "shirt") {
      inner = `<g transform="translate(60, 64) scale(0.92)">
        <rect x="-58" y="-24" width="20" height="46" rx="8" fill="${lk.style === "cosmic" ? "#2b1b66" : lk.color}"/><rect x="38" y="-24" width="20" height="46" rx="8" fill="${lk.style === "cosmic" ? "#2b1b66" : lk.color}"/>
        ${shirtBody(lk)}</g>`;
    } else if (slot === "back") {
      inner = `<g transform="translate(60, 66) scale(0.72)">${backArt(lk)}</g>`;
    } else if (slot === "trail") {
      inner = `<circle cx="92" cy="26" r="11" fill="${lk.color}" opacity=".28"/><circle cx="92" cy="26" r="5" fill="${lk.color}"/><g transform="translate(92, 84) scale(1.25)">${trailArt(lk, false)}</g>${lk.style === "stars" ? `<path transform="translate(38,30) scale(1.1)" d="M0 -10 L2.9 -3.2 L10 -2.6 L4.6 1.8 L6.3 8.8 L0 5 L-6.3 8.8 L-4.6 1.8 L-10 -2.6 L-2.9 -3.2 Z" fill="${lk.color}"/><path transform="translate(26,72) scale(.7)" d="M0 -10 L2.9 -3.2 L10 -2.6 L4.6 1.8 L6.3 8.8 L0 5 L-6.3 8.8 L-4.6 1.8 L-10 -2.6 L-2.9 -3.2 Z" fill="${lk.color}" opacity=".7"/>` : ""}`;
    }
    return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs><linearGradient id="skinShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity=".08"/></linearGradient>
      ${lk.style === "cosmic" ? `<linearGradient id="cosmicG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#150d3d"/><stop offset="1" stop-color="${lk.color}"/></linearGradient>` : ""}</defs>
      <circle cx="60" cy="60" r="42" fill="rgba(255,255,255,.05)"/>
      ${inner}
    </svg>`;
  }

  window.Avatar = { lookFor, build, render, itemThumb, faceArt, hatArt, hairArt, accessoryArt };
})();
