/* Blockwave canvas renderer: scene, water, platforms, coins, geysers and blocky characters. */
(function () {
  "use strict";

  const W = 960, H = 560;

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function hexA(hex, a) {
    if (!hex || hex[0] !== "#" || hex.length < 7) return hex;
    const n = parseInt(hex.slice(1, 7), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  /* -------------------------- cached skyline per map -------------------------- */
  const skylines = {};
  function skyline(map) {
    if (skylines[map.id]) return skylines[map.id];
    const r = rng(hash(map.id) ^ 0x9e3779b9);
    const far = [], mid = [];
    let x = -20;
    while (x < W + 40) {
      const bw = 38 + r() * 60, bh = 70 + r() * 120;
      far.push({ x, w: bw, h: bh, lights: Array.from({ length: 7 }, () => r() < 0.45), tilt: (r() - 0.5) * 0.06 });
      x += bw + 2 + r() * 14;
    }
    x = -30;
    while (x < W + 40) {
      const bw = 56 + r() * 90, bh = 46 + r() * 100;
      mid.push({ x, w: bw, h: bh, win: Array.from({ length: 10 }, () => r() < 0.6), roof: r() < 0.35 });
      x += bw + 10 + r() * 40;
    }
    skylines[map.id] = { far, mid };
    return skylines[map.id];
  }

  function drawBackground(ctx, map, time) {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, map.sky[0]); sky.addColorStop(0.38, map.sky[1]);
    sky.addColorStop(0.7, map.sky[2]); sky.addColorStop(1, map.sky[3]);
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

    // glowing sun / moon
    const sx = 760, sy = 118;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 190);
    glow.addColorStop(0, "rgba(255,244,214,.85)"); glow.addColorStop(0.22, hexA(map.waterTop, 0.4)); glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glow; ctx.fillRect(sx - 200, sy - 200, 400, 400);
    ctx.fillStyle = "rgba(255,246,224,.92)"; ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hexA(map.sky[1], 0.35); ctx.beginPath(); ctx.arc(sx - 12, sy - 8, 30, 0, Math.PI * 2); ctx.fill();

    const sk = skyline(map);
    // far layer
    for (const b of sk.far) {
      ctx.fillStyle = hexA(map.far, 0.82);
      const base = 420;
      ctx.fillRect(b.x, base - b.h, b.w, b.h + 40);
      if (map.id === "foundry") {
        ctx.beginPath(); ctx.moveTo(b.x - 4, base - b.h); ctx.lineTo(b.x + b.w / 2, base - b.h - 22 - (b.w % 17)); ctx.lineTo(b.x + b.w + 4, base - b.h); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = hexA(map.waterTop, 0.5);
      for (let i = 0; i < b.lights.length; i++) {
        if (!b.lights[i]) continue;
        const lx = b.x + 8 + (i % 3) * ((b.w - 16) / 3), ly = base - b.h + 12 + Math.floor(i / 3) * 22;
        ctx.fillRect(lx, ly, 6, 8);
      }
    }
    // mid layer
    for (const b of sk.mid) {
      ctx.fillStyle = hexA(map.mid, 0.95);
      const base = 500;
      ctx.fillRect(b.x, base - b.h, b.w, b.h + 30);
      if (b.roof) { ctx.fillRect(b.x + b.w * 0.15, base - b.h - 14, b.w * 0.3, 14); }
      ctx.fillStyle = hexA(map.plat.edge, 0.22);
      for (let i = 0; i < b.win.length; i++) {
        if (!b.win[i]) continue;
        const wx = b.x + 10 + (i % 4) * ((b.w - 20) / 4), wy = base - b.h + 14 + Math.floor(i / 4) * 28;
        ctx.fillRect(wx, wy, 8, 12);
      }
    }
    // horizon haze
    const haze = ctx.createLinearGradient(0, 330, 0, 560);
    haze.addColorStop(0, "rgba(0,0,0,0)"); haze.addColorStop(1, hexA(map.sky[3], 0.45));
    ctx.fillStyle = haze; ctx.fillRect(0, 330, W, 230);
  }

  function drawWater(ctx, map, waterY, time) {
    if (waterY > H + 20) return;
    const top = waterY + Math.sin(time * 2.2) * 2;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, top);
    for (let x = 0; x <= W; x += 12) {
      const y = top + Math.sin(x * 0.018 + time * 2.4) * 4 + Math.sin(x * 0.043 - time * 1.7) * 2;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H + 10); ctx.lineTo(0, H + 10); ctx.closePath();
    const g = ctx.createLinearGradient(0, top, 0, H);
    g.addColorStop(0, hexA(map.waterTop, 0.92));
    g.addColorStop(0.22, hexA(map.waterDeep, 0.93));
    g.addColorStop(1, map.waterDeep);
    ctx.fillStyle = g; ctx.fill();
    ctx.clip();
    // depth streaks
    ctx.strokeStyle = hexA(map.waterFoam, 0.28); ctx.lineWidth = 3; ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      const yy = top + 34 + i * 38 + Math.sin(time * 1.2 + i) * 6;
      const xx = ((time * (24 + i * 9) + i * 170) % (W + 260)) - 130;
      ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + 90 + (i % 3) * 34, yy); ctx.stroke();
    }
    // bubbles
    for (let i = 0; i < 12; i++) {
      const bx = ((i * 149 + Math.sin(time * 0.6 + i) * 30) % W + W) % W;
      const by = H - ((time * (26 + i * 4) + i * 67) % Math.max(40, H - top + 40));
      ctx.fillStyle = hexA(map.waterFoam, 0.2);
      ctx.beginPath(); ctx.arc(bx, by, 2 + (i % 4), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // glowing surface line
    ctx.save();
    ctx.beginPath();
    for (let x = 0; x <= W; x += 10) {
      const y = top + Math.sin(x * 0.018 + time * 2.4) * 4 + Math.sin(x * 0.043 - time * 1.7) * 2;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = hexA(map.waterFoam, 0.85); ctx.lineWidth = 3; ctx.shadowColor = map.waterTop; ctx.shadowBlur = 16; ctx.stroke();
    ctx.restore();
  }

  function drawPlatform(ctx, p, map, time) {
    const pl = map.plat;
    const y = p.y, w = p.w, h = 18;
    ctx.save();
    // drop shadow
    ctx.fillStyle = "rgba(0,0,0,.28)";
    rr(ctx, p.x + 4, y + 10, w, h, 7); ctx.fill();
    // body
    const side = ctx.createLinearGradient(0, y, 0, y + h);
    side.addColorStop(0, pl.top); side.addColorStop(0.42, pl.edge); side.addColorStop(0.46, pl.side); side.addColorStop(1, pl.side);
    ctx.fillStyle = side;
    rr(ctx, p.x, y, w, h, 6); ctx.fill();
    // top highlight
    ctx.fillStyle = hexA(pl.edge, 0.85);
    rr(ctx, p.x + 4, y + 2.5, w - 8, 3.5, 2); ctx.fill();
    // studs
    ctx.fillStyle = hexA(pl.stud, 0.9);
    for (let sx = p.x + 14; sx < p.x + w - 10; sx += 22) {
      ctx.beginPath(); ctx.ellipse(sx, y + 11.5, 4, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    }
    // edge glow for neon / foundry
    if (map.id === "neon" || map.id === "foundry") {
      ctx.strokeStyle = hexA(pl.edge, 0.75); ctx.lineWidth = 1.6; rr(ctx, p.x + 0.5, y + 0.5, w - 1, h - 1, 6); ctx.stroke();
    }
    if (p.ice) {
      ctx.fillStyle = "rgba(255,255,255,.78)";
      rr(ctx, p.x + 3, y - 3, w - 6, 6, 3); ctx.fill();
      ctx.fillStyle = "rgba(180,235,255,.7)";
      for (let i = 0; i < w / 46; i++) {
        const ix = p.x + 18 + i * 46 + Math.sin(i * 3.1) * 8;
        ctx.beginPath(); ctx.moveTo(ix, y + 4); ctx.lineTo(ix + 5, y + 11); ctx.lineTo(ix - 1, y + 14); ctx.closePath(); ctx.fill();
      }
    }
    if (p.moving) {
      ctx.fillStyle = hexA(pl.edge, 0.9);
      const ax = p.x + 10, ay = y + 9;
      ctx.beginPath(); ctx.moveTo(ax - 7, ay); ctx.lineTo(ax, ay - 4); ctx.lineTo(ax, ay + 4); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(p.x + w - ax + 7, ay); ctx.lineTo(p.x + w - ax, ay - 4); ctx.lineTo(p.x + w - ax, ay + 4); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function drawCoin(ctx, c, time) {
    if (c.taken) return;
    const y = c.y + Math.sin(time * 3 + c.phase) * 4;
    const spin = Math.abs(Math.cos(time * 3.4 + c.phase));
    const rx = 4 + spin * 9;
    ctx.save();
    ctx.translate(c.x, y);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
    glow.addColorStop(0, "rgba(255,214,90,.55)"); glow.addColorStop(1, "rgba(255,214,90,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f5a623"; ctx.beginPath(); ctx.ellipse(0, 0, rx + 2, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffd95a"; ctx.beginPath(); ctx.ellipse(0, 0, rx, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.65)"; ctx.beginPath(); ctx.ellipse(-rx * 0.3, -4, rx * 0.28, 3.4, -0.4, 0, Math.PI * 2); ctx.fill();
    if (spin > 0.35) {
      ctx.strokeStyle = "#a8650c"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-rx * 0.32, -5); ctx.lineTo(rx * 0.32, -5); ctx.moveTo(-rx * 0.42, 0); ctx.lineTo(rx * 0.42, 0); ctx.moveTo(-rx * 0.3, 5); ctx.lineTo(rx * 0.3, 5); ctx.stroke();
    }
    ctx.restore();
  }

  function drawGeyser(ctx, g, time) {
    if (!g || g.state === "idle") return;
    const gx = g.x, gy = g.baseY;
    ctx.save();
    if (g.state === "warn") {
      const a = 0.35 + Math.sin(time * 26) * 0.2;
      ctx.fillStyle = `rgba(255,120,50,${a})`;
      ctx.beginPath(); ctx.ellipse(gx, gy - 2, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255,220,140,.9)"; ctx.lineWidth = 2.5; ctx.setLineDash([5, 6]);
      ctx.beginPath(); ctx.moveTo(gx, gy - 4); ctx.lineTo(gx, gy - 78); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(255,230,150,.95)"; ctx.font = "700 13px Segoe UI, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("!", gx, gy - 86);
    } else if (g.state === "jet") {
      const k = Math.min(1, g.jetT / 0.12) * Math.min(1, (1.3 - g.jetT) / 0.25);
      const topY = gy - 150 * Math.max(0.15, k);
      const grd = ctx.createLinearGradient(0, gy, 0, topY);
      grd.addColorStop(0, "rgba(255,240,170,.98)"); grd.addColorStop(0.4, "rgba(255,150,60,.92)"); grd.addColorStop(1, "rgba(255,70,36,0)");
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.moveTo(gx - 10, gy);
      ctx.quadraticCurveTo(gx - 20, (gy + topY) / 2, gx - 5, topY);
      ctx.lineTo(gx + 5, topY);
      ctx.quadraticCurveTo(gx + 20, (gy + topY) / 2, gx + 10, gy);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.75)";
      ctx.beginPath(); ctx.ellipse(gx, gy - 3, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 6; i++) {
        const py = gy - ((time * 300 + i * 47) % 150);
        ctx.fillStyle = i % 2 ? "rgba(255,220,120,.9)" : "rgba(255,130,60,.85)";
        ctx.beginPath(); ctx.arc(gx + Math.sin(i * 2.3 + time * 9) * 12, py, 3 + (i % 3), 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  /* -------------------------------- particles -------------------------------- */
  function makeWeather(type) {
    const r = rng(1234);
    const arr = [];
    const n = type === "snow" ? 70 : type === "embers" ? 46 : type === "fireflies" ? 26 : type === "stars" ? 40 : 26;
    for (let i = 0; i < n; i++) {
      arr.push({
        x: r() * W, y: r() * H, s: 0.5 + r(), ph: r() * 6.28,
        vx: type === "snow" ? -16 - r() * 22 : type === "embers" ? (r() - 0.5) * 18 : (r() - 0.5) * 14,
        vy: type === "snow" ? 34 + r() * 46 : type === "embers" ? -26 - r() * 50 : type === "fireflies" ? (r() - 0.5) * 10 : (r() - 0.5) * 4,
        r: 1 + r() * 2.2
      });
    }
    return arr;
  }
  function drawWeather(ctx, type, arr, dt, time) {
    if (!arr) return;
    for (const p of arr) {
      p.x += (p.vx + Math.sin(time * 0.8 + p.ph) * (type === "snow" ? 14 : 6)) * dt;
      p.y += p.vy * dt;
      if (p.y > H + 10) { p.y = -10; p.x = Math.random() * W; }
      if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
      if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10;
    }
    ctx.save();
    if (type === "snow") {
      ctx.fillStyle = "rgba(255,255,255,.85)";
      for (const p of arr) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }
    } else if (type === "embers") {
      for (const p of arr) {
        const a = 0.35 + 0.5 * (0.5 + 0.5 * Math.sin(time * 3 + p.ph));
        ctx.fillStyle = `rgba(255,${120 + (p.ph * 20 | 0) % 70},50,${a})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
    } else if (type === "fireflies") {
      for (const p of arr) {
        const a = 0.25 + 0.6 * (0.5 + 0.5 * Math.sin(time * 2 + p.ph));
        ctx.fillStyle = `rgba(255,236,150,${a})`;
        ctx.shadowColor = "#ffe98a"; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.8, 0, Math.PI * 2); ctx.fill();
      }
    } else if (type === "stars") {
      for (const p of arr) {
        const a = 0.2 + 0.6 * (0.5 + 0.5 * Math.sin(time * 1.8 + p.ph));
        ctx.fillStyle = p.ph > 3.2 ? `rgba(255,122,230,${a})` : `rgba(220,240,255,${a})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.7, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      for (const p of arr) {
        const a = 0.12 + 0.2 * (0.5 + 0.5 * Math.sin(time * 1.4 + p.ph));
        ctx.fillStyle = `rgba(255,225,190,${a})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 1.8, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  /* ------------------------------ blocky character --------------------------- */
  function charFace(ctx, f, facing) {
    // face area: head spans x -13..13, y -59..-37; face centre y = -48
    const s = (f && f.style) || "smile";
    ctx.save();
    ctx.translate(0, -48);
    if (s === "shades") {
      ctx.fillStyle = "#15151f";
      rr(ctx, -12, -4, 10.5, 7.4, 2.6); ctx.fill();
      rr(ctx, 1.5, -4, 10.5, 7.4, 2.6); ctx.fill();
      ctx.fillRect(-2, -2.4, 4, 2);
      ctx.strokeStyle = (f && f.accent) || "#5ad1ff"; ctx.lineWidth = 1.6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-10, -2.4); ctx.lineTo(-5, -2.4); ctx.moveTo(5, -2.4); ctx.lineTo(10, -2.4); ctx.stroke();
      ctx.strokeStyle = "#3a2a24"; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.moveTo(-2.5, 6); ctx.quadraticCurveTo(0, 8.4, 2.5, 6); ctx.stroke();
    } else if (s === "star") {
      ctx.fillStyle = (f && f.color) || "#ffd34d"; ctx.strokeStyle = "#c98a00"; ctx.lineWidth = 1;
      for (const ox of [-6, 6]) {
        ctx.save(); ctx.translate(ox, -1.4);
        ctx.beginPath();
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2 : 4.6; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      }
      ctx.fillStyle = "#7a3b2e"; rr(ctx, -3, 5, 6, 4.4, 2); ctx.fill();
    } else if (s === "angry") {
      ctx.strokeStyle = "#3a2a24"; ctx.lineWidth = 2.2; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-9, -4); ctx.lineTo(-3, -1.6); ctx.moveTo(9, -4); ctx.lineTo(3, -1.6); ctx.stroke();
      ctx.fillStyle = "#2a1f1c";
      ctx.beginPath(); ctx.ellipse(-5.4, 1.4, 2, 2.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(5.4, 1.4, 2, 2.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-5, 0.4, 0.8, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(5.8, 0.4, 0.8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = (f && f.color) || "#ff5b4d"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-4.6, 7.4); ctx.quadraticCurveTo(0, 4, 4.6, 7.4); ctx.stroke();
    } else if (s === "visor") {
      ctx.fillStyle = "#102523"; rr(ctx, -12.4, -4.6, 24.8, 8.4, 4); ctx.fill();
      ctx.strokeStyle = (f && f.color) || "#39ffd0"; ctx.lineWidth = 1.2; rr(ctx, -12.4, -4.6, 24.8, 8.4, 4); ctx.stroke();
      ctx.strokeStyle = (f && f.color) || "#39ffd0"; ctx.lineWidth = 1.9; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-9, -0.6); ctx.lineTo(-5.4, -0.6); ctx.moveTo(-2.4, -0.6); ctx.lineTo(2.4, -0.6); ctx.moveTo(5.4, -0.6); ctx.lineTo(9, -0.6); ctx.stroke();
      ctx.strokeStyle = "#3a2a24"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-2.4, 7); ctx.lineTo(2.4, 7); ctx.stroke();
    } else {
      ctx.fillStyle = "#2c2420";
      ctx.beginPath(); ctx.ellipse(-5.2, -0.6, 2.1, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(5.2, -0.6, 2.1, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-4.4, -1.8, 0.75, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(6, -1.8, 0.75, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#3a2a24"; ctx.lineWidth = 1.9; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-4.6, 5.2); ctx.quadraticCurveTo(0, 9.4, 4.6, 5.2); ctx.stroke();
      ctx.strokeStyle = "rgba(201,106,90,.75)"; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(-2.6, 7.4); ctx.quadraticCurveTo(0, 9.2, 2.6, 7.4); ctx.stroke();
    }
    ctx.restore();
  }

  function charHat(ctx, h, time, facing) {
    if (!h) return;
    const c = h.color || "#7a5cff", a = h.accent || "#ffffff";
    ctx.save();
    ctx.translate(0, -58);
    switch (h.style) {
      case "cap": {
        ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, 0, 14.4, 9.6, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = "rgba(0,0,0,.16)"; ctx.beginPath(); ctx.ellipse(0, 0, 14.5, 9.6, 0, Math.PI, Math.PI * 1.5); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(facing * 10, 0.4, 11, 3.6, facing * -0.12, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = a; ctx.lineWidth = 1.6; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(facing * 3, 0.2); ctx.quadraticCurveTo(facing * 10, -1.4, facing * 17.4, 1.2); ctx.stroke();
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, -9.4, 1.8, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case "beanie": {
        ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, 1, 14.4, 11, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.beginPath(); ctx.ellipse(-5, -4, 6, 3.4, -0.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = a; rr(ctx, -15.2, -2.2, 30.4, 5.8, 2.8); ctx.fill();
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, -11, 3.6, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case "tophat": {
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.ellipse(0, -0.6, 18, 4.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(-10.6, -21, 21.2, 21);
        ctx.beginPath(); ctx.ellipse(0, -21, 10.6, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = a; ctx.fillRect(-10.6, -7.4, 21.2, 4);
        ctx.fillStyle = c; ctx.fillRect(-3, -9.6, 6, 8.4);
        ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fillRect(-8, -19, 2.4, 14);
        break;
      }
      case "crown": {
        ctx.fillStyle = c; ctx.strokeStyle = "#b8860b"; ctx.lineWidth = 1.4; ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(-12.6, 0); ctx.lineTo(-14.4, -12.4); ctx.lineTo(-7.2, -6.6); ctx.lineTo(0, -16.4); ctx.lineTo(7.2, -6.6); ctx.lineTo(14.4, -12.4); ctx.lineTo(12.6, 0);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#f0b429"; ctx.fillRect(-12.6, -1.6, 25.2, 4.6);
        ctx.strokeStyle = "#b8860b"; ctx.strokeRect(-12.6, -1.6, 25.2, 4.6);
        ctx.fillStyle = a; ctx.beginPath(); ctx.arc(0, -9.2, 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#7de8ff"; ctx.beginPath(); ctx.arc(-10.6, -8.2, 1.7, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(10.6, -8.2, 1.7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ff5b8a"; ctx.beginPath(); ctx.arc(-6.2, 0.8, 1.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#7de8ff"; ctx.beginPath(); ctx.arc(6.2, 0.8, 1.2, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case "halo": {
        const bob = Math.sin(time * 2.6) * 1.6;
        ctx.shadowColor = c; ctx.shadowBlur = 14;
        ctx.strokeStyle = c; ctx.lineWidth = 3.4;
        ctx.beginPath(); ctx.ellipse(0, -14 + bob, 15, 4.6, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(0, -14.6 + bob, 15, 4.4, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
        break;
      }
      case "propeller": {
        ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, 1, 14.4, 9.8, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.16)"; ctx.beginPath(); ctx.ellipse(-5, -4, 6, 3.2, -0.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#5f6b85"; ctx.fillRect(-1.2, -18, 2.4, 9);
        const ang = time * 16;
        const span = 2 + Math.abs(Math.cos(ang)) * 13;
        ctx.fillStyle = a; ctx.beginPath(); ctx.ellipse(-span * 0.55, -18.6, span * 0.55, 2.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.beginPath(); ctx.ellipse(span * 0.55, -18.6, span * 0.55, 2.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, -18.6, 2, 0, Math.PI * 2); ctx.fill();
        break;
      }
    }
    ctx.restore();
  }

  function charBack(ctx, b, time, airborne) {
    if (!b) return;
    const c = b.color || "#b5652e", a = b.accent || "#ffd9a0";
    ctx.save();
    ctx.translate(0, -27);
    switch (b.style) {
      case "wings": {
        const flap = Math.sin(time * 5) * (airborne ? 10 : 5);
        for (const s of [-1, 1]) {
          ctx.save(); ctx.scale(s, 1);
          ctx.fillStyle = c; ctx.strokeStyle = a; ctx.lineWidth = 1.4; ctx.lineJoin = "round";
          ctx.beginPath();
          ctx.moveTo(6, -3); ctx.quadraticCurveTo(18, -22 - flap, 34, -20 - flap);
          ctx.quadraticCurveTo(28, -12 - flap * 0.4, 31, -6);
          ctx.quadraticCurveTo(24, -7, 25, 1); ctx.quadraticCurveTo(19, -1, 17, 7);
          ctx.quadraticCurveTo(12, 4, 6, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = hexA(a, 0.7); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(9, -3); ctx.lineTo(24, -13 - flap * 0.7); ctx.moveTo(9, 1); ctx.lineTo(21, -6 - flap * 0.3); ctx.stroke();
          ctx.restore();
        }
        break;
      }
      case "backpack": {
        ctx.fillStyle = c; rr(ctx, -17, -13, 34, 27, 6); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.15)"; rr(ctx, -17, -13, 34, 6, 3); ctx.fill();
        ctx.fillStyle = hexA(a, 0.65); rr(ctx, -11, 2, 22, 8.4, 2.6); ctx.fill();
        ctx.fillStyle = a; rr(ctx, -19.4, -5, 4, 11, 2); ctx.fill(); rr(ctx, 15.4, -5, 4, 11, 2); ctx.fill();
        ctx.strokeStyle = a; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-3, -11); ctx.lineTo(3, -11); ctx.stroke();
        break;
      }
      case "shell": {
        ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, 0, 21, 17, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,.3)"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(0, 0, 21, 17, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = a; ctx.lineWidth = 2; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(0, 15); ctx.moveTo(-11, -12); ctx.lineTo(11, 12); ctx.moveTo(11, -12); ctx.lineTo(-11, 12); ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,.2)"; ctx.beginPath(); ctx.ellipse(-8, -8, 5, 2.6, -0.5, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case "jetpack": {
        for (const s of [-1, 1]) {
          ctx.fillStyle = c; rr(ctx, s * 14 - 5.4, -14, 10.8, 25, 5); ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,.3)"; rr(ctx, s * 14 - 3.4, -11, 2.8, 14, 1.4); ctx.fill();
          ctx.fillStyle = "#4a5568"; rr(ctx, s * 14 - 4.6, 10, 9.2, 3.6, 1.4); ctx.fill();
          if (airborne) {
            const fl = 9 + Math.sin(time * 28 + s) * 3;
            const g = ctx.createLinearGradient(0, 13, 0, 13 + fl);
            g.addColorStop(0, "#ffe98a"); g.addColorStop(0.5, a); g.addColorStop(1, "rgba(255,90,43,0)");
            ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(s * 14 - 3.4, 13); ctx.quadraticCurveTo(s * 14 - 1, 13 + fl * 0.8, s * 14, 13 + fl + 3); ctx.quadraticCurveTo(s * 14 + 1, 13 + fl * 0.8, s * 14 + 3.4, 13); ctx.closePath(); ctx.fill();
          }
        }
        ctx.fillStyle = "#4a5568"; rr(ctx, -10, -5, 20, 4.4, 2); ctx.fill();
        break;
      }
    }
    ctx.restore();
  }

  function charTorso(ctx, look) {
    const c = look.color || "#3b82f6", a = look.accent || "#ffffff", st = look.style || "tee";
    ctx.save();
    ctx.translate(0, -25);
    // torso: x -14..14, y -11..11 (top at -36, bottom at -14)
    const grd = ctx.createLinearGradient(0, -11, 0, 11);
    if (st === "cosmic") { grd.addColorStop(0, "#1b1150"); grd.addColorStop(1, c); } else { grd.addColorStop(0, c); grd.addColorStop(1, c); }
    ctx.fillStyle = grd; rr(ctx, -14, -11, 28, 22, 4.4); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.12)"; rr(ctx, -14, -11, 28, 4.6, 3); ctx.fill();
    ctx.save(); rr(ctx, -14, -11, 28, 22, 4.4); ctx.clip();
    if (st === "tee") {
      ctx.fillStyle = a; ctx.beginPath();
      ctx.moveTo(-14, 2); ctx.quadraticCurveTo(-6, -4, 0, 2); ctx.quadraticCurveTo(6, 8, 14, 2); ctx.lineTo(14, 6.5);
      ctx.quadraticCurveTo(6, 12, 0, 6.4); ctx.quadraticCurveTo(-6, 0.4, -14, 6.5); ctx.closePath(); ctx.fill();
    } else if (st === "hoodie") {
      ctx.strokeStyle = a; ctx.lineWidth = 1.8; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-4.4, -10); ctx.lineTo(-5.4, 3.4); ctx.moveTo(4.4, -10); ctx.lineTo(5.4, 3.4); ctx.stroke();
      ctx.fillStyle = a; ctx.beginPath(); ctx.arc(-5.4, 4.6, 1.4, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(5.4, 4.6, 1.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = hexA(a, 0.85); ctx.lineWidth = 1.6; rr(ctx, -8, 5.2, 16, 6.4, 2); ctx.stroke();
    } else if (st === "armor") {
      ctx.strokeStyle = a; ctx.lineWidth = 1.6; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(-10, -11); ctx.lineTo(-5, -3); ctx.lineTo(-9, 3); ctx.moveTo(10, -11); ctx.lineTo(5, -3); ctx.lineTo(9, 3); ctx.stroke();
      ctx.fillStyle = a; ctx.beginPath(); ctx.arc(0, -1, 4.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff6c8"; ctx.beginPath(); ctx.arc(0, -1, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.55; ctx.strokeStyle = a; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-12.6, 4); ctx.lineTo(-12.6, 10); ctx.moveTo(12.6, 4); ctx.lineTo(12.6, 10); ctx.stroke(); ctx.globalAlpha = 1;
    } else if (st === "tux") {
      ctx.fillStyle = a; ctx.beginPath(); ctx.moveTo(-7, -11); ctx.lineTo(0, -2); ctx.lineTo(7, -11); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#0d101c"; ctx.beginPath(); ctx.moveTo(-14, -11); ctx.lineTo(-7.4, -11); ctx.lineTo(0, -1.4); ctx.lineTo(-6, 4.6); ctx.lineTo(-14, 2); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(14, -11); ctx.lineTo(7.4, -11); ctx.lineTo(0, -1.4); ctx.lineTo(6, 4.6); ctx.lineTo(14, 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = a; ctx.beginPath(); ctx.moveTo(-5, -8); ctx.lineTo(0, -5.8); ctx.lineTo(5, -8); ctx.lineTo(3.4, -3.4); ctx.lineTo(0, -2.2); ctx.lineTo(-3.4, -3.4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, 4.2, 1.15, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(0, 8.4, 1.15, 0, Math.PI * 2); ctx.fill();
    } else if (st === "cosmic") {
      ctx.fillStyle = a; const dots = [[-8, -5, 1.2], [7, -7, 0.9], [4, 3, 1.1], [-10, 7, 0.8], [10, 8, 1], [-2, 9, 0.8]];
      for (const d of dots) { ctx.beginPath(); ctx.arc(d[0], d[1], d[2], 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = "#8fe8ff"; ctx.beginPath(); ctx.arc(9, -2, 1, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = hexA(a, 0.5); ctx.lineWidth = 2.4; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-13, 8); ctx.quadraticCurveTo(-2, -1, 13, -5); ctx.stroke();
      ctx.strokeStyle = "rgba(143,232,255,.55)"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-9, 11); ctx.quadraticCurveTo(2, 4, 12, 3); ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  /* blocky character; (cx, feetY) = bottom-centre, hitbox 34x46; visual is a bit larger */
  function drawCharacter(ctx, cx, feetY, look, opts) {
    opts = opts || {};
    const facing = opts.facing || 1;
    const t = opts.time || 0;
    const walk = opts.moving ? 1 : 0;
    const air = !opts.grounded;
    const S = opts.scale || 1.22;
    const swing = walk ? Math.sin(t * 13) * 4.6 : 0;
    const bob = walk ? Math.abs(Math.sin(t * 13)) * -1.4 : (opts.idleBob ? Math.sin(t * 2.4) * 1.2 : 0);
    ctx.save();
    ctx.translate(cx, feetY + (opts.bobOffset || 0));
    ctx.scale(facing * S, S);
    ctx.translate(0, bob);

    // ground shadow
    ctx.save(); ctx.scale(1 / 1, 1);
    ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(0, 1.5, 18, 4.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    charBack(ctx, look.back, t, air);

    // legs
    const legL = (air ? -3 : swing), legR = (air ? 3 : -swing);
    for (const [lx, sw, id] of [[-7.6, legL, 1], [7.6, legR, -1]]) {
      ctx.save(); ctx.translate(lx, -14); ctx.rotate(sw * Math.PI / 180);
      ctx.fillStyle = look.pants; rr(ctx, -5.2, 0, 10.4, 14, 2.6); ctx.fill();
      ctx.fillStyle = look.shoes; rr(ctx, -5.8, 9.4, 11.6, 4.8, 2); ctx.fill();
      ctx.restore();
    }

    // back arm (behind torso) then torso then front arm — simple: both arms drawn in front sides
    const armSw = air ? -26 : swing;
    for (const [ax, sw, id] of [[-17.4, armSw, -1], [17.4, -armSw, 1]]) {
      ctx.save(); ctx.translate(ax, -34); ctx.rotate(sw * Math.PI / 180);
      const sleeveC = look.style === "cosmic" ? "#2b1b66" : (look.color || "#3b82f6");
      ctx.fillStyle = sleeveC; rr(ctx, -3.6, 0, 7.2, 17, 3); ctx.fill();
      ctx.fillStyle = look.skin; rr(ctx, -3.4, 12.4, 6.8, 7.4, 2.8); ctx.fill();
      ctx.restore();
    }

    charTorso(ctx, look.shirt);

    // head
    ctx.fillStyle = look.skin; rr(ctx, -13, -59, 26, 22.4, 6); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.14)"; rr(ctx, -13, -59, 26, 7, 4); ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,.08)"; rr(ctx, -13, -43, 26, 6.4, 3); ctx.fill();
    // hair fringe at the back/top
    ctx.fillStyle = look.hair || "#3a2a24"; rr(ctx, -13, -59, 26, 4.6, 2.4); ctx.fill();
    charFace(ctx, look.face, facing);
    charHat(ctx, look.hat, t, facing);
    ctx.restore();
  }

  function drawVignette(ctx) {
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.82);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(3,5,16,.55)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  window.Render = { W, H, rng, hash, hexA, drawBackground, drawWater, drawPlatform, drawCoin, drawGeyser, makeWeather, drawWeather, drawCharacter, drawVignette };
})();
