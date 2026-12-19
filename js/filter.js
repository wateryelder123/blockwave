/* Blockwave safety filter for chat messages and usernames (Roblox-style #### masking). */
(function () {
  "use strict";

  const BAD_WORDS = [
    "fuck", "shit", "bitch", "asshole", "bastard", "damn", "dick", "cock",
    "pussy", "cunt", "whore", "slut", "fag", "faggot", "nigger", "nigga",
    "retard", "kys", "stfu", "wtf", "bullshit", "motherfucker", "dipshit",
    "porn", "nude", "nudes", "sex", "penis", "vagina", "boob", "boobs", "rape"
  ];

  const regexList = BAD_WORDS.map(w => new RegExp(`\\b${w}\\b`, "gi"));
  const compactList = BAD_WORDS.filter(w => w.length >= 4);

  function cleanText(input) {
    let out = String(input || "");
    regexList.forEach(rx => {
      out = out.replace(rx, m => "#".repeat(m.length));
    });
    return out;
  }

  function isUsernameAllowed(username) {
    const raw = String(username || "").toLowerCase().replace(/[_\-\s0-9]/g, "");
    for (const w of compactList) {
      if (raw.includes(w)) return false;
    }
    return true;
  }

  window.BWFilter = { cleanText, isUsernameAllowed };
})();
