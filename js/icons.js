/* Blockwave custom icon set — hand-drawn inline SVG sprite (no external assets). */
(function () {
  "use strict";

  const S = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  const ICONS = {
    cube: `<path ${S} d="M12 2.6 21 7.4v9.2L12 21.4 3 16.6V7.4z"/><path ${S} d="M3 7.4 12 12.3l9-4.9M12 12.3v9.1"/><path d="M7.4 5 16.6 9.7v3.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".55"/>`,
    home: `<path ${S} d="M3.5 10.6 12 3.6l8.5 7v9.3a.9.9 0 0 1-.9.9h-5v-6.2h-5.2v6.2h-5a.9.9 0 0 1-.9-.9z"/>`,
    shop: `<path ${S} d="M4.5 8h15l1.2 11.2a1 1 0 0 1-1 1.1H4.3a1 1 0 0 1-1-1.1z"/><path ${S} d="M8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5"/>`,
    gift: `<rect ${S} x="3.5" y="8.5" width="17" height="4.2" rx="1.2"/><path ${S} d="M5 12.7v7.4a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7.4M12 8.5v12.6"/><path ${S} d="M12 8.5C10.6 5 8.6 4.2 7.3 5.2 6 6.2 7.2 8.5 12 8.5zm0 0c1.4-3.5 3.4-4.3 4.7-3.3 1.3 1 .1 3.3-4.7 3.3z"/>`,
    gamepad: `<path ${S} d="M7 8.2h10a4.4 4.4 0 0 1 4.2 3.2l1.1 4.4a2.6 2.6 0 0 1-4.5 2.4l-1.6-2H7.8l-1.6 2a2.6 2.6 0 0 1-4.5-2.4l1.1-4.4A4.4 4.4 0 0 1 7 8.2z"/><path ${S} d="M8 11v3M6.5 12.5h3M15.5 11.6h.01M17.6 13.4h.01"/>`,
    play: `<path d="M8 5.2v13.6a.7.7 0 0 0 1.1.6l10.6-6.8a.7.7 0 0 0 0-1.2L9.1 4.6A.7.7 0 0 0 8 5.2z" fill="currentColor"/>`,
    arrowRight: `<path ${S} d="M4 12h15.5M13.5 6l6 6-6 6"/>`,
    arrowLeft: `<path ${S} d="M20 12H4.5M10.5 6l-6 6 6 6"/>`,
    coin: `<circle ${S} cx="12" cy="12" r="9"/><path ${S} d="M9.2 7.8h3.6a2.1 2.1 0 0 1 0 4.2H9.2zm0 4.2h4a2.3 2.3 0 0 1 0 4.6H9.2zM11.6 5.6v12.8" stroke-width="1.7"/>`,
    gem: `<path ${S} d="M7 3.8h10l4 5.6-9 11-9-11z"/><path ${S} d="M3 9.4h18M9.2 3.8 7.6 9.4 12 20.4l4.4-11-1.6-5.6"/>`,
    flame: `<path d="M12.4 2.6c.5 3-1.4 4.5-2.9 6.4C7.8 11.1 7 12.9 7 15a5.2 5.2 0 0 0 10.4.1c0-2-.8-3.6-2.1-5 .1 1.4-.4 2.3-1.2 2.9.2-2.5-.6-5.5-1.7-10.4z" fill="currentColor"/><path d="M12.1 14.4c-1.3 1-2 2-2 3.2a2.1 2.1 0 0 0 4.2 0c0-1-.7-1.9-2.2-3.2z" fill="#fff" opacity=".55"/>`,
    user: `<circle ${S} cx="12" cy="8" r="4"/><path ${S} d="M4.5 20.2c.8-3.6 3.8-5.6 7.5-5.6s6.7 2 7.5 5.6"/>`,
    mail: `<rect ${S} x="3" y="5.2" width="18" height="13.6" rx="2.2"/><path ${S} d="m4 7.4 8 5.8 8-5.8"/>`,
    lock: `<rect ${S} x="4.5" y="10.4" width="15" height="10.2" rx="2.4"/><path ${S} d="M8 10.4V7.6a4 4 0 0 1 8 0v2.8M12 14.6v2.4"/>`,
    eye: `<path ${S} d="M2.6 12S6 5.8 12 5.8 21.4 12 21.4 12 18 18.2 12 18.2 2.6 12 2.6 12z"/><circle ${S} cx="12" cy="12" r="3"/>`,
    eyeOff: `<path ${S} d="M4 4l16 16M9.9 5.1A9.6 9.6 0 0 1 12 5.8c6 0 9.4 6.2 9.4 6.2a16 16 0 0 1-2.7 3.4M6.3 7A15.5 15.5 0 0 0 2.6 12S6 18.2 12 18.2c1.3 0 2.5-.3 3.6-.7M9.9 9.9a3 3 0 0 0 4.2 4.2"/>`,
    check: `<path ${S} d="m4.5 12.5 5 5L19.8 6.8"/>`,
    x: `<path ${S} d="M6 6l12 12M18 6 6 18"/>`,
    star: `<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" fill="currentColor"/>`,
    crown: `<path ${S} d="M3.5 8.2 7.7 12 12 4.6 16.3 12l4.2-3.8-1.7 10.2H5.2z"/><path ${S} d="M5.5 21h13"/>`,
    logout: `<path ${S} d="M9.5 4.5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h3.5M15 8l4 4-4 4M19 12H9"/>`,
    search: `<circle ${S} cx="10.8" cy="10.8" r="6.6"/><path ${S} d="m16 16 4.6 4.6"/>`,
    sparkles: `<path d="M12 2.7 13.9 8.6 19.8 10.5 13.9 12.4 12 18.3 10.1 12.4 4.2 10.5 10.1 8.6z" fill="currentColor"/><path d="M18.6 14.6l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9zM5 15l.7 1.9 1.9.7-1.9.7L5 20.1l-.7-1.9-1.9-.7 1.9-.7z" fill="currentColor" opacity=".75"/>`,
    clock: `<circle ${S} cx="12" cy="12" r="9"/><path ${S} d="M12 7.2V12l3.4 2.1"/>`,
    trophy: `<path ${S} d="M8 4h8v5.5a4 4 0 0 1-8 0zM8 6H4.6v1.4A3.2 3.2 0 0 0 8 10.6M16 6h3.4v1.4a3.2 3.2 0 0 1-3.4 3.2M12 13.5v4M8.2 20.5h7.6M9.8 17.5h4.4"/>`,
    shield: `<path ${S} d="M12 3 4.6 5.8v5.7c0 4.5 3.1 7.6 7.4 9.5 4.3-1.9 7.4-5 7.4-9.5V5.8z"/><path ${S} d="m8.8 12 2.2 2.2 4.2-4.4"/>`,
    bolt: `<path d="M13.4 2.4 4.6 13.6h6l-1 8 8.8-11.2h-6z" fill="currentColor"/>`,
    snow: `<path ${S} d="M12 2.5v19M3.8 7.2l16.4 9.6M20.2 7.2 3.8 16.8M12 5.7 9.6 4M12 5.7 14.4 4M12 18.3 9.6 20M12 18.3l2.4 1.7M4.4 10.4l2.4-.7M4.4 13.6l2.4.7M19.6 10.4l-2.4-.7M19.6 13.6l-2.4.7"/>`,
    volcano: `<path ${S} d="M3 20.5 8.8 9.5h6.4L21 20.5z"/><path ${S} d="M8.8 9.5c0-1.8 1-2.4 1.6-3.4.5 1 .8 1.3 1.6 1.3s1.1-.3 1.6-1.3c.6 1 1.6 1.6 1.6 3.4"/><path ${S} d="M11 4.6c-.3-1 .4-1.6 1-2.3.6.8 1.2 1.3 1 2.3M11.6 15.2c.6.9.2 1.9-.2 2.7"/>`,
    wind: `<path ${S} d="M3 8.5h10.5a2.6 2.6 0 1 0-2.4-3.6M3 12.5h16a2.7 2.7 0 1 1-2.5 3.8M3 16.5h7.5a2.3 2.3 0 1 1-2.1 3.2"/>`,
    chevronDown: `<path ${S} d="m6 9.2 6 6 6-6"/>`,
    plus: `<path ${S} d="M12 5v14M5 12h14"/>`,
    info: `<circle ${S} cx="12" cy="12" r="9"/><path ${S} d="M12 11v5.5M12 7.6h.01"/>`,
    heart: `<path d="M12 20.3S3.6 15.5 3.6 9.4a4.6 4.6 0 0 1 8.4-2.6A4.6 4.6 0 0 1 20.4 9.4c0 6.1-8.4 10.9-8.4 10.9z" fill="currentColor"/>`,
    bag: `<path ${S} d="M5.2 8.5h13.6l1 11.2a1 1 0 0 1-1 1.1H5.2a1 1 0 0 1-1-1.1z"/><path ${S} d="M8.8 8.5V7a3.2 3.2 0 0 1 6.4 0v1.5"/>`,
    hat: `<path ${S} d="M7 14.5 8.6 4.8h6.8L17 14.5M3.5 17.5c1.5-1.2 3.4-1.6 5-1.4h7c1.6-.2 3.5.2 5 1.4-1.4 1.8-4.6 2.5-8.5 2.5s-7.1-.7-8.5-2.5z"/>`,
    smile: `<circle ${S} cx="12" cy="12" r="9"/><path ${S} d="M8.4 14.2c.9 1.4 2.1 2.1 3.6 2.1s2.7-.7 3.6-2.1M9 9.5h.01M15 9.5h.01"/>`,
    shirt: `<path ${S} d="M8.5 4 4 7l2 4 2-1v10h8V10l2 1 2-4-4.5-3c-.6 1.3-1.7 2-3.5 2s-2.9-.7-3.5-2z"/>`,
    wings: `<path ${S} d="M12 9c-1.8-3.4-5.6-5-9-4.2.2 2.6 1.4 5.4 3.8 7.2-1.6.2-3.1.1-4.3-.4.9 2.6 3.2 4.6 6.4 4.7L12 20l3.1-3.7c3.2-.1 5.5-2.1 6.4-4.7-1.2.5-2.7.6-4.3.4 2.4-1.8 3.6-4.6 3.8-7.2-3.4-.8-7.2.8-9 4.2z"/>`,
    trail: `<circle ${S} cx="6" cy="16" r="2.4"/><circle ${S} cx="11" cy="11.5" r="2.9"/><circle ${S} cx="17.4" cy="6.8" r="2.2"/>`,
    backpack: `<path ${S} d="M7 9.2V8a5 5 0 0 1 10 0v1.2"/><rect ${S} x="4.6" y="8.4" width="14.8" height="12" rx="3.2"/><path ${S} d="M8.6 13.2h6.8v4H8.6zM9.5 8.4V6.8M14.5 8.4V6.8"/>`,
    menu: `<path ${S} d="M4 7h16M4 12h16M4 17h16"/>`,
    refresh: `<path ${S} d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.8 4.5v4.4h-4.4"/>`,
    terminal: `<rect ${S} x="3" y="4.5" width="18" height="15" rx="2.5"/><path ${S} d="m7.5 9.5 3 2.5-3 2.5M12.5 14.5h4"/>`,
    wrench: `<path ${S} d="M14.7 6.3a4.5 4.5 0 0 0-5.9 5.9L4 17l3 3 4.8-4.8a4.5 4.5 0 0 0 5.9-5.9l-2.6 2.6-2.4-2.4z"/>`,
    users: `<circle ${S} cx="9" cy="8.5" r="3.5"/><path ${S} d="M3 19.5c.6-3 3-4.7 6-4.7s5.4 1.7 6 4.7"/><circle ${S} cx="17" cy="9.5" r="2.7"/><path ${S} d="M16.2 15c2.4.2 4.3 1.7 4.8 4.5"/>`,
    trash: `<path ${S} d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 12.5a1.5 1.5 0 0 0 1.5 1.5h6a1.5 1.5 0 0 0 1.5-1.5L17.5 7M10 11v6M14 11v6"/>`,
    edit: `<path ${S} d="M12 20h8M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>`,
    circle: `<circle cx="12" cy="12" r="5" fill="currentColor"/>`,
    copy: `<rect ${S} x="9" y="9" width="11" height="11" rx="2"/><path ${S} d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>`,
    upload: `<path ${S} d="M12 16V4M7 9l5-5 5 5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>`,
    download: `<path ${S} d="M12 4v12M7 11l5 5 5-5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>`,
    flag: `<path ${S} d="M5 21V4M5 4h11l-2 4 2 4H5"/>`,
    thumbsUp: `<path ${S} d="M7 11v9H4v-9zm0 0 4.5-7a2 2 0 0 1 3 2l-.8 3.5h5a2 2 0 0 1 2 2.4l-1.3 6.2a2 2 0 0 1-2 1.6H7"/>`
  };

  const sprite = '<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">'
    + Object.keys(ICONS).map(k => `<symbol id="i-${k}" viewBox="0 0 24 24">${ICONS[k]}</symbol>`).join("")
    + "</svg>";
  if (document.body) document.body.insertAdjacentHTML("afterbegin", sprite);
  else document.addEventListener("DOMContentLoaded", () => document.body.insertAdjacentHTML("afterbegin", sprite));

  window.Icons = {
    names: Object.keys(ICONS),
    svg(name, cls) {
      return `<svg class="ico${cls ? " " + cls : ""}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
    },
    hydrate(root) {
      (root || document).querySelectorAll("[data-icon]").forEach(el => {
        if (el.dataset.iconDone) return;
        el.insertAdjacentHTML("afterbegin", Icons.svg(el.dataset.icon, el.dataset.iconClass || ""));
        el.dataset.iconDone = "1";
      });
    }
  };
})();
