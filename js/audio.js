/* Blockwave procedural Web Audio engine: ambient music + SFX (respects window.BW_VOLUME). */
(function () {
  "use strict";

  let ctx = null;
  let masterGain = null;
  let musicTimer = null;
  let stepFlip = false;
  let unlocked = false;

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = (typeof window.BW_VOLUME === "number" ? window.BW_VOLUME : 0.7) * 0.45;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function updateVolume() {
    if (masterGain && ctx) {
      const v = (typeof window.BW_VOLUME === "number" ? window.BW_VOLUME : 0.7);
      masterGain.gain.setTargetAtTime(Math.max(0, Math.min(1, v)) * 0.45, ctx.currentTime, 0.05);
    }
  }

  function tone(freq, dur, type, vol, slideTo) {
    const c = ensureCtx();
    if (!c || !masterGain) return;
    updateVolume();
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.18, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    osc.connect(g);
    g.connect(masterGain);
    osc.start();
    osc.stop(c.currentTime + dur + 0.02);
  }

  const TRACK_KEY = "blockwave_soundtrack_v1";
  const TRACK_DURATION_MS = 4 * 60 * 1000; // 4 minutes per track!

  const TRACKS = [
    {
      name: "Evening Tide",
      barMs: 2400,
      chords: [
        [261.63, 329.63, 392.00], // C
        [220.00, 261.63, 329.63], // Am
        [174.61, 220.00, 261.63], // F
        [196.00, 246.94, 293.66]  // G
      ]
    },
    {
      name: "Starlight Drift",
      barMs: 2600,
      chords: [
        [293.66, 369.99, 440.00], // D
        [246.94, 293.66, 369.99], // Bm
        [196.00, 246.94, 293.66], // G
        [220.00, 277.18, 329.63]  // A
      ]
    },
    {
      name: "Quiet Meadow",
      barMs: 2800,
      chords: [
        [174.61, 220.00, 261.63], // F
        [293.66, 349.23, 440.00], // Dm
        [233.08, 293.66, 349.23], // Bb
        [261.63, 329.63, 392.00]  // C
      ]
    },
    {
      name: "Lantern Pier",
      barMs: 2700,
      chords: [
        [164.81, 196.00, 246.94], // Em
        [261.63, 329.63, 392.00], // C
        [196.00, 246.94, 293.66], // G
        [293.66, 369.99, 440.00]  // D
      ]
    }
  ];

  let trackIdx = 0;
  try {
    const saved = Number(localStorage.getItem(TRACK_KEY));
    if (!isNaN(saved) && saved >= 0 && saved < TRACKS.length) trackIdx = saved;
  } catch (e) {}
  let chordIdx = 0;
  let trackStart = 0;

  function startAmbience() {
    if (musicTimer) return;
    trackStart = Date.now();
    const playBar = () => {
      if (!unlocked || (typeof window.BW_VOLUME === "number" && window.BW_VOLUME <= 0.01)) return;
      if (!window.App || window.App.view !== "play") return;

      // Advance to the next peaceful soundtrack after 4 minutes
      if (Date.now() - trackStart >= TRACK_DURATION_MS) {
        trackIdx = (trackIdx + 1) % TRACKS.length;
        chordIdx = 0;
        trackStart = Date.now();
        try { localStorage.setItem(TRACK_KEY, String(trackIdx)); } catch (e) {}
      }

      const track = TRACKS[trackIdx];
      const chord = track.chords[chordIdx % track.chords.length];
      chordIdx++;
      chord.forEach((f, i) => {
        setTimeout(() => tone(f * 0.5, 2.1, "sine", 0.03), i * 95);
      });
      // soft calming arpeggio notes
      setTimeout(() => tone(chord[2], 0.55, "triangle", 0.022), 620);
      setTimeout(() => tone(chord[1], 0.45, "sine", 0.016), 1300);
    };
    playBar();
    musicTimer = setInterval(playBar, 2600);
  }

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    ensureCtx();
    startAmbience();
  }
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock, { passive: true });

  window.BWAudio = {
    tracks: TRACKS,
    currentTrack() { return TRACKS[trackIdx]; },
    nextTrack() {
      trackIdx = (trackIdx + 1) % TRACKS.length;
      chordIdx = 0;
      trackStart = Date.now();
      try { localStorage.setItem(TRACK_KEY, String(trackIdx)); } catch (e) {}
      return TRACKS[trackIdx];
    },
    updateVolume,
    startAmbience,
    playStep() {
      stepFlip = !stepFlip;
      tone(stepFlip ? 115 : 98, 0.06, "triangle", 0.12, 55);
    },
    playJump() {
      tone(240, 0.14, "sine", 0.18, 490);
    },
    playDoubleJump() {
      tone(380, 0.16, "triangle", 0.18, 760);
    },
    playBounce() {
      tone(180, 0.28, "sine", 0.24, 680);
    },
    playCoin() {
      tone(880, 0.09, "sine", 0.16);
      setTimeout(() => tone(1174, 0.16, "sine", 0.14), 60);
    },
    playGem() {
      tone(988, 0.1, "triangle", 0.16);
      setTimeout(() => tone(1318, 0.12, "triangle", 0.16), 60);
      setTimeout(() => tone(1568, 0.2, "sine", 0.16), 120);
    },
    playOofBreak() {
      // Lego-piece crumble clatter!
      [340, 260, 190, 140, 220].forEach((f, i) => {
        setTimeout(() => tone(f + Math.random() * 60, 0.11, "square", 0.12, 60), i * 38);
      });
    },
    playChat() {
      tone(660, 0.07, "sine", 0.1, 780);
    },
    playSplash() {
      tone(220, 0.18, "sine", 0.16, 95);
      setTimeout(() => tone(380, 0.12, "triangle", 0.1, 140), 40);
    },
    playCatch() {
      tone(523, 0.1, "triangle", 0.18);
      setTimeout(() => tone(659, 0.12, "triangle", 0.18), 75);
      setTimeout(() => tone(784, 0.22, "sine", 0.2), 150);
    },
    playCracklePop() {
      const c = ensureCtx();
      if (!c || !masterGain) return;
      if (typeof window.BW_VOLUME === "number" && window.BW_VOLUME <= 0.01) return;
      updateVolume();
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(1400 + Math.random() * 1800, c.currentTime);
      g.gain.setValueAtTime(0.025 + Math.random() * 0.025, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0005, c.currentTime + 0.035);
      osc.connect(g);
      g.connect(masterGain);
      osc.start();
      osc.stop(c.currentTime + 0.04);
    }
  };
})();
