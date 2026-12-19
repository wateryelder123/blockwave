/* Blockwave 3D toolkit: shared Three.js helpers + blocky 3D character builder. */
(function () {
  "use strict";

  const T = window.THREE;
  if (!T) { window.Block3D = { available() { return false; } }; return; }

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;

  /* ------------------------------ materials ------------------------------ */
  function std(color, opts) {
    return new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.74, metalness: 0.05 }, opts || {}));
  }
  function neon(color, intensity) {
    return new T.MeshStandardMaterial({
      color, emissive: color, emissiveIntensity: intensity == null ? 0.75 : intensity, roughness: 0.35, metalness: 0.15
    });
  }
  function basic(color, opts) {
    return new T.MeshBasicMaterial(Object.assign({ color }, opts || {}));
  }
  function box(w, h, d, mat, x, y, z) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x || 0, y || 0, z || 0);
    return m;
  }
  function cyl(rt, rb, h, seg, mat, x, y, z) {
    const m = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg || 20), mat);
    m.position.set(x || 0, y || 0, z || 0);
    return m;
  }
  function shadows(obj, cast, receive) {
    obj.traverse(o => {
      if (o.isMesh) { o.castShadow = cast !== false; o.receiveShadow = receive !== false; }
    });
    return obj;
  }

  /* --------------------------- shared glow texture ------------------------- */
  let _glowTex = null;
  function glowTexture() {
    if (_glowTex) return _glowTex;
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const x = c.getContext("2d");
    const g = x.createRadialGradient(32, 32, 1, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(255,255,255,.65)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    _glowTex = new T.CanvasTexture(c);
    return _glowTex;
  }
  function glowSprite(color, size, opacity) {
    const mat = new T.SpriteMaterial({
      map: glowTexture(), color: color || "#ffffff", transparent: true,
      opacity: opacity == null ? 0.85 : opacity, depthWrite: false, blending: T.AdditiveBlending
    });
    const s = new T.Sprite(mat);
    s.scale.setScalar(size || 1);
    return s;
  }

  /* ------------------------------ renderer -------------------------------- */
  function makeRenderer(canvas, opts) {
    if (!T) return null;
    try {
      const r = new T.WebGLRenderer(Object.assign({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }, opts || {}));
      r.setClearColor(0x000000, 0);
      r.shadowMap.enabled = true;
      r.shadowMap.type = T.PCFSoftShadowMap;
      if ("outputEncoding" in r) r.outputEncoding = T.sRGBEncoding;
      if ("toneMapping" in r && T.ACESFilmicToneMapping != null) {
        r.toneMapping = T.ACESFilmicToneMapping;
        r.toneMappingExposure = 1.08;
      }
      return r;
    } catch (e) { return null; }
  }
  function fitRenderer(renderer, camera, canvas) {
    const w = Math.max(1, canvas.clientWidth || 960), h = Math.max(1, canvas.clientHeight || 560);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
    }
    if (Math.abs(camera.aspect - w / h) > 0.002) {
      camera.aspect = w / h; camera.updateProjectionMatrix();
    }
    return { w, h, aspect: w / h };
  }
  function disposeObject(obj) {
    if (!obj) return;
    obj.traverse(o => {
      if (o.geometry) { try { o.geometry.dispose(); } catch (e) {} }
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(m => { if (m && m.dispose) { try { m.dispose(); } catch (e) {} } });
      }
    });
    if (obj.parent) obj.parent.remove(obj);
  }

  /* --------------------------- 3D blocky character ------------------------- */
  const DIM = {
    LEG_H: 0.66, TORSO_H: 0.72, TORSO_W: 0.72, TORSO_D: 0.42, HEAD: 0.6,
    ARM_H: 0.64, ARM_W: 0.26, HIP_Y: 0.66, TORSO_C: 0.66 + 0.36,
    SHOULDER_Y: 0.66 + 0.72 - 0.06, NECK_Y: 0.66 + 0.72,
    HEAD_C: 0.66 + 0.72 + 0.30, HEAD_TOP: 0.66 + 0.72 + 0.60
  };

  function buildFace(face) {
    const g = new T.Group();
    const z = DIM.HEAD / 2 + 0.006;
    const dark = std("#2a211d", { roughness: 0.55 });
    const f = face || { style: "smile" };
    const add = (m) => { g.add(m); return m; };
    const eye = (x, y) => {
      const ey = y == null ? 0.05 : y;
      add(box(0.075, 0.125, 0.032, dark, x, ey, z));
      // tiny eye catchlight so faces look alive!
      add(box(0.025, 0.032, 0.015, std("#ffffff", { emissive: "#ffffff", emissiveIntensity: 0.45 }), x + 0.016, ey + 0.028, z + 0.018));
    };

    if (f.style === "shades") {
      const frame = std("#14161f", { roughness: 0.3, metalness: 0.45 });
      const lens = neon(f.accent || "#5ad1ff", 0.65);
      add(box(0.58, 0.055, 0.05, frame, 0, 0.18, z - 0.01));
      add(box(0.22, 0.165, 0.055, frame, -0.155, 0.06, z));
      add(box(0.22, 0.165, 0.055, frame, 0.155, 0.06, z));
      add(box(0.16, 0.095, 0.02, lens, -0.155, 0.06, z + 0.035));
      add(box(0.16, 0.095, 0.02, lens, 0.155, 0.06, z + 0.035));
      add(box(0.09, 0.045, 0.05, frame, 0, 0.09, z));
      add(box(0.03, 0.04, 0.42, frame, -0.315, 0.1, 0.1));
      add(box(0.03, 0.04, 0.42, frame, 0.315, 0.1, 0.1));
    } else if (f.style === "star") {
      const gold = neon(f.color || "#ffd34d", 0.55);
      [-0.15, 0.15].forEach(x => {
        const s = new T.Mesh(new T.OctahedronGeometry(0.09, 0), gold);
        s.position.set(x, 0.06, z + 0.01); s.scale.set(1, 1.25, 0.5); add(s);
      });
      add(box(0.2, 0.045, 0.035, std("#7a3b2e"), 0, -0.16, z));
    } else if (f.style === "angry") {
      const b1 = add(box(0.17, 0.05, 0.035, dark, -0.14, 0.17, z + 0.004)); b1.rotation.z = -0.4;
      const b2 = add(box(0.17, 0.05, 0.035, dark, 0.14, 0.17, z + 0.004)); b2.rotation.z = 0.4;
      eye(-0.14, 0.03); eye(0.14, 0.03);
      add(box(0.22, 0.05, 0.035, dark, 0, -0.17, z));
    } else if (f.style === "visor") {
      const c = f.color || "#39ffd0";
      add(box(0.63, 0.21, 0.2, std("#20242e", { roughness: 0.35, metalness: 0.5 }), 0, 0.06, 0.24));
      add(box(0.53, 0.125, 0.02, neon(c, 0.95), 0, 0.06, z + 0.06));
      add(box(0.07, 0.13, 0.02, std("#0d1117"), -0.1, 0.06, z + 0.072));
      add(box(0.07, 0.13, 0.02, std("#0d1117"), 0.1, 0.06, z + 0.072));
    } else if (f.style === "wink") {
      eye(-0.14);
      add(box(0.14, 0.04, 0.035, dark, 0.14, 0.06, z));
      add(box(0.22, 0.045, 0.035, dark, 0, -0.17, z));
    } else if (f.style === "surprised") {
      eye(-0.14); eye(0.14);
      add(new T.Mesh(new T.CylinderGeometry(0.065, 0.065, 0.04, 14), dark)).rotation.x = Math.PI / 2;
      g.children[g.children.length - 1].position.set(0, -0.16, z);
    } else if (f.style === "cat") {
      eye(-0.14, 0.03); eye(0.14, 0.03);
      add(box(0.18, 0.04, 0.035, dark, 0, -0.14, z));
    } else if (f.style === "glitch") {
      add(box(0.14, 0.09, 0.035, neon(f.color || "#0ea5e9", 0.9), -0.14, 0.06, z));
      add(box(0.14, 0.09, 0.035, neon("#ec4899", 0.9), 0.14, 0.06, z));
      add(box(0.2, 0.04, 0.035, dark, 0, -0.16, z));
    } else if (f.style === "gold") {
      add(box(0.09, 0.12, 0.035, neon(f.color || "#fbbf24", 0.8), -0.14, 0.05, z));
      add(box(0.09, 0.12, 0.035, neon(f.color || "#fbbf24", 0.8), 0.14, 0.05, z));
      add(box(0.22, 0.045, 0.035, neon("#f59e0b", 0.4), 0, -0.16, z));
    } else {
      eye(-0.14); eye(0.14);
      add(box(0.2, 0.045, 0.035, dark, 0, -0.17, z));
      const c1 = add(box(0.06, 0.04, 0.035, dark, -0.115, -0.135, z)); c1.rotation.z = 0.55;
      const c2 = add(box(0.06, 0.04, 0.035, dark, 0.115, -0.135, z)); c2.rotation.z = -0.55;
    }
    return g;
  }

  function buildHat(hat) {
    const g = new T.Group();
    if (!hat) return g;
    const c = hat.color || "#ff4d5e", a = hat.accent || "#ffffff";
    const cm = std(c, { roughness: 0.6 }), am = std(a, { roughness: 0.55 });
    const add = (m) => { g.add(m); return m; };

    if (hat.style === "cap") {
      add(box(0.66, 0.2, 0.64, cm, 0, 0.08, 0));
      add(box(0.56, 0.06, 0.36, cm, 0, 0.0, 0.42));
      add(box(0.66, 0.075, 0.65, am, 0, -0.005, 0.005));
      add(cyl(0.05, 0.05, 0.04, 14, am, 0, 0.2, 0));
    } else if (hat.style === "beanie") {
      add(box(0.68, 0.3, 0.68, cm, 0, 0.13, 0));
      add(box(0.73, 0.1, 0.73, am, 0, 0.02, 0));
      const pompom = new T.Mesh(new T.SphereGeometry(0.13, 14, 12), am);
      pompom.position.set(0, 0.38, 0); add(pompom);
    } else if (hat.style === "tophat") {
      add(cyl(0.5, 0.5, 0.055, 28, cm, 0, 0.03, 0));
      add(cyl(0.3, 0.32, 0.5, 28, cm, 0, 0.3, 0));
      add(cyl(0.325, 0.325, 0.1, 28, am, 0, 0.12, 0));
      add(cyl(0.31, 0.31, 0.02, 28, std("#1c1638", { roughness: 0.4 }), 0, 0.56, 0));
    } else if (hat.style === "crown") {
      const gold = new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.28, metalness: 0.75, roughness: 0.28 });
      add(cyl(0.34, 0.37, 0.18, 24, gold, 0, 0.1, 0));
      for (let i = 0; i < 6; i++) {
        const a2 = i / 6 * Math.PI * 2;
        add(new T.Mesh(new T.ConeGeometry(0.075, 0.24, 4), gold)).position.set(Math.sin(a2) * 0.27, 0.3, Math.cos(a2) * 0.27);
      }
      add(new T.Mesh(new T.SphereGeometry(0.07, 12, 10), neon(a, 0.7))).position.set(0, 0.11, 0.35);
    } else if (hat.style === "halo") {
      const hm = neon(c, 0.95);
      const ring = new T.Mesh(new T.TorusGeometry(0.27, 0.05, 12, 40), hm);
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.44; add(ring);
      const ring2 = new T.Mesh(new T.TorusGeometry(0.19, 0.018, 8, 32), hm);
      ring2.rotation.x = Math.PI / 2; ring2.position.y = 0.44; add(ring2);
      g.userData.halo = ring.parent === g ? ring : ring;
      g.userData.haloBaseY = 0.44;
      const halo = new T.Group(); halo.position.y = 0.44; halo.add(ring); halo.add(ring2);
      ring.position.y = 0; ring2.position.y = 0;
      g.add(halo); g.userData.halo = halo; g.userData.haloBaseY = 0.44;
    } else if (hat.style === "propeller") {
      add(box(0.64, 0.16, 0.64, cm, 0, 0.08, 0));
      add(box(0.68, 0.07, 0.68, am, 0, 0.0, 0));
      add(cyl(0.035, 0.035, 0.2, 10, std("#c9d2de", { metalness: 0.5, roughness: 0.3 }), 0, 0.25, 0));
      const prop = new T.Group(); prop.position.set(0, 0.36, 0);
      prop.add(box(0.86, 0.035, 0.13, am, 0, 0, 0));
      prop.add(box(0.13, 0.035, 0.86, cm, 0, 0, 0));
      prop.add(cyl(0.06, 0.06, 0.07, 10, std("#c9d2de", { metalness: 0.5, roughness: 0.3 }), 0, 0, 0));
      g.add(prop); g.userData.propeller = prop;
    } else if (hat.style === "viking") {
      add(box(0.68, 0.24, 0.68, std(c, { metalness: 0.55, roughness: 0.35 }), 0, 0.08, 0));
      [-1, 1].forEach(s => {
        const h = add(new T.Mesh(new T.ConeGeometry(0.09, 0.38, 8), am));
        h.position.set(s * 0.42, 0.2, 0); h.rotation.z = s * -0.8;
      });
    } else if (hat.style === "wizard") {
      add(cyl(0.56, 0.56, 0.05, 24, cm, 0, 0.02, 0));
      add(new T.Mesh(new T.ConeGeometry(0.32, 0.78, 20), cm)).position.set(0, 0.42, 0);
      add(new T.Mesh(new T.OctahedronGeometry(0.06, 0), neon(a, 0.9))).position.set(0, 0.82, 0);
    }
    return g;
  }

  function buildBack(back, rig) {
    if (!back) return null;
    const c = back.color || "#b5652e", a = back.accent || "#ffd9a0";
    const cm = std(c, { roughness: 0.62 }), am = std(a, { roughness: 0.55 });
    const y = DIM.TORSO_C;
    const add = (m) => { rig.add(m); return m; };

    if (back.style === "backpack") {
      add(box(0.56, 0.62, 0.26, cm, 0, y + 0.02, -0.34));
      add(box(0.48, 0.18, 0.08, am, 0, y - 0.1, -0.47));
      add(box(0.5, 0.16, 0.28, am, 0, y + 0.26, -0.335));
      add(box(0.1, 0.2, 0.29, am, -0.19, y + 0.3, -0.33));
      add(box(0.1, 0.2, 0.29, am, 0.19, y + 0.3, -0.33));
    } else if (back.style === "shell") {
      const sh = new T.Mesh(new T.SphereGeometry(0.46, 26, 18), cm);
      sh.scale.set(1, 1.12, 0.56); sh.position.set(0, y + 0.02, -0.32); add(sh);
      const ring = new T.Mesh(new T.TorusGeometry(0.3, 0.05, 10, 28), am);
      ring.position.set(0, y + 0.02, -0.48); ring.scale.set(1, 1.1, 0.5); add(ring);
      const ctr = new T.Mesh(new T.SphereGeometry(0.14, 14, 10), am);
      ctr.position.set(0, y + 0.02, -0.54); ctr.scale.set(1, 1, 0.45); add(ctr);
    } else if (back.style === "jetpack") {
      const metal = std(c, { metalness: 0.55, roughness: 0.32 });
      const dark = std("#39424f", { metalness: 0.4, roughness: 0.5 });
      [-0.19, 0.19].forEach(x => {
        add(cyl(0.12, 0.12, 0.58, 16, metal, x, y + 0.06, -0.37));
        add(cyl(0.1, 0.13, 0.1, 16, dark, x, y - 0.27, -0.37));
        add(cyl(0.055, 0.09, 0.1, 12, dark, x, y + 0.39, -0.37));
        add(box(0.03, 0.4, 0.02, std("#ffffff", { emissive: "#ffffff", emissiveIntensity: 0.2 }), x - 0.045, y + 0.06, -0.495));
      });
      add(box(0.3, 0.12, 0.2, dark, 0, y + 0.05, -0.34));
      const flames = new T.Group(); flames.position.set(0, 0, 0);
      [-0.19, 0.19].forEach(x => {
        const f = new T.Mesh(new T.ConeGeometry(0.085, 0.34, 10), neon(a, 1.1));
        f.position.set(x, y - 0.48, -0.37); f.rotation.x = Math.PI; flames.add(f);
        const core = new T.Mesh(new T.ConeGeometry(0.04, 0.2, 8), neon("#fff3b0", 1.3));
        core.position.set(x, y - 0.42, -0.37); core.rotation.x = Math.PI; flames.add(core);
      });
      rig.add(flames);
      return { flames };
    } else if (back.style === "wings") {
      const wm = std(c, { roughness: 0.55 }), wm2 = std(a, { roughness: 0.5 });
      const wings = [];
      [-1, 1].forEach(side => {
        const w = new T.Group(); w.position.set(side * 0.1, y + 0.12, -0.3);
        const f1 = box(0.62, 0.17, 0.06, wm, side * 0.34, 0.08, 0); f1.rotation.z = side * 0.38; w.add(f1);
        const f2 = box(0.52, 0.15, 0.055, wm, side * 0.3, -0.06, -0.02); f2.rotation.z = side * 0.1; w.add(f2);
        const f3 = box(0.42, 0.13, 0.05, wm, side * 0.24, -0.19, -0.04); f3.rotation.z = side * -0.22; w.add(f3);
        const tip = box(0.16, 0.17, 0.065, wm2, side * 0.62, 0.26, 0); tip.rotation.z = side * 0.38; w.add(tip);
        rig.add(w); wings.push({ g: w, side });
      });
      return { wings };
    } else if (back.style === "cape") {
      const capePivot = new T.Group();
      capePivot.position.set(0, y + 0.34, -0.23);
      capePivot.add(box(0.76, 0.94, 0.055, cm, 0, -0.47, -0.02));
      capePivot.add(box(0.8, 0.09, 0.08, am, 0, 0, 0));
      rig.add(capePivot);
      return { cape: capePivot };
    } else if (back.style === "sword" || back.style === "greatsword") {
      const big = back.style === "greatsword";
      const sw = new T.Group();
      sw.position.set(0, y + 0.05, -0.28);
      sw.rotation.z = -0.68;
      sw.add(box(big ? 0.16 : 0.11, big ? 1.45 : 1.05, 0.06, big ? neon(a, 0.65) : cm, 0, big ? 0.48 : 0.35, 0));
      sw.add(box(big ? 0.48 : 0.34, 0.09, 0.09, std(a, { metalness: 0.6, roughness: 0.3 }), 0, -0.18, 0));
      sw.add(box(0.09, 0.28, 0.08, std("#1e293b"), 0, -0.34, 0));
      rig.add(sw);
    } else if (back.style === "guitar") {
      const gt = new T.Group(); gt.position.set(0, y + 0.02, -0.28); gt.rotation.z = -0.5;
      gt.add(box(0.1, 0.95, 0.06, std("#1e293b"), 0, 0.3, 0));
      gt.add(box(0.38, 0.48, 0.1, cm, 0, -0.12, 0));
      rig.add(gt);
    } else if (back.style === "shield") {
      add(box(0.62, 0.72, 0.09, cm, 0, y, -0.28));
      add(box(0.28, 0.28, 0.11, neon(a, 0.55), 0, y, -0.29));
    }
    return null;
  }

  function buildShirtExtra(shirt, rig) {
    const st = shirt.style, c = shirt.color || "#3b82f6", a = shirt.accent || "#ffffff";
    const z = DIM.TORSO_D / 2 + 0.012;
    const y = DIM.TORSO_C; // torso centre
    const add = (m) => { rig.add(m); return m; };
    const am = std(a, { roughness: 0.55 });
    if (st === "tee") {
      const w1 = add(box(0.54, 0.085, 0.04, am, 0, y - 0.02, z)); w1.rotation.z = 0.16;
      const w2 = add(box(0.46, 0.075, 0.04, am, 0.02, y + 0.09, z + 0.005)); w2.rotation.z = -0.18;
      const w3 = add(box(0.3, 0.065, 0.04, am, -0.04, y - 0.13, z + 0.005)); w3.rotation.z = -0.1;
    } else if (st === "hoodie") {
      const nm = neon(a, 0.6);
      add(box(0.024, 0.28, 0.03, nm, -0.1, y + 0.14, z));
      add(box(0.024, 0.28, 0.03, nm, 0.1, y + 0.14, z));
      add(new T.Mesh(new T.SphereGeometry(0.03, 8, 8), nm)).position.set(-0.1, y - 0.01, z + 0.01);
      add(new T.Mesh(new T.SphereGeometry(0.03, 8, 8), nm)).position.set(0.1, y - 0.01, z + 0.01);
      add(box(0.42, 0.2, 0.045, std(c, { roughness: 0.85 }), 0, y - 0.2, z));
      add(box(0.34, 0.03, 0.05, nm, 0, y - 0.13, z + 0.01));
      add(box(0.6, 0.2, 0.2, std(c, { roughness: 0.85 }), 0, y + 0.42, -0.22));
    } else if (st === "armor") {
      const lm = neon(a, 0.95);
      const crack = (x1, y1, w, h, rot) => { const m = add(box(w, h, 0.035, lm, x1, y1, z + 0.01)); m.rotation.z = rot; };
      crack(-0.2, 0.16, 0.22, 0.045, 0.6); crack(0.14, 0.2, 0.18, 0.045, -0.5);
      crack(-0.16, -0.14, 0.2, 0.045, -0.55); crack(0.2, -0.1, 0.2, 0.045, 0.5);
      crack(0, 0.02, 0.3, 0.05, 0.05);
      const coreRing = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.06, 16), lm);
      coreRing.position.set(0, y + 0.02, z + 0.02);
      coreRing.rotation.x = Math.PI / 2;
      add(coreRing);
      add(new T.Mesh(new T.SphereGeometry(0.075, 12, 10), neon("#fff0c2", 1.1))).position.set(0, y + 0.02, z + 0.055);
      add(box(0.74, 0.1, 0.44, std("#22110d", { roughness: 0.5 }), 0, y + 0.34, 0));
    } else if (st === "tux") {
      const darkM = std("#0f1220", { roughness: 0.55 });
      const whiteM = std("#f8fafc", { roughness: 0.5 });
      add(box(0.28, 0.56, 0.04, whiteM, 0, y + 0.06, z));
      const l1 = add(box(0.2, 0.5, 0.045, darkM, -0.2, y + 0.1, z + 0.006)); l1.rotation.z = -0.22;
      const l2 = add(box(0.2, 0.5, 0.045, darkM, 0.2, y + 0.1, z + 0.006)); l2.rotation.z = 0.22;
      add(box(0.07, 0.09, 0.05, darkM, 0, y + 0.29, z + 0.01));
      add(box(0.12, 0.08, 0.05, darkM, -0.09, y + 0.29, z + 0.012));
      add(box(0.12, 0.08, 0.05, darkM, 0.09, y + 0.29, z + 0.012));
      add(new T.Mesh(new T.SphereGeometry(0.028, 8, 8), am)).position.set(0, y - 0.1, z + 0.03);
      add(new T.Mesh(new T.SphereGeometry(0.028, 8, 8), am)).position.set(0, y - 0.22, z + 0.03);
      add(box(0.5, 0.1, 0.42, darkM, 0, y + 0.36, 0));
    } else if (st === "cosmic") {
      const cm = new T.MeshStandardMaterial({ color: c, roughness: 0.6, emissive: a, emissiveIntensity: 0.12 });
      const stars = [[-0.22, 0.18, a], [0.16, 0.24, "#ffffff"], [0.24, -0.02, "#8fe8ff"], [-0.12, -0.12, "#ffffff"], [0.05, -0.24, a], [-0.26, -0.02, "#ffe08a"], [0.0, 0.06, "#8fe8ff"]];
      stars.forEach(([sx, sy, col]) => {
        const s = new T.Mesh(new T.SphereGeometry(0.03, 6, 6), neon(col, 1));
        s.position.set(sx, y + sy, z + 0.012); add(s);
      });
      const band = add(box(0.6, 0.12, 0.035, new T.MeshStandardMaterial({ color: a, emissive: a, emissiveIntensity: 0.35, transparent: true, opacity: 0.75 }), 0, y - 0.16, z + 0.008)); band.rotation.z = 0.35;
      const band2 = add(box(0.5, 0.06, 0.036, new T.MeshStandardMaterial({ color: "#8fe8ff", emissive: "#8fe8ff", emissiveIntensity: 0.4, transparent: true, opacity: 0.6 }), 0.04, y - 0.05, z + 0.01)); band2.rotation.z = 0.35;
      return { jacket: cm };
    }
    return null;
  }

  function buildCharacter(look, opts) {
    opts = opts || {};
    const root = new T.Group();
    const rig = new T.Group(); root.add(rig);
    const L = look || {};
    const skinM = std(L.skin || "#f2c3a2", { roughness: 0.82 });
    const shirt = L.shirt || { style: "tee", color: "#3b82f6", accent: "#ffffff" };
    const shirtColor = shirt.style === "cosmic" ? "#2b1b66" : (shirt.color || "#3b82f6");
    const shirtM = shirt.style === "cosmic"
      ? new T.MeshStandardMaterial({ color: shirtColor, roughness: 0.6, emissive: shirt.accent || "#ff7ae6", emissiveIntensity: 0.12 })
      : std(shirtColor, { roughness: 0.78 });
    const pantsM = std(L.pants || "#1d2440", { roughness: 0.86 });
    const shoeM = std(L.shoes || "#eef2ff", { roughness: 0.6 });

    // torso
    const torso = box(DIM.TORSO_W, DIM.TORSO_H, DIM.TORSO_D, shirtM, 0, DIM.TORSO_C, 0);
    rig.add(torso);
    // crisp neck collar + waist belt trim for richer detail
    rig.add(box(0.32, 0.05, 0.28, std(L.skin || "#f2c3a2", { roughness: 0.8 }), 0, DIM.NECK_Y - 0.01, 0.02));
    const beltM = std("#111827", { roughness: 0.55 });
    rig.add(box(DIM.TORSO_W + 0.02, 0.065, DIM.TORSO_D + 0.02, beltM, 0, DIM.HIP_Y + 0.03, 0));
    rig.add(box(0.11, 0.075, 0.04, std("#fbbf24", { metalness: 0.6, roughness: 0.3 }), 0, DIM.HIP_Y + 0.03, DIM.TORSO_D / 2 + 0.015));

    // legs with detailed sneakers (sole + upper + toe cap)
    const soleM = std("#94a3b8", { roughness: 0.8 });
    const mkLeg = (side) => {
      const g = new T.Group(); g.position.set(side * 0.19, DIM.HIP_Y, 0);
      g.add(box(0.3, 0.48, 0.32, pantsM, 0, -0.24, 0));
      g.add(box(0.315, 0.13, 0.36, shoeM, 0, -0.545, 0.02));
      g.add(box(0.325, 0.05, 0.38, soleM, 0, -0.635, 0.025));
      g.add(box(0.14, 0.025, 0.06, std("#cbd5e1"), 0, -0.49, 0.17));
      rig.add(g); return g;
    };
    const legL = mkLeg(-1), legR = mkLeg(1);

    // arms with sleeve cuff trim
    const cuffM = std(shirt.accent || "#ffffff", { roughness: 0.65 });
    const mkArm = (side) => {
      const g = new T.Group(); g.position.set(side * (DIM.TORSO_W / 2 + 0.13), DIM.SHOULDER_Y, 0);
      g.add(box(DIM.ARM_W, 0.40, 0.28, shirtM, 0, -0.20, 0));
      g.add(box(DIM.ARM_W + 0.015, 0.04, 0.295, cuffM, 0, -0.39, 0));
      g.add(box(DIM.ARM_W - 0.02, 0.25, 0.26, skinM, 0, -0.53, 0));
      rig.add(g); return g;
    };
    const armL = mkArm(-1), armR = mkArm(1);

    // head
    const headG = new T.Group(); headG.position.set(0, DIM.HEAD_C, 0);
    headG.add(box(DIM.HEAD, DIM.HEAD, DIM.HEAD, skinM, 0, 0, 0));
    // little ears
    headG.add(box(0.06, 0.14, 0.14, skinM, -0.33, -0.02, 0));
    headG.add(box(0.06, 0.14, 0.14, skinM, 0.33, -0.02, 0));
    headG.add(buildFace(L.face));
    rig.add(headG);

    // shirt extras
    const shirtExtra = buildShirtExtra(shirt, rig);
    // back gear
    const backExtra = buildBack(L.back, rig);

    // hat
    const hatG = buildHat(L.hat);
    hatG.position.set(0, DIM.HEAD_TOP, 0);
    rig.add(hatG);

    // 3D hair
    if (L.hair && typeof L.hair === "object") {
      const hc = std(L.hair.color || "#3b2419", { roughness: 0.72 });
      const ha = std(L.hair.accent || "#6e4733", { roughness: 0.65 });
      if (L.hair.style === "spiky") {
        headG.add(box(0.66, 0.16, 0.66, hc, 0, 0.28, 0));
        [[-0.2, 0.42, 0], [0, 0.48, 0], [0.2, 0.42, 0]].forEach(([x, yy, z]) => {
          const sp = new T.Mesh(new T.ConeGeometry(0.12, 0.28, 5), ha);
          sp.position.set(x, yy, z); headG.add(sp);
        });
      } else if (L.hair.style === "bob") {
        headG.add(box(0.68, 0.22, 0.68, hc, 0, 0.24, 0));
        headG.add(box(0.7, 0.48, 0.28, hc, 0, 0.02, -0.2));
      } else if (L.hair.style === "afro") {
        const af = new T.Mesh(new T.SphereGeometry(0.46, 18, 14), hc);
        af.position.set(0, 0.22, -0.04); headG.add(af);
      } else if (L.hair.style === "ponytail") {
        headG.add(box(0.64, 0.18, 0.64, hc, 0, 0.26, 0));
        headG.add(box(0.24, 0.5, 0.24, hc, 0, 0.02, -0.44));
      }
    }

    // 3D accessories (including Inferno Horns + orbiting fireball!)
    let orbitFire = null;
    if (L.accessory && typeof L.accessory === "object") {
      const acc = L.accessory;
      const ac = std(acc.color || "#1e293b", { roughness: 0.45, metalness: 0.35 });
      const aa = neon(acc.accent || "#4fe3e0", 0.75);
      if (acc.style === "headphones") {
        headG.add(box(0.74, 0.07, 0.14, ac, 0, 0.34, 0));
        headG.add(box(0.1, 0.26, 0.22, ac, -0.35, 0.02, 0));
        headG.add(box(0.1, 0.26, 0.22, ac, 0.35, 0.02, 0));
        headG.add(box(0.12, 0.18, 0.14, aa, -0.36, 0.02, 0));
        headG.add(box(0.12, 0.18, 0.14, aa, 0.36, 0.02, 0));
      } else if (acc.style === "scarf") {
        rig.add(box(0.78, 0.15, 0.48, ac, 0, DIM.NECK_Y - 0.02, 0));
        rig.add(box(0.16, 0.36, 0.1, aa, 0.18, DIM.NECK_Y - 0.22, 0.24));
      } else if (acc.style === "catears") {
        [-0.22, 0.22].forEach(x => {
          const e = new T.Mesh(new T.ConeGeometry(0.12, 0.28, 4), ac);
          e.position.set(x, 0.42, 0); headG.add(e);
        });
      } else if (acc.style === "chain") {
        rig.add(box(0.36, 0.06, 0.06, neon(acc.color || "#ffd34d", 0.4), 0, DIM.NECK_Y - 0.14, 0.23));
        const pend = new T.Mesh(new T.OctahedronGeometry(0.08, 0), aa);
        pend.position.set(0, DIM.NECK_Y - 0.24, 0.25);
        rig.add(pend);
      } else if (acc.style === "horns" || acc.style === "inferno_horns") {
        const hm = acc.style === "inferno_horns" ? neon(acc.color || "#dc2626", 0.9) : neon(acc.color || "#7de8ff", 0.7);
        [-1, 1].forEach(s => {
          const h = new T.Mesh(new T.ConeGeometry(0.09, 0.48, 8), hm);
          h.position.set(s * 0.3, 0.44, 0.04); h.rotation.z = s * -0.45; headG.add(h);
        });
        if (acc.style === "inferno_horns") {
          orbitFire = new T.Group();
          const fb = new T.Mesh(new T.SphereGeometry(0.15, 12, 10), neon("#ff5722", 1.5));
          fb.position.set(0.82, 0.15, 0);
          orbitFire.add(fb);
          const trail = new T.Mesh(new T.SphereGeometry(0.09, 8, 8), neon("#fde047", 1.2));
          trail.position.set(0.76, 0.14, -0.22);
          orbitFire.add(trail);
          headG.add(orbitFire);
        }
      } else if (acc.style === "auraring") {
        const ring = new T.Mesh(new T.TorusGeometry(0.56, 0.04, 10, 32), neon(acc.color || "#a855f7", 1.0));
        ring.rotation.x = Math.PI / 2;
        headG.add(ring);
        orbitFire = ring;
      } else if (acc.style === "mask") {
        headG.add(box(0.62, 0.24, 0.1, ac, 0, -0.14, DIM.HEAD / 2 + 0.02));
      } else if (acc.style === "bowtie") {
        rig.add(box(0.28, 0.1, 0.06, ac, 0, DIM.NECK_Y - 0.08, 0.23));
      }
    }

    const parts = { armL, armR, legL, legR, head: headG, torso, rig };
    if (orbitFire) parts.orbitFire = orbitFire;
    if (hatG.userData.propeller) parts.propeller = hatG.userData.propeller;
    if (hatG.userData.halo) { parts.halo = hatG.userData.halo; parts.haloBaseY = hatG.userData.haloBaseY || 0.44; }
    if (backExtra && backExtra.flames) parts.flames = backExtra.flames;
    if (backExtra && backExtra.wings) parts.wings = backExtra.wings;
    if (backExtra && backExtra.cape) parts.cape = backExtra.cape;

    shadows(root, opts.noShadow !== true, opts.noShadow !== true);
    root.userData = { rig, parts, trail: L.trail || null, kind: "block-character" };
    return root;
  }

  function animateCharacter(char, o) {
    o = o || {};
    const u = char && char.userData;
    if (!u || !u.parts) return;
    const p = u.parts, t = o.time || 0, dt = o.dt || 0.016;
    const moving = !!o.moving, grounded = o.grounded !== false, sp = o.speed || 0;
    const phase = o.phase != null ? o.phase : t * (7 + Math.min(sp, 9) * 0.45);
    const swing = moving && grounded ? Math.sin(phase) * 0.72 : 0;
    const k = 1 - Math.exp(-dt * 13);
    const L = (cur, tgt) => cur + (tgt - cur) * k;
    if (!o.lockLegs) {
      if (o.sitting) {
        // Seated poses! (0 = chill swing, 1 = warm hands by fire, 2 = stargaze lean)
        const pose = o.sitPose || 0;
        const sway = Math.sin(t * 2.2) * 0.1;
        p.legL.rotation.x = L(p.legL.rotation.x, -1.48 + sway);
        p.legR.rotation.x = L(p.legR.rotation.x, -1.48 - sway);
        u.rig.position.y = L(u.rig.position.y, -0.46);
        if (pose === 1) {
          // Warm hands forward by campfire
          p.armL.rotation.x = L(p.armL.rotation.x, -1.1 + Math.sin(t * 3) * 0.08);
          p.armR.rotation.x = L(p.armR.rotation.x, -1.1 + Math.cos(t * 3) * 0.08);
          u.rig.rotation.x = L(u.rig.rotation.x, 0.12);
        } else if (pose === 2) {
          // Lean back stargazing
          p.armL.rotation.x = L(p.armL.rotation.x, 0.45);
          p.armR.rotation.x = L(p.armR.rotation.x, 0.45);
          u.rig.rotation.x = L(u.rig.rotation.x, -0.22);
        } else {
          // Relaxed chill sit
          p.armL.rotation.x = L(p.armL.rotation.x, -0.2 + Math.sin(t * 1.4) * 0.05);
          p.armR.rotation.x = L(p.armR.rotation.x, -0.2 - Math.sin(t * 1.4) * 0.05);
          u.rig.rotation.x = L(u.rig.rotation.x, 0);
        }
        return;
      }
      p.legL.rotation.x = L(p.legL.rotation.x, swing);
      p.legR.rotation.x = L(p.legR.rotation.x, -swing);
    }
    const armTargetL = !grounded ? -2.35 : (moving ? -swing * 0.85 : Math.sin(t * 1.8) * 0.06);
    const armTargetR = o.fishing ? -1.15 : (!grounded ? -2.35 : (moving ? swing * 0.85 : -Math.sin(t * 1.8) * 0.06));
    p.armL.rotation.x = L(p.armL.rotation.x, armTargetL);
    p.armR.rotation.x = L(p.armR.rotation.x, armTargetR);
    p.armL.rotation.z = L(p.armL.rotation.z, 0.07);
    p.armR.rotation.z = L(p.armR.rotation.z, -0.07);
    const bob = moving && grounded ? Math.abs(Math.sin(phase)) * 0.045 : (grounded ? Math.sin(t * 2.1) * 0.012 : 0);
    u.rig.position.y = L(u.rig.position.y, bob);
    if (p.propeller) p.propeller.rotation.y += dt * 22;
    if (p.halo) p.halo.position.y = p.haloBaseY + Math.sin(t * 3) * 0.05;
    if (p.flames) {
      const f = (moving || !grounded) ? 1.05 + Math.sin(t * 36) * 0.2 : 0.55 + Math.sin(t * 20) * 0.06;
      p.flames.scale.set(1, L(p.flames.scale.y, f), 1);
      p.flames.visible = true;
    }
    if (p.wings) {
      const flap = Math.sin(t * 3.6) * 0.2 + (moving || !grounded ? 0.12 : 0);
      p.wings[0].g.rotation.z = 0.15 + flap;
      p.wings[1].g.rotation.z = -0.15 - flap;
    }
    if (p.orbitFire) {
      p.orbitFire.rotation.y += dt * 3.2;
    }
    if (p.cape) {
      const targetCape = !grounded ? 0.62 + Math.sin(t * 14) * 0.08 : (moving ? 0.38 + Math.sin(phase * 1.1) * 0.12 : 0.08 + Math.sin(t * 2.2) * 0.04);
      p.cape.rotation.x = L(p.cape.rotation.x, targetCape);
    }
    // subtle dynamic forward lean when running!
    const targetLean = moving ? 0.11 : 0;
    u.rig.rotation.x = L(u.rig.rotation.x, targetLean);
  }

  window.Block3D = {
    available() { return !!T; },
    T, clamp, lerp, std, neon, basic, box, cyl, shadows, glowTexture, glowSprite,
    makeRenderer, fitRenderer, disposeObject, buildCharacter, animateCharacter, DIM
  };
})();
