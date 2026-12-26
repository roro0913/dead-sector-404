'use strict';
/* =====================================================================
   데드 섹터 404 — a top-down dystopian survival mini-app
   One page, no network. Everything drawn with canvas/CSS.
   ===================================================================== */
(function () {
  /* ---------------------------------------------------------------- utils */
  const TILE = 32, MAPN = 68, WORLD = TILE * MAPN;
  const T = { ASPHALT: 0, SIDEWALK: 1, FLOOR: 2, WALL: 3, DIRT: 4 };
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  const rndRange = (r, a, b) => a + r() * (b - a);
  const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const fmt = (n) => Math.round(n).toString();
  function angDiff(a, b) {
    let d = (a - b) % TAU;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    return d;
  }

  /* ---------------------------------------------------------------- icons */
  const ICONS = {
    wood: '<path d="M3 9l13-4 3 5-13 4z" fill="#9a6b40" stroke="#402a16" stroke-width=".8"/><path d="M5 15l12-4 2 4-12 4z" fill="#7d5330" stroke="#402a16" stroke-width=".8"/><path d="M4 11l15-4" stroke="#5e3d20" stroke-width=".7"/>',
    scrap: '<path d="M4 14l4-8 5 2 3-4 4 6-4 3 1 6-7-1-6 3z" fill="#8b939a" stroke="#39403f" stroke-width=".9"/><circle cx="13" cy="12" r="1.6" fill="#5a6266"/>',
    cloth: '<path d="M5 5h9l2 3-2 12H6z" fill="#d9d3bf" stroke="#7d7867" stroke-width=".9"/><path d="M8 9h6M8 13h5M8 17h4" stroke="#a8a291" stroke-width="1"/>',
    food: '<rect x="7" y="5" width="10" height="14" rx="1.2" fill="#b9bfae" stroke="#4b5344" stroke-width=".9"/><rect x="7" y="9.5" width="10" height="5.5" fill="#a8492f"/><circle cx="12" cy="12.2" r="1.2" fill="#e9e4d2"/>',
    water: '<path d="M10 3h4v3l2 3v12H8V9l2-3z" fill="#a8cede" stroke="#3e6476" stroke-width=".9"/><path d="M8.5 13h7v6h-7z" fill="#7fb2c6" opacity=".8"/>',
    med: '<rect x="4" y="5" width="16" height="14" rx="2" fill="#e5e0ce" stroke="#8a8474" stroke-width=".9"/><path d="M12 8v8M8 12h8" stroke="#b23628" stroke-width="2.6"/>',
    ammo: '<rect x="5.5" y="10" width="3.4" height="9" fill="#c9a24a" stroke="#5c4a1e" stroke-width=".7"/><rect x="10.3" y="10" width="3.4" height="9" fill="#c9a24a" stroke="#5c4a1e" stroke-width=".7"/><rect x="15.1" y="10" width="3.4" height="9" fill="#c9a24a" stroke="#5c4a1e" stroke-width=".7"/><path d="M5.5 10L7.2 6.5 8.9 10M10.3 10L12 6.5 13.7 10M15.1 10L16.8 6.5 18.5 10" fill="#d8b45c" stroke="#5c4a1e" stroke-width=".7"/>',
    battery: '<rect x="6" y="7" width="12" height="12" rx="1.5" fill="#3f4a3a" stroke="#7d8a72" stroke-width=".9"/><rect x="6" y="7" width="12" height="5" fill="#b7cf74"/><rect x="10" y="4" width="4" height="3" fill="#7d8a72"/><path d="M11 12l2 0-1 3" stroke="#e9e4d2" stroke-width="1"/>',
    parts: '<path d="M12 3.6l2 1.6 2.2-.7.9 2.1 2.3.7-.5 2.3 1.6 2-1.6 2 .5 2.3-2.3.7-.9 2.1-2.2-.7-2 1.6-2-1.6-2.2.7-.9-2.1-2.3-.7.5-2.3-1.6-2 1.6-2-.5-2.3 2.3-.7.9-2.1 2.2.7z" fill="#8b939a" stroke="#39403f" stroke-width=".9"/><circle cx="12" cy="12" r="2.6" fill="#20261c"/>',
    chem: '<path d="M10 3.5h4v5l3.8 8.2a1.8 1.8 0 0 1-1.6 2.6H7.8a1.8 1.8 0 0 1-1.6-2.6L10 8.5z" fill="#a9c46a" stroke="#4a5a26" stroke-width=".9"/><path d="M10 3.5h4" stroke="#4a5a26" stroke-width="1.4"/><path d="M8.6 14h6.8" stroke="#6f8a3a" stroke-width="1"/>',
    bandage: '<circle cx="12" cy="12" r="7.2" fill="#e5e0ce" stroke="#8a8474" stroke-width=".9"/><circle cx="12" cy="12" r="2.6" fill="#b9ae95"/><path d="M12 4.8v3M12 16.2v3" stroke="#c8bfa6" stroke-width="1.2"/>',
    antibiot: '<rect x="3.5" y="9" width="17" height="6" rx="3" fill="#e5e0ce" stroke="#8a8474" stroke-width=".9"/><path d="M12 9h5.5a3 3 0 0 1 0 6H12z" fill="#c4573f"/><path d="M12 9v6" stroke="#8a8474" stroke-width=".9"/>',
    filter: '<path d="M5 4.5h14l-5 8v6.5h-4v-6.5z" fill="#9aa48c" stroke="#4a5344" stroke-width=".9"/><path d="M9.6 15h4.8" stroke="#5d6a52" stroke-width="1.2"/>',
    molotov: '<path d="M10.5 3.5h3v5l2.2 3v7.5h-7.4V11.5l2.2-3z" fill="#9a8a4a" stroke="#4a3f1a" stroke-width=".9"/><path d="M12 8.5c1-2.4 3.2-3.6 5.4-2.6-1 2.4-2.4 3.6-3.6 4.6" fill="#e0533c"/><path d="M9.6 13h4.8" stroke="#6d6033" stroke-width="1"/>',
    bat: '<path d="M5 19l7.2-7.2 2.6-2.6 2.4 2.4-2.6 2.6L7.4 21z" fill="#8a5f36" stroke="#3a2616" stroke-width=".9"/><path d="M16.4 4.6l3 3M17.8 3.2l3 3" stroke="#aeb6ba" stroke-width="1.1"/><path d="M15 9l1.6 1.6" stroke="#5e3d20" stroke-width=".8"/>',
    pipe: '<path d="M4.6 19.4L18.6 5.4" stroke="#8b939a" stroke-width="3.6" stroke-linecap="round"/><path d="M5.4 18.6l-1.6 1.6" stroke="#39403f" stroke-width="3.6" stroke-linecap="round"/><circle cx="18.4" cy="5.6" r="1.9" fill="#39403f"/>',
    axe: '<path d="M6.5 20.5L16.5 6.5" stroke="#6b4b2c" stroke-width="2.6" stroke-linecap="round"/><path d="M12.6 2.6l8 3.2-3.2 6.6-5.6-3z" fill="#8b939a" stroke="#39403f" stroke-width=".9"/><path d="M17 6.2l3.4 1.4" stroke="#cfd5d8" stroke-width="1"/>',
    pistol: '<path d="M2.8 7.6h11.4l2.4 3.2h-4.2l-2.2 7.4H6.6l2-7.4H2.8z" fill="#4b5344" stroke="#8b939a" stroke-width=".9"/><path d="M3 7.6V6h11" stroke="#8b939a" stroke-width="1"/>',
    shotgun: '<path d="M2.6 8.6h16.2l2 2.4-2 1.2H9.4l-2 4.6H4.2l2-5.6H2.6z" fill="#4b5344" stroke="#8b939a" stroke-width=".9"/><path d="M3 8.6V7h14" stroke="#8b939a" stroke-width="1"/>',
    barricade: '<path d="M3 9l18 2.6M3 14.6l18 2.6" stroke="#a9784a" stroke-width="3.2"/><path d="M7 6.4v13.4M15 8v13.4" stroke="#5b3a1e" stroke-width="2.2"/><path d="M3 9l18 2.6" stroke="#c08a55" stroke-width="1"/>',
    trap: '<path d="M2 20.6L6 10l4 10.6zM8.6 20.6L13 8l4.4 12.6zM16.4 20.6L19.6 12l3.4 8.6z" fill="#9aa48c" stroke="#3f4636" stroke-width=".8"/>',
    campfire: '<path d="M6.4 19.4L3 22M17.6 19.4L21 22" stroke="#7a5230" stroke-width="2.2" stroke-linecap="round"/><path d="M12 3.4c3 4.2 5.2 6.2 5.2 9.2a5.2 5.2 0 0 1-10.4 0c0-3 2.2-5 5.2-9.2z" fill="#e2793a"/><path d="M12 9c1.5 2 2.6 3 2.6 4.4a2.6 2.6 0 0 1-5.2 0c0-1.4 1.1-2.4 2.6-4.4z" fill="#f6c26a"/>',
    turret: '<path d="M12 13.4v6M8.4 21.6L12 19l3.6 2.6" stroke="#8b939a" stroke-width="2" stroke-linecap="round"/><rect x="7.6" y="7.4" width="9" height="6" rx="1.2" fill="#4b5344" stroke="#8b939a" stroke-width=".9"/><path d="M11.6 10.4h9" stroke="#8b939a" stroke-width="2.2" stroke-linecap="round"/><circle cx="9.6" cy="10.4" r="1" fill="#b7cf74"/>',
    crate: '<rect x="4" y="6" width="16" height="13" rx="1" fill="#7d5330" stroke="#3f2a17" stroke-width=".9"/><path d="M4 12.5h16M12 6v13" stroke="#9a6b40" stroke-width="1.2"/>',
    shelf: '<rect x="3.5" y="4" width="17" height="16" fill="#4c5544" stroke="#2c3328" stroke-width=".9"/><path d="M3.5 9h17M3.5 14h17M8 4v16M15 4v16" stroke="#7c8a6e" stroke-width="1"/>',
    fridge: '<rect x="6" y="2.6" width="12" height="18.8" rx="1.4" fill="#a9b0a2" stroke="#4b5344" stroke-width=".9"/><path d="M6 10h12M13.6 5.6v2.4M13.6 13v2.4" stroke="#5b6455" stroke-width="1.2"/>',
    medcab: '<rect x="4" y="3.4" width="16" height="17.2" rx="1" fill="#d9d3bf" stroke="#7d7867" stroke-width=".9"/><path d="M12 7.4v8M8 11.4h8" stroke="#b23628" stroke-width="2"/><path d="M4 17h16" stroke="#a8a291" stroke-width="1"/>',
    gunlocker: '<rect x="3.4" y="4" width="17.2" height="16" fill="#3f4636" stroke="#1e241a" stroke-width=".9"/><circle cx="12" cy="12" r="2.4" fill="#8b939a"/><path d="M6 8h5M6 16h5M14 8h4M14 16h4" stroke="#6a7460" stroke-width="1"/>',
    toolbox: '<rect x="3" y="8" width="18" height="11" rx="1.2" fill="#a8492f" stroke="#4b1f12" stroke-width=".9"/><path d="M9 8V5.6h6V8" stroke="#4b1f12" stroke-width="1.6"/><path d="M3 13h18" stroke="#7d2f1c" stroke-width="1.2"/>',
    desk: '<rect x="3" y="8" width="18" height="7" fill="#6d5136" stroke="#332415" stroke-width=".9"/><path d="M5 15v4M19 15v4" stroke="#332415" stroke-width="1.6"/><rect x="7" y="5" width="6" height="3" fill="#cdc6b0" stroke="#6b6555" stroke-width=".6"/>',
    vending: '<rect x="5" y="2.6" width="14" height="18.8" rx="1" fill="#2f4a52" stroke="#16303a" stroke-width=".9"/><rect x="7" y="5" width="10" height="10" fill="#7fb2c6" opacity=".55"/><path d="M7 18h10" stroke="#9ad0c8" stroke-width="1.6"/>',
    counter: '<rect x="2.6" y="7" width="18.8" height="9" fill="#5b4a33" stroke="#2c2318" stroke-width=".9"/><path d="M2.6 7h18.8" stroke="#8a7350" stroke-width="1.4"/><rect x="5" y="5" width="6" height="2.4" fill="#cdc6b0"/>',
    trunk: '<rect x="4" y="9" width="16" height="8" rx="1.4" fill="#3a4238" stroke="#1a1f18" stroke-width=".9"/><path d="M12 9v8" stroke="#1a1f18" stroke-width="1.2"/><circle cx="12" cy="13" r="1" fill="#9aa48c"/>',
    machete: '<path d="M5 19.5L13 11l2.6 2.6-8 8z" fill="#5e3d20" stroke="#2c1c0c" stroke-width=".8"/><path d="M13 11l5.4-6.4 2.2 2.2L15.6 13.6z" fill="#aeb6ba" stroke="#39403f" stroke-width=".9"/><path d="M15.4 4.2l4.2 4.2" stroke="#e1e7ea" stroke-width="1"/>',
    sledge: '<path d="M5 20L15 8" stroke="#7a5230" stroke-width="2.8" stroke-linecap="round"/><rect x="12" y="2.6" width="9" height="6.4" rx="1" transform="rotate(40 16 5.8)" fill="#8b939a" stroke="#39403f" stroke-width=".9"/>',
    taser: '<path d="M5 19.5L15 9.5" stroke="#3f4a52" stroke-width="2.8" stroke-linecap="round"/><path d="M14 8.6l4.2-4.2" stroke="#8b939a" stroke-width="2"/><path d="M15.6 3.4l4.8 4.8M19.4 3.6l-3.6 4.4M13.6 7.4l3.4 3.4" stroke="#8fd0ff" stroke-width="1.1"/>',
    crossbow: '<path d="M3 12c4-6 14-6 18 0" stroke="#7a5230" stroke-width="2" fill="none"/><path d="M3 12l18 0" stroke="#c9c2aa" stroke-width="1"/><path d="M4 12l16-0M19 9l2 3-2 3" stroke="#8b939a" stroke-width="1.2" fill="none"/><path d="M6 16l10-8" stroke="#5e3d20" stroke-width="2"/>',
    rifle: '<path d="M2.6 12h15l3.8-1v2.2L16 15H9.4l-1.2 4.6H5.6L6.8 15H2.6z" fill="#5a4a36" stroke="#2c2318" stroke-width=".8"/><path d="M8.6 8.6h4v2.4h-4z" fill="#3f4a52" stroke="#1e262c" stroke-width=".7"/><path d="M3 12h13" stroke="#8b939a" stroke-width="1"/>',
    smg: '<path d="M3 10h13l3 2v2H10l-1 5H6l1-5H3z" fill="#3f4a52" stroke="#1e262c" stroke-width=".8"/><path d="M11 14v4.4h2.6V14" fill="#4b5344" stroke="#1e262c" stroke-width=".8"/><path d="M5 10V8.4h9.4V10" stroke="#8b939a" stroke-width="1"/>',
    bolt: '<path d="M3 21L19 5" stroke="#c9c2aa" stroke-width="1.6"/><path d="M19 5l2.6-.6-.6 2.6M17.4 5.4l1.2 1.2" fill="none" stroke="#8b939a" stroke-width="1.2"/><path d="M3 21l3.4-1-2.4-2.4z" fill="#8b939a"/>',
    repairkit: '<rect x="3" y="7" width="18" height="12" rx="1.4" fill="#8f3d26" stroke="#3f1a10" stroke-width=".9"/><path d="M9 7V5.4h6V7" stroke="#3f1a10" stroke-width="1.5"/><path d="M8 13.5a3 3 0 1 0 3-3" stroke="#e5e0ce" stroke-width="1.6" fill="none"/><path d="M15.4 11.2l3 3M18.4 11.2l-3 3" stroke="#e5e0ce" stroke-width="1.4"/>',
    fuel: '<rect x="5" y="6.4" width="12.4" height="14.6" rx="1.2" fill="#a8492f" stroke="#4b1f12" stroke-width=".9"/><path d="M17.4 9.4l2.4-2.4v11.6" fill="none" stroke="#4b1f12" stroke-width="1.2"/><path d="M8.6 3.4h5.2v3H8.6z" fill="#4b1f12"/><path d="M8 12h6.4M8 15.6h6.4" stroke="#e2793a" stroke-width="1.3"/>',
    herb: '<path d="M12 21V9" stroke="#4a5a26" stroke-width="1.5"/><path d="M12 12c-5 0-7-3-7-7 4 0 7 2 7 7zM12 15c5 0 7-3 7-7-4 0-7 2-7 7z" fill="#7fa24a" stroke="#3f5522" stroke-width=".8"/>',
    meat: '<path d="M5 14.6c0-4 3.4-6.6 7.4-6.6 4.6 0 7.6 2.6 7.6 5.4 0 2.8-2.6 5-6.2 5-4.4 0-8.8-1.2-8.8-3.8z" fill="#b54a3c" stroke="#5a1e18" stroke-width=".9"/><path d="M5 14.8c1.6.2 3.4.8 4.8 1.8" stroke="#e5e0ce" stroke-width="1.8" fill="none"/><circle cx="14.6" cy="13.6" r="2" fill="#e5e0ce" opacity=".55"/>',
    ramen: '<rect x="5" y="5" width="14" height="15" rx="1.4" fill="#e9c46a" stroke="#7a5a1e" stroke-width=".9"/><path d="M5 9.4h14M5 15.6h14" stroke="#a8492f" stroke-width="1.6"/><circle cx="12" cy="12.6" r="2.2" fill="#b23628"/>',
    cupramen: '<path d="M6.4 7h11.2l-1.4 13H7.8z" fill="#e5e0ce" stroke="#8a8474" stroke-width=".9"/><path d="M6.4 7h11.2" stroke="#b23628" stroke-width="2"/><path d="M8.6 12.6h6.8" stroke="#c99a4a" stroke-width="1.4"/><path d="M9.4 15.4h5.2" stroke="#a8492f" stroke-width="1.2"/>',
    energybar: '<rect x="4" y="9" width="16" height="7" rx="1" fill="#6a5637" stroke="#2c2318" stroke-width=".9"/><path d="M7 9v7M11.6 9v7M15.4 9v7" stroke="#c99a4a" stroke-width="1.4"/><path d="M19 12.6l1.8-1.2-1.8-1" fill="none" stroke="#c99a4a" stroke-width="1"/>',
    choco: '<rect x="5" y="4.6" width="14" height="15" rx="1" fill="#5a3a22" stroke="#2a1a0c" stroke-width=".9"/><path d="M5 9.6h14M5 14.4h14M9.6 4.6v15M14.4 4.6v15" stroke="#8a5a34" stroke-width="1"/><path d="M5 4.6h14v2.4H5z" fill="#b23628" opacity=".7"/>',
    jerky: '<path d="M4 8l14-3 2 5-14 3z" fill="#8a4a34" stroke="#3f1e14" stroke-width=".9"/><path d="M5 14.4l14-3 1.4 4.4-14 3z" fill="#6f3826" stroke="#3f1e14" stroke-width=".9"/><path d="M8 8.6l9-2M9 15.4l9-2" stroke="#c99a4a" stroke-width=".9"/>',
    energy: '<rect x="7" y="4" width="10" height="17" rx="1.6" fill="#2f6e5a" stroke="#143a2c" stroke-width=".9"/><rect x="7" y="8" width="10" height="5" fill="#b7cf74"/><path d="M13 6.4l-3 4h2.4l-1 3 3.2-4.2h-2.4z" fill="#143a2c"/>',
    coffee: '<path d="M5.4 8h11l-1 12.4H6.4z" fill="#4a3a2c" stroke="#21180f" stroke-width=".9"/><path d="M5.4 8h11" stroke="#c9c2aa" stroke-width="1.6"/><path d="M16.4 10.4h3v5h-3" fill="none" stroke="#c9c2aa" stroke-width="1.4"/><path d="M8 11.4h6" stroke="#d6a75c" stroke-width="1.2"/>',
    fruitcan: '<rect x="7" y="5" width="10" height="14" rx="1.2" fill="#c9c2aa" stroke="#5b6455" stroke-width=".9"/><circle cx="12" cy="11.4" r="2.2" fill="#c8553c"/><circle cx="10.4" cy="14.4" r="1.8" fill="#e9a23a"/><circle cx="13.8" cy="14.6" r="1.6" fill="#7fa24a"/>',
    stew: '<path d="M3.4 12h17.2a8.6 8.6 0 0 1-17.2 0z" fill="#5b4a33" stroke="#2c2318" stroke-width=".9"/><path d="M3.4 12h17.2" stroke="#8a7350" stroke-width="1.4"/><path d="M8 9c.8-2.4 2-3.6 4-4M12 9c.8-2 1.8-3 3.4-3.6M17 9.4c.8-1.6 1.4-2.4 2.4-3" stroke="#c9c2aa" stroke-width="1.1" fill="none" opacity=".7"/>',
    porridge: '<path d="M3.4 12h17.2a8.6 8.6 0 0 1-17.2 0z" fill="#c9c2aa" stroke="#5b6455" stroke-width=".9"/><path d="M3.4 12h17.2" stroke="#8a8474" stroke-width="1.4"/><path d="M7.6 9.4h8.8" stroke="#d6a75c" stroke-width="2"/><path d="M10 6.6c1-1.4 3-1.4 4 0" stroke="#c9c2aa" stroke-width="1" fill="none"/>',
    grilled: '<path d="M5 12.4c0-3.8 3.2-6.4 7.2-6.4 4.4 0 7.2 2.4 7.2 5.2 0 2.6-2.4 4.8-6 4.8-4.2 0-8.4-1.2-8.4-3.6z" fill="#a8653a" stroke="#4a2612" stroke-width=".9"/><path d="M8 8.6l8 6M16 8.4l-8 6" stroke="#3a1e0e" stroke-width="1.1"/><path d="M3 18.6l18-2.4" stroke="#7a5230" stroke-width="1.6"/>',
    blanket: '<rect x="4" y="6.4" width="16" height="12" rx="1.6" fill="#8a5a3a" stroke="#3f2412" stroke-width=".9"/><path d="M4 10.4h16M4 14.4h16" stroke="#c99a6a" stroke-width="1.2"/><path d="M7 6.4v12M17 6.4v12" stroke="#5e3a22" stroke-width="1"/>',
    heater: '<rect x="4" y="8" width="16" height="12" rx="1.4" fill="#4b5344" stroke="#1e241a" stroke-width=".9"/><path d="M7 12h10M7 15.4h10" stroke="#ef8b3c" stroke-width="1.6"/><path d="M9 8V5.4M15 8V5.4" stroke="#8b939a" stroke-width="1.4"/><circle cx="12" cy="17.6" r="1" fill="#b7cf74"/>',
    car: '<path d="M2.6 15l2-5h11l3.4 5h2.4v3H2.6z" fill="#5d6a7a" stroke="#1e262c" stroke-width=".9"/><circle cx="7" cy="18" r="2.2" fill="#20261c" stroke="#8b939a" stroke-width=".9"/><circle cx="17" cy="18" r="2.2" fill="#20261c" stroke="#8b939a" stroke-width=".9"/><path d="M8 10h4v3H7z" fill="#a8cede" opacity=".7"/>',
    clue: '<rect x="4" y="3" width="16" height="18" rx="1" fill="#d9d3bf" stroke="#7d7867" stroke-width=".9"/><path d="M7 8h10M7 12h10M7 16h6" stroke="#8a8474" stroke-width="1.2"/>',
    powercell: '<rect x="6" y="4" width="12" height="17" rx="1.6" fill="#2f3a4a" stroke="#7fb2cd" stroke-width=".9"/><path d="M13 7l-4 5h3l-1 4 4-5h-3z" fill="#f6d66a"/><rect x="9" y="2.6" width="6" height="2.4" fill="#7fb2cd"/>',
    radiopart: '<rect x="5" y="5" width="14" height="14" rx="2" fill="#4b5344" stroke="#8b939a" stroke-width=".9"/><path d="M8 10h8M8 14h8" stroke="#8b939a" stroke-width="1.2"/><path d="M12 2v3" stroke="#b7cf74" stroke-width="1.6"/><circle cx="12" cy="2" r="1.4" fill="#b7cf74"/>',
    armorkit: '<path d="M12 3l8 3v7c0 4.4-3.4 7-8 8.6C7.4 20 4 17.4 4 13V6z" fill="#5d6a7a" stroke="#8b939a" stroke-width=".9"/><path d="M8 8h8M8 12h8M8 16h5" stroke="#aeb6ba" stroke-width="1.1"/>',
    vaccine: '<path d="M14 4l6 6M16.6 5.4l-9.2 9.2M4 20l3.4-3.4M7 13l4 4" stroke="#aeb6ba" stroke-width="1.8" stroke-linecap="round"/><path d="M11 10l3 3" stroke="#b7cf74" stroke-width="2.4"/>',
    flare: '<rect x="10" y="9" width="4" height="12" rx="1" fill="#b23628" stroke="#4a1410" stroke-width=".9"/><path d="M12 9V6" stroke="#c9c2aa" stroke-width="1.6"/><path d="M12 2.6c1.8 1.6 2.4 2.8 0 4.2-2.4-1.4-1.8-2.6 0-4.2z" fill="#ef8b3c"/>',
    medkit: '<rect x="3.4" y="7" width="17.2" height="12.4" rx="1.4" fill="#e5e0ce" stroke="#8a8474" stroke-width=".9"/><path d="M9 7V5.4h6V7" stroke="#8a8474" stroke-width="1.5"/><path d="M12 10v6M9 13h6" stroke="#b23628" stroke-width="2.2"/>',
    herbtea: '<path d="M5 9h12l-1.2 10.4H6.2z" fill="#6f8a4a" stroke="#2f3f1a" stroke-width=".9"/><path d="M17 10.6h2.4v4.6H17" fill="none" stroke="#c9c2aa" stroke-width="1.3"/><path d="M8 6.4c1.4-1.8 3-1.8 4.4 0" stroke="#b7cf74" stroke-width="1.2" fill="none"/>',
    fieldration: '<rect x="4" y="6" width="16" height="13" rx="1.4" fill="#9a8a5a" stroke="#4a3f1a" stroke-width=".9"/><path d="M4 10h16M9 6v13" stroke="#5c4a1e" stroke-width="1.1"/><circle cx="15" cy="14" r="2" fill="#b23628"/>',
    stew2: '<path d="M3.4 11h17.2a8.6 8.6 0 0 1-17.2 0z" fill="#6a4a33" stroke="#2c1e12" stroke-width=".9"/><path d="M3.4 11h17.2" stroke="#a07a50" stroke-width="1.4"/><path d="M7 8.4c.8-2.2 2-3.2 4-3.6M12 8.4c.8-1.8 1.8-2.8 3.4-3.2M17 8.8c.8-1.4 1.4-2.2 2.4-2.6" stroke="#c9c2aa" stroke-width="1.1" fill="none" opacity=".8"/><circle cx="9" cy="14" r="1.2" fill="#e9a23a"/><circle cx="14" cy="14.6" r="1.2" fill="#b23628"/>'
  };
  function ic(key, cls) {
    const body = ICONS[key] || ICONS.crate;
    return '<svg class="' + (cls || 'ic') + '" viewBox="0 0 24 24" aria-hidden="true">' + body + '</svg>';
  }

  /* ---------------------------------------------------------------- items */
  const ITEMS = {
    wood: { name: '목재', short: '목' },
    scrap: { name: '고철', short: '철' },
    cloth: { name: '천', short: '천' },
    food: { name: '통조림', short: '식' },
    water: { name: '물병', short: '수' },
    med: { name: '구급약', short: '약' },
    ammo: { name: '탄약', short: '탄' },
    battery: { name: '배터리', short: '전' },
    parts: { name: '부품', short: '부' },
    chem: { name: '화학약품', short: '화' },
    bandage: { name: '붕대', short: '대' },
    antibiot: { name: '항생제', short: '항' },
    molotov: { name: '화염병', short: '화' },
    herb: { name: '약초', short: '초' },
    bolt: { name: '석궁 화살', short: '화' },
    repairkit: { name: '수리 키트', short: '수' },
    fuel: { name: '연료통', short: '연' },
    meat: { name: '생고기', short: '고' },
    ramen: { name: '봉지라면', short: '라' },
    cupramen: { name: '컵라면', short: '컵' },
    energybar: { name: '에너지바', short: '바' },
    choco: { name: '초콜릿', short: '초' },
    jerky: { name: '육포', short: '육' },
    energy: { name: '에너지드링크', short: '드' },
    coffee: { name: '커피', short: '커' },
    fruitcan: { name: '과일 통조림', short: '과' },
    stew: { name: '스튜', short: '스' },
    porridge: { name: '영양죽', short: '죽' },
    grilled: { name: '구운 고기', short: '구' },
    blanket: { name: '담요', short: '담' },
    machete: { name: '마체테', short: '마' },
    sledge: { name: '슬레지해머', short: '슬' },
    taser: { name: '전기봉', short: '전' },
    crossbow: { name: '석궁', short: '석' },
    rifle: { name: '사냥용 소총', short: '총' },
    smg: { name: '기관단총', short: '기' },
    antibiot2: { name: '고농도 항생제', short: '고' },
    medkit: { name: '응급 키트', short: '키' },
    herbtea: { name: '허브차', short: '차' },
    fieldration: { name: '야전식량', short: '야' },
    stew2: { name: '영양 스튜', short: '영' },
    clue: { name: '환자 기록', short: '단' },
    powercell: { name: '고전압 전지', short: '전' },
    radiopart: { name: '무전기 부품', short: '무' },
    armorkit: { name: '차량 장갑 키트', short: '장' },
    vaccine: { name: '백신 샘플', short: '백' },
    flare: { name: '신호탄', short: '신' }
  };
  const MATS = ['wood', 'scrap', 'cloth', 'food', 'water', 'med', 'ammo', 'battery', 'parts', 'chem', 'herb'];
  const KEY_ITEMS = ['clue', 'powercell', 'radiopart', 'armorkit', 'vaccine', 'flare', 'antibiot2', 'medkit'];
  const KEY_ITEM_DESC = {
    clue: '병원에서 얻은 환자 기록 — 백신 연구의 첫 단서',
    powercell: '발전소의 고전압 전지 — 구조 헬기 무전에 필요',
    radiopart: '군용 무전기 부품 — 구조 헬기 무전에 필요',
    armorkit: '차량 장갑 개조 키트 — 차량 패널에서 장갑 장착',
    vaccine: '해안 연구소의 백신 샘플 — 안전기지에 전달',
    flare: '항구 출항 신호용 — 해상 탈출에 1개 필요',
    antibiot2: '고농도 항생제 — 가방에서 사용',
    medkit: '응급 키트 — 가방에서 사용'
  };

  /* ------------------------------------------------------------- weapons */
  const WEAPONS = {
    fist: { name: '맨손', kind: 'melee', dmg: 8, range: 40, arc: 1.6, cd: 0.4, knock: 110, stam: 3 },
    bat: { name: '못박힌 방망이', kind: 'melee', dmg: 16, range: 48, arc: 1.45, cd: 0.46, knock: 160, stam: 5, dura: 130 },
    pipe: { name: '쇠파이프', kind: 'melee', dmg: 19, range: 52, arc: 1.3, cd: 0.54, knock: 185, stam: 6, dura: 140 },
    axe: { name: '소방도끼', kind: 'melee', dmg: 27, range: 50, arc: 1.25, cd: 0.72, knock: 225, stam: 8, dura: 110 },
    machete: { name: '마체테', kind: 'melee', dmg: 21, range: 54, arc: 1.5, cd: 0.36, knock: 130, stam: 4, bleed: 0.6, dura: 120 },
    sledge: { name: '슬레지해머', kind: 'melee', dmg: 54, range: 60, arc: 1.6, cd: 1.05, knock: 430, stam: 15, stun: 0.9, dura: 85 },
    taser: { name: '전기봉', kind: 'melee', dmg: 10, range: 48, arc: 1.3, cd: 0.5, knock: 70, stam: 7, stun: 1.6, shock: true, dura: 70 },
    pistol: { name: '권총', kind: 'gun', ammo: 'ammo', dmg: 26, range: 440, cd: 0.34, spread: 0.035, noise: 780 },
    shotgun: { name: '샷건', kind: 'gun', ammo: 'ammo', dmg: 14, range: 250, cd: 0.95, pellets: 6, spread: 0.3, noise: 960 },
    crossbow: { name: '석궁', kind: 'gun', ammo: 'bolt', dmg: 48, range: 400, cd: 1.15, spread: 0.015, noise: 110, pierce: 3, knock: 220 },
    rifle: { name: '사냥용 소총', kind: 'gun', ammo: 'ammo', dmg: 60, range: 560, cd: 0.85, spread: 0.02, noise: 1200, pierce: 2, knock: 200 },
    smg: { name: '기관단총', kind: 'gun', ammo: 'ammo', dmg: 11, range: 330, cd: 0.085, spread: 0.11, noise: 860 }
  };

  /* ------------------------------------------------------------- recipes */
  const RECIPES = [
    { id: 'bat', cat: '무기', name: '못박힌 방망이', cost: { wood: 2, scrap: 1 }, desc: '가볍게 휘두르는 근접 무기. 넉백이 좋다.', kind: 'weapon' },
    { id: 'pipe', cat: '무기', name: '쇠파이프', cost: { scrap: 3 }, desc: '단단한 한 방. 사거리가 조금 길다.', kind: 'weapon' },
    { id: 'axe', cat: '무기', name: '도끼', cost: { wood: 2, scrap: 4 }, desc: '느리지만 강한 근접 무기.', kind: 'weapon' },
    { id: 'machete', cat: '무기', name: '마체테', cost: { scrap: 4, wood: 1, cloth: 1 }, desc: '빠른 연속 베기. 베인 좀비는 출혈로 계속 피가 빠진다.', kind: 'weapon' },
    { id: 'sledge', cat: '무기', name: '슬레지해머', cost: { scrap: 8, wood: 3, parts: 2 }, desc: '느리지만 한 방이 무겁다. 맞은 좀비를 기절시킨다.', kind: 'weapon' },
    { id: 'taser', cat: '무기', name: '전기봉', cost: { scrap: 4, parts: 3, battery: 2 }, desc: '피해는 낮지만 감전으로 좀비를 오래 멈춰 세운다.', kind: 'weapon' },
    { id: 'pistol', cat: '무기', name: '권총', cost: { scrap: 6, parts: 3 }, desc: '탄약 1발당 26 피해. 총성은 좀비를 부른다.', kind: 'weapon' },
    { id: 'shotgun', cat: '무기', name: '샷건', cost: { wood: 3, scrap: 8, parts: 4 }, desc: '근거리 광범위 사격. 6발이 한꺼번에 나간다.', kind: 'weapon' },
    { id: 'crossbow', cat: '무기', name: '석궁', cost: { wood: 4, scrap: 4, cloth: 2 }, desc: '조용한 사격. 석궁 화살이 최대 3마리를 관통한다.', kind: 'weapon' },
    { id: 'rifle', cat: '무기', name: '사냥용 소총', cost: { scrap: 10, wood: 3, parts: 5 }, desc: '긴 사거리, 강한 한 발. 2마리 관통. 총성이 아주 크다.', kind: 'weapon' },
    { id: 'smg', cat: '무기', name: '기관단총', cost: { scrap: 8, parts: 6, battery: 1 }, desc: '연사가 빠른 근중거리 총기. 탄약을 빨리 먹는다.', kind: 'weapon' },
    { id: 'bolt', cat: '무기', name: '석궁 화살', cost: { wood: 2, scrap: 1 }, desc: '석궁 탄약 6발.', kind: 'item', give: 'bolt', giveN: 6 },
    { id: 'molotov', cat: '무기', name: '화염병', cost: { water: 1, cloth: 1, chem: 1 }, desc: '던지면 불길이 남아 좀비를 태운다.', kind: 'item', give: 'molotov' },
    { id: 'cupramen', cat: '음식', name: '컵라면', cost: { food: 1, water: 1 }, desc: '허기 +50, 수분 +6, 체온 +20. 뜨거운 국물이 몸을 녹인다.', kind: 'item', give: 'cupramen', needFire: true, cooked: true },
    { id: 'stew', cat: '음식', name: '스튜', cost: { food: 2, water: 1, herb: 1 }, desc: '허기 +60, 수분 +10, 체온 +25, 체력 +15, 재생 버프.', kind: 'item', give: 'stew', needFire: true, cooked: true },
    { id: 'porridge', cat: '음식', name: '영양죽', cost: { food: 1, water: 2, herb: 1 }, desc: '허기 +40, 체력 +25, 감염 -8, 체온 +18.', kind: 'item', give: 'porridge', needFire: true, cooked: true },
    { id: 'grilled', cat: '음식', name: '구운 고기', cost: { meat: 1, wood: 1 }, desc: '허기 +46, 체온 +16, 공격력 +15% (60초).', kind: 'item', give: 'grilled', needFire: true, cooked: true },
    { id: 'jerky', cat: '음식', name: '육포 (2개)', cost: { meat: 1, chem: 1 }, desc: '생고기를 염지해 말린다. 허기 +26, 공격력 +12% (45초).', kind: 'item', give: 'jerky', giveN: 2 },
    { id: 'bandage', cat: '생존', name: '붕대', cost: { cloth: 2 }, desc: '체력을 26 회복하고 출혈을 멈춘다.', kind: 'item', give: 'bandage' },
    { id: 'antibiot', cat: '생존', name: '항생제', cost: { med: 1, chem: 1 }, desc: '감염 수치를 35 낮춘다.', kind: 'item', give: 'antibiot' },
    { id: 'blanket', cat: '생존', name: '담요', cost: { cloth: 4 }, desc: '사용하면 체온을 55 올린다.', kind: 'item', give: 'blanket' },
    { id: 'filter', cat: '생존', name: '정수 필터', cost: { scrap: 2, parts: 2, cloth: 1 }, desc: '한 번 만들면 물을 안전하게 마실 수 있다.', kind: 'mod' },
    { id: 'repairkit', cat: '차량', name: '수리 키트', cost: { scrap: 4, parts: 3, cloth: 1 }, desc: '차량 패널에서 차체를 55 복구한다. 고장 난 차도 다시 살려낸다.', kind: 'item', give: 'repairkit' },
    { id: 'fuel', cat: '차량', name: '연료통', cost: { chem: 2, cloth: 1, scrap: 1 }, desc: '차량 패널에서 연료를 45 채운다.', kind: 'item', give: 'fuel' },
    { id: 'barricade', cat: '거점', name: '바리케이드', cost: { wood: 4, scrap: 2 }, desc: '거점에 설치. 좀비를 막고 대신 맞아준다.', kind: 'build', build: 'barricade' },
    { id: 'trap', cat: '거점', name: '가시 함정', cost: { wood: 2, scrap: 4 }, desc: '밟은 좀비에게 피해를 준다. 내구도가 닳는다.', kind: 'build', build: 'trap' },
    { id: 'campfire', cat: '거점', name: '모닥불', cost: { wood: 5, cloth: 2 }, desc: '밤에 주변을 밝히고 곁에 있으면 체력과 체온이 오른다. 조리 가능.', kind: 'build', build: 'campfire' },
    { id: 'heater', cat: '거점', name: '석유 난로', cost: { scrap: 6, parts: 3, battery: 1 }, desc: '모닥불보다 오래가는 난방. 곁에 있으면 체온이 오르고 조리도 된다.', kind: 'build', build: 'heater' },
    { id: 'turret', cat: '거점', name: '오토 터렛', cost: { scrap: 12, parts: 8, battery: 2, ammo: 6 }, desc: '거점 근처 좀비를 탄약을 써서 자동 사격한다.', kind: 'build', build: 'turret' },
    { id: 'medkit', cat: '생존', name: '응급 키트', cost: { med: 2, bandage: 2, cloth: 1 }, desc: '체력 +80, 출혈 정지, 감염 -10.', kind: 'item', give: 'medkit' },
    { id: 'antibiot2', cat: '생존', name: '고농도 항생제', cost: { med: 2, chem: 2, herb: 1 }, desc: '감염 -65. 약사 신뢰도 80 이상 또는 약사로 시작하면 조제할 수 있다.', kind: 'item', give: 'antibiot2', unlock: 'pharmHigh' },
    { id: 'herbtea', cat: '음식', name: '허브차', cost: { herb: 2, water: 1 }, desc: '허기 +10, 체온 +22, 감염 -6. 약초를 달여 마신다.', kind: 'item', give: 'herbtea', needFire: true, cooked: true },
    { id: 'fieldration', cat: '음식', name: '야전식량', cost: { food: 2, jerky: 1 }, desc: '허기 +70, 기력 +25, 체온 +10. 오래 버틴다.', kind: 'item', give: 'fieldration' },
    { id: 'stew2', cat: '음식', name: '영양 스튜', cost: { food: 2, water: 1, herb: 1, meat: 1 }, desc: '허기 +80, 수분 +15, 체온 +35, 체력 +25, 재생. 요리사 신뢰도 80 이상이면 조리법을 안다.', kind: 'item', give: 'stew2', needFire: true, cooked: true, unlock: 'cookHigh' },
    { id: 'flare', cat: '탈출', name: '신호탄', cost: { chem: 1, cloth: 1, scrap: 1 }, desc: '하늘로 쏘아 올리는 붉은 신호탄. 해상 탈출에 1개 필요.', kind: 'item', give: 'flare' },
    { id: 'powercell', cat: '탈출', name: '고전압 전지', cost: { battery: 3, parts: 3, scrap: 2 }, desc: '배터리를 직렬로 묶어 만든 고전압 전지. 구조 헬기 무전에 필요.', kind: 'item', give: 'powercell' },
    { id: 'radiopart', cat: '탈출', name: '무전기 부품', cost: { parts: 4, battery: 2, scrap: 4 }, desc: '군용 무전 주파수 증폭 부품. 구조 헬기 무전에 필요.', kind: 'item', give: 'radiopart' },
    { id: 'armorkit', cat: '탈출', name: '차량 장갑 키트', cost: { scrap: 8, parts: 4, wood: 2 }, desc: '차량 패널에서 장갑으로 개조한다. 봉쇄선 돌파에 필요.', kind: 'item', give: 'armorkit' }
  ];

  const STRUCTS = {
    barricade: { name: '바리케이드', hp: 160, r: 20, solid: true, icon: 'barricade' },
    trap: { name: '가시 함정', hp: 90, r: 22, solid: false, icon: 'trap' },
    campfire: { name: '모닥불', hp: 70, r: 18, solid: false, icon: 'campfire', light: 165 },
    heater: { name: '석유 난로', hp: 120, r: 18, solid: true, icon: 'heater', light: 120 },
    turret: { name: '오토 터렛', hp: 110, r: 18, solid: true, icon: 'turret', light: 80 }
  };

  const CONTAINERS = {
    shelf: { name: '선반', icon: 'shelf' },
    crate: { name: '상자', icon: 'crate' },
    fridge: { name: '냉장고', icon: 'fridge' },
    medcab: { name: '약장', icon: 'medcab' },
    gunlocker: { name: '무기고', icon: 'gunlocker' },
    toolbox: { name: '공구함', icon: 'toolbox' },
    desk: { name: '책상', icon: 'desk' },
    vending: { name: '자판기', icon: 'vending' },
    counter: { name: '계산대', icon: 'counter' },
    trunk: { name: '트렁크', icon: 'trunk' }
  };

  const LOOT = {
    conv: { food: 20, water: 18, battery: 8, cloth: 6, med: 6, scrap: 5, parts: 3, chem: 2, ammo: 3, wood: 2, ramen: 10, energybar: 7, choco: 7, coffee: 7, energy: 4, fruitcan: 6, jerky: 4, blanket: 2 },
    pharm: { med: 26, chem: 14, cloth: 10, water: 10, food: 6, battery: 5, parts: 4, scrap: 3, ammo: 3, wood: 2, herb: 12, coffee: 4, energy: 3 },
    hw: { wood: 22, scrap: 22, parts: 14, battery: 10, cloth: 7, chem: 6, ammo: 4, med: 2, food: 2, water: 2, fuel: 5, jerky: 3 },
    pol: { ammo: 26, scrap: 14, med: 12, parts: 10, battery: 8, cloth: 7, food: 6, water: 6, chem: 3, wood: 2, repairkit: 4, energy: 4, ramen: 4 },
    apt: { cloth: 16, food: 15, water: 14, wood: 10, med: 7, battery: 7, scrap: 7, parts: 5, chem: 2, ammo: 2, herb: 5, meat: 5, ramen: 7, energybar: 5, choco: 5, fruitcan: 5, blanket: 5, coffee: 4, jerky: 3 },
    park: { scrap: 18, parts: 16, battery: 12, cloth: 8, water: 8, food: 5, ammo: 6, med: 4, wood: 6, chem: 3, fuel: 8, repairkit: 4, herb: 4, meat: 2, energybar: 3 },
    safe: { food: 16, water: 16, cloth: 12, wood: 12, scrap: 10, med: 7, battery: 5, parts: 5, ammo: 2, chem: 2, herb: 4, ramen: 5, blanket: 3 },
    gas: { fuel: 18, chem: 12, battery: 10, scrap: 10, parts: 6, cloth: 4, food: 2, water: 2, repairkit: 2, ammo: 2, energy: 3 },
    ind: { parts: 20, scrap: 20, battery: 12, fuel: 8, chem: 8, wood: 6, ammo: 5, med: 3, repairkit: 5, cloth: 4, food: 2, energy: 3 },
    lab: { med: 20, chem: 18, herb: 12, battery: 8, parts: 6, cloth: 6, water: 6, food: 4, antibiot: 4, coffee: 3 },
    port: { fuel: 14, parts: 12, scrap: 12, cloth: 8, food: 8, water: 8, battery: 6, wood: 6, ammo: 4, repairkit: 4, med: 3, jerky: 3 }
  };
  const QTY = { food: [1, 2], water: [1, 2], wood: [1, 3], scrap: [1, 3], cloth: [1, 2], med: [1, 1], ammo: [2, 5], battery: [1, 1], parts: [1, 2], chem: [1, 1], herb: [1, 2], bolt: [2, 4], fuel: [1, 1], meat: [1, 2], ramen: [1, 2], energybar: [1, 2], choco: [1, 2], jerky: [1, 2], energy: [1, 1], coffee: [1, 2], fruitcan: [1, 1], blanket: [1, 1], repairkit: [1, 1], antibiot: [1, 1], flare: [1, 1] };

  /* --------------------------------------------------------------- maps */
  const MAPS = [
    {
      id: 0, name: '구의·도심 섹터', short: '구의·도심', sub: '버려진 상가 · 병원 · 경찰서 · 주유소 · 대형마트',
      col: { 0: '#252920', 1: '#343b2c', 2: '#4a5040', 3: '#3a4033', 4: '#292b20' },
      roads: { h: [15.5, 28.3, 41, 56.5], v: [17, 34, 48.5] },
      lampMul: 1, darkAdd: 0, carColors: ['#4d5a54', '#6b5a4a', '#3f4a52', '#7a4a3a', '#5a5f4a', '#333b36', '#8a7a5a'],
      zones: [
        { id: 'safe', name: '안전 거점', x: 27, y: 29, w: 12, h: 9, doors: [{ s: 'n', a: 5, l: 2 }, { s: 's', a: 5, l: 2 }], containers: 4, kinds: ['crate', 'fridge'], loot: 'safe', safe: true },
        { id: 'conv', name: '편의점 · 24', x: 4, y: 5, w: 10, h: 7, doors: [{ s: 's', a: 3, l: 2 }], containers: 7, kinds: ['shelf', 'fridge', 'vending', 'counter'], loot: 'conv' },
        { id: 'apt', name: '아파트 3동', x: 20, y: 4, w: 11, h: 9, doors: [{ s: 's', a: 4, l: 2 }], containers: 9, kinds: ['crate', 'fridge', 'desk'], loot: 'apt', split: true },
        { id: 'pharm', name: '약국', x: 37, y: 5, w: 9, h: 7, doors: [{ s: 's', a: 3, l: 2 }], containers: 7, kinds: ['medcab', 'shelf'], loot: 'pharm' },
        { id: 'arcade', name: '구의 상가', x: 51, y: 5, w: 12, h: 8, doors: [{ s: 's', a: 4, l: 2 }], containers: 8, kinds: ['shelf', 'counter', 'vending'], loot: 'conv' },
        { id: 'hospital', name: '구의병원', x: 4, y: 18, w: 13, h: 10, doors: [{ s: 'e', a: 4, l: 2 }], containers: 10, kinds: ['medcab', 'fridge', 'desk', 'shelf'], loot: 'pharm', key: 'clue', locked: true },
        { id: 'pol', name: '경찰서', x: 51, y: 18, w: 12, h: 10, doors: [{ s: 'w', a: 4, l: 2 }], containers: 9, kinds: ['gunlocker', 'desk', 'crate'], loot: 'pol', locked: true },
        { id: 'mart', name: '대형마트', x: 4, y: 44, w: 14, h: 10, doors: [{ s: 'n', a: 5, l: 2 }], containers: 11, kinds: ['shelf', 'fridge', 'counter', 'vending'], loot: 'conv' },
        { id: 'hw', name: '철물점 · 공구창고', x: 22, y: 45, w: 10, h: 8, doors: [{ s: 'e', a: 3, l: 2 }], containers: 8, kinds: ['toolbox', 'crate', 'shelf'], loot: 'hw' },
        { id: 'park', name: '주차장', x: 36, y: 44, w: 11, h: 10, open: true, containers: 6, kinds: ['trunk'], loot: 'park' },
        { id: 'gas', name: '주유소', x: 51, y: 44, w: 12, h: 9, doors: [{ s: 'w', a: 3, l: 2 }], containers: 7, kinds: ['toolbox', 'crate', 'counter'], loot: 'gas' }
      ]
    },
    {
      id: 1, name: '강변 산업단지 · 지하철역', short: '강변 산업단지', sub: '물류창고 · 발전소 · 지하철 플랫폼 · 군 검문소 · 정비소',
      col: { 0: '#22282a', 1: '#303b3c', 2: '#424e4a', 3: '#33403f', 4: '#24282a' },
      roads: { h: [15.8, 28.3, 41, 56.5], v: [18.5, 33, 49.5] },
      lampMul: 0.55, darkAdd: 0.07, carColors: ['#3f4a52', '#5a5f5a', '#6a5a3a', '#2f3b44', '#7a5a2a', '#40504a'],
      zones: [
        { id: 'safe', name: '산업단지 거점', x: 27, y: 29, w: 12, h: 9, doors: [{ s: 'n', a: 5, l: 2 }, { s: 's', a: 5, l: 2 }], containers: 4, kinds: ['crate', 'fridge'], loot: 'safe', safe: true },
        { id: 'warehouse', name: '물류창고', x: 4, y: 5, w: 13, h: 10, doors: [{ s: 'e', a: 4, l: 2 }], containers: 11, kinds: ['crate', 'toolbox', 'shelf'], loot: 'ind', locked: true },
        { id: 'power', name: '발전소', x: 20, y: 4, w: 11, h: 10, doors: [{ s: 's', a: 4, l: 2 }], containers: 10, kinds: ['toolbox', 'crate', 'desk'], loot: 'ind', key: 'powercell' },
        { id: 'subway', name: '지하철 플랫폼', x: 35, y: 5, w: 13, h: 9, doors: [{ s: 's', a: 5, l: 2 }], containers: 9, kinds: ['counter', 'vending', 'crate'], loot: 'conv' },
        { id: 'checkpoint', name: '군 검문소', x: 51, y: 5, w: 12, h: 10, doors: [{ s: 'w', a: 4, l: 2 }], containers: 9, kinds: ['gunlocker', 'crate', 'desk'], loot: 'pol', key: 'radiopart', locked: true },
        { id: 'battery', name: '배터리 공장', x: 4, y: 18, w: 12, h: 9, doors: [{ s: 'e', a: 4, l: 2 }], containers: 9, kinds: ['toolbox', 'crate', 'shelf'], loot: 'ind' },
        { id: 'pharm2', name: '강변 약국', x: 19, y: 18, w: 9, h: 7, doors: [{ s: 's', a: 3, l: 2 }], containers: 6, kinds: ['medcab', 'shelf'], loot: 'pharm' },
        { id: 'garage', name: '정비소', x: 51, y: 18, w: 13, h: 9, doors: [{ s: 'w', a: 4, l: 2 }], containers: 8, kinds: ['toolbox', 'crate', 'desk'], loot: 'ind', key: 'armorkit' },
        { id: 'steel', name: '제철 창고', x: 4, y: 44, w: 12, h: 9, doors: [{ s: 'n', a: 4, l: 2 }], containers: 9, kinds: ['toolbox', 'crate'], loot: 'ind' },
        { id: 'busdepot', name: '버스 차고지', x: 19, y: 44, w: 12, h: 9, doors: [{ s: 'n', a: 4, l: 2 }], containers: 8, kinds: ['crate', 'trunk', 'counter'], loot: 'park' },
        { id: 'park', name: '차량 야드', x: 36, y: 44, w: 11, h: 10, open: true, containers: 6, kinds: ['trunk'], loot: 'park' }
      ]
    },
    {
      id: 2, name: '외곽 항구 · 산악 방송국', short: '외곽 항구', sub: '부두 선착장 · 등대 · 해안 창고 · 연구소 · 방송국 · 헬기장',
      col: { 0: '#20282a', 1: '#2e3a3a', 2: '#3f4a46', 3: '#2f3c3c', 4: '#252a24' },
      roads: { h: [15.8, 28.3, 41, 56.5], v: [18.5, 33, 49.5] },
      lampMul: 0.7, darkAdd: 0.05, carColors: ['#3f4a52', '#6a5a3a', '#4d5a54', '#5a4a4a', '#334044', '#7a6a4a'],
      zones: [
        { id: 'safe', name: '항구 임시 거점', x: 27, y: 29, w: 12, h: 9, doors: [{ s: 'n', a: 5, l: 2 }, { s: 's', a: 5, l: 2 }], containers: 4, kinds: ['crate', 'fridge'], loot: 'safe', safe: true },
        { id: 'dock', name: '부두 선착장', x: 4, y: 5, w: 13, h: 10, doors: [{ s: 'e', a: 4, l: 2 }], containers: 8, kinds: ['crate', 'toolbox', 'shelf'], loot: 'port', escape: 'sea' },
        { id: 'ferry', name: '여객선 매표소', x: 20, y: 5, w: 10, h: 8, doors: [{ s: 's', a: 4, l: 2 }], containers: 7, kinds: ['counter', 'vending', 'desk'], loot: 'conv' },
        { id: 'coastwh', name: '해안 창고', x: 51, y: 5, w: 12, h: 10, doors: [{ s: 'w', a: 4, l: 2 }], containers: 9, kinds: ['crate', 'toolbox', 'shelf'], loot: 'port', locked: true },
        { id: 'lab', name: '해안 연구소', x: 4, y: 18, w: 13, h: 10, doors: [{ s: 'e', a: 4, l: 2 }], containers: 10, kinds: ['medcab', 'desk', 'fridge', 'crate'], loot: 'lab', key: 'vaccine', locked: true },
        { id: 'lighthouse', name: '등대', x: 20, y: 18, w: 8, h: 9, doors: [{ s: 's', a: 3, l: 2 }], containers: 6, kinds: ['crate', 'desk', 'shelf'], loot: 'port' },
        { id: 'station', name: '산악 방송국', x: 51, y: 18, w: 13, h: 10, doors: [{ s: 'w', a: 4, l: 2 }], containers: 9, kinds: ['desk', 'toolbox', 'gunlocker'], loot: 'pol', escape: 'heli' },
        { id: 'tower', name: '송신 관제탑', x: 50, y: 30, w: 12, h: 8, doors: [{ s: 'w', a: 3, l: 2 }], containers: 7, kinds: ['desk', 'toolbox', 'crate'], loot: 'ind' },
        { id: 'helipad', name: '헬기장', x: 4, y: 44, w: 12, h: 10, open: true, containers: 7, kinds: ['trunk', 'crate'], loot: 'pol' },
        { id: 'tunnel', name: '북쪽 봉쇄선 터널', x: 20, y: 44, w: 13, h: 9, doors: [{ s: 'n', a: 5, l: 2 }], containers: 8, kinds: ['gunlocker', 'crate', 'desk'], loot: 'pol', escape: 'convoy' },
        { id: 'park', name: '절벽 주차장', x: 36, y: 44, w: 11, h: 10, open: true, containers: 6, kinds: ['trunk'], loot: 'park' }
      ]
    }
  ];

  /* ------------------------------------------------------------ characters */
  const CHARS = {
    m: {
      id: 'm', name: '강현우', role: '소방구조대원 출신', age: 34, img: 'hero_m.jpg',
      hpBonus: 10, meleeMul: 1.1, jacket: '#b45c2a', jacket2: '#8c3f16', stripe: '#d8c060', skin: '#c99a76',
      perk: '근접 +10% · 체력 +10'
    },
    f: {
      id: 'f', name: '서윤아', role: '응급실 간호사 출신', age: 29, img: 'hero_f.jpg',
      healMul: 1.15, infectRes: 0.15, jacket: '#d7d3c1', jacket2: '#a9a48f', accent: '#b23628', skin: '#d8b394',
      perk: '치료 +15% · 감염 저항 +15%'
    }
  };

  /* ---------------------------------------------------------- survivors */
  const MAX_MATES = 6;
  const NAMED_MAX = 4;
  const GENERIC_TYPE = 'generic';
  const SURVIVORS = {
    doctor: { id: 'doctor', role: '의사', names: ['김도현', '한지훈', '윤서진', '백수아'], color: '#d7d3c1', accent: '#b23628',
      perk: '감염 억제 — 거점에 있으면 감염이 천천히 낮아진다', highSkill: { name: '응급 처치 프로토콜', desc: '치료 효과 +15%, 감염 저하 2배' },
      bg: '응급실 레지던트 시절, 밤새 붙들고도 끝내 살려내지 못한 환자가 있었다. 그 죄책감을 안고 봉쇄선에 남았다.',
      epi: '임시 진료소를 열고 마지막까지 상처를 꿰맸다. 남긴 처방 노트는 다음 겨울을 버티게 했다.' },
    mechanic: { id: 'mechanic', role: '정비사', names: ['박정우', '문태석', '장기훈', '표승민'], color: '#5d6a7a', accent: '#ef8b3c',
      perk: '정비 — 차량 연료 −35%, 차체 수리 +50%', highSkill: { name: '긴급 정비', desc: '차량 연료 −15% 추가, 차체 수리 +25%' },
      bg: '옛 거점이 무너진 날, 그는 브레이크가 아니라 연료 탓이라고 말했다. 차만 살아 있으면 사람도 굴러간다고 믿는다.',
      epi: '손때 묻은 공구를 챙겨 떠났다. 차고 한쪽엔 아직 엔진 소리가 맴돈다.' },
    cook: { id: 'cook', role: '요리사', names: ['최미르', '오세라', '배수민', '하차은'], color: '#c9b28a', accent: '#d6a75c',
      perk: '조리 — 조리 음식 효과 +25%, 불 소모 −30%', highSkill: { name: '영양 스튜', desc: '영양 스튜 조리법 해금' },
      bg: '작은 식당을 차렸다가 문을 닫았다. \"다음엔 꼭 다 같이 밥을 먹자\"던 가족과의 약속이 아직 냄비에 남아 있다.',
      epi: '따뜻한 국물 한 냄비를 끓였다. 그날 밤, 모두가 오랜만에 배불리 잤다.' },
    guard: { id: 'guard', role: '군인', names: ['이수진', '강태호', '서도윤', '권태성'], color: '#4f5a44', accent: '#b7cf74',
      perk: '방어 — 동료·터렛 사격 강화, 거점 피해 −20%', highSkill: { name: '방어 교범', desc: '동료·터렛 사격 +25%' },
      bg: '철수 명령이 떨어지던 밤, 소대를 남겨 두고 봉쇄선을 빠져나왔다. 그 이름들은 아직 그가 부르지 못한다.',
      epi: '철조망 앞에 마지막까지 서 있었다. \"여기까지다\"라는 말은 끝내 하지 않았다.' },
    pharmacist: { id: 'pharmacist', role: '약사', names: ['정하윤', '임나연', '구본혁', '연다은'], color: '#a9b0a2', accent: '#7fb2cd',
      perk: '약품 — 매일 아침 구급약(짝수 일차엔 항생제)을 만든다', highSkill: { name: '고농도 항생제', desc: '고농도 항생제 조제법 해금' },
      bg: '약국 선배가 비상약을 빼돌린 밤, 어머니의 흉통약이 떨어졌다. 배신을 본 약사는 이제 약 이름만 봐도 성분을 읽는다.',
      epi: '약장의 이름을 하나씩 불러 주었다. 잃지 않겠다는 뜻이었다.' },
    scavenger: { id: 'scavenger', role: '재활용가', names: ['신우진', '노하람', '탁영주', '여미소'], color: '#6b5a4a', accent: '#c99a4a',
      perk: '루팅 — 상자에서 한 번 더 굴리고 25% 확률로 수량 +1', highSkill: { name: '골목의 눈', desc: '추가 루팅 확률 +15%, 수량 +1 확률 35%' },
      bg: '남들이 버린 것만 주워 모아 살아왔다. \"버려진 것엔 이유가 있어도, 쓸모가 없는 건 없다\"고 말한다.',
      epi: '버려진 것을 되살리는 재주로 새 터전의 첫 도구를 만들었다.' },
    herbalist: { id: 'herbalist', role: '제초전문가', names: ['남궁하', '서지완', '연초롱', '감우빈'], color: '#6f8a4a', accent: '#b7cf74',
      perk: '약초 — 상자에서 약초를 더 캐고, 함정 피해 +60%', highSkill: { name: '독성 함정', desc: '함정 피해 +60%, 출혈 부여' },
      bg: '도시공원 잡초를 뽑아 온 시간이 길었다. 약초밭을 만들어 준 은사가 봉쇄된 뒤로, 그는 풀을 볼 때마다 이름을 불러 준다.',
      epi: '잡초와 약초를 구분하는 손끝은 새 땅에서도 그대로였다. 첫 텃밭을 그가 함께 심었다.' },
    toolmaker: { id: 'toolmaker', role: '공구전문가', names: ['고건우', '방태오', '심재혁', '류도현'], color: '#8a6a4a', accent: '#ef8b3c',
      perk: '공구 — 제작·수리 부품 절감, 방어 중 시설 자동 수리', highSkill: { name: '야전 정비', desc: '시설 자동 수리 + 제작 15% 절약' },
      bg: '아내와 딸을 봉쇄선 밖에서 잃었는데, 집치고 나갈 때 딸이 같이 만들던 공구함은 끝내 챙기지 못했다. 낡은 수첩에 \"아빠랑 만들기\"라고 적혀 있다.',
      epi: '딸이 남긴 수첩의 마지막 페이지를 뜯어 주머니에 넣고, 새 터전의 첫 장비를 그가 만들었다.' },
    scout: { id: 'scout', role: '정찰병', names: ['차유나', '민서준', '진하람', '오도경'], color: '#4a6a6a', accent: '#6fbfbf',
      perk: '정찰 — 이동 속도↑, 미니맵 탐지 확대, 이동 소음 −30%', highSkill: { name: '정찰 보고', desc: '매일 아침 미탐색 구역 보고, 이동 +8%' },
      bg: '짝과 둘만의 지도 표식을 정해 두고 봉쇄선을 조사하러 다녔다. 표식은 아직 남아 있는데, 짝은 돌아오지 않았다.',
      epi: '지도에 없는 길을 처음으로 그려냈다. 그 여백에 짝의 표식이 같이 그려졌다.' },
    youtuber: { id: 'youtuber', role: '유튜버', names: ['방하늘', '윤슬', '탁이안', '구독자'], color: '#7a4a6a', accent: '#e08fd0',
      perk: '방송 — 무전·라디오 미션 보상 2배, 제한시간 +25%', highSkill: { name: '긴급 송출', desc: '구조 헬기 무전 대기 시간 −12초' },
      bg: '마지막 라이브 방송 중 친구의 구조 요청 목소리가 끊겼다. 그날 이후 조회수 대신 구조 신호를 찾는다.',
      epi: '카메라를 접고 밤을 비출 불빛을 먼저 들었다. 마지막 방송은 조회수가 아니라 생존자 명단이었다.' },
    driver: { id: 'driver', role: '차량기사', names: ['한만수', '조시원', '백로', '정주행'], color: '#5a6a3a', accent: '#d6c25c',
      perk: '운전 — 차량 연료 −20%, 조향·가속↑', highSkill: { name: '무사고 돌파', desc: '차량 연료 −15% 추가, 충돌 차체 피해 −50%' },
      bg: '마지막 운행에서 문 안 닫힌 승객을 두고 떠났다. 사이드미러에 남은 그 손짓이 아직 눈에 붙어 있다.',
      epi: '운전석마다 남은 손때를 닦아 내며, 마지막 승객을 위한 자리를 비워 두었다.' },
    police: { id: 'police', role: '경찰', names: ['강승현', '이서빈', '권민재', '오지민'], color: '#3f4a5a', accent: '#6f9fbf',
      perk: '질서 — 전투·방어 +15%, 갈등 중재(긴장 −25%)', highSkill: { name: '질서 회복', desc: '긴장 상승 −25% 추가, 해명 시 의심도 완화' },
      bg: '무기고 열쇠를 들고 사라진 후배가 마지막으로 남긴 말은 \"형, 나 먼저 갑니다\"였다. 그 열쇠는 아직 어딘가에 묻혀 있다.',
      epi: '무기고 열쇠를 믿을 수 있는 사람에게 맡겼다. \"이제는 서로 이름을 부르자\"고 말하며.', },
    counselor: { id: 'counselor', role: '심리상담가', names: ['류하연', '소은결', '명지후', '하유담'], color: '#6a5a7a', accent: '#b39ddb',
      perk: '상담 — 시작 신뢰도↑·갈등↓, 매일 아침 갈등 완화', highSkill: { name: '귀 기울이기', desc: '매일 아침 긴장 −5, 사기 +2' },
      bg: '\"사람은 서로를 이해하면 된다\"고 말하던 사람. 하지만 그의 수첩에는 섬세한 심리 표와 이름들이 빼곡했다.',
      epi: '그의 말은 정확했다. 모든 감정을 계산하고 있었을 뿐이었다.' },
    locksmith: { id: 'locksmith', role: '열쇠공', names: ['정열쇠', '김자물', '문고리', '쇠도현'], color: '#4a4a3a', accent: '#c9a24a',
      perk: '잠금 해제 — 잠긴 문·금고 무소음 해제, 시작 신뢰도 낮음', highSkill: { name: '만능 열쇠', desc: '잠긴 문 해제 시간 −50%' },
      bg: '남의 집 자물쇠를 따다 목숨을 이어온 전과자. 사람들은 여전히 그를 믿지 않는다. 그도 그래서 이름을 열쇠형으로 바꾼 뒤다.',
      epi: '마지막 자물쇠를 따고 열쇠를 제자리에 걸어 두었다. 이번에는 도망치지 않았다.' },
    patient: { id: 'patient', role: '회복한 환자', names: ['임도윤'], color: '#c9c2aa', accent: '#b7cf74',
      perk: '지원 — 거점 근처에 있으면 체력이 서서히 회복된다', highSkill: { name: '성원', desc: '거점 체력 회복 효과 2배' },
      bg: '초기 감염 환자로 버려질 뻔했다가 의사의 긴급 투여로 살아났다. 팔목에 주사 자국이 남아 있다.',
      epi: '주사 자국을 주시하며 웃었다. \"또 살릴 수 있는 사람이 있으면 말해 주세요.\"' }
    ,
    generic: { id: 'generic', role: '일반 생존자', names: [], color: '#6b6a5a', accent: '#a9b0a2',
      perk: '특기 없음 — 거점을 함께 지키는 평범한 생존자', highSkill: null,
      bg: '이름도 특별한 기술도 없다. 살아남기 위해 매일 무전 신호를 따라 거점으로 돌아온 평범한 사람이다.',
      epi: '특별한 서사는 없지만, 끝까지 거점 곁을 지켰다.' }
  };
  const SURV_IDS = ['doctor', 'pharmacist', 'mechanic', 'cook', 'guard', 'scavenger', 'herbalist', 'toolmaker', 'scout', 'youtuber', 'driver', 'police', 'counselor', 'locksmith'];

  /* --------------------------------------------------- starting classes */
  const CLASSES = {
    survivor: { id: 'survivor', name: '생존자', persona: '', role: '기본 · 일반인', unlock: null, tag: '시작 직업',
      perk: '균형 — 체력 110 · 제작 5% 절약 · 기본 보급품', hpMax: 110, meleeMul: 1, healMul: 1, infectRes: 0, craftSave: 0.05, barricadeMul: 1, moveMul: 1,
      startMelee: 'bat', startInv: { bandage: 1, food: 2, water: 2, wood: 3, scrap: 3 } },
    doctor: { id: 'doctor', name: '의사', persona: '서강윤', role: '해금 직업', unlock: 'doctor', tag: '치료 · 감염',
      perk: '치료 +50% · 감염 저항 +40% · 구급약 2·항생제 1 · [의사 전용] 분기', hpMax: 100, meleeMul: 1, healMul: 1.5, infectRes: 0.4, craftSave: 0, barricadeMul: 1, moveMul: 1,
      startMelee: 'pipe', startInv: { bandage: 2, med: 2, antibiot: 1, food: 1, water: 1 } },
    pharmacist: { id: 'pharmacist', name: '약사', persona: '백서영', role: '해금 직업', unlock: 'pharmacist', tag: '조제 · 해독',
      perk: '제작 35% 절약 · 치료 +25% · 약초 2·화학약품 2 · [약사 전용] 분기', hpMax: 100, meleeMul: 1, healMul: 1.25, infectRes: 0.2, craftSave: 0.35, barricadeMul: 1, moveMul: 1,
      startMelee: 'pipe', startInv: { herb: 2, chem: 2, bandage: 2, med: 1, food: 1, water: 1 } },
    herbalist: { id: 'herbalist', name: '제초전문가', persona: '채송화', role: '해금 직업', unlock: 'herbalist', tag: '채집 · 함정',
      perk: '허기 소모 −15% · 약초 추가 채집 · 함정 피해 +60% · [제초전문가 전용] 분기', hpMax: 105, meleeMul: 1, healMul: 1, infectRes: 0.1, craftSave: 0.1, barricadeMul: 1, moveMul: 1.05, hungerMul: 0.85,
      startMelee: 'bat', startInv: { herb: 3, food: 2, water: 1, bandage: 1 } },
    toolmaker: { id: 'toolmaker', name: '공구전문가', persona: '오선재', role: '해금 직업', unlock: 'toolmaker', tag: '제작 · 해체',
      perk: '제작 30% 절약 · 수리 부품 절감 · 시작 부품 4·수리 키트 1 · [공구전문가 전용] 분기', hpMax: 105, meleeMul: 1, healMul: 1, infectRes: 0, craftSave: 0.3, barricadeMul: 1.1, moveMul: 1,
      startMelee: 'pipe', startInv: { scrap: 6, parts: 4, wood: 2, repairkit: 1, food: 1, water: 1 } },
    mechanic: { id: 'mechanic', name: '정비공', persona: '유태성', role: '해금 직업', unlock: 'mechanic', tag: '차량 · 연료',
      perk: '차량 연료 −35% · 차체 수리 +50% · 시작 연료통 1', hpMax: 105, meleeMul: 1, healMul: 1, infectRes: 0, craftSave: 0.1, barricadeMul: 1, moveMul: 1, fuelMul: 0.65,
      startMelee: 'pipe', startInv: { fuel: 1, battery: 1, repairkit: 1, parts: 2, food: 1, water: 1 } },
    cook: { id: 'cook', name: '요리사', persona: '하은솔', role: '해금 직업', unlock: 'cook', tag: '요리 · 체온',
      perk: '조리 음식 +25% · 불 소모 −30% · 시작 식량 2', hpMax: 100, meleeMul: 1, healMul: 1, infectRes: 0, craftSave: 0.1, barricadeMul: 1, moveMul: 1, eatBonus: 1.25, fireSave: 0.3,
      startMelee: 'bat', startInv: { food: 2, water: 2, cupramen: 1, herb: 1 } },
    scout: { id: 'scout', name: '정찰병', persona: '한별', role: '해금 직업', unlock: 'scout', tag: '이동 · 은신',
      perk: '이동 +12% · 회피 기력 −25% · 이동 소음 −30% · 시작 배터리 1', hpMax: 95, meleeMul: 1, healMul: 1, infectRes: 0, craftSave: 0, barricadeMul: 1, moveMul: 1.12, dashCost: 0.75, noiseMul: 0.7,
      startMelee: 'machete', startInv: { energy: 1, battery: 1, bandage: 1, food: 1, water: 1 } },
    guard: { id: 'guard', name: '군인', persona: '강무열', role: '해금 직업', unlock: 'guard', tag: '전투 · 방어',
      perk: '근접 +20% · 체력 +20 · 총기 +10% · 시작 탄약 10 · [군인 전용] 분기', hpMax: 120, meleeMul: 1.2, healMul: 1, infectRes: 0, craftSave: 0, barricadeMul: 1.2, moveMul: 1, gunMul: 1.1,
      startMelee: 'axe', startInv: { ammo: 10, food: 2, water: 1, bandage: 1, scrap: 2 } },
    youtuber: { id: 'youtuber', name: '유튜버', persona: '윤지우', role: '해금 직업', unlock: 'youtuber', tag: '무전 · 방송',
      perk: '무전·라디오 미션 보상 2배 · 제한시간 +25% · 시작 배터리 2 · [유튜버 전용] 분기', hpMax: 100, meleeMul: 1, healMul: 1, infectRes: 0, craftSave: 0.05, barricadeMul: 1, moveMul: 1, radioBonus: true,
      startMelee: 'bat', startInv: { battery: 2, energy: 1, coffee: 1, food: 1, water: 1, cloth: 1 } },
    driver: { id: 'driver', name: '차량기사', persona: '정대로', role: '해금 직업', unlock: 'driver', tag: '운전 · 돌파',
      perk: '차량 연료 −20% · 조향·가속 +25% · 시작 연료통 1 · [차량기사 전용] 분기', hpMax: 105, meleeMul: 1, healMul: 1, infectRes: 0, craftSave: 0.05, barricadeMul: 1, moveMul: 1, fuelMul: 0.8, vehHandling: 1.25,
      startMelee: 'pipe', startInv: { fuel: 1, parts: 2, energy: 1, food: 1, water: 1 } },
    police: { id: 'police', name: '경찰', persona: '이채원', role: '해금 직업', unlock: 'police', tag: '제압 · 중재',
      perk: '전투·방어 +15% · 갈등 중재(긴장 −25%) · 시작 탄약 8 · [경찰 전용] 분기', hpMax: 115, meleeMul: 1.1, healMul: 1, infectRes: 0, craftSave: 0, barricadeMul: 1.1, moveMul: 1, gunMul: 1.15, hurtMul: 0.85, tensionMul: 0.75,
      startMelee: 'bat', startInv: { ammo: 8, bandage: 2, food: 1, water: 1 } },
    counselor: { id: 'counselor', name: '심리상담가', persona: '서다혜', role: '해금 직업', unlock: 'counselor', tag: '상담 · ???',
      perk: '시작 신뢰도↑·갈등↓ · 갈등 완화 · [심리상담가 전용] 숨겨진 분기', hpMax: 100, meleeMul: 1, healMul: 1, infectRes: 0, craftSave: 0, barricadeMul: 1, moveMul: 1, tensionMul: 0.7, startMorale: 74, startTension: 10,
      startMelee: 'pipe', startInv: { food: 2, water: 2, coffee: 1, bandage: 1 } },
    locksmith: { id: 'locksmith', name: '열쇠공', persona: '정한열', role: '해금 직업', unlock: 'locksmith', tag: '잠금 · 은신',
      perk: '잠긴 문·금고 무소음 해제 · 제작 15% 절약 · 시작 신뢰도 낮음 · [열쇠공 전용] 분기', hpMax: 95, meleeMul: 1, healMul: 1, infectRes: 0, craftSave: 0.15, barricadeMul: 1, moveMul: 1.03, lockMaster: true,
      startMelee: 'pipe', startInv: { scrap: 4, parts: 2, cloth: 1, food: 1, water: 1 } }
  };
  const CLASS_IDS = Object.keys(CLASSES);
  /* v3.2 — 직업군별 초상화 (portraits/ 폴더) · 생존자(기본)는 주인공 그림을 쓴다 */
  const JOB_PORTRAITS = {
    doctor: 'portraits/doctor.jpg', pharmacist: 'portraits/pharmacist.jpg', herbalist: 'portraits/herbalist.jpg',
    toolmaker: 'portraits/toolmaker.jpg', mechanic: 'portraits/mechanic.jpg', cook: 'portraits/cook.jpg',
    scout: 'portraits/scout.jpg', guard: 'portraits/guard.jpg', youtuber: 'portraits/youtuber.jpg',
    driver: 'portraits/driver.jpg', police: 'portraits/police.jpg', counselor: 'portraits/counselor.jpg',
    locksmith: 'portraits/locksmith.jpg', scavenger: 'portraits/scavenger.jpg', patient: 'portraits/patient.jpg'
  };
  function jobPortrait(id) {
    if (!id || id === 'survivor') return (CHARS[G.charId] || CHARS.m).img;
    return JOB_PORTRAITS[id] || null;
  }
  function classPersonaOf(id) {
    const cl = CLASSES[id] || CLASSES.survivor;
    const nm = cl.persona || (CHARS[G.charId] || CHARS.m).name;
    return { portrait: jobPortrait(cl.id), who: nm + ' · ' + cl.name };
  }
  function matePersonaOf(m) {
    if (!m) return null;
    const sv = SURVIVORS[m.t] || SURVIVORS.guard;
    return { portrait: jobPortrait(m.t), who: m.name + ' · ' + sv.role };
  }
  function mph(id) {
    const p = jobPortrait(id);
    return p ? '<span class="mph"><img src="' + p + '" alt="" loading="lazy"></span>' : '';
  }

  /* ---------------------------------------------------------- endings */
  const ENDINGS = [
    { id: 'sea', slot: '탈출', title: '새벽의 뱃고동', kind: '해상 탈출', main: true,
      hint: '부두 선착장 — 연료통 2 · 부품 6 · 신호탄 1',
      story: '신호탄이 항구의 안개를 붉게 가른다. 손때 묻은 보트의 엔진이 두 번, 세 번 헛돌다 굉음을 토한다. 배는 검은 물결을 밀고 나가고, 뒤편의 봉쇄구역 404는 점점 작아지는 불빛 한 점으로 남는다. 새벽 두 시, 수평선 너머 안전지대의 등대가 깜빡인다. 등에 메고 있던 짐을 내려놓는 순간, 누군가 처음으로 웃음소리를 냈다.' },
    { id: 'heli', slot: '탈출', title: '하늘에서 온 답신', kind: '구조 헬기', main: true,
      hint: '산악 방송국 — 고전압 전지 1 · 무전기 부품 1 → 대기 시간 버티기',
      story: '고전압 전지가 물린 무전기에 불이 들어오고, 잡음 사이로 구조대의 목소리가 섞여 들린다. "옥상 신호 확인. 좌표 고정. 곧 접근한다." 하늘에서 로터 소리가 깎아지듯 내려온다. 밧줄이 내려오고, 발이 땅을 떠나는 순간 뒤돌아본 봉쇄구역은 기도처럼 잠들어 있었다. 머리 위에서 누군가 외친다. "생존자 확인. 전원 탑승 완료."' },
    { id: 'convoy', slot: '탈출', title: '봉쇄선 돌파', kind: '장갑차 돌파', main: true,
      hint: '북쪽 봉쇄선 터널 — 장갑 개조 차량 탑승 · 연료 85 이상 · 동료 전원 동행',
      story: '"북쪽 봉쇄선은 뚫려 있다." 장갑을 두른 차량의 엔진이 포효한다. 검문소의 바리케이드를 들이받는 순간 차체가 비명을 질렀지만, 운전대를 쥔 손은 흔들리지 않았다. 터널을 빠져나오자 도시의 불빛이 사라지고 차가운 바람이 창문 틈으로 들어온다. 차 안의 라디오가 지지직거리며 아주 오래된 노래를 흘렸다. 아무도 채널을 돌리지 않았다.' },
    { id: 'cure', slot: '탈출', title: '백신의 이름', kind: '연구 기록', main: true, hidden: true,
      hint: '안전 거점 — 환자 기록 1 · 백신 샘플 1 · 신뢰도 60 이상 · 동료 2명',
      story: '해안 연구소의 백신 샘플과 병원에서 챙긴 환자 기록이 안전기지의 손에 들어간다. "이거면 항체를 다시 만들 수 있어. 당신들이 끝까지 챙겨 왔구나." 안전기지의 의료진이 기록을 넘기는 동안 동료들이 서로의 어깨를 두드린다. 백신에는 아직 이름이 없었다. 누군가 말했다. "우리 이름으로 하죠."' },
    { id: 'survivor', slot: '히든', title: '유일한 생존자', kind: '설계자의 탈출', main: true, hidden: true, dark: true,
      hint: '심리상담가로 시작해 흑막 루트를 탄 뒤, 최종 구역에서 나 혼자 탈출한다',
      story: '마지막 배가 떠나는 순간을 뒤돌아보지 않았다. 거점의 불빛은 하나둘 꺼져 갔고, 무전기에서 동료들의 목소리가 잡음으로 묻혔다. 그는 그 목소리들을 한 명씩 떠올리며 이름을 적었다. 전부 계획대로였다. "사람은 서로를 이해하면 된다"고 그가 말했을 때, 그 말은 자기 자신을 제외한 모두를 뜻한 것이었다. 새벽 바다 위, 그는 처음으로 혼자 숨을 쉬었다.' },
    { id: 'collapse', slot: '배드', title: '신호가 끊긴 밤', kind: '내분 붕괴', bad: true,
      hint: '동료 갈등(긴장도)이 100에 도달하면',
      story: '갈등은 마지막 통조림처럼 바닥을 드러냈다. 같은 편을 향하던 총구가 서로를 향했고, 거점의 문이 안에서 열렸다. 신호는 끊겼다. 봉쇄구역 404의 기록은 그날 밤 멈춘다.' },
    { id: 'alone', slot: '배드', title: '혼자의 새벽', kind: '동료 전원 이탈', bad: true,
      hint: '신뢰도가 바닥나 동료가 모두 떠나면',
      story: '마지막까지 남은 동료가 배낭을 챙겨 떠났다. 문이 닫히는 소리만 남았다. 혼자 남은 거점의 불은 새벽이 오기 전에 꺼졌다.' },
    { id: 'exile', slot: '배드', title: '낙인의 문', kind: '추방', bad: true,
      hint: '의심도가 임계치에 달해 동료 투표에서 추방되면',
      story: '투표는 만장일치였다. "이 거점에는 배신자와 함께 있을 수 없다." 문 밖으로 나서자 찬 바람이 얼굴을 때렸다. 봉쇄선 너머로 발걸음을 옮긴다. 살아남을 수 있을지, 돌아올 수 있을지는 아무도 모른다.' }
  ];
  const ENDING_BY_ID = {};
  for (let i = 0; i < ENDINGS.length; i++) ENDING_BY_ID[ENDINGS[i].id] = ENDINGS[i];
  const MAIN_ENDINGS = ENDINGS.filter((e) => e.main);

  /* ------------------------------------------------------ escape routes */
  function convoyNeeds() {
    const f = G.flags || {};
    if (f.driverPass) return { armor: false, fuel: 65, note: '차량기사 · 무사고 돌파' };
    if (f.guardCode) return { armor: false, fuel: 75, note: '군인 · 보안 코드' };
    return { armor: true, fuel: 85, note: '장갑 개조 차량 필요' };
  }
  const ESCAPE_DEFS = {
    sea: { id: 'sea', name: '해상 탈출', zone: 'dock', node: '부두 선착장', short: '출항',
      reqs: function () { return [
        { label: '연료통 2 (' + (G.inv.fuel || 0) + '/' + 2 + ')', ok: (G.inv.fuel || 0) >= 2 },
        { label: '부품 6 (' + (G.inv.parts || 0) + '/' + 6 + ')', ok: (G.inv.parts || 0) >= 6 },
        { label: '신호탄 1 (' + (G.inv.flare || 0) + '/' + 1 + ')', ok: (G.inv.flare || 0) >= 1 } ] },
      consume: function () { G.inv.fuel -= 2; G.inv.parts -= 6; G.inv.flare -= 1; },
      lines: ['부두 선착장. 낡은 보트의 연료 탱크를 채우고, 선체의 상처를 부품으로 메운다.', '신호탄을 하늘로 쏘아 올리자 붉은 연기가 항구를 가른다.', '"타라! 전원 탑승 확인!"'],
      ending: 'sea' },
    heli: { id: 'heli', name: '구조 헬기', zone: 'station', node: '산악 방송국', short: '무전',
      reqs: function () { return [
        { label: '고전압 전지 1 (' + (G.inv.powercell || 0) + '/1)', ok: (G.inv.powercell || 0) >= 1 },
        { label: '무전기 부품 1 (' + (G.inv.radiopart || 0) + '/1)', ok: (G.inv.radiopart || 0) >= 1 } ] },
      consume: function () { G.inv.powercell -= 1; G.inv.radiopart -= 1; },
      lines: ['옥상의 송신기에 고전압 전지와 무전기 부품을 물린다.', '잡음 사이로 구조대의 목소리가 섞여 들린다. "신호 확인. 좌표 고정. 곧 접근한다."', '하늘을 향해 신호를 계속 보내라. 놈들이 몰려오기 전까지 버텨야 한다.'],
      ending: 'heli', holdout: 45 },
    convoy: { id: 'convoy', name: '장갑차 돌파', zone: 'tunnel', node: '북쪽 봉쇄선 터널', short: '돌파',
      reqs: function () {
        const need = convoyNeeds();
        const v = G.p.veh;
        return [
          { label: need.armor ? '장갑 개조 차량 탑승' : '차량 탑승 (' + need.note + ')', ok: !!(v && (!need.armor || v.armor)) },
          { label: '차량 연료 ' + need.fuel + ' 이상', ok: !!(v && v.fuel >= need.fuel) },
          { label: '동료 전원 동행 모드', ok: G.mates.every(function (m) { return m.mode === 'follow'; }) } ];
      },
      lines: ['터널 입구의 검문소. 장갑 차량의 엔진이 포효한다.', '바리케이드를 들이받는 순간 차체가 비명을 질렀지만, 운전대를 쥔 손은 흔들리지 않았다.', '터널 너머로 도시의 불빛이 사라진다. 국경선 밖이다.'],
      ending: 'convoy' },
    cure: { id: 'cure', name: '백신 데이터 전달', zone: 'safe', node: '안전 거점', short: '전달',
      reqs: function () { return [
        { label: '환자 기록 1 (' + (G.inv.clue || 0) + '/1)', ok: (G.inv.clue || 0) >= 1 },
        { label: '백신 샘플 1 (' + (G.inv.vaccine || 0) + '/1)', ok: (G.inv.vaccine || 0) >= 1 },
        { label: '동료 신뢰도 60 이상 (' + Math.round(G.group.morale) + ')', ok: G.group.morale >= 60 },
        { label: '동료 2명 이상 (' + G.mates.length + '/2)', ok: G.mates.length >= 2 } ] },
      consume: function () { G.inv.clue -= 1; G.inv.vaccine -= 1; },
      lines: ['거점의 무전탑으로 환자 기록과 백신 샘플 데이터를 전송한다.', '안전기지에서 답이 왔다. "이거면 항체를 다시 만들 수 있어."', '동료들이 서로의 어깨를 두드린다.'],
      ending: 'cure' },
    solo: { id: 'solo', name: '나만 떠난다 — 설계자의 탈출', zone: null, node: '아무 탈출 지점', short: '혼자',
      reqs: function () { return [ { label: '심리상담가 흑막 루트 진행', ok: !!G.flags.counselMaster } ]; },
      consume: function () { },
      lines: ['모두가 잠든 사이, 마지막 보트와 지도를 챙긴다.', '거점의 불빛이 하나둘 꺼진다. 무전기에서 동료들의 목소리가 잡음으로 묻힌다.', '뒤돌아보지 않았다.'],
      ending: 'survivor' }
  };
  const ESCAPE_ORDER = ['sea', 'heli', 'convoy', 'cure'];

  /* -------------------------------------------- achievements / shop */
  const ACHIEVEMENTS = [
    { id: 'first_rescue', name: '첫 구조', desc: '생존자 1명을 구조했다' },
    { id: 'all_maps', name: '최종 구역 도달', desc: '외곽 항구·산악 방송국에 도달했다' },
    { id: 'ending_first', name: '첫 탈출', desc: '탈출 엔딩을 1개 이상 해금했다' },
    { id: 'ending_all', name: '모든 탈출 루트', desc: '탈출 엔딩 5종을 모두 해금했다' },
    { id: 'slayer_50', name: '학살자', desc: '좀비 50마리 처치' },
    { id: 'slayer_200', name: '도시의 청소부', desc: '좀비 200마리 처치' },
    { id: 'chef', name: '야전 주방장', desc: '조리 음식 5회 제작' },
    { id: 'builder', name: '대장장이', desc: '거점 시설 5개 설치' },
    { id: 'night_wave', name: '밤을 버틴 자', desc: '야간 웨이브 방어를 성공했다' },
    { id: 'radio_hero', name: '라디오의 목소리', desc: '긴급 미션을 완료했다' },
    { id: 'trust80', name: '믿음', desc: '생존자 신뢰도 80 달성' },
    { id: 'arc_done', name: '각자의 사연', desc: '개인 서사를 끝까지 함께했다' },
    { id: 'locksmith', name: '잠금 해제', desc: '잠긴 건물을 열었다' },
    { id: 'trader', name: '거래의 달인', desc: '방랑 거래상과 3회 거래했다' },
    { id: 'mastermind', name: '설계자', desc: '심리상담가의 진실에 닿았다' }
  ];
  const SHOP_ITEMS = [
    { id: 'bandage2', name: '붕대 2개', cost: 10, give: { bandage: 2 } },
    { id: 'food2', name: '통조림 2개', cost: 10, give: { food: 2 } },
    { id: 'water2', name: '물병 2개', cost: 10, give: { water: 2 } },
    { id: 'med1', name: '구급약 1개', cost: 20, give: { med: 1 } },
    { id: 'ammo12', name: '탄약 12발', cost: 20, give: { ammo: 12 } },
    { id: 'parts4', name: '부품 4개', cost: 25, give: { parts: 4 } },
    { id: 'antibiot1', name: '항생제 1개', cost: 25, give: { antibiot: 1 } },
    { id: 'fuel1', name: '연료통 1개', cost: 30, give: { fuel: 1 } },
    { id: 'repair1', name: '수리 키트 1개', cost: 30, give: { repairkit: 1 } },
    { id: 'kit', name: '야전 보급 키트', cost: 45, give: { food: 2, water: 2, bandage: 2, parts: 2, battery: 1 } }
  ];
  const ZOMBIE_CODEX = [
    { id: 'walker', name: '감염자', desc: '가장 흔한 좀비. 느리지만 무리로 몰려온다.' },
    { id: 'runner', name: '돌격형', desc: '빠르지만 약하다. 대시와 근접으로 처리하자.' },
    { id: 'brute', name: '거구형', desc: '체력과 피해가 높다. 기절·관통 무기가 효과적이다.' },
    { id: 'charger', name: '돌진형', desc: '자세를 낮추고 한 번에 들이받는다. 옆으로 피하자.' },
    { id: 'screamer', name: '비명형', desc: '비명으로 주변 좀비를 몰고 온다. 먼저 처리하자.' },
    { id: 'armored', name: '장갑형', desc: '총탄을 반으로 막아낸다. 근접 공격이 더 잘 듣는다.' }
  ];
  const DISH_ITEMS = ['cupramen', 'stew', 'porridge', 'grilled', 'jerky', 'herbtea', 'fieldration', 'stew2'];

  /* ------------------------------------------------------------ weather */
  const WEATHER = {
    clear: { name: '맑음', warm: 0, zspd: 1 },
    rain: { name: '비', warm: 0.16, zspd: 1 },
    fog: { name: '안개', warm: 0.05, zspd: 0.94 },
    cold: { name: '한파', warm: 0.34, zspd: 0.88 }
  };

  /* -------------------------------------------------- consumable info */
  const CONSUMABLES = [
    { k: 'food', name: '통조림', desc: '허기 +38, 수분 +4' },
    { k: 'water', name: '물병', desc: '' },
    { k: 'ramen', name: '봉지라면', desc: '허기 +20, 수분 -6, 기력 +10' },
    { k: 'cupramen', name: '컵라면', desc: '허기 +50, 수분 +6, 체온 +20 (조리)' },
    { k: 'energybar', name: '에너지바', desc: '허기 +16, 기력 +30' },
    { k: 'choco', name: '초콜릿', desc: '허기 +12, 기력 +12, 체온 +10, 체력 +4' },
    { k: 'jerky', name: '육포', desc: '허기 +26, 수분 -4, 공격력 +12% (45초)' },
    { k: 'energy', name: '에너지드링크', desc: '수분 +20, 기력 +55, 기력 회복 +60% (30초)' },
    { k: 'coffee', name: '커피', desc: '수분 +18, 기력 +20, 체온 +14' },
    { k: 'fruitcan', name: '과일 통조림', desc: '허기 +18, 수분 +20, 체력 +8' },
    { k: 'stew', name: '스튜', desc: '허기 +60, 수분 +10, 체온 +25, 체력 +15, 재생 (30초)' },
    { k: 'porridge', name: '영양죽', desc: '허기 +40, 체력 +25, 감염 -8, 체온 +18' },
    { k: 'grilled', name: '구운 고기', desc: '허기 +46, 체온 +16, 공격력 +15% (60초)' },
    { k: 'meat', name: '생고기', desc: '생식: 허기 +12, 40% 확률로 감염 +6 (구으면 안전)' },
    { k: 'herbtea', name: '허브차', desc: '허기 +10, 체온 +22, 감염 -6 (조리)' },
    { k: 'fieldration', name: '야전식량', desc: '허기 +70, 기력 +25, 체온 +10' },
    { k: 'stew2', name: '영양 스튜', desc: '허기 +80, 수분 +15, 체온 +35, 체력 +25, 재생 (40초)' },
    { k: 'bandage', name: '붕대', desc: '' },
    { k: 'med', name: '구급약', desc: '' },
    { k: 'antibiot', name: '항생제', desc: '감염 -35' },
    { k: 'blanket', name: '담요', desc: '체온 +55' },
    { k: 'molotov', name: '화염병', desc: '투척 후 불길 생성' },
    { k: 'bolt', name: '석궁 화살', desc: '석궁 탄약 6발', noUse: true },
    { k: 'repairkit', name: '수리 키트', desc: '차량 패널에서 차체 수리', noUse: true },
    { k: 'fuel', name: '연료통', desc: '차량 패널에서 주유', noUse: true }
  ];

  /* ---------------------------------------------------------------- audio */
  const Sfx = {
    ctx: null, master: null, muted: false, lastHit: 0,
    init() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.5;
        this.master.connect(this.ctx.destination);
      } catch (e) { this.ctx = null; }
    },
    ok() { return this.ctx && !this.muted && this.ctx.state === 'running'; },
    noise(dur, freq, q, gain, type) {
      if (!this.ok()) return;
      const c = this.ctx, t0 = c.currentTime;
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource(); src.buffer = buf;
      const f = c.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
      const g = c.createGain(); g.gain.value = gain; g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(this.master); src.start(t0);
    },
    tone(freq, dur, type, gain, to) {
      if (!this.ok()) return;
      const c = this.ctx, t0 = c.currentTime;
      const o = c.createOscillator(); o.type = type || 'sine'; o.frequency.value = freq;
      if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
      const g = c.createGain(); g.gain.value = gain; g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(this.master); o.start(t0); o.stop(t0 + dur + 0.02);
    },
    swing() { this.noise(0.13, 900, 1.2, 0.11); },
    hit() { this.tone(120, 0.12, 'square', 0.13, 60); this.noise(0.1, 420, 1, 0.16, 'lowpass'); },
    crunch() { this.noise(0.16, 220, 0.8, 0.2, 'lowpass'); this.tone(70, 0.18, 'sine', 0.12, 40); },
    shot() { this.noise(0.09, 1400, 0.7, 0.3, 'highpass'); this.tone(160, 0.16, 'sawtooth', 0.16, 50); },
    shotgun() { this.noise(0.22, 900, 0.5, 0.34, 'lowpass'); this.tone(100, 0.26, 'sawtooth', 0.18, 35); },
    reload() { this.noise(0.05, 2200, 2, 0.08); },
    loot() { this.noise(0.06, 1800, 3, 0.09); setTimeout(() => this.noise(0.06, 2400, 3, 0.07), 70); },
    craft() { this.tone(520, 0.08, 'square', 0.07); setTimeout(() => this.tone(760, 0.12, 'square', 0.07), 80); },
    build() { this.noise(0.1, 300, 1.4, 0.18, 'lowpass'); setTimeout(() => this.noise(0.1, 260, 1.4, 0.14, 'lowpass'), 130); },
    eat() { this.noise(0.18, 500, 0.9, 0.13, 'lowpass'); },
    drink() { this.tone(340, 0.1, 'sine', 0.07, 220); setTimeout(() => this.tone(300, 0.1, 'sine', 0.06, 200), 110); },
    hurt() { this.tone(200, 0.2, 'sawtooth', 0.14, 70); this.noise(0.12, 300, 0.8, 0.12, 'lowpass'); },
    groan() { this.tone(88, 0.7, 'sawtooth', 0.05, 62); },
    die() { this.tone(160, 0.6, 'sawtooth', 0.14, 40); this.noise(0.5, 200, 0.6, 0.16, 'lowpass'); },
    wave() { this.tone(70, 1.2, 'sawtooth', 0.1, 46); this.tone(104, 1.4, 'triangle', 0.05, 70); },
    rescue() { this.tone(520, 0.1, 'triangle', 0.1); setTimeout(() => this.tone(700, 0.16, 'triangle', 0.1), 110); },
    zap() { this.tone(1300, 0.09, 'square', 0.08, 380); this.noise(0.07, 3200, 2, 0.09); },
    boom() { this.noise(0.32, 600, 0.6, 0.4, 'lowpass'); this.tone(92, 0.32, 'sawtooth', 0.2, 34); },
    engine() { this.tone(64, 0.5, 'sawtooth', 0.14, 112); this.noise(0.42, 230, 0.8, 0.1, 'lowpass'); },
    click() { this.tone(660, 0.03, 'square', 0.05); }
  };

  /* ---------------------------------------------------------------- saves */
  const K = { run: 'ds404:run:v1', best: 'ds404:best:v1', settings: 'ds404:settings:v1', endings: 'ds404:endings:v1', meta: 'ds404:meta:v1', achv: 'ds404:ach:v1', codex: 'ds404:codex:v1' };
  const store = {
    get(k, d) {
      try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; }
    },
    set(k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
    },
    del(k) { try { localStorage.removeItem(k); } catch (e) { } }
  };
  function loadMeta() {
    const m = store.get(K.meta, null);
    if (!m || typeof m !== 'object') return { points: 0, unlocks: [], prep: [] };
    return { points: Math.max(0, m.points | 0), unlocks: Array.isArray(m.unlocks) ? m.unlocks : [], prep: Array.isArray(m.prep) ? m.prep : [] };
  }
  function saveMeta(m) { store.set(K.meta, m); }
  function loadEndingsUnlocked() { const a = store.get(K.endings, null); return Array.isArray(a) ? a : []; }
  function unlockEndingGlobal(id) {
    const a = loadEndingsUnlocked();
    if (a.indexOf(id) < 0) { a.push(id); store.set(K.endings, a); }
    return a;
  }
  function loadAchv() { const a = store.get(K.achv, null); return Array.isArray(a) ? a : []; }
  function unlockAch(id) {
    if (!G.stats && !G.screen) return;
    const a = loadAchv();
    if (a.indexOf(id) >= 0) return;
    a.push(id); store.set(K.achv, a);
    const def = ACHIEVEMENTS.filter(function (x) { return x.id === id; })[0];
    if (def) { toast('업적 달성 — ' + def.name, 'good'); addJournal('업적 달성: ' + def.name, 'good'); }
  }
  function loadCodex() {
    const c = store.get(K.codex, null);
    if (!c || typeof c !== 'object') return { items: {}, dishes: {}, zombies: {} };
    return { items: c.items || {}, dishes: c.dishes || {}, zombies: c.zombies || {} };
  }
  function saveCodex(c) { store.set(K.codex, c); }
  function codexMark(kind, id) {
    const c = loadCodex();
    if (c[kind] && c[kind][id]) return;
    if (c[kind]) { c[kind][id] = 1; saveCodex(c); }
  }
  function isClassUnlocked(id) {
    const cl = CLASSES[id];
    if (!cl) return false;
    if (!cl.unlock) return true;
    return loadMeta().unlocks.indexOf(cl.unlock) >= 0;
  }
  function unlockClassFromRescue(type) {
    if (!CLASSES[type] || !CLASSES[type].unlock) return;
    const m = loadMeta();
    if (m.unlocks.indexOf(type) < 0) {
      m.unlocks.push(type); saveMeta(m);
      toast('직업 해금 — ' + CLASSES[type].name + '! 타이틀에서 선택할 수 있다', 'good');
      addJournal('새 직업 해금: ' + CLASSES[type].name, 'good');
    }
  }
  let settings = store.get(K.settings, { mute: false });
  Sfx.muted = !!settings.mute;

  /* ------------------------------------------------------------- DOM refs */
  const $ = (id) => document.getElementById(id);
  const dom = {};
  const cv = $('cv');
  const ctx = cv.getContext('2d');
  const mini = $('mini');
  const mctx = mini.getContext('2d');

  /* ------------------------------------------------------------- G state */
  const G = {
    screen: 'title',
    charId: 'm',
    classId: 'survivor',
    map: 0,
    seed: 1,
    rng: Math.random,
    world: null,
    t: 0,
    day: 1,
    clock: 0,
    phase: 'day',
    elapsed: 0,
    paused: false,
    panel: null,
    place: null,
    hitstop: 0,
    shake: 0,
    dmgFlash: 0,
    inv: {},
    w: { owned: { melee: ['fist'], gun: [] }, melee: 'fist', gun: null, cur: 'melee' },
    mods: { filter: false },
    p: null,
    zombies: [],
    bullets: [],
    parts: [],
    drops: [],
    decals: [],
    fires: [],
    structs: [],
    mates: [],
    base: { x: 0, y: 0, hp: 300, maxhp: 300, broken: false },
    beacon: null,
    stats: { kills: 0, crafted: 0, looted: 0, rescued: 0, shots: 0, melee: 0, cooked: 0, built: 0, locks: 0, waves: 0, missions: 0, trades: 0 },
    visited: [],
    group: { morale: 60, tension: 20 },
    flags: {},
    journal: [],
    arcs: {},
    fallen: [],
    suspicion: 0,
    modal: null,
    evT: 55,
    weT: 40,
    misT: 120,
    arcCd: 12,
    evUsed: {},
    evCd: 0,
    lastCombatAt: -999,
    evZoneId: null,
    evZoneAt: -999,
    pendingTrouble: false,
    pendingWorld: false,
    pendingMission: false,
    pendingRelocStory: false,
    holdout: null,
    defense: null,
    mission: null,
    relocPending: false,
    relocT: -1,
    genericSeq: 0,
    pendingEnding: null,
    pendingWarn: null,
    secretInf: null,
    invTab: 'all',
    craftTab: 'all',
    craftOnly: false,
    logTab: 'party',
    runPoints: 0,
    dogT: 0,
    toastLog: [],
    cam: { x: 0, y: 0 },
    spawnT: 0,
    eventT: 0,
    saveT: 0,
    loot: null,
    near: null,
    nightWave: 0,
    timeScale: 1,
    goalMarker: null,
    lastHordeDay: 0,
    deathCause: '',
    muted: false,
    seen: {},
    minimapT: 0,
    weather: { kind: 'clear', t: 110 },
    warmWarn: false,
    dura: {}
  };

  /* ================================================================ WORLD */
  const CAR_COLORS = ['#4d5a54', '#6b5a4a', '#3f4a52', '#7a4a3a', '#5a5f4a', '#333b36', '#8a7a5a'];
  function makeDrivable(car, r) {
    car.drv = true;
    car.cx = car.x + car.w / 2; car.cy = car.y + car.h / 2;
    car.L = Math.max(car.w, car.h); car.B = Math.min(car.w, car.h);
    car.ang = car.w >= car.h ? 0 : Math.PI / 2;
    car.fuel = Math.round(25 + r() * 55);
    car.batt = Math.round(30 + r() * 60);
    car.hullMax = 100;
    car.hull = Math.round(55 + r() * 45);
    car.cargo = r() < 0.8;
    car.broken = false; car.engine = false; car.spd = 0;
    syncCarAABB(car);
  }
  function syncCarAABB(c) {
    const cs = Math.abs(Math.cos(c.ang)), sn = Math.abs(Math.sin(c.ang));
    const hw = (c.L * cs + c.B * sn) / 2, hh = (c.L * sn + c.B * cs) / 2;
    c.x = c.cx - hw; c.y = c.cy - hh; c.w = hw * 2; c.h = hh * 2;
  }
  function distToCar(c, x, y) {
    const px0 = clamp(x, c.x, c.x + c.w), py0 = clamp(y, c.y, c.y + c.h);
    return Math.hypot(x - px0, y - py0);
  }
  function carCenter(c) { return c.drv ? { x: c.cx, y: c.cy } : { x: c.x + c.w / 2, y: c.y + c.h / 2 }; }

  function buildWorld(seed, mapId) {
    mapId = mapId | 0;
    const mdef = MAPS[mapId] || MAPS[0];
    const r = mulberry32(seed + mapId * 7919);
    const grid = new Uint8Array(MAPN * MAPN);
    for (let i = 0; i < grid.length; i++) grid[i] = T.ASPHALT;
    const getT = (x, y) => {
      if (x < 0 || y < 0 || x >= MAPN || y >= MAPN) return T.WALL;
      return grid[y * MAPN + x];
    };
    const setT = (x, y, t) => {
      if (x < 0 || y < 0 || x >= MAPN || y >= MAPN) return;
      grid[y * MAPN + x] = t;
    };
    const rectT = (x, y, w, h, t) => {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) setT(x + i, y + j, t);
    };

    /* grime and bare earth patches */
    for (let k = 0; k < 150; k++) {
      const cx = (r() * MAPN) | 0, cy = (r() * MAPN) | 0, rr = 1.1 + r() * 2.6;
      for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
        if (i * i + j * j <= rr * rr && r() < 0.72) setT(cx + i, cy + j, T.DIRT);
      }
    }

    const zones = [];
    const containers = [];
    const cars = [];
    const locks = [];
    const zdefs = mdef.zones;
    for (let zi = 0; zi < zdefs.length; zi++) {
      const z = Object.assign({}, zdefs[zi]);
      z.doorTiles = [];
      zones.push(z);
      rectT(z.x - 1, z.y - 1, z.w + 2, z.h + 2, T.SIDEWALK);
      if (z.open) {
        rectT(z.x, z.y, z.w, z.h, T.SIDEWALK);
        continue;
      }
      rectT(z.x, z.y, z.w, z.h, T.WALL);
      rectT(z.x + 1, z.y + 1, z.w - 2, z.h - 2, T.FLOOR);
      for (let di = 0; di < z.doors.length; di++) {
        const d = z.doors[di];
        for (let i = 0; i < d.l; i++) {
          let dx = 0, dy = 0;
          if (d.s === 'n') { dx = z.x + d.a + i; dy = z.y; }
          else if (d.s === 's') { dx = z.x + d.a + i; dy = z.y + z.h - 1; }
          else if (d.s === 'w') { dx = z.x; dy = z.y + d.a + i; }
          else { dx = z.x + z.w - 1; dy = z.y + d.a + i; }
          setT(dx, dy, T.FLOOR);
          z.doorTiles.push({ x: dx, y: dy });
          if (z.locked) locks.push({ tx: dx, ty: dy, zone: z.id, x: (dx + 0.5) * TILE, y: (dy + 0.5) * TILE, open: false });
        }
      }
      if (z.split) {
        const my = z.y + Math.floor(z.h / 2);
        for (let i = z.x + 1; i < z.x + z.w - 1; i++) {
          if (i < z.x + 3 || i > z.x + z.w - 4) setT(i, my, T.WALL);
        }
      }
    }

    /* interior loot furniture */
    for (let zi = 0; zi < zones.length; zi++) {
      const z = zones[zi];
      const firstIdx = containers.length;
      let placed = 0, tries = 0;
      if (z.open) {
        while (placed < (z.containers || 4) && tries < 140) {
          tries++;
          const tx = z.x + 1 + Math.floor(r() * (z.w - 2));
          const ty = z.y + 1 + Math.floor(r() * (z.h - 2));
          let dup = false;
          for (let i = firstIdx; i < containers.length; i++) if (containers[i].tx === tx && containers[i].ty === ty) dup = true;
          if (dup) continue;
          const kind = z.kinds[(r() * z.kinds.length) | 0];
          containers.push({ id: 'c' + containers.length, tx: tx, ty: ty, x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE, kind: kind, looted: false });
          placed++;
        }
      } else {
        const spots = [];
        while (placed < z.containers && tries < 260) {
          tries++;
          const tx = z.x + 1 + Math.floor(r() * (z.w - 2));
          const ty = z.y + 1 + Math.floor(r() * (z.h - 2));
          if (getT(tx, ty) !== T.FLOOR) continue;
          let bad = false;
          for (let i = 0; i < z.doorTiles.length; i++) {
            const d = z.doorTiles[i];
            if (Math.abs(d.x - tx) + Math.abs(d.y - ty) < 2) bad = true;
          }
          for (let i = 0; i < spots.length; i++) if (spots[i].x === tx && spots[i].y === ty) bad = true;
          if (bad) continue;
          spots.push({ x: tx, y: ty });
          const kind = z.kinds[(r() * z.kinds.length) | 0];
          containers.push({ id: 'c' + containers.length, tx: tx, ty: ty, x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE, kind: kind, looted: false });
          placed++;
        }
      }
      if (z.key && containers.length > firstIdx) containers[firstIdx].keyItem = z.key;
    }

    /* parking lot cars — some still have the keys in them */
    const park = zones.filter((z) => z.id === 'park')[0];
    if (park) {
      for (let i = 0; i < 6; i++) {
        const col = i % 3, row = (i / 3) | 0;
        const vertical = row === 1;
        const cw = vertical ? 30 : 52, ch = vertical ? 52 : 30;
        const cx = (park.x + 1.3 + col * 3.6) * TILE;
        const cy = (park.y + 1.6 + row * 4.6) * TILE;
        const car = { x: cx, y: cy, w: cw, h: ch, c: mdef.carColors[(r() * mdef.carColors.length) | 0] };
        const canDrive = i < 4 && r() < 0.82;
        if (canDrive) makeDrivable(car, r); else car.drv = false;
        cars.push(car);
        if (!canDrive) containers.push({ id: 'c' + containers.length, x: cx + cw / 2, y: cy + ch / 2, kind: 'trunk', looted: false, loot: 'park' });
      }
    }

    /* street wrecks */
    const zoneRects = zones.map((z) => ({ x: (z.x - 2) * TILE, y: (z.y - 2) * TILE, w: (z.w + 4) * TILE, h: (z.h + 4) * TILE }));
    const freeSpot = (x, y, w, h) => {
      if (x < 8 || y < 8 || x + w > WORLD - 8 || y + h > WORLD - 8) return false;
      for (let i = 0; i < zoneRects.length; i++) {
        const zr = zoneRects[i];
        if (x < zr.x + zr.w && x + w > zr.x && y < zr.y + zr.h && y + h > zr.y) return false;
      }
      return true;
    };
    let carTries = 0;
    let drvStreet = 0;
    while (cars.length < 18 && carTries < 500) {
      carTries++;
      const horiz = r() < 0.55;
      const w = horiz ? 50 : 30, h = horiz ? 30 : 50;
      const x = (4 + r() * (MAPN - 10)) * TILE;
      const y = (4 + r() * (MAPN - 10)) * TILE;
      if (!freeSpot(x - 8, y - 8, w + 16, h + 16)) continue;
      const car = { x: x, y: y, w: w, h: h, c: mdef.carColors[(r() * mdef.carColors.length) | 0] };
      const canDrive = drvStreet < 3 && r() < 0.34;
      if (canDrive) { makeDrivable(car, r); drvStreet++; } else car.drv = false;
      cars.push(car);
      if (!canDrive && r() < 0.4) containers.push({ id: 'c' + containers.length, x: x + w / 2, y: y + h / 2, kind: 'trunk', looted: false, loot: 'park' });
    }

    /* lamps by every door + road intersections */
    const lamps = [];
    for (let i = 0; i < zones.length; i++) {
      const z = zones[i];
      for (let j = 0; j < z.doorTiles.length; j++) {
        const d = z.doorTiles[j];
        lamps.push({ x: (d.x + 0.5) * TILE, y: (d.y + 0.6) * TILE, r: 96 });
      }
    }
    const rd = mdef.roads;
    for (let i = 0; i < rd.v.length; i++) {
      lamps.push({ x: rd.v[i] * TILE, y: rd.h[2] * TILE, r: 112 });
      lamps.push({ x: rd.v[i] * TILE, y: rd.h[0] * TILE, r: 104 });
    }

    const safe = zones.filter((z) => z.id === 'safe')[0];
    const base = { x: (safe.x + safe.w / 2) * TILE, y: (safe.y + safe.h / 2) * TILE };

    /* escape nodes (final map only) */
    const nodes = [];
    if (mapId === 2) {
      for (let i = 0; i < zones.length; i++) {
        const z = zones[i];
        if (z.escape && ESCAPE_DEFS[z.escape]) {
          nodes.push({ kind: z.escape, x: (z.x + z.w / 2) * TILE, y: (z.y + z.h / 2) * TILE, zone: z.id, name: ESCAPE_DEFS[z.escape].node });
        }
      }
      nodes.push({ kind: 'cure', x: base.x, y: base.y, zone: 'safe', name: '안전 거점' });
    }

    const spawns = [];
    let guard = 0;
    while (spawns.length < 96 && guard < 5000) {
      guard++;
      const x = r() * WORLD, y = r() * WORLD;
      const t = getT((x / TILE) | 0, (y / TILE) | 0);
      if (t !== T.ASPHALT && t !== T.DIRT) continue;
      if (dist(x, y, base.x, base.y) < 430) continue;
      spawns.push({ x: x, y: y });
    }

    return { grid: grid, zones: zones, containers: containers, cars: cars, lamps: lamps, spawns: spawns, base: base, seed: seed, mapId: mapId, locks: locks, nodes: nodes };
  }

  function tileAt(wx, wy) {
    const tx = (wx / TILE) | 0, ty = (wy / TILE) | 0;
    if (tx < 0 || ty < 0 || tx >= MAPN || ty >= MAPN) return T.WALL;
    return G.world.grid[ty * MAPN + tx];
  }
  function wallAt(x, y, r) {
    if (tileAt(x - r, y - r) === T.WALL) return true;
    if (tileAt(x + r, y - r) === T.WALL) return true;
    if (tileAt(x - r, y + r) === T.WALL) return true;
    if (tileAt(x + r, y + r) === T.WALL) return true;
    if (tileAt(x, y) === T.WALL) return true;
    return false;
  }
  function circleRect(x, y, r, rc) {
    const cx = clamp(x, rc.x, rc.x + rc.w), cy = clamp(y, rc.y, rc.y + rc.h);
    return (x - cx) * (x - cx) + (y - cy) * (y - cy) < r * r;
  }
  function structSolidAt(x, y, r) {
    for (let i = 0; i < G.structs.length; i++) {
      const s = G.structs[i];
      if (!STRUCTS[s.t].solid || s.hp <= 0) continue;
      if (circleRect(x, y, r, { x: s.x - 15, y: s.y - 15, w: 30, h: 30 })) return s;
    }
    return null;
  }
  function blockedFor(x, y, r, ignoreStructs, ignoreCar) {
    if (wallAt(x, y, r)) return true;
    if (G.world.locks) {
      for (let i = 0; i < G.world.locks.length; i++) {
        const l = G.world.locks[i];
        if (l.open) continue;
        if (circleRect(x, y, r, { x: l.tx * TILE, y: l.ty * TILE, w: TILE, h: TILE })) return true;
      }
    }
    for (let i = 0; i < G.world.cars.length; i++) {
      const c = G.world.cars[i];
      if (c === ignoreCar) continue;
      if (G.p && G.p.exitCar === c && (G.p.exitT || 0) > 0) continue;
      if (circleRect(x, y, r, c)) return true;
    }
    if (!ignoreStructs && structSolidAt(x, y, r)) return true;
    return false;
  }
  function moveEntity(e, dx, dy, r) {
    let moved = false;
    if (dx) {
      if (!blockedFor(e.x + dx, e.y, r)) { e.x += dx; moved = true; }
    }
    if (dy) {
      if (!blockedFor(e.x, e.y + dy, r)) { e.y += dy; moved = true; }
    }
    e.x = clamp(e.x, r, WORLD - r);
    e.y = clamp(e.y, r, WORLD - r);
    return moved;
  }

  /* --------------------------------------------------------- ground bake */
  let gcv = document.createElement('canvas');
  let gctx = gcv.getContext('2d');
  function hash2(x, y) {
    let n = x * 374761393 + y * 668265263;
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) / 4294967296;
  }
  function bakeGround() {
    gcv.width = WORLD; gcv.height = WORLD;
    const c = gctx;
    c.clearRect(0, 0, WORLD, WORLD);
    const mcol = (MAPS[(G.world && G.world.mapId) || 0] || MAPS[0]).col;
    const col = { 0: mcol[0] || '#252920', 1: mcol[1] || '#343b2c', 2: mcol[2] || '#4a5040', 3: mcol[3] || '#3a4033', 4: mcol[4] || '#292b20' };
    for (let y = 0; y < MAPN; y++) {
      for (let x = 0; x < MAPN; x++) {
        const t = G.world.grid[y * MAPN + x];
        const X = x * TILE, Y = y * TILE;
        const h = hash2(x, y);
        c.fillStyle = col[t] || '#171a12';
        c.fillRect(X, Y, TILE, TILE);
        if (t === T.ASPHALT || t === T.DIRT) {
          /* patched asphalt: darker seams and grit */
          c.fillStyle = 'rgba(0,0,0,' + (0.08 + h * 0.16).toFixed(3) + ')';
          c.fillRect(X + ((h * 20) | 0), Y + ((h * 24) | 0), 7 + ((h * 14) | 0), 3);
          if (h > 0.9) {
            c.strokeStyle = 'rgba(0,0,0,.32)';
            c.lineWidth = 1;
            c.beginPath();
            c.moveTo(X + 3, Y + 7);
            c.lineTo(X + 13, Y + 17);
            c.lineTo(X + 10, Y + 29);
            c.stroke();
          }
          if (h > 0.72 && h < 0.79) {
            c.fillStyle = 'rgba(160,165,140,.16)';
            c.fillRect(X + 8 + ((h * 9) | 0), Y + 12, 3, 2);
            c.fillRect(X + 18, Y + 20 + ((h * 5) | 0), 2, 2);
          }
        } else if (t === T.SIDEWALK) {
          c.strokeStyle = 'rgba(0,0,0,.26)';
          c.lineWidth = 1;
          c.strokeRect(X + 0.5, Y + 0.5, TILE - 1, TILE - 1);
          c.fillStyle = 'rgba(255,255,255,.03)';
          c.fillRect(X + 1, Y + 1, TILE - 2, 1);
        } else if (t === T.FLOOR) {
          /* interior tiles */
          c.strokeStyle = 'rgba(0,0,0,.16)';
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(X, Y + 16); c.lineTo(X + TILE, Y + 16);
          c.moveTo(X + 16, Y); c.lineTo(X + 16, Y + TILE);
          c.stroke();
          c.strokeStyle = 'rgba(255,255,255,.025)';
          c.strokeRect(X + 0.5, Y + 0.5, TILE - 1, TILE - 1);
          if (h > 0.88) {
            c.fillStyle = 'rgba(0,0,0,.18)';
            c.beginPath(); c.ellipse(X + 16, Y + 14, 7, 5, 0.4, 0, TAU); c.fill();
          }
        } else if (t === T.WALL) {
          c.fillStyle = 'rgba(0,0,0,.3)';
          c.fillRect(X, Y + TILE - 4, TILE, 4);
          const above = y > 0 ? G.world.grid[(y - 1) * MAPN + x] : T.WALL;
          if (above !== T.WALL) {
            c.fillStyle = '#6b7551';
            c.fillRect(X, Y, TILE, 3);
            c.fillStyle = 'rgba(255,255,255,.07)';
            c.fillRect(X, Y + 3, TILE, 1);
          } else {
            c.fillStyle = 'rgba(255,255,255,.028)';
            c.fillRect(X + 2, Y + 4, TILE - 4, 1);
          }
          if (h > 0.8) {
            c.fillStyle = 'rgba(0,0,0,.18)';
            c.fillRect(X + 4, Y + 9, 12, 2);
          }
        }
      }
    }
    /* road centre lines */
    c.strokeStyle = 'rgba(196,168,96,.13)';
    c.lineWidth = 3;
    c.setLineDash([26, 26]);
    const rds = (MAPS[(G.world && G.world.mapId) || 0] || MAPS[0]).roads;
    for (let i = 0; i < rds.h.length; i++) {
      const yy = rds.h[i] * TILE;
      c.beginPath(); c.moveTo(0, yy); c.lineTo(WORLD, yy); c.stroke();
    }
    for (let i = 0; i < rds.v.length; i++) {
      const xx = rds.v[i] * TILE;
      c.beginPath(); c.moveTo(xx, 0); c.lineTo(xx, WORLD); c.stroke();
    }
    c.setLineDash([]);
    /* parking bays */
    for (let i = 0; i < G.world.zones.length; i++) {
      const z = G.world.zones[i];
      if (z.open) {
        c.strokeStyle = 'rgba(220,220,190,.1)';
        c.lineWidth = 2;
        for (let k = 0; k < 4; k++) {
          const yy = (z.y + 1 + k * 1.8) * TILE;
          c.beginPath(); c.moveTo(z.x * TILE, yy); c.lineTo((z.x + z.w) * TILE, yy); c.stroke();
        }
      }
    }
    /* scattered rubble, debris and quarantine barriers */
    const rr = mulberry32((G.world.seed || 1) + 91);
    for (let k = 0; k < 420; k++) {
      const x = rr() * WORLD, y = rr() * WORLD;
      const tx = (x / TILE) | 0, ty = (y / TILE) | 0;
      const t = G.world.grid[ty * MAPN + tx];
      if (t === T.WALL) continue;
      const kind = rr();
      if (kind < 0.42) {
        c.fillStyle = 'rgba(120,124,104,' + (0.1 + rr() * 0.16).toFixed(2) + ')';
        c.fillRect(x, y, 2 + rr() * 5, 2 + rr() * 3);
      } else if (kind < 0.66) {
        c.fillStyle = 'rgba(0,0,0,.28)';
        c.beginPath(); c.ellipse(x, y, 4 + rr() * 7, 3 + rr() * 4, rr() * 3, 0, TAU); c.fill();
      } else if (kind < 0.85 && (t === T.ASPHALT || t === T.DIRT)) {
        c.fillStyle = 'rgba(150,120,70,.16)';
        c.save(); c.translate(x, y); c.rotate(rr() * TAU);
        c.fillRect(-6, -2, 12, 4);
        c.restore();
      } else {
        c.fillStyle = 'rgba(80,86,70,.3)';
        c.beginPath();
        c.moveTo(x, y); c.lineTo(x + 5, y + 2); c.lineTo(x + 3, y + 5);
        c.closePath(); c.fill();
      }
    }
    /* zone labels */
    for (let i = 0; i < G.world.zones.length; i++) {
      const z = G.world.zones[i];
      c.font = '11px Galmuri11, monospace';
      const lx = z.x * TILE + 6, ly = z.y * TILE + 16;
      const tw = c.measureText(z.name).width;
      c.fillStyle = 'rgba(8,12,8,.66)';
      c.fillRect(lx - 5, ly - 12, tw + 10, 17);
      c.strokeStyle = 'rgba(139,160,110,.35)';
      c.lineWidth = 1;
      c.strokeRect(lx - 5.5, ly - 12.5, tw + 11, 18);
      c.fillStyle = 'rgba(206,222,176,.82)';
      c.fillText(z.name, lx, ly);
    }
    /* cars */
    for (let i = 0; i < G.world.cars.length; i++) {
      const car = G.world.cars[i];
      if (car.drv) continue;
      c.save();
      c.translate(car.x, car.y);
      c.fillStyle = 'rgba(0,0,0,.45)';
      c.fillRect(4, 6, car.w, car.h);
      c.fillStyle = car.c;
      c.fillRect(0, 0, car.w, car.h);
      c.strokeStyle = 'rgba(0,0,0,.55)';
      c.lineWidth = 1.5;
      c.strokeRect(0.5, 0.5, car.w - 1, car.h - 1);
      c.fillStyle = 'rgba(120,150,160,.32)';
      const horiz = car.w > car.h;
      if (horiz) {
        c.fillRect(car.w * 0.22, 3, car.w * 0.22, car.h - 6);
        c.fillRect(car.w * 0.56, 3, car.w * 0.18, car.h - 6);
      } else {
        c.fillRect(3, car.h * 0.22, car.w - 6, car.h * 0.22);
        c.fillRect(3, car.h * 0.56, car.w - 6, car.h * 0.18);
      }
      c.fillStyle = 'rgba(90,60,30,.28)';
      c.fillRect(0, car.h - 5, car.w, 4);
      c.fillStyle = 'rgba(255,255,255,.05)';
      c.fillRect(0, 0, car.w, 1);
      c.restore();
    }
  }

  /* --------------------------------------------------------------- camera */
  function viewScale() {
    const W = cv.clientWidth || 390;
    if (W >= 960) return W / 900;
    if (W < 380) return W / 372;
    return W / 440;
  }
  function camUpdate() {
    const s = viewScale();
    const vw = (cv.clientWidth || 390) / s, vh = (cv.clientHeight || 700) / s;
    let cx = G.p.x - vw / 2, cy = G.p.y - vh / 2;
    cx = vw >= WORLD ? (WORLD - vw) / 2 : clamp(cx, 0, WORLD - vw);
    cy = vh >= WORLD ? (WORLD - vh) / 2 : clamp(cy, 0, WORLD - vh);
    G.cam.x = lerp(G.cam.x, cx, 0.22);
    G.cam.y = lerp(G.cam.y, cy, 0.22);
    G.cam.s = s;
    G.cam.vw = vw; G.cam.vh = vh;
  }

  /* --------------------------------------------------------------- shapes */
  function px(wx) { return (wx - G.cam.x) * G.cam.s; }
  function py(wy) { return (wy - G.cam.y) * G.cam.s; }

  function drawContainer(c) {
    const info = CONTAINERS[c.kind] || CONTAINERS.crate;
    const x = c.x, y = c.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,.4)';
    ctx.beginPath(); ctx.ellipse(0, 10, 15, 6, 0, 0, TAU); ctx.fill();
    const base = { crate: ['#6d4a2c', '#3a2616'], shelf: ['#3f4a36', '#222a1e'], fridge: ['#8d978a', '#404a3f'], medcab: ['#c3bda7', '#6b6555'], gunlocker: ['#39412f', '#1a1f16'], toolbox: ['#8f3d26', '#3f1a10'], desk: ['#5c452e', '#2c2014'], vending: ['#2b434b', '#132a32'], counter: ['#4e3f2c', '#241c12'], trunk: ['#333a31', '#171d16'] }[c.kind] || ['#6d4a2c', '#3a2616'];
    ctx.fillStyle = base[0];
    ctx.fillRect(-13, -12, 26, 22);
    ctx.strokeStyle = base[1];
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-13, -12, 26, 22);
    ctx.fillStyle = 'rgba(255,255,255,.07)';
    ctx.fillRect(-13, -12, 26, 3);
    if (c.kind === 'medcab') {
      ctx.fillStyle = '#b23628';
      ctx.fillRect(-2, -8, 4, 12); ctx.fillRect(-6, -4, 12, 4);
    } else if (c.kind === 'shelf') {
      ctx.strokeStyle = 'rgba(0,0,0,.4)';
      ctx.beginPath(); ctx.moveTo(-13, -4); ctx.lineTo(13, -4); ctx.moveTo(-13, 4); ctx.lineTo(13, 4); ctx.stroke();
    } else if (c.kind === 'fridge' || c.kind === 'vending') {
      ctx.fillStyle = 'rgba(160,200,210,.25)';
      ctx.fillRect(-9, -9, 18, 8);
    } else if (c.kind === 'gunlocker') {
      ctx.strokeStyle = 'rgba(200,210,190,.4)';
      ctx.beginPath(); ctx.arc(0, -1, 4, 0, TAU); ctx.stroke();
    } else if (c.kind === 'trunk') {
      ctx.strokeStyle = 'rgba(0,0,0,.45)';
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 10); ctx.stroke();
    }
    if (!c.looted) {
      const pulse = 0.55 + Math.sin(G.t * 3.2 + c.x * 0.01) * 0.35;
      ctx.strokeStyle = c.keyItem ? 'rgba(239,139,60,' + (0.5 + pulse * 0.45).toFixed(2) + ')' : 'rgba(183,207,116,' + (0.35 + pulse * 0.4).toFixed(2) + ')';
      ctx.lineWidth = c.keyItem ? 2 : 1.4;
      ctx.strokeRect(-13.5, -12.5, 27, 23);
      if (c.keyItem) {
        ctx.fillStyle = 'rgba(239,139,60,.9)';
        ctx.beginPath(); ctx.arc(0, -1, 4, 0, TAU); ctx.fill();
      }
    } else {
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.fillRect(-13, -12, 26, 22);
    }
    ctx.restore();
  }

  function drawStruct(s) {
    const def = STRUCTS[s.t];
    ctx.save();
    ctx.translate(s.x, s.y);
    const ratio = clamp(s.hp / s.maxhp, 0, 1);
    if (s.t === 'barricade') {
      ctx.fillStyle = 'rgba(0,0,0,.4)';
      ctx.beginPath(); ctx.ellipse(0, 12, 18, 6, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#6d4a2c';
      ctx.fillRect(-16, -14, 32, 9);
      ctx.fillRect(-16, 4, 32, 9);
      ctx.strokeStyle = '#33210f'; ctx.lineWidth = 1.4;
      ctx.strokeRect(-16, -14, 32, 9); ctx.strokeRect(-16, 4, 32, 9);
      ctx.fillStyle = '#8b939a';
      ctx.fillRect(-13, -16, 3, 30); ctx.fillRect(10, -16, 3, 30);
      ctx.fillStyle = '#a9784a';
      ctx.fillRect(-18, -2, 36, 5);
    } else if (s.t === 'trap') {
      ctx.fillStyle = '#4a5344';
      for (let i = 0; i < 5; i++) {
        const x = -16 + i * 8;
        ctx.beginPath(); ctx.moveTo(x, 12); ctx.lineTo(x + 4, -8); ctx.lineTo(x + 8, 12); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(170,60,40,.55)';
      ctx.fillRect(-16, 10, 32, 4);
    } else if (s.t === 'campfire') {
      ctx.fillStyle = '#3a2a18';
      ctx.beginPath(); ctx.ellipse(0, 6, 14, 6, 0, 0, TAU); ctx.fill();
      const f = 1 + Math.sin(G.t * 9) * 0.12;
      ctx.fillStyle = '#e2793a';
      ctx.beginPath();
      ctx.moveTo(0, -18 * f); ctx.quadraticCurveTo(10, -4, 0, 8); ctx.quadraticCurveTo(-10, -4, 0, -18 * f);
      ctx.fill();
      ctx.fillStyle = '#f6c26a';
      ctx.beginPath();
      ctx.moveTo(0, -9 * f); ctx.quadraticCurveTo(5, -2, 0, 6); ctx.quadraticCurveTo(-5, -2, 0, -9 * f);
      ctx.fill();
    } else if (s.t === 'heater') {
      ctx.fillStyle = 'rgba(0,0,0,.4)';
      ctx.beginPath(); ctx.ellipse(0, 10, 14, 5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3f4636';
      ctx.fillRect(-12, -8, 24, 18);
      ctx.strokeStyle = '#8b939a'; ctx.lineWidth = 1.4;
      ctx.strokeRect(-12, -8, 24, 18);
      const gl = 0.6 + Math.sin(G.t * 7) * 0.25;
      ctx.fillStyle = 'rgba(239,139,60,' + gl.toFixed(2) + ')';
      ctx.fillRect(-8, -4, 16, 3); ctx.fillRect(-8, 2, 16, 3);
      ctx.fillStyle = '#20261c'; ctx.fillRect(-6, 9, 12, 3);
    } else if (s.t === 'turret') {
      ctx.fillStyle = 'rgba(0,0,0,.4)';
      ctx.beginPath(); ctx.ellipse(0, 10, 14, 5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#39412f';
      ctx.fillRect(-11, -6, 22, 14);
      ctx.strokeStyle = '#8b939a'; ctx.lineWidth = 1.4;
      ctx.strokeRect(-11, -6, 22, 14);
      const a = s.aim || -Math.PI / 2;
      ctx.save(); ctx.rotate(a);
      ctx.fillStyle = '#8b939a'; ctx.fillRect(0, -2, 20, 4);
      ctx.restore();
      ctx.fillStyle = '#b7cf74';
      ctx.beginPath(); ctx.arc(-6, 0, 2, 0, TAU); ctx.fill();
    }
    /* hp pip */
    if (ratio < 0.999) {
      ctx.fillStyle = 'rgba(0,0,0,.6)';
      ctx.fillRect(-16, -22, 32, 3);
      ctx.fillStyle = ratio > 0.4 ? '#b7cf74' : '#d9523c';
      ctx.fillRect(-16, -22, 32 * ratio, 3);
    }
    ctx.restore();
  }

  function drawZombie(z) {
    const zc = ({ walker: ['#4b563c', '#74825e', '#6a7659'], runner: ['#414b36', '#74825e', '#7b8a6c'], brute: ['#3d4531', '#6c7a58', '#6a7659'], charger: ['#5a4030', '#8a6a50', '#7a5540'], screamer: ['#54405a', '#8a7090', '#6f557a'], armored: ['#4a5058', '#7a828a', '#5a6068'] })[z.type] || ['#4b563c', '#74825e', '#6a7659'];
    const wob = Math.sin(G.t * 6 + z.seed * 10) * ((z.type === 'runner' || z.type === 'charger') ? 2.6 : 1.4);
    ctx.save();
    ctx.translate(z.x, z.y);
    if (z.windup > 0) {
      ctx.strokeStyle = 'rgba(239,80,50,' + (0.4 + Math.sin(G.t * 30) * 0.3).toFixed(2) + ')';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, z.r + 7, 0, TAU); ctx.stroke();
    }
    if (z.screamT > 0) {
      ctx.strokeStyle = 'rgba(224,143,208,' + (0.35 + Math.sin(G.t * 22) * 0.25).toFixed(2) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, z.r + 12 + (1 - z.screamT / 0.8) * 26, 0, TAU); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,.42)';
    ctx.beginPath(); ctx.ellipse(0, z.r * 0.75, z.r * 0.95, z.r * 0.42, 0, 0, TAU); ctx.fill();
    const a = z.face;
    ctx.save();
    ctx.rotate(a + Math.PI / 2);
    /* arms reaching forward */
    ctx.strokeStyle = zc[2];
    ctx.lineWidth = z.type === 'brute' ? 5.4 : 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-z.r * 0.55, -z.r * 0.1);
    ctx.lineTo(-z.r * 0.5 + wob, -z.r * 1.35);
    ctx.moveTo(z.r * 0.55, -z.r * 0.1);
    ctx.lineTo(z.r * 0.5 - wob, -z.r * 1.35);
    ctx.stroke();
    /* body */
    ctx.fillStyle = zc[0];
    ctx.beginPath();
    ctx.ellipse(0, -z.r * 0.1, z.r * 0.82, z.r * 1.0, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(8,10,7,.75)'; ctx.lineWidth = 1.5; ctx.stroke();
    if (z.type === 'armored') {
      ctx.fillStyle = 'rgba(160,170,180,.55)';
      ctx.fillRect(-z.r * 0.7, -z.r * 0.55, z.r * 1.4, z.r * 0.95);
      ctx.strokeStyle = 'rgba(20,24,28,.7)'; ctx.lineWidth = 1;
      ctx.strokeRect(-z.r * 0.7, -z.r * 0.55, z.r * 1.4, z.r * 0.95);
    } else if (z.type === 'charger') {
      ctx.strokeStyle = 'rgba(240,170,90,.55)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-z.r * 0.5, -z.r * 0.5); ctx.lineTo(z.r * 0.5, -z.r * 0.5); ctx.stroke();
    }
    /* torn shirt */
    ctx.fillStyle = 'rgba(22,26,19,.62)';
    ctx.fillRect(-z.r * 0.55, -z.r * 0.25, z.r * 1.1, z.r * 0.5);
    ctx.fillStyle = 'rgba(92,22,16,.55)';
    ctx.beginPath(); ctx.ellipse(z.r * 0.2, -z.r * 0.35, z.r * 0.26, z.r * 0.34, 0.6, 0, TAU); ctx.fill();
    /* head */
    ctx.fillStyle = zc[1];
    ctx.beginPath(); ctx.arc(0, -z.r * 0.86, z.r * 0.4, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(8,10,7,.6)'; ctx.lineWidth = 1.1; ctx.stroke();
    if (z.type === 'armored') {
      ctx.fillStyle = 'rgba(170,180,190,.75)';
      ctx.beginPath(); ctx.arc(0, -z.r * 0.92, z.r * 0.36, Math.PI, TAU); ctx.fill();
    }
    /* eye sockets */
    ctx.fillStyle = 'rgba(14,14,10,.85)';
    ctx.fillRect(-z.r * 0.22, -z.r * 0.98, z.r * 0.16, z.r * 0.12);
    ctx.fillRect(z.r * 0.06, -z.r * 0.98, z.r * 0.16, z.r * 0.12);
    /* hanging jaw */
    ctx.fillStyle = 'rgba(96,24,18,.9)';
    ctx.beginPath(); ctx.arc(0, -z.r * 0.64, z.r * 0.17, 0, Math.PI); ctx.fill();
    ctx.restore();
    if (z.flash > 0) {
      ctx.globalAlpha = clamp(z.flash, 0, 0.85);
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, 0, z.r * 1.05, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
    /* hp bar for tough ones */
    if (z.maxhp > 60 && z.hp < z.maxhp) {
      const w = z.r * 2.2, ratio = clamp(z.hp / z.maxhp, 0, 1);
      ctx.fillStyle = 'rgba(0,0,0,.65)';
      ctx.fillRect(-w / 2, -z.r * 1.9, w, 3.5);
      ctx.fillStyle = '#c8553c';
      ctx.fillRect(-w / 2, -z.r * 1.9, w * ratio, 3.5);
    }
    ctx.restore();
  }

  function drawPlayer() {
    const p = G.p, ch = CHARS[G.charId];
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = 'rgba(0,0,0,.5)';
    ctx.beginPath(); ctx.ellipse(0, 12, 13.5, 5.5, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(233,228,210,.18)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(0, 12, 15, 6.4, 0, 0, TAU); ctx.stroke();
    if (p.dashT > 0) {
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = '#cfe0f2';
      ctx.beginPath(); ctx.arc(-Math.cos(p.face) * 16, -Math.sin(p.face) * 16, 11, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.save();
    ctx.rotate(p.face + Math.PI / 2);
    /* legs */
    const step = Math.sin(G.t * (p.moving ? 11 : 2)) * (p.moving ? 2.8 : 0.4);
    ctx.fillStyle = '#20261c';
    ctx.fillRect(-6.4, 3 + step, 5, 9);
    ctx.fillRect(1.4, 3 - step, 5, 9);
    ctx.fillStyle = '#3a4232';
    ctx.fillRect(-6.6, 10 + step, 5.4, 3);
    ctx.fillRect(1.2, 10 - step, 5.4, 3);
    /* backpack */
    ctx.fillStyle = '#6a5637';
    ctx.beginPath(); ctx.ellipse(0, 4, 7.6, 6.4, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1; ctx.stroke();
    /* torso */
    ctx.fillStyle = ch.jacket;
    ctx.beginPath();
    ctx.ellipse(0, -1.5, 9.6, 11.5, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1.4; ctx.stroke();
    /* jacket detail */
    if (G.charId === 'm') {
      ctx.fillStyle = ch.stripe;
      ctx.fillRect(-9.4, 1.4, 18.8, 2.4);
      ctx.fillStyle = 'rgba(30,18,8,.55)';
      ctx.fillRect(-1.3, -11, 2.6, 13);
      ctx.fillStyle = 'rgba(255,255,255,.10)';
      ctx.fillRect(-9.4, -8, 3, 7);
    } else {
      ctx.fillStyle = '#b23628';
      ctx.fillRect(-1.6, -6.5, 3.2, 8);
      ctx.fillRect(-3.6, -4.6, 7.2, 3);
      ctx.fillStyle = 'rgba(255,255,255,.16)';
      ctx.fillRect(-9.4, -9, 4, 9);
      ctx.fillStyle = '#3c4a5e';
      ctx.fillRect(-6.6, -9.4, 3.2, 5);
    }
    /* shoulders */
    ctx.fillStyle = 'rgba(0,0,0,.30)';
    ctx.beginPath(); ctx.ellipse(-6.6, -5, 3.4, 3, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6.6, -5, 3.4, 3, 0, 0, TAU); ctx.fill();
    /* head */
    ctx.fillStyle = ch.skin;
    ctx.beginPath(); ctx.arc(0, -8, 5.8, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = G.charId === 'm' ? 'rgba(18,16,14,.9)' : 'rgba(26,20,18,.9)';
    ctx.beginPath(); ctx.arc(0, -9.4, 5.4, Math.PI, TAU); ctx.fill();
    if (G.charId === 'f') {
      ctx.fillStyle = 'rgba(26,20,18,.85)';
      ctx.fillRect(-6.2, -9, 2.6, 4.4);
    }
    /* weapon in hand */
    const wp = G.w.cur === 'melee' ? WEAPONS[G.w.melee] : null;
    if (G.w.cur === 'melee' && wp && wp.kind === 'melee') {
      const sw = p.swingT > 0 ? Math.sin((1 - p.swingT / 0.18) * Math.PI) * 0.9 - 0.45 : 0;
      ctx.save();
      ctx.translate(7, -6);
      ctx.rotate(sw);
      const wid = G.w.melee;
      ctx.strokeStyle = (wid === 'axe' || wid === 'sledge') ? '#6b4b2c' : wid === 'taser' ? '#3f4a52' : '#8a5f36';
      ctx.lineWidth = wid === 'sledge' ? 3 : 2.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, wid === 'machete' ? -9 : -12); ctx.stroke();
      if (wid === 'axe') {
        ctx.fillStyle = '#8b939a';
        ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(7, -14); ctx.lineTo(7, -8); ctx.lineTo(0, -9); ctx.fill();
      } else if (wid === 'sledge') {
        ctx.fillStyle = '#8b939a'; ctx.fillRect(-4, -17, 8, 6);
        ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1; ctx.strokeRect(-4, -17, 8, 6);
      } else if (wid === 'machete') {
        ctx.strokeStyle = '#aeb6ba'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(1.5, -17); ctx.stroke();
      } else if (wid === 'taser') {
        ctx.strokeStyle = '#8fd0ff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, -16); ctx.stroke();
        if (p.swingT > 0) {
          ctx.strokeStyle = 'rgba(143,208,255,.8)'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(3, -18); ctx.lineTo(-1, -19); ctx.stroke();
        }
      }
      ctx.restore();
    } else if (G.w.cur === 'gun' && G.w.gun) {
      ctx.fillStyle = '#3d4340';
      ctx.fillRect(5, -14, 3.4, 12);
      ctx.fillStyle = '#8b939a';
      ctx.fillRect(5.4, -16, 2.6, 3);
    } else if (G.w.cur === 'throw') {
      ctx.fillStyle = '#9a8a4a';
      ctx.beginPath(); ctx.arc(7, -8, 3, 0, TAU); ctx.fill();
    }
    ctx.restore();
    /* flashlight cone hint */
    ctx.restore();
  }

  /* ================================================================ RENDER */
  let lightCv = document.createElement('canvas');
  let lctx = lightCv.getContext('2d');
  function darknessAlpha() {
    let a = G.phase === 'day' ? (G.clock > 128 ? 0.16 : 0.02) : G.phase === 'dusk' ? 0.48 : 0.78;
    const mdef = MAPS[G.map || 0] || MAPS[0];
    a = Math.min(0.88, a + (mdef.darkAdd || 0));
    if (G.map === 1 && !(G.flags && G.flags.powerRestored)) a = Math.min(0.88, a + 0.07);
    if (G.weather) {
      if (G.weather.kind === 'fog') a = Math.min(0.88, a + 0.16);
      else if (G.weather.kind === 'rain') a = Math.min(0.88, a + 0.05);
      else if (G.weather.kind === 'cold') a = Math.min(0.88, a + 0.03);
    }
    return a;
  }
  function render() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = cv.clientWidth || 390, H = cv.clientHeight || 700;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0d08';
    ctx.fillRect(0, 0, W, H);
    if (!G.world) return;
    camUpdate();
    const s = G.cam.s;
    let sx = 0, sy = 0;
    if (G.shake > 0.02) {
      sx = (Math.random() - 0.5) * G.shake * 2;
      sy = (Math.random() - 0.5) * G.shake * 2;
    }
    ctx.save();
    ctx.translate(-G.cam.x * s + sx, -G.cam.y * s + sy);
    ctx.scale(s, s);

    /* ground */
    const vx = clamp(G.cam.x, 0, Math.max(0, WORLD - G.cam.vw)), vy = clamp(G.cam.y, 0, Math.max(0, WORLD - G.cam.vh));
    const vw = Math.min(WORLD, G.cam.vw + 2), vh = Math.min(WORLD, G.cam.vh + 2);
    ctx.drawImage(gcv, vx, vy, vw, vh, vx, vy, vw, vh);

    /* blood decals */
    for (let i = 0; i < G.decals.length; i++) {
      const d = G.decals[i];
      ctx.globalAlpha = d.a;
      ctx.fillStyle = '#4a1410';
      ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r, d.r * 0.62, 0, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;

    /* base core */
    drawBaseCore();

    /* drivable vehicles — drawn live because they move */
    for (let i = 0; i < G.world.cars.length; i++) {
      const c = G.world.cars[i];
      if (!c.drv) continue;
      if (Math.abs(c.cx - G.p.x) > G.cam.vw * 0.8 + 80 || Math.abs(c.cy - G.p.y) > G.cam.vh * 0.8 + 80) continue;
      drawVeh(c);
    }

    /* ground drops */
    for (let i = 0; i < G.drops.length; i++) {
      const d = G.drops[i];
      const bob = Math.sin(G.t * 4 + d.x) * 1.6;
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.beginPath(); ctx.ellipse(d.x, d.y + 5, 6, 3, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = d.color || '#c9a24a';
      ctx.fillRect(d.x - 4, d.y - 4 + bob, 8, 8);
      ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1;
      ctx.strokeRect(d.x - 4, d.y - 4 + bob, 8, 8);
    }

    /* structures under entities */
    for (let i = 0; i < G.structs.length; i++) if (G.structs[i].hp > 0) drawStruct(G.structs[i]);

    /* containers */
    for (let i = 0; i < G.world.containers.length; i++) {
      const c = G.world.containers[i];
      if (Math.abs(c.x - G.p.x) > G.cam.vw * 0.8 + 60 || Math.abs(c.y - G.p.y) > G.cam.vh * 0.8 + 60) continue;
      drawContainer(c);
    }

    /* fires */
    for (let i = 0; i < G.fires.length; i++) {
      const f = G.fires[i];
      const a = clamp(f.life / f.maxlife, 0, 1);
      ctx.globalAlpha = 0.28 * a;
      ctx.fillStyle = '#e2793a';
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.5 * a;
      for (let k = 0; k < 4; k++) {
        const ang = G.t * 3 + k * 1.7;
        const rr = f.r * (0.35 + (k % 2) * 0.3);
        ctx.beginPath(); ctx.arc(f.x + Math.cos(ang) * rr * 0.6, f.y + Math.sin(ang) * rr * 0.6, 7 + (k % 3) * 3, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    /* noise rings */
    if (G.noiseRings && G.noiseRings.length) {
      for (let i = 0; i < G.noiseRings.length; i++) {
        const nr = G.noiseRings[i];
        const t = 1 - clamp(nr.life / nr.maxlife, 0, 1);
        const rr = nr.r + (nr.max - nr.r) * t;
        if (nr.kind === 'gun') ctx.strokeStyle = 'rgba(255,196,110,' + (0.55 * (1 - t)).toFixed(2) + ')';
        else if (nr.kind === 'engine') ctx.strokeStyle = 'rgba(111,159,191,' + (0.45 * (1 - t)).toFixed(2) + ')';
        else ctx.strokeStyle = 'rgba(183,207,116,' + (0.3 * (1 - t)).toFixed(2) + ')';
        ctx.lineWidth = nr.kind === 'gun' ? 3 : 2;
        ctx.beginPath(); ctx.arc(nr.x, nr.y, rr, 0, TAU); ctx.stroke();
      }
    }

    /* escape nodes */
    if (G.world.nodes && G.world.nodes.length) {
      for (let i = 0; i < G.world.nodes.length; i++) {
        const nd = G.world.nodes[i];
        if (nd.kind === 'cure' && G.map !== 2) continue;
        const pulse = 0.5 + Math.sin(G.t * 3 + i) * 0.5;
        ctx.save();
        ctx.translate(nd.x, nd.y);
        ctx.strokeStyle = 'rgba(246,201,154,' + (0.4 + pulse * 0.5).toFixed(2) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 15 + pulse * 8, 0, TAU); ctx.stroke();
        ctx.fillStyle = nd.kind === 'heli' ? '#7fb2cd' : nd.kind === 'sea' ? '#6fbfaf' : nd.kind === 'convoy' ? '#ef8b3c' : '#b7cf74';
        ctx.beginPath();
        ctx.moveTo(0, -9); ctx.lineTo(9, 0); ctx.lineTo(0, 9); ctx.lineTo(-9, 0); ctx.closePath(); ctx.fill();
        ctx.font = '10px Galmuri11, monospace';
        ctx.fillStyle = 'rgba(246,201,154,.9)';
        ctx.textAlign = 'center';
        ctx.fillText(nd.name || '', 0, -24);
        ctx.textAlign = 'left';
        ctx.restore();
      }
    }
    /* locked doors */
    if (G.world.locks && G.world.locks.length) {
      for (let i = 0; i < G.world.locks.length; i++) {
        const lk = G.world.locks[i];
        if (lk.open) continue;
        const pulse = 0.5 + Math.sin(G.t * 5 + i) * 0.5;
        ctx.fillStyle = 'rgba(40,24,10,.92)';
        ctx.fillRect(lk.tx * TILE + 1, lk.ty * TILE + 1, TILE - 2, TILE - 2);
        ctx.strokeStyle = 'rgba(239,139,60,' + (0.55 + pulse * 0.4).toFixed(2) + ')';
        ctx.lineWidth = 2;
        ctx.strokeRect(lk.tx * TILE + 2, lk.ty * TILE + 2, TILE - 4, TILE - 4);
        ctx.fillStyle = '#ef8b3c';
        ctx.fillRect(lk.tx * TILE + 12, lk.ty * TILE + 15, 8, 7);
        ctx.strokeStyle = '#ef8b3c'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(lk.tx * TILE + 16, lk.ty * TILE + 15, 3, Math.PI, TAU); ctx.stroke();
      }
    }

    /* beacons */
    if (G.beacon) {
      const b = G.beacon;
      const bi = beaconInfo(b.kind);
      const pulse = 0.5 + Math.sin(G.t * 4) * 0.5;
      ctx.strokeStyle = bi.ring + (0.4 + pulse * 0.5) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(b.x, b.y, 16 + pulse * 8, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, TAU);
      ctx.fillStyle = bi.color;
      ctx.fill();
      ctx.font = '10px Galmuri11, monospace';
      ctx.fillStyle = 'rgba(230,240,200,.75)';
      ctx.textAlign = 'center';
      ctx.fillText(bi.label, b.x, b.y - 26);
      ctx.textAlign = 'left';
    }

    /* mates */
    for (let i = 0; i < G.mates.length; i++) {
      const m = G.mates[i];
      if (m.x == null) continue;
      const sv = SURVIVORS[m.t] || SURVIVORS.guard;
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.fillStyle = 'rgba(0,0,0,.4)';
      ctx.beginPath(); ctx.ellipse(0, 9, 10, 4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = sv.color;
      ctx.beginPath(); ctx.ellipse(0, 0, 7.5, 9, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.fillStyle = sv.accent;
      ctx.fillRect(-7.2, -1, 14.4, 2.4);
      ctx.fillStyle = '#c9a27c';
      ctx.beginPath(); ctx.arc(0, -7, 4.4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3d4340';
      ctx.fillRect(3, -9, 2.6, 12);
      if (m.mode === 'follow') {
        ctx.fillStyle = sv.accent;
        ctx.beginPath(); ctx.moveTo(0, -19); ctx.lineTo(4, -14); ctx.lineTo(-4, -14); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }

    /* zombies + player sorted by y */
    const draws = [];
    for (let i = 0; i < G.zombies.length; i++) {
      const z = G.zombies[i];
      if (Math.abs(z.x - G.p.x) > G.cam.vw * 0.7 + 80 || Math.abs(z.y - G.p.y) > G.cam.vh * 0.7 + 80) continue;
      draws.push({ y: z.y, f: drawZombie, z: z });
    }
    if (!G.p.veh) draws.push({ y: G.p.y, f: drawPlayer });
    draws.sort((a, b) => a.y - b.y);
    for (let i = 0; i < draws.length; i++) {
      if (draws[i].z) draws[i].f(draws[i].z); else draws[i].f();
    }

    /* bullets */
    for (let i = 0; i < G.bullets.length; i++) {
      const b = G.bullets[i];
      ctx.globalAlpha = clamp(b.life / 0.09, 0, 1);
      ctx.strokeStyle = b.kind === 'pellet' ? '#f6e0a8' : '#ffe9b0';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
      ctx.globalAlpha = 1;
    }

    /* particles */
    for (let i = 0; i < G.parts.length; i++) {
      const q = G.parts[i];
      ctx.globalAlpha = clamp(q.life / q.maxlife, 0, 1);
      ctx.fillStyle = q.color;
      ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;

    /* swing arc */
    if (G.p.swingT > 0) {
      const wp = WEAPONS[G.w.melee];
      const t = 1 - G.p.swingT / 0.18;
      ctx.strokeStyle = 'rgba(230,240,210,' + (0.45 * (1 - t)).toFixed(2) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(G.p.x, G.p.y, wp.range * 0.9, G.p.face - wp.arc / 2 + t * wp.arc * 0.3, G.p.face + wp.arc / 2 - (1 - t) * wp.arc * 0.1);
      ctx.stroke();
    }

    /* floating text */
    for (let i = 0; i < G.parts.length; i++) {
      const q = G.parts[i];
      if (!q.text) continue;
      ctx.globalAlpha = clamp(q.life / q.maxlife, 0, 1);
      ctx.font = 'bold 12px JetBrains Mono, monospace';
      ctx.fillStyle = q.color;
      ctx.fillText(q.text, q.x - 8, q.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    /* ---------------- lighting ---------------- */
    const alpha = darknessAlpha();
    if (alpha > 0.03) {
      if (lightCv.width !== Math.round(W * dpr)) {
        lightCv.width = Math.round(W * dpr); lightCv.height = Math.round(H * dpr);
      }
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lctx.globalCompositeOperation = 'source-over';
      lctx.clearRect(0, 0, W, H);
      lctx.fillStyle = 'rgba(5,11,15,' + alpha + ')';
      lctx.fillRect(0, 0, W, H);
      lctx.globalCompositeOperation = 'destination-out';
      const hole = (wx, wy, radius, strength) => {
        const cx = px(wx) + sx, cy = py(wy) + sy, rr = radius * s;
        if (cx < -rr || cy < -rr || cx > W + rr || cy > H + rr) return;
        const g = lctx.createRadialGradient(cx, cy, rr * 0.15, cx, cy, rr);
        g.addColorStop(0, 'rgba(0,0,0,' + strength + ')');
        g.addColorStop(0.65, 'rgba(0,0,0,' + (strength * 0.55).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        lctx.fillStyle = g;
        lctx.beginPath(); lctx.arc(cx, cy, rr, 0, TAU); lctx.fill();
      };
      /* flashlight cone (on foot) or headlights (driving) */
      const cx = px(G.p.x) + sx, cy = py(G.p.y) + sy;
      const fogMul = G.weather.kind === 'fog' ? 0.72 : 1;
      const reach = (G.phase === 'night' ? 225 : 165) * s * fogMul;
      const half = 0.52 + (G.p.aimBoost || 0);
      if (G.p.veh && G.p.veh.engine) {
        const v = G.p.veh;
        const fx = v.cx + Math.cos(v.ang) * (v.L / 2), fy = v.cy + Math.sin(v.ang) * (v.L / 2);
        const hx = px(fx) + sx, hy = py(fy) + sy;
        const beam = (G.phase === 'night' ? 300 : 210) * s * fogMul;
        const grd2 = lctx.createRadialGradient(hx, hy, 10, hx, hy, beam);
        grd2.addColorStop(0, 'rgba(0,0,0,.95)');
        grd2.addColorStop(0.55, 'rgba(0,0,0,.72)');
        grd2.addColorStop(1, 'rgba(0,0,0,0)');
        lctx.fillStyle = grd2;
        lctx.beginPath();
        lctx.moveTo(hx, hy);
        lctx.arc(hx, hy, beam, v.ang - 0.5, v.ang + 0.5);
        lctx.closePath(); lctx.fill();
        hole(v.cx, v.cy, 150, 0.9);
      } else if (G.p.veh) {
        hole(G.p.x, G.p.y, 110, 0.75);
      } else {
        const grd = lctx.createRadialGradient(cx, cy, 8, cx, cy, reach);
        grd.addColorStop(0, 'rgba(0,0,0,.95)');
        grd.addColorStop(0.55, 'rgba(0,0,0,.72)');
        grd.addColorStop(1, 'rgba(0,0,0,0)');
        lctx.fillStyle = grd;
        lctx.beginPath();
        lctx.moveTo(cx, cy);
        lctx.arc(cx, cy, reach, G.p.face - half, G.p.face + half);
        lctx.closePath(); lctx.fill();
        hole(G.p.x, G.p.y, 92, 0.85);
      }
      /* base + lamps + fires + turrets */
      hole(G.base.x, G.base.y, 130, 0.5);
      for (let i = 0; i < G.world.lamps.length; i++) {
        const l = G.world.lamps[i];
        const flick = 0.55 + Math.sin(G.t * 7 + i) * 0.12 + (Math.random() < 0.02 ? -0.35 : 0);
        const lm = (MAPS[G.map || 0] || MAPS[0]).lampMul || 1;
        const powerOut = G.map === 1 && !(G.flags && G.flags.powerRestored);
        if (powerOut && Math.random() < 0.35) continue;
        hole(l.x, l.y, l.r * (powerOut ? 0.8 : 1), clamp(flick * lm * (powerOut ? 0.55 : 1), 0.08, 0.85));
      }
      for (let i = 0; i < G.structs.length; i++) {
        const st = G.structs[i];
        if (st.hp <= 0) continue;
        if (st.t === 'campfire') hole(st.x, st.y, 185, 0.92);
        if (st.t === 'heater') hole(st.x, st.y, 140, 0.6);
        if (st.t === 'turret') hole(st.x, st.y, 78, 0.4);
      }
      for (let i = 0; i < G.fires.length; i++) hole(G.fires[i].x, G.fires[i].y, G.fires[i].r * 2.4, 0.9);
      if (G.beacon) hole(G.beacon.x, G.beacon.y, 60, 0.5);
      lctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(lightCv, 0, 0, W, H);
      /* warm spill from the torch */
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const gw = ctx.createRadialGradient(cx, cy, 4, cx, cy, reach * 0.5);
      gw.addColorStop(0, 'rgba(255,214,150,0.055)');
      gw.addColorStop(0.5, 'rgba(255,190,120,0.022)');
      gw.addColorStop(1, 'rgba(255,190,120,0)');
      ctx.fillStyle = gw;
      ctx.beginPath(); ctx.arc(cx, cy, reach * 0.5, 0, TAU); ctx.fill();
      ctx.restore();

      /* eyes in the dark */
      ctx.save();
      ctx.translate(-G.cam.x * s + sx, -G.cam.y * s + sy);
      ctx.scale(s, s);
      for (let i = 0; i < G.zombies.length; i++) {
        const z = G.zombies[i];
        if (Math.abs(z.x - G.p.x) > G.cam.vw * 0.7 + 60) continue;
        const d = dist(z.x, z.y, G.p.x, G.p.y);
        if (d < 150) continue;
        ctx.fillStyle = 'rgba(220,80,50,' + clamp(0.8 - d / 900, 0.25, 0.8) + ')';
        ctx.fillRect(z.x - 2.2, z.y - z.r * 0.85, 1.6, 1.6);
        ctx.fillRect(z.x + 0.8, z.y - z.r * 0.85, 1.6, 1.6);
      }
      ctx.restore();
    }

    /* damage / infection vignette */
    if (G.dmgFlash > 0.01) {
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.72);
      g.addColorStop(0, 'rgba(160,20,10,0)');
      g.addColorStop(1, 'rgba(160,20,10,' + (0.5 * G.dmgFlash).toFixed(3) + ')');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    const inf = G.p.infection / 100;
    if (inf > 0.35) {
      const g2 = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.2, W / 2, H / 2, Math.max(W, H) * 0.7);
      g2.addColorStop(0, 'rgba(90,150,40,0)');
      g2.addColorStop(1, 'rgba(90,150,40,' + ((inf - 0.35) * 0.7).toFixed(3) + ')');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, W, H);
    }

    /* weather overlays */
    const wk = G.weather.kind;
    if (wk === 'rain') {
      ctx.save();
      ctx.strokeStyle = 'rgba(170,200,225,.26)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 44; i++) {
        const rx = ((i * 137.5 + G.t * 880) % (W + 60)) - 30;
        const ry = ((i * 71.3 + G.t * 1250) % (H + 40)) - 20;
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 14); ctx.stroke();
      }
      ctx.restore();
    } else if (wk === 'fog') {
      ctx.fillStyle = 'rgba(150,165,140,.10)';
      ctx.fillRect(0, 0, W, H);
    } else if (wk === 'cold') {
      if (G.p.warmth < 40) {
        const cg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.22, W / 2, H / 2, Math.max(W, H) * 0.72);
        cg.addColorStop(0, 'rgba(120,170,220,0)');
        cg.addColorStop(1, 'rgba(120,170,220,' + (0.26 * (1 - G.p.warmth / 40)).toFixed(3) + ')');
        ctx.fillStyle = cg;
        ctx.fillRect(0, 0, W, H);
      }
    }
    /* cold hands vignette from low warmth in any weather */
    if (G.p.warmth < 30 && wk !== 'cold') {
      const wg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.72);
      wg.addColorStop(0, 'rgba(140,180,220,0)');
      wg.addColorStop(1, 'rgba(140,180,220,' + (0.2 * (1 - G.p.warmth / 30)).toFixed(3) + ')');
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, W, H);
    }
    if (G.p.bleed > 0) {
      const bg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.72);
      bg.addColorStop(0, 'rgba(150,20,14,0)');
      bg.addColorStop(1, 'rgba(150,20,14,.22)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawVeh(c) {
    const L = c.L, B = c.B;
    ctx.save();
    ctx.translate(c.cx, c.cy);
    ctx.rotate(c.ang);
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.fillRect(-L / 2 + 4, -B / 2 + 6, L, B);
    ctx.fillStyle = c.broken ? '#3a3d36' : c.c;
    ctx.fillRect(-L / 2, -B / 2, L, B);
    ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 1.6;
    ctx.strokeRect(-L / 2, -B / 2, L, B);
    ctx.fillStyle = 'rgba(120,150,160,.34)';
    ctx.fillRect(L * 0.02, -B / 2 + 3, L * 0.18, B - 6);
    ctx.fillRect(-L * 0.28, -B / 2 + 3, L * 0.16, B - 6);
    ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fillRect(-L / 2, -B / 2, L, 2);
    if (c.armor) {
      ctx.fillStyle = 'rgba(140,155,170,.55)';
      ctx.fillRect(-L / 2 - 2, -B / 2 - 2, L + 4, 5);
      ctx.fillRect(-L / 2 - 2, B / 2 - 3, L + 4, 5);
      ctx.fillRect(-L / 2 - 2, -B / 2, 5, B);
      ctx.fillStyle = 'rgba(230,200,120,.75)';
      ctx.fillRect(-L * 0.1, -B / 2, 3, B);
    }
    if (c.engine) {
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(L / 2 - 3, -B / 2 + 4, 3, 5);
      ctx.fillRect(L / 2 - 3, B / 2 - 9, 3, 5);
    }
    if (c.hull < c.hullMax * 0.4) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-L / 2 + 6, -B / 2 + 6, 10, 6); }
    ctx.restore();
    if (c.hull < c.hullMax) {
      const w = 28, ratio = clamp(c.hull / c.hullMax, 0, 1);
      const by = c.cy - Math.max(c.B / 2, 18) - 14;
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(c.cx - w / 2, by, w, 3.5);
      ctx.fillStyle = ratio > 0.4 ? '#6f9fbf' : '#d9523c'; ctx.fillRect(c.cx - w / 2, by, w * ratio, 3.5);
    }
    if (!G.p.veh && !c.broken && G.near && G.near.kind === 'vehicle' && G.near.obj === c) {
      const pulse = 0.5 + Math.sin(G.t * 4) * 0.5;
      ctx.strokeStyle = 'rgba(111,159,191,' + (0.45 + pulse * 0.45).toFixed(2) + ')';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(c.cx, c.cy, 30 + pulse * 5, 0, TAU); ctx.stroke();
    }
    if (c.broken) {
      ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(c.cx - 12, c.cy - 2, 24, 4);
    }
  }

  function drawBaseCore() {
    const b = G.base;
    const pulse = 0.5 + Math.sin(G.t * 2.2) * 0.5;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.beginPath(); ctx.ellipse(0, 10, 26, 9, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2c3223';
    ctx.fillRect(-20, -16, 40, 30);
    ctx.strokeStyle = '#5d6a48'; ctx.lineWidth = 1.6;
    ctx.strokeRect(-20, -16, 40, 30);
    /* sandbags */
    ctx.fillStyle = '#6a6349';
    for (let i = 0; i < 4; i++) ctx.fillRect(-22 + i * 12, -24, 11, 7);
    /* antenna */
    ctx.strokeStyle = '#9aa48c'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(14, -16); ctx.lineTo(18, -36); ctx.stroke();
    ctx.fillStyle = 'rgba(183,207,116,' + (0.3 + pulse * 0.6) + ')';
    ctx.beginPath(); ctx.arc(18, -38, 3 + pulse * 2, 0, TAU); ctx.fill();
    /* board */
    ctx.fillStyle = '#c9c2aa';
    ctx.fillRect(-16, -12, 20, 14);
    ctx.strokeStyle = '#4b4a3f'; ctx.lineWidth = 1;
    ctx.strokeRect(-16, -12, 20, 14);
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    for (let i = 0; i < 4; i++) ctx.fillRect(-14, -9 + i * 3, 14 - i * 3, 1);
    ctx.restore();
    if (G.place) {
      const z = G.world.zones.filter((zz) => zz.id === 'safe')[0];
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(239,139,60,.75)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(z.x * TILE + 8, z.y * TILE + 8, z.w * TILE - 16, z.h * TILE - 16);
      ctx.setLineDash([]);
      ctx.font = '10px Galmuri11, monospace';
      ctx.fillStyle = 'rgba(246,201,154,.85)';
      ctx.textAlign = 'center';
      ctx.fillText('설치 가능 구역', (z.x + z.w / 2) * TILE, z.y * TILE - 6);
      ctx.textAlign = 'left';
      ctx.restore();
    }
  }

  /* ============================================================ SIMULATION */
  const CYCLE = 232, DAY_END = 150, DUSK_END = 172;

  function phaseOf(clock) {
    if (clock < DAY_END) return 'day';
    if (clock < DUSK_END) return 'dusk';
    return 'night';
  }

  function makePlayer(charId, x, y) {
    const hp = maxHpOf();
    return {
      x: x, y: y, vx: 0, vy: 0, face: -Math.PI / 2, r: 11,
      hp: hp, hpMax: hp, stam: 100, stamMax: 100,
      hunger: 100, thirst: 100, infection: 0,
      warmth: 80, bleed: 0, combo: 0, comboT: 0, buffs: {},
      veh: null, vehCd: 0,
      atkCd: 0, dashT: 0, dashCd: 0, inv: 0, swingT: 0,
      moving: false, noise: 0, hurtCd: 0, aimBoost: 0, dogT: 0
    };
  }

  function resetInv() {
    G.inv = {};
    for (let i = 0; i < MATS.length; i++) G.inv[MATS[i]] = 0;
    for (let i = 0; i < KEY_ITEMS.length; i++) G.inv[KEY_ITEMS[i]] = 0;
    G.inv.bandage = 0; G.inv.antibiot = 0; G.inv.molotov = 0;
  }

  function newRun(charId) {
    if (!CLASSES[G.classId]) G.classId = 'survivor';
    const seed = (Date.now() % 1000000) + Math.floor(Math.random() * 9999);
    G.charId = charId;
    G.map = 0;
    G.seed = seed;
    G.rng = mulberry32(seed + 7);
    G.world = buildWorld(seed, 0);
    bakeGround();
    G.t = 0; G.day = 1; G.clock = 30; G.elapsed = 0;
    G.phase = 'day';
    G.weather = { kind: 'clear', t: 110 };
    G.warmWarn = false;
    G.dura = {};
    G.zombies = []; G.bullets = []; G.parts = []; G.drops = []; G.decals = []; G.fires = []; G.noiseRings = [];
    G.structs = []; G.mates = []; G.beacon = null;
    G.stats = { kills: 0, crafted: 0, looted: 0, rescued: 0, shots: 0, melee: 0, cooked: 0, built: 0, locks: 0, waves: 0, missions: 0, trades: 0 };
    G.visited = []; G.arcs = {}; G.fallen = []; G.suspicion = 0; G.evUsed = {}; G.flags = {}; G.journal = [];
    G.modal = null; G.holdout = null; G.defense = null; G.mission = null; G.relocPending = false; G.pendingEnding = null; G.pendingWarn = null; G.secretInf = null; G.runPoints = 0;
    G.relocT = -1; G.genericSeq = 0;
    G.evCd = 0; G.lastCombatAt = -999; G.evZoneId = null; G.evZoneAt = -999;
    G.pendingTrouble = false; G.pendingWorld = false; G.pendingMission = false; G.pendingRelocStory = false;
    G.pendingInf = false; G.pendingVote = false; G.pendingSeizure = false;
    G.base = { x: G.world.base.x, y: G.world.base.y, hp: 300, maxhp: 300, broken: false };
    const cl = CD();
    G.group = { morale: cl.startMorale || 60, tension: cl.startTension || 20 };
    resetInv();
    const si = cl.startInv || {};
    for (const k in si) G.inv[k] = (G.inv[k] || 0) + si[k];
    /* meta prep purchases */
    const meta = loadMeta();
    if (meta.prep.length) {
      for (let i = 0; i < meta.prep.length; i++) {
        const it = SHOP_ITEMS.filter((x) => x.id === meta.prep[i])[0];
        if (!it) continue;
        for (const k in it.give) G.inv[k] = (G.inv[k] || 0) + it.give[k];
      }
      meta.prep = []; saveMeta(meta);
    }
    G.w = { owned: { melee: ['fist', cl.startMelee], gun: [] }, melee: cl.startMelee, gun: null, cur: 'melee' };
    G.mods = { filter: false };
    G.p = makePlayer(charId, G.world.base.x, G.world.base.y + 34);
    G.cam = { x: G.p.x - 220, y: G.p.y - 350, s: 1, vw: 440, vh: 760 };
    G.spawnT = 1.2; G.eventT = 55; G.saveT = 0;
    G.evT = 150; G.weT = 150; G.misT = 150; G.arcCd = 60;
    G.hitstop = 0; G.shake = 0; G.dmgFlash = 0; G.timeScale = 1;
    G.loot = null; G.near = null; G.place = null; G.panel = null;
    G.invTab = 'all'; G.craftTab = 'all'; G.craftOnly = false; G.logTab = 'party';
    G.deathCause = ''; G.nightWave = 0; G.lastHordeDay = 0;
    G.zombies = [];
    for (let i = 0; i < 16; i++) spawnZombie(null, null, zombieType());
    spawnMateVisuals();
    addJournal('D+1 — ' + MAPS[0].name + '의 안전 거점에서 시작했다.', 'story');
    addJournal(cl.name + '로 시작 — ' + cl.perk, '');
  }

  function zombieType() {
    const d = G.day, md = G.map || 0;
    const roll = Math.random();
    if (md === 0) {
      if (d <= 1) return roll < 0.78 ? 'walker' : 'runner';
      if (d <= 3) return roll < 0.5 ? 'walker' : roll < 0.74 ? 'runner' : roll < 0.88 ? 'charger' : roll < 0.96 ? 'screamer' : 'brute';
      return roll < 0.36 ? 'walker' : roll < 0.56 ? 'runner' : roll < 0.68 ? 'brute' : roll < 0.8 ? 'charger' : roll < 0.9 ? 'screamer' : 'armored';
    }
    if (md === 1) return roll < 0.28 ? 'walker' : roll < 0.46 ? 'runner' : roll < 0.6 ? 'brute' : roll < 0.76 ? 'charger' : roll < 0.86 ? 'screamer' : 'armored';
    return roll < 0.24 ? 'walker' : roll < 0.42 ? 'runner' : roll < 0.56 ? 'brute' : roll < 0.72 ? 'charger' : roll < 0.82 ? 'screamer' : 'armored';
  }
  const ZBASE = {
    walker: { hp: 36, spd: 45, dmg: 9, r: 12, infect: 0.07, knockRes: 0 },
    runner: { hp: 24, spd: 94, dmg: 7, r: 10.5, infect: 0.05, knockRes: 0.1 },
    brute: { hp: 155, spd: 37, dmg: 21, r: 19, infect: 0.2, knockRes: 0.72 },
    charger: { hp: 58, spd: 58, dmg: 12, r: 12.5, infect: 0.08, knockRes: 0.25 },
    screamer: { hp: 40, spd: 52, dmg: 8, r: 11.5, infect: 0.05, knockRes: 0.1 },
    armored: { hp: 120, spd: 42, dmg: 15, r: 15, infect: 0.14, knockRes: 0.9 }
  };
  function spawnZombie(x, y, type) {
    const w = G.world;
    if (!w) return null;
    let px0 = x, py0 = y;
    if (px0 == null) {
      const spots = w.spawns;
      let tries = 0;
      do {
        const sp = spots[(Math.random() * spots.length) | 0];
        px0 = sp.x; py0 = sp.y;
        tries++;
      } while (tries < 30 && dist(px0, py0, G.p.x, G.p.y) < 420);
    }
    const base = ZBASE[type] || ZBASE.walker;
    const scale = 1 + (G.day - 1) * 0.1;
    const z = {
      x: px0, y: py0, vx: 0, vy: 0, r: base.r,
      type: type, hp: base.hp * scale, maxhp: base.hp * scale,
      spd: base.spd * (1 + Math.min(0.35, (G.day - 1) * 0.03)),
      dmg: base.dmg * (1 + Math.min(0.8, (G.day - 1) * 0.07)),
      infect: base.infect, knockRes: base.knockRes,
      face: Math.random() * TAU, seed: Math.random(),
      atk: 0, stun: 0, flash: 0, aggroT: 0, mode: 'idle', wander: Math.random() * TAU, wt: 0,
      bleed: 0, bleedT: 0, windup: 0, rushT: 0, rushAng: 0, rushCd: 1.5 + Math.random() * 3,
      screamT: 0, screamCd: 3 + Math.random() * 4
    };
    G.zombies.push(z);
    if (type && type !== 'walker') codexMark('zombies', type);
    return z;
  }

  function toast(msg, cls) {
    const box = $('toasts');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast' + (cls ? ' ' + cls : '');
    el.textContent = msg;
    box.appendChild(el);
    G.toastLog.push({ t: G.t, msg: msg });
    if (G.toastLog.length > 40) G.toastLog.shift();
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 3000);
    while (box.children.length > 3) box.removeChild(box.firstChild);
  }

  function addParts(x, y, n, color, speed, size) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, sp = speed * (0.4 + Math.random() * 0.8);
      G.parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: size * (0.5 + Math.random()), color: color, life: 0.5 + Math.random() * 0.3, maxlife: 0.8 });
    }
  }
  function addText(x, y, text, color) {
    G.parts.push({ x: x, y: y, vx: 0, vy: -26, r: 0, text: text, color: color || '#f6e0a8', life: 0.85, maxlife: 0.85 });
  }
  function addShake(v) { G.shake = Math.min(11, G.shake + v); }

  function damageZombie(z, dmg, knock, angle, fx) {
    if (z.type === 'armored') dmg *= (fx && fx.ranged) ? 0.5 : 1.1;
    G.lastCombatAt = G.t;
    z.windup = 0;
    z.hp -= dmg;
    z.flash = 0.5;
    z.aggroT = Math.max(z.aggroT, 6);
    z.mode = 'player';
    const k = knock * (1 - z.knockRes);
    z.vx += Math.cos(angle) * k;
    z.vy += Math.sin(angle) * k;
    addText(z.x + (Math.random() - 0.5) * 8, z.y - z.r, fmt(dmg), '#f6e0a8');
    addParts(z.x, z.y, 3, '#6d1a12', 110, 2);
    if (fx) {
      if (fx.bleed && z.hp > 0 && Math.random() < fx.bleed) {
        z.bleed = Math.max(z.bleed || 0, 3.4);
        addText(z.x + 6, z.y - z.r - 10, '출혈', '#e0533c');
      }
      if (fx.stun && z.hp > 0) {
        z.stun = Math.max(z.stun, fx.stun * (1 - z.knockRes * 0.6));
        addText(z.x, z.y - z.r - 12, fx.shock ? '감전' : '기절', '#8fd0ff');
        addParts(z.x, z.y, 3, '#8fd0ff', 70, 1.8);
      }
    }
    if (z.hp <= 0) killZombie(z, angle);
  }
  function killZombie(z, angle) {
    const i = G.zombies.indexOf(z);
    if (i < 0) return;
    G.zombies.splice(i, 1);
    G.stats.kills++;
    addParts(z.x, z.y, 10, '#5c1610', 150, 2.6);
    G.decals.push({ x: z.x, y: z.y, r: 13 + Math.random() * 8, a: 0.5 });
    if (G.decals.length > 100) G.decals.shift();
    Sfx.crunch();
    const roll = Math.random();
    if (roll < 0.34) {
      const table = ['cloth', 'food', 'ammo', 'parts', 'battery', 'med', 'scrap'];
      const k = table[(Math.random() * table.length) | 0];
      G.drops.push({ x: z.x + (Math.random() - 0.5) * 10, y: z.y + (Math.random() - 0.5) * 10, item: k, qty: 1, color: '#c9a24a' });
    }
  }

  function hurtPlayer(dmg, infectChance) {
    const p = G.p;
    if (p.inv > 0) return;
    G.lastCombatAt = G.t;
    dmg *= (CD().hurtMul || 1);
    p.hp -= dmg;
    p.hurtCd = 0.25;
    G.dmgFlash = Math.min(1, G.dmgFlash + 0.55);
    addShake(3.5);
    Sfx.hurt();
    addParts(p.x, p.y, 4, '#8e2418', 90, 2);
    if (infectChance) {
      if (Math.random() < infectChance * (1 - infectResOf())) {
        p.infection = Math.min(100, p.infection + (4 + Math.random() * 5));
        toast('물렸다 — 감염 수치 상승', 'warn');
        if (!G.flags.infSuspect && p.infection >= 6 && G.mates.length > 0 && Math.random() < 0.6) {
          G.flags.infSuspect = true;
          G.pendingInf = true;
        }
      }
    }
    if (!p.veh && dmg >= 8 && p.bleed <= 0 && Math.random() < 0.32) {
      p.bleed = 14;
      toast('출혈! — 붕대(Q)로 지혈해야 한다', 'warn');
    }
    if (p.hp <= 0) die('감염된 무리에 둘러싸여 쓰러졌다');
  }

  function addMat(k, n) {
    G.inv[k] = (G.inv[k] || 0) + n;
    if (n > 0 && ITEMS[k]) codexMark('items', k);
  }

  function rollLoot(tableKey) {
    const tbl = LOOT[tableKey] || LOOT.conv;
    let total = 0;
    const keys = [];
    for (const k in tbl) { total += tbl[k]; keys.push(k); }
    const out = [];
    const n = 1 + ((Math.random() * 3) | 0);
    for (let i = 0; i < n; i++) {
      let roll = Math.random() * total, sel = keys[0];
      for (let j = 0; j < keys.length; j++) {
        roll -= tbl[keys[j]];
        if (roll <= 0) { sel = keys[j]; break; }
      }
      const q = QTY[sel] || [1, 1];
      out.push({ k: sel, n: q[0] + ((Math.random() * (q[1] - q[0] + 1)) | 0) });
    }
    return out;
  }

  function containerLootKey(c) {
    if (c.loot) return c.loot;
    if (c.kind === 'medcab') return 'pharm';
    if (c.kind === 'gunlocker') return 'pol';
    if (c.kind === 'toolbox') return 'hw';
    if (c.kind === 'trunk') return 'park';
    if (c.kind === 'fridge' || c.kind === 'vending' || c.kind === 'counter') return 'conv';
    const z = G.world.zones.filter((z) => c.x > z.x * TILE && c.x < (z.x + z.w) * TILE && c.y > z.y * TILE && c.y < (z.y + z.h) * TILE)[0];
    return z ? z.loot : 'conv';
  }

  function finishLoot(c) {
    c.looted = true;
    G.stats.looted++;
    let items = rollLoot(containerLootKey(c));
    if (hasMateEff('scav') || G.classId === 'scavenger') items = items.concat(rollLoot(containerLootKey(c)));
    if (trusted('scavenger') || (hasMateEff('scav') && G.classId === 'scavenger')) items = items.concat(rollLoot(containerLootKey(c)));
    if (G.classId === 'herbalist' || hasMateEff('herb')) {
      const addH = (G.classId === 'herbalist' ? 2 : 1);
      items.push({ k: 'herb', n: addH });
    }
    for (let i = 0; i < items.length; i++) {
      const bonusP = (trusted('scavenger') ? 0.35 : 0.25);
      if (Math.random() < bonusP) items[i].n += 1;
    }
    const names = [];
    for (let i = 0; i < items.length; i++) {
      addMat(items[i].k, items[i].n);
      names.push(ITEMS[items[i].k].name + ' ' + items[i].n);
    }
    if (c.keyItem) {
      addMat(c.keyItem, 1);
      names.push('[' + ITEMS[c.keyItem].name + ']');
      addJournal('핵심 물자 획득 — ' + ITEMS[c.keyItem].name + ': ' + (KEY_ITEM_DESC[c.keyItem] || ''), 'story');
      if (c.keyItem === 'powercell') {
        G.flags.powerRestored = true;
        toast('발전소 복구 — 단지의 전등이 다시 켜졌다', 'good');
        addJournal('발전소를 복구했다. 단지의 전등이 돌아왔다.', 'good');
      }
    }
    markZoneVisited(c.x, c.y);
    Sfx.loot();
    toast('탐색 · ' + (CONTAINERS[c.kind] ? CONTAINERS[c.kind].name : '상자') + ' → ' + names.join(', '), 'good');
    attractZombies(c.x, c.y, 190, 3);
    G.p.noise = Math.max(G.p.noise, 200);
    G.loot = null;
    if (Math.random() < 0.1) queueWorldEvent(0.02);
    renderPanelSoon();
  }

  function attractZombies(x, y, radius, secs) {
    for (let i = 0; i < G.zombies.length; i++) {
      const z = G.zombies[i];
      if (dist(z.x, z.y, x, y) < radius) { z.aggroT = Math.max(z.aggroT, secs); z.mode = 'player'; }
    }
  }

  /* ------------------------------------------------------------- player */
  function updatePlayer(dt) {
    const p = G.p;
    if (p.dogT > 0) p.dogT = Math.max(0, p.dogT - dt);
    p.atkCd = Math.max(0, p.atkCd - dt);
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.dashT = Math.max(0, p.dashT - dt);
    p.inv = Math.max(0, p.inv - dt);
    p.swingT = Math.max(0, p.swingT - dt);
    p.hurtCd = Math.max(0, p.hurtCd - dt);
    p.vehCd = Math.max(0, (p.vehCd || 0) - dt);
    if (p.exitT > 0) { p.exitT -= dt; if (p.exitT <= 0) p.exitCar = null; }
    p.comboT = Math.max(0, (p.comboT || 0) - dt);
    if (p.comboT <= 0) p.combo = 0;
    if (p.buffs) {
      for (const bk in p.buffs) {
        p.buffs[bk].t -= dt;
        if (p.buffs[bk].t <= 0) delete p.buffs[bk];
      }
    } else p.buffs = {};

    /* stamina regeneration — warmth, bleeding and energy buffs change it */
    let stamRate = 19;
    if (p.warmth < 30) stamRate *= 0.45;
    if (p.bleed > 0) stamRate *= 0.7;
    if (p.buffs.stam) stamRate *= (1 + p.buffs.stam.v);
    p.stam = Math.min(p.stamMax, p.stam + dt * stamRate);
    p.noise = Math.max(0, p.noise - dt * 420);

    if (p.veh) {
      driveVehicle(dt);
    } else {
      let ax = Input.mx, ay = Input.my;
      const mag = Math.hypot(ax, ay);
      if (mag > 1) { ax /= mag; ay /= mag; }
      p.moving = mag > 0.12;
      if (p.moving) p.face = Math.atan2(ay, ax);
      const speed = 118 * (p.warmth < 12 ? 0.86 : 1) * moveMulOf();
      if (p.dashT > 0) {
        moveEntity(p, Math.cos(p.face) * 430 * dt, Math.sin(p.face) * 430 * dt, p.r);
      } else {
        moveEntity(p, ax * speed * dt, ay * speed * dt, p.r);
      }
    }

    /* survival drains */
    p.hunger = clamp(p.hunger - dt * 0.135 * (CD().hungerMul || 1), 0, 100);
    p.thirst = clamp(p.thirst - dt * 0.175, 0, 100);
    checkZoneVisit();

    /* warmth: night, rain and cold snap chill you; fire, shelter and a running engine warm you */
    const inBase = dist(p.x, p.y, G.base.x, G.base.y) < 120;
    const wdef = WEATHER[G.weather.kind] || WEATHER.clear;
    let wd = 0.045 + wdef.warm;
    if (G.phase === 'night') wd += 0.42; else if (G.phase === 'dusk') wd += 0.14;
    if (inBase) wd -= 0.22;
    for (let i = 0; i < G.structs.length; i++) {
      const s = G.structs[i];
      if (s.hp > 0 && (s.t === 'campfire' || s.t === 'heater') && dist(p.x, p.y, s.x, s.y) < 125) wd -= 1.1;
    }
    if (p.veh && p.veh.engine) wd -= 0.55;
    else if (p.veh) wd -= 0.2;
    p.warmth = clamp(p.warmth - wd * dt, 0, 100);
    if (p.warmth < 28 && !G.warmWarn) { G.warmWarn = true; toast('체온이 떨어진다 — 모닥불·난로·차량·따뜻한 음식으로 녹여라', 'warn'); }
    if (p.warmth > 45) G.warmWarn = false;

    let drain = 0;
    if (p.hunger <= 0) drain += 1.3;
    if (p.thirst <= 0) drain += 1.7;
    if (p.infection > 55) drain += (p.infection - 55) / 45 * 1.6;
    if (p.warmth <= 0) drain += 1.1;
    if (p.bleed > 0) drain += 0.55;
    if (inBase && G.mates.length > 0 && !G.base.broken) drain -= 0.5 * Math.min(6, G.mates.length);
    if (inBase && (hasMateEff('patient') || G.classId === 'patient')) drain -= dt > 0 ? (trusted('patient') ? 1.0 : 0.6) : 0;
    for (let i = 0; i < G.structs.length; i++) {
      const s = G.structs[i];
      if (s.t === 'campfire' && s.hp > 0 && dist(p.x, p.y, s.x, s.y) < 120) drain -= 0.9;
    }
    if (p.buffs.regen) drain -= p.buffs.regen.v;
    if (drain !== 0) p.hp = clamp(p.hp - drain * dt, -1, p.hpMax);
    if (p.hp <= 0) {
      if (p.hunger <= 0) die('굶주림과 탈수로 더는 걸을 수 없었다');
      else if (p.warmth <= 0) die('체온이 끝까지 떨어져 얼어붙었다');
      else if (p.bleed > 0) die('출혈을 멈추지 못한 채 쓰러졌다');
      else die('상처와 감염을 견디지 못했다');
      return;
    }
    if (p.bleed > 0) {
      p.bleed = Math.max(0, p.bleed - dt);
      if (p.bleed <= 0) toast('출혈이 멎었다');
    }
    let infGrow = dt * 0.02 * (p.hunger < 20 ? 2 : 1) * (1 - infectResOf() * 0.5);
    if (inBase && hasMateEff('infect')) { p.infection = clamp(p.infection - dt * (trusted('doctor') ? 0.12 : 0.06), 0, 100); infGrow *= 0.6; }
    if (p.warmth < 20) infGrow *= 1.35;
    p.infection = clamp(p.infection + infGrow, 0, 100);
    if (p.infection >= 100) { die('감염이 온몸에 퍼졌다'); return; }

    /* auto attack while button held */
    if (Input.attack && !p.veh) doAttack();

    /* pickups (on foot only) */
    if (!p.veh) {
      for (let i = G.drops.length - 1; i >= 0; i--) {
        const d = G.drops[i];
        if (dist(d.x, d.y, p.x, p.y) < 26) {
          addMat(d.item, d.qty);
          addText(d.x, d.y - 6, '+' + ITEMS[d.item].name, '#b7cf74');
          G.drops.splice(i, 1);
        }
      }
    }

    updateInteraction(dt);
  }

  function updateInteraction(dt) {
    const p = G.p;
    const actBtn = $('btnAct');
    const prompt = $('prompt');
    G.near = null;

    if (p.veh) {
      if (G.loot) { G.loot = null; const pr0 = $('prog'); if (pr0) pr0.hidden = true; }
      if (actBtn) { actBtn.classList.toggle('off', false); actBtn.textContent = '하차'; }
      if (prompt) { prompt.hidden = false; prompt.textContent = '운전 중 — 조이스틱으로 주행 · 하차 버튼 / E'; }
      if (Input.act && (p.vehCd || 0) <= 0 && !G.place) exitVehicle();
      return;
    }

    let best = null, bestD = 52;
    for (let i = 0; i < G.world.containers.length; i++) {
      const c = G.world.containers[i];
      if (c.looted) continue;
      const d = dist(c.x, c.y, p.x, p.y);
      if (d < bestD) { bestD = d; best = { kind: 'container', obj: c, label: (CONTAINERS[c.kind] || CONTAINERS.crate).name + ' 탐색' + (c.keyItem ? ' [핵심 물자]' : '') }; }
    }
    let lock = null, ld = 46;
    if (G.world.locks) {
      for (let i = 0; i < G.world.locks.length; i++) {
        const l = G.world.locks[i];
        if (l.open) continue;
        const d = dist(l.x, l.y, p.x, p.y);
        if (d < ld) { ld = d; lock = l; }
      }
    }
    let node = null, nd = 60;
    if (G.world.nodes) {
      for (let i = 0; i < G.world.nodes.length; i++) {
        const n = G.world.nodes[i];
        const d = dist(n.x, n.y, p.x, p.y);
        if (d < nd) { nd = d; node = n; }
      }
    }
    if (G.beacon && dist(G.beacon.x, G.beacon.y, p.x, p.y) < 46) {
      G.near = { kind: 'beacon', obj: G.beacon, label: beaconInfo(G.beacon.kind).act };
    } else if (G.mission && dist(G.mission.x, G.mission.y, p.x, p.y) < 48) {
      G.near = { kind: 'mission', obj: G.mission, label: '긴급 미션 — ' + G.mission.title + ' (' + Math.ceil(G.mission.t) + '초 남음)' };
    } else if (node) {
      G.near = { kind: 'escape', obj: node, label: '탈출 루트 — ' + ESCAPE_DEFS[node.kind].name };
    } else if (lock) {
      G.near = { kind: 'lock', obj: lock, label: (lockFastBy(lock) ? '잠긴 문 — 무소음 해제' : '잠긴 문 — 공구로 해제 (소음 주의)') };
    } else if (best) G.near = best;
    if ((p.vehCd || 0) <= 0) {
      let vc = null, vd = 26;
      for (let i = 0; i < G.world.cars.length; i++) {
        const c = G.world.cars[i];
        if (!c.drv) continue;
        const d = distToCar(c, p.x, p.y);
        if (d < vd) { vd = d; vc = c; }
      }
      if (vc && (!G.near || G.near.kind === 'container' || G.near.kind === 'vehicle')) {
        G.near = { kind: 'vehicle', obj: vc, label: (vc.armor ? '장갑 차량' : '자동차') + (vc.broken ? ' — 고장 (수리 필요)' : ' 탑승') };
      }
    }
    if (actBtn) {
      if (G.near) {
        if (G.near.kind === 'beacon') actBtn.textContent = beaconInfo(G.beacon.kind).short;
        else if (G.near.kind === 'vehicle') actBtn.textContent = G.near.obj.broken ? '점검' : '탑승';
        else if (G.near.kind === 'lock') actBtn.textContent = '해제';
        else if (G.near.kind === 'escape') actBtn.textContent = ESCAPE_DEFS[G.near.obj.kind].short;
        else if (G.near.kind === 'mission') actBtn.textContent = '확인';
        else actBtn.textContent = '탐색';
      }
      actBtn.classList.toggle('off', !G.near || G.place != null);
    }
    if (prompt) {
      if (G.near && !Input.act && !G.place) {
        prompt.hidden = false;
        prompt.textContent = G.near.label + '  ·  버튼을 누르고 있어라';
      } else prompt.hidden = true;
    }
    if (Input.act && G.near && !G.place) {
      if (!G.loot) G.loot = { t: 0, dur: interactDur(G.near), obj: G.near };
      G.loot.t += dt;
      const pr = $('prog'), pb = $('progBar');
      if (pr) pr.hidden = false;
      if (pb) pb.style.width = clamp(G.loot.t / G.loot.dur * 100, 0, 100) + '%';
      if (G.loot.t >= G.loot.dur) {
        const obj = G.loot.obj;
        const pr2 = $('prog'); if (pr2) pr2.hidden = true;
        G.loot = null;
        if (obj.kind === 'container') finishLoot(obj.obj);
        else if (obj.kind === 'beacon') resolveBeacon();
        else if (obj.kind === 'lock') openLock(obj.obj);
        else if (obj.kind === 'escape') tryEscape(obj.obj.kind);
        else if (obj.kind === 'mission') resolveMission();
        else if (obj.kind === 'vehicle') {
          if (obj.obj.broken) openPanel('veh');
          else enterVehicle(obj.obj);
        }
      }
    } else {
      if (G.loot) {
        G.loot = null;
        const pr = $('prog'); if (pr) pr.hidden = true;
      }
    }
  }

  function interactDur(near) {
    if (near.kind === 'container') return 1.15;
    if (near.kind === 'vehicle') return 0.35;
    if (near.kind === 'lock') {
      const fast = lockFastBy(near.obj);
      return fast ? 1.0 : 2.6;
    }
    if (near.kind === 'escape') return 1.6;
    if (near.kind === 'mission') return 1.8;
    if (near.kind === 'beacon') {
      const k = near.obj.kind;
      return k === 'trapped' ? 3.4 : k === 'rescue' ? 2.3 : k === 'supply' ? 1.6 : 1.2;
    }
    return 1.2;
  }

  function beaconInfo(kind) {
    if (kind === 'rescue') return { label: '생존자 신호', short: '구조', act: '생존자 구조', color: '#b7cf74', ring: 'rgba(183,207,116,' };
    if (kind === 'trapped') return { label: '고립 생존자 신호', short: '구조', act: '고립 생존자 구조 (위험)', color: '#f6c26a', ring: 'rgba(246,194,106,' };
    if (kind === 'supply') return { label: '보급 상자', short: '보급', act: '보급 상자 열기', color: '#ef8b3c', ring: 'rgba(239,139,60,' };
    return { label: '비품 보관함', short: '보급', act: '비품 보관함 열기', color: '#7fb2cd', ring: 'rgba(127,178,205,' };
  }

  const SURV_EFF = { infect: 'doctor', mechanic: 'mechanic', cook: 'cook', guard: 'guard', pharm: 'pharmacist', scav: 'scavenger', herb: 'herbalist', tool: 'toolmaker', scout: 'scout', stream: 'youtuber', driver: 'driver', police: 'police', counsel: 'counselor', lock: 'locksmith' };
  function hasMateEff(eff) {
    const want = SURV_EFF[eff] || eff;
    if (G.classId === want) return true;
    for (let i = 0; i < G.mates.length; i++) {
      if (G.mates[i].t === want) return true;
    }
    return false;
  }

  function nearFire() {
    const p = G.p;
    for (let i = 0; i < G.structs.length; i++) {
      const s = G.structs[i];
      if (s.hp > 0 && (s.t === 'campfire' || s.t === 'heater') && dist(p.x, p.y, s.x, s.y) < 135) return true;
    }
    return false;
  }

  function weaponDura(id) {
    const wp = WEAPONS[id];
    if (!wp || !wp.dura) return Infinity;
    if (G.dura[id] == null) G.dura[id] = wp.dura;
    return G.dura[id];
  }

  function activeVehicle() {
    if (G.p && G.p.veh) return G.p.veh;
    if (!G.p || !G.world) return null;
    let best = null, bd = 72;
    for (let i = 0; i < G.world.cars.length; i++) {
      const c = G.world.cars[i];
      if (!c.drv) continue;
      const d = distToCar(c, G.p.x, G.p.y);
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }

  function enterVehicle(c) {
    const p = G.p;
    if (c.broken) { toast('차체가 망가져 운행할 수 없다 — 차량 패널에서 수리 키트로 고쳐라', 'warn'); return; }
    p.veh = c; p.vehCd = 0.8;
    if (c.fuel > 0 && c.batt > 5) {
      c.engine = true;
      noisePulse(c.cx, c.cy, 380, 'engine');
      spawnReinforce(1, 500);
      toast('시동 — 엔진이 걸렸다 (연료 ' + fmt(c.fuel) + '% · 배터리 ' + fmt(c.batt) + '%) — 소음에 주의', 'good');
      Sfx.engine();
    } else {
      c.engine = false;
      toast('시동 불가 — ' + (c.fuel <= 0 ? '연료가 없다' : '배터리가 없다') + ' (차량 패널에서 보충)', 'warn');
    }
    p.x = c.cx; p.y = c.cy; p.face = c.ang; p.dashT = 0;
    if (G.loot) { G.loot = null; const pr = $('prog'); if (pr) pr.hidden = true; }
    saveRunSoon();
    renderPanelSoon();
  }

  function exitVehicle(force) {
    const p = G.p, c = p.veh;
    if (!c) return;
    p.veh = null;
    c.engine = false; c.spd = 0;
    /* AABB 반경 밖부터 24방향으로 넓혀 찾는다 — 회전한 차 옆에서도 차체 안에 남지 않게 */
    const baseR = Math.hypot(c.w, c.h) / 2 + p.r + 8;
    let placed = false;
    for (let extra = 0; extra <= 120 && !placed; extra += 16) {
      for (let k = 0; k < 24 && !placed; k++) {
        const a = c.ang + Math.PI / 2 + (k * Math.PI * 2) / 24;
        const tx = c.cx + Math.cos(a) * (baseR + extra);
        const ty = c.cy + Math.sin(a) * (baseR + extra);
        if (tx < 12 || ty < 12 || tx > WORLD - 12 || ty > WORLD - 12) continue;
        if (wallAt(tx, ty, p.r)) continue;
        if (blockedFor(tx, ty, p.r, false, c)) continue;
        if (circleRect(tx, ty, p.r, c)) continue;
        p.x = tx; p.y = ty; placed = true;
      }
    }
    if (!placed) {
      /* 차가 벽·다른 차에 완전히 둘러싸인 예외 상황: 차 충돌만 잠시 무시하고 탈출 */
      p.x = clamp(c.cx, 14, WORLD - 14); p.y = clamp(c.cy, 14, WORLD - 14);
      p.vehCd = 0.25;
      p.exitCar = c; p.exitT = 1.2;
      toast('좁은 곳이라 차 밖으로 빠져나온다', 'warn');
    } else {
      p.vehCd = 0.8;
    }
    p.face = c.ang;
    if (!force && placed) toast('하차했다');
    saveRunSoon();
    renderPanelSoon();
  }

  function breakVehicle(c) {
    c.hull = 0; c.broken = true; c.engine = false; c.spd = 0;
    toast('차량이 망가졌다 — 강제 하차! 수리 키트로 고쳐야 다시 탄다', 'warn');
    addShake(9); Sfx.die();
    if (G.p.veh === c) {
      exitVehicle(true);
      hurtPlayer(14, 0);
    }
    renderPanelSoon();
  }

  function toggleEngine(c) {
    if (c.broken) { toast('차체가 망가져 시동할 수 없다', 'warn'); return; }
    if (c.engine) { c.engine = false; c.spd = 0; toast('시동을 껐다'); return; }
    if (c.fuel <= 0) { toast('연료가 없다 — 연료통을 사용하라', 'warn'); return; }
    if (c.batt <= 5) { toast('배터리가 부족하다 — 가방의 배터리를 넣어라', 'warn'); return; }
    c.engine = true;
    noisePulse(c.cx, c.cy, 380, 'engine');
    spawnReinforce(1, 500);
    toast('시동 — 엔진 소리가 좀비를 부른다!', 'good');
    Sfx.engine();
  }

  function driveVehicle(dt) {
    const p = G.p, c = p.veh;
    if (!c || c.broken) { p.veh = null; return; }
    const ax = Input.mx, ay = Input.my;
    const mag = Math.min(1, Math.hypot(ax, ay));
    const night = G.phase !== 'day';
    if (c.engine) {
      if (mag > 0.15) {
        const target = Math.atan2(ay, ax);
        const diff = angDiff(target, c.ang);
        const turn = 3.2 * dt * (0.55 + Math.min(1, c.spd / 140) * 0.65) * (CD().vehHandling || 1);
        c.ang += clamp(diff, -turn, turn);
        c.spd = clamp(c.spd + 300 * dt * mag * (CD().vehHandling || 1), 0, 250);
      } else {
        c.spd = Math.max(0, c.spd - 300 * dt);
      }
      if (c.spd > 0) {
        const nx = c.cx + Math.cos(c.ang) * c.spd * dt;
        const ny = c.cy + Math.sin(c.ang) * c.spd * dt;
        if (blockedFor(nx, ny, 20, false, c)) {
          if (c.spd > 70) {
            c.hull -= c.spd * 0.03 * (trusted('driver') ? 0.6 : 1) * (c.armor ? 0.7 : 1);
            addShake(4); Sfx.crunch();
            addParts(nx, ny, 5, '#8b939a', 110, 2.2);
            toast('충돌 — 차체 ' + fmt(Math.max(0, c.hull)) + '%', 'warn');
            if (c.hull <= 0) { breakVehicle(c); return; }
          }
          c.spd = 0;
        } else {
          c.cx = nx; c.cy = ny;
          syncCarAABB(c);
          /* ram zombies */
          for (let i = G.zombies.length - 1; i >= 0; i--) {
            const z = G.zombies[i];
            if (dist(z.x, z.y, c.cx, c.cy) > 24 + z.r) continue;
            if (c.spd < 45) continue;
            const dmg = 26 + c.spd * 0.42;
            damageZombie(z, dmg, 240 + c.spd * 0.9, c.ang, { bleed: 1 });
            addShake(z.type === 'brute' ? 4 : 1.6);
            Sfx.crunch();
            c.hull -= z.type === 'brute' ? 12 : 2.5;
            c.spd *= z.type === 'brute' ? 0.6 : 0.9;
            if (c.hull <= 0) { breakVehicle(c); return; }
          }
        }
      }
      /* fuel & battery */
      if (c.spd > 8) c.fuel -= dt * (0.9 + (c.spd / 250) * 0.7) * (hasMateEff('mechanic') ? 0.65 : 1) * fuelMulOf();
      c.batt -= dt * (night ? 0.38 : 0.1);
      if (c.fuel <= 0) { c.fuel = 0; c.engine = false; c.spd = 0; toast('연료가 다 떨어졌다 — 엔진 정지', 'warn'); }
      else if (c.batt <= 0) { c.batt = 0; c.engine = false; c.spd = 0; toast('배터리가 방전됐다 — 엔진 정지', 'warn'); }
      /* engine noise draws zombies to the car */
      if (c.engine) {
        p.noise = Math.max(p.noise, 280 + c.spd * 0.6);
        attractZombies(c.cx, c.cy, 300 + c.spd * 0.4, 4);
        G.carNoiseT = (G.carNoiseT || 0) - dt;
        if (G.carNoiseT <= 0) {
          G.carNoiseT = 0.65;
          noisePulse(c.cx, c.cy, 280 + c.spd * 1.5, 'engine');
          if (c.spd > 30) {
            G.carReinfT = (G.carReinfT || 0) - 0.65;
            if (G.carReinfT <= 0) {
              G.carReinfT = 2.2;
              spawnReinforce(c.spd > 160 ? 2 : 1, 520);
              if (!G.lastCarToast || G.t - G.lastCarToast > 8) { G.lastCarToast = G.t; toast('엔진 소음 — 도로 쪽으로 좀비들이 몰려온다', 'warn'); }
            }
          }
        }
      }
    } else {
      c.spd = 0;
    }
    p.x = c.cx; p.y = c.cy;
    p.face = c.ang;
    p.moving = c.spd > 10;
    p.dashT = 0;
  }

  function vehAction(kind) {
    const c = activeVehicle();
    if (!c) { toast('근처에 운전 가능한 차량이 없다', 'warn'); return; }
    const p = G.p;
    if (kind === 'exit') { if (p.veh === c) exitVehicle(); closePanel(); return; }
    if (kind === 'engine') {
      if (p.veh !== c) { toast('탑승한 상태에서만 시동할 수 있다', 'warn'); return; }
      toggleEngine(c);
    } else if (kind === 'fuel') {
      if ((G.inv.fuel || 0) <= 0) { toast('연료통이 없다 — 제작 탭(차량)에서 만들어라', 'warn'); return; }
      if (c.fuel >= 100) { toast('연료가 가득 차 있다'); return; }
      G.inv.fuel--;
      c.fuel = clamp(c.fuel + 45, 0, 100);
      toast('주유 완료 — 연료 ' + fmt(c.fuel) + '%', 'good');
      if (p.veh === c && !c.engine && c.fuel > 0 && c.batt > 5) toggleEngine(c);
    } else if (kind === 'batt') {
      if ((G.inv.battery || 0) <= 0) { toast('배터리가 없다', 'warn'); return; }
      if (c.batt >= 100) { toast('배터리가 충분하다'); return; }
      G.inv.battery--;
      c.batt = clamp(c.batt + 40, 0, 100);
      toast('배터리 교체 — 배터리 ' + fmt(c.batt) + '%', 'good');
    } else if (kind === 'repair') {
      if ((G.inv.repairkit || 0) <= 0) { toast('수리 키트가 없다 — 제작 탭(차량)에서 만들어라', 'warn'); return; }
      if (c.hull >= c.hullMax) { toast('차체가 멀쩡하다'); return; }
      G.inv.repairkit--;
      const add = (hasMateEff('mechanic') ? 80 : 55) * (trusted('mechanic') ? 1.25 : 1);
      c.hull = clamp(c.hull + add, 0, c.hullMax);
      if (c.hull > 0) c.broken = false;
      toast('차체 수리 — 차체 ' + fmt(c.hull) + '%', 'good');
      Sfx.build();
    } else if (kind === 'armor') {
      if (c.armor) { toast('이미 장갑이 장착되어 있다'); return; }
      if ((G.inv.armorkit || 0) <= 0) { toast('차량 장갑 키트가 없다 — 제작(탈출) 또는 정비소에서 얻어라', 'warn'); return; }
      G.inv.armorkit--; c.armor = true; c.hullMax = 160; c.hull = Math.min(c.hullMax, c.hull + 40);
      toast('차량 장갑 장착 — 차체 최대 160', 'good');
      addJournal('차량에 장갑을 둘렀다 — 봉쇄선 돌파 준비.', 'good');
      Sfx.build();
    } else if (kind === 'trunk') {
      if (!c.cargo) { toast('트렁크는 이미 비었다'); return; }
      c.cargo = false;
      const names = [];
      for (let r = 0; r < 2; r++) {
        const items = rollLoot('park');
        for (let i = 0; i < items.length; i++) { addMat(items[i].k, items[i].n); names.push(ITEMS[items[i].k].name + ' ' + items[i].n); }
      }
      toast('트렁크 → ' + names.join(', '), 'good');
      Sfx.loot();
    }
    saveRunSoon();
    renderPanel();
  }

  function repairWeapon() {
    const id = G.w.melee, wp = WEAPONS[id];
    if (!wp || !wp.dura) { toast('수리할 근접 무기가 없다', 'warn'); return; }
    const cur = weaponDura(id);
    if (cur >= wp.dura) { toast('내구도가 가득하다'); return; }
    const tmk = G.classId === 'toolmaker' || hasMateEff('tool');
    const needS = tmk ? 1 : 2, needP = tmk ? 1 : 2;
    if ((G.inv.scrap || 0) < needS || (G.inv.parts || 0) < needP) { toast('고철 ' + needS + ' · 부품 ' + needP + '가 필요하다', 'warn'); return; }
    G.inv.scrap -= needS; G.inv.parts -= needP;
    G.dura[id] = wp.dura;
    Sfx.build();
    toast(wp.name + ' 수리 완료 — 내구도 회복', 'good');
    saveRunSoon();
    renderPanel();
  }

  function restAtBase() {
    const p = G.p;
    if (G.phase !== 'night') { toast('밤에만 거점에서 밤을 넘길 수 있다', 'warn'); return; }
    if (G.base.broken) { toast('거점이 무너져 휴식할 수 없다', 'warn'); return; }
    if (dist(p.x, p.y, G.base.x, G.base.y) > 150) { toast('거점 안에 있어야 휴식할 수 있다', 'warn'); return; }
    const raidChance = clamp(0.28 + G.day * 0.035, 0, 0.72);
    const raided = Math.random() < raidChance;
    const total = Math.max(1, CYCLE - G.clock);
    const span = raided ? total * 0.3 : total;
    let t = 0;
    while (t < span) {
      const step = Math.min(2, span - t);
      t += step;
      G.clock += step;
      p.hunger = clamp(p.hunger - step * 0.07, 0, 100);
      p.thirst = clamp(p.thirst - step * 0.09, 0, 100);
      p.hp = clamp(p.hp + step * 0.28, 0, p.hpMax);
      p.warmth = clamp(p.warmth + step * 0.5, 0, 100);
      if (G.clock >= CYCLE) {
        G.clock -= CYCLE;
        G.day++;
        G.phase = 'day';
        onDawn();
        break;
      }
    }
    p.stam = p.stamMax;
    p.bleed = p.bleed > 0 ? Math.max(0, p.bleed - span) : 0;
    closePanel();
    if (raided) {
      const n = Math.min(18, 4 + G.day * 2);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, rr = 150 + Math.random() * 110;
        const z = spawnZombie(clamp(G.base.x + Math.cos(a) * rr, 40, WORLD - 40), clamp(G.base.y + Math.sin(a) * rr, 40, WORLD - 40), zombieType());
        if (z) { z.aggroT = 30; z.mode = 'base'; }
      }
      G.base.hp = Math.max(1, G.base.hp - G.base.maxhp * 0.08);
      toast('휴식 중 습격! 거점을 방어해라 — 좀비 ' + n + '마리', 'warn');
      addShake(7);
      Sfx.wave();
      startDefense(Math.min(22, 12 + G.day));
    } else {
      toast('거점에서 휴식 — 체력을 회복하고 밤을 넘겼다', 'good');
    }
    if (Math.random() < 0.25) G.pendingTrouble = true;
    saveRun();
    updateHud();
  }

  function updateWeather(dt) {
    const w = G.weather;
    w.t -= dt;
    if (w.t > 0) return;
    const night = G.phase !== 'day';
    const opts = night ? ['clear', 'rain', 'rain', 'fog', 'cold', 'cold'] : ['clear', 'clear', 'rain', 'fog', 'cold'];
    let k = opts[(Math.random() * opts.length) | 0];
    if (k === w.kind) k = opts[(Math.random() * opts.length) | 0];
    w.kind = k;
    w.t = 70 + Math.random() * 70;
    if (k === 'rain') toast('비가 내리기 시작한다 — 체온 하강 주의', 'warn');
    else if (k === 'fog') toast('안개가 끼었다 — 시야가 좁아진다', 'warn');
    else if (k === 'cold') toast('한파가 몰아친다 — 체온이 빨리 떨어진다', 'warn');
    else toast('날씨가 맑아졌다');
  }

  function doAttack() {
    const p = G.p;
    if (p.veh) return;
    if (G.w.cur === 'gun') return doShoot();
    if (G.w.cur === 'throw') return doThrow();
    const wp = WEAPONS[G.w.melee];
    if (p.atkCd > 0) return;
    if (p.stam < wp.stam) { if (Math.random() < 0.1) toast('기력이 부족하다', 'warn'); return; }
    p.atkCd = wp.cd; p.stam -= wp.stam; p.swingT = 0.18;
    G.lastCombatAt = G.t;
    G.stats.melee++;
    if (wp.shock) Sfx.zap(); else Sfx.swing();
    /* melee weapon durability */
    if (wp.dura) {
      const left = weaponDura(G.w.melee) - 1;
      G.dura[G.w.melee] = left;
      if (left <= 0) {
        toast(wp.name + ' — 내구도 소진, 부서졌다', 'warn');
        G.w.owned.melee = G.w.owned.melee.filter((x) => x !== G.w.melee);
        G.w.melee = 'fist'; G.w.cur = 'melee';
        updateWeaponBtn();
        renderPanelSoon();
      }
    }
    const atkMul = meleeMulOf() * (p.buffs.atk ? 1 + p.buffs.atk.v : 1) * (p.warmth < 20 ? 0.85 : 1);
    noisePulse(p.x, p.y, 90 * (CD().noiseMul || 1), 'melee');
    const dmg = wp.dmg * atkMul;
    let hit = 0;
    const fx = { bleed: wp.bleed || 0, stun: wp.stun || 0, shock: wp.shock || false };
    for (let i = G.zombies.length - 1; i >= 0; i--) {
      const z = G.zombies[i];
      const d = dist(z.x, z.y, p.x, p.y);
      if (d > wp.range + z.r) continue;
      const ang = Math.atan2(z.y - p.y, z.x - p.x);
      if (Math.abs(angDiff(ang, p.face)) > wp.arc / 2) continue;
      damageZombie(z, dmg, wp.knock, ang, fx);
      hit++;
    }
    if (hit) {
      G.hitstop = 0.055; addShake(2.2); Sfx.hit();
      /* melee combo: three hits in a row end with a heavy finisher */
      p.combo = (p.combo || 0) + 1;
      p.comboT = 1.8;
      if (p.combo >= 3) {
        for (let i = G.zombies.length - 1; i >= 0; i--) {
          const z = G.zombies[i];
          const d = dist(z.x, z.y, p.x, p.y);
          if (d > wp.range + 10 + z.r) continue;
          const ang = Math.atan2(z.y - p.y, z.x - p.x);
          if (Math.abs(angDiff(ang, p.face)) > wp.arc / 2 + 0.1) continue;
          damageZombie(z, dmg * 0.7, wp.knock * 1.5, ang, { bleed: wp.bleed || 0, stun: Math.max(0.5, wp.stun || 0), shock: false });
        }
        addText(p.x, p.y - 28, '연속 마무리 강타!', '#ef8b3c');
        addShake(4); Sfx.crunch();
        addParts(p.x + Math.cos(p.face) * 24, p.y + Math.sin(p.face) * 24, 6, '#f6c26a', 130, 2.4);
        p.combo = 0; p.comboT = 0;
      } else if (p.combo === 2) {
        addText(p.x, p.y - 24, '연속 타격 2', '#b7cf74');
      }
    }
    p.noise = Math.max(p.noise, 240 * (CD().noiseMul || 1));
    attractZombies(p.x, p.y, 140 * (CD().noiseMul || 1), 2);
  }

  function aimTarget(range, cone) {
    const p = G.p;
    let best = null, bd = range;
    for (let i = 0; i < G.zombies.length; i++) {
      const z = G.zombies[i];
      const d = dist(z.x, z.y, p.x, p.y);
      if (d > bd) continue;
      const ang = Math.atan2(z.y - p.y, z.x - p.x);
      if (Math.abs(angDiff(ang, p.face)) > cone) continue;
      best = z; bd = d;
    }
    if (best) p.face = Math.atan2(best.y - p.y, best.x - p.x);
    return best;
  }

  function rayBlocked(x1, y1, x2, y2) {
    const d = dist(x1, y1, x2, y2), steps = Math.ceil(d / 18);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (tileAt(lerp(x1, x2, t), lerp(y1, y2, t)) === T.WALL) return true;
    }
    return false;
  }
  function hitscan(x, y, ang, range, dmg, kind, opts) {
    opts = opts || {};
    const pierce = opts.pierce || 1;
    const cs = Math.cos(ang), sn = Math.sin(ang);
    const cands = [];
    for (let i = 0; i < G.zombies.length; i++) {
      const z = G.zombies[i];
      const dx = z.x - x, dy = z.y - y;
      const t = dx * cs + dy * sn;
      if (t < 0 || t > range) continue;
      const hx = x + cs * t, hy = y + sn * t;
      if (dist(hx, hy, z.x, z.y) > z.r + 3) continue;
      if (rayBlocked(x, y, hx, hy)) continue;
      cands.push({ z: z, t: t });
    }
    cands.sort((a, b) => a.t - b.t);
    const n = Math.min(pierce, cands.length);
    let bt = n ? cands[n - 1].t : range;
    const knockAmt = opts.knock || 130;
    for (let i = 0; i < n; i++) {
      const c = cands[i];
      if (i > 0) addText(c.z.x, c.z.y - c.z.r - 8, '관통', '#f6e0a8');
      damageZombie(c.z, dmg, knockAmt, ang, { bleed: opts.bleed || 0, ranged: true });
    }
    const ex = x + cs * bt, ey = y + sn * bt;
    G.bullets.push({ x1: x, y1: y, x2: ex, y2: ey, life: 0.09, kind: kind || 'shot' });
    if (Math.random() < 0.6) addParts(x + cs * 16, y + sn * 16, 1, '#ffd9a0', 60, 1.6);
    return n ? cands[0].z : null;
  }

  function doShoot() {
    const p = G.p, wp = WEAPONS[G.w.gun];
    if (!wp || p.atkCd > 0) return;
    const ammoKey = wp.ammo || 'ammo';
    if ((G.inv[ammoKey] || 0) <= 0) {
      p.atkCd = 0.45;
      Sfx.reload();
      toast((ammoKey === 'bolt' ? '석궁 화살' : '탄약') + '이 없다 — ' + (ammoKey === 'bolt' ? '제작 탭에서 화살을 만들어라' : '경찰서나 공구함을 뒤져라'), 'warn');
      return;
    }
    aimTarget(wp.range, 0.9);
    G.inv[ammoKey]--;
    G.lastCombatAt = G.t;
    G.stats.shots++;
    p.atkCd = wp.cd;
    p.stam = Math.max(0, p.stam - 1.5);
    const atkMul = (p.buffs.atk ? 1 + p.buffs.atk.v : 1) * (CD().gunMul || 1);
    const spreadMul = CD().aimMul || 1;
    const muzzleX = p.x + Math.cos(p.face) * 18, muzzleY = p.y + Math.sin(p.face) * 18;
    if (wp.pellets) {
      Sfx.shotgun();
      addShake(6);
      for (let i = 0; i < wp.pellets; i++) {
        const a = p.face + (Math.random() - 0.5) * wp.spread * 2 * spreadMul;
        hitscan(muzzleX, muzzleY, a, wp.range, wp.dmg * atkMul, 'pellet', { pierce: 1 });
      }
    } else {
      if (wp.noise >= 1000) { Sfx.boom(); addShake(5); }
      else if (wp.ammo === 'bolt') { Sfx.reload(); addShake(1.2); }
      else { Sfx.shot(); addShake(3.4); }
      const a = p.face + (Math.random() - 0.5) * wp.spread * 2 * spreadMul;
      hitscan(muzzleX, muzzleY, a, wp.range, wp.dmg * atkMul, 'shot', { pierce: wp.pierce || 1, knock: wp.knock || 130 });
    }
    addParts(muzzleX, muzzleY, 3, '#ffe0a8', 80, 2);
    const nrad = wp.noise * (CD().noiseMul || 1);
    p.noise = nrad;
    attractZombies(p.x, p.y, nrad, 8);
    noisePulse(muzzleX, muzzleY, nrad, 'gun');
    spawnReinforce(wp.noise >= 1000 ? 3 : wp.noise >= 800 ? 2 : 1, 520);
    if (!G.lastNoiseToast || G.t - G.lastNoiseToast > 4) {
      G.lastNoiseToast = G.t;
      toast('총성! — 소음 파동이 퍼지며 좀비들이 몰려온다', 'warn');
    }
  }

  function doThrow() {
    const p = G.p;
    if (p.atkCd > 0) return;
    if ((G.inv.molotov || 0) <= 0) { toast('화염병이 없다 — 물병·천·화학약품으로 제작', 'warn'); p.atkCd = 0.5; return; }
    G.inv.molotov--;
    G.lastCombatAt = G.t;
    p.atkCd = 0.7;
    aimTarget(300, 0.7);
    const tx = p.x + Math.cos(p.face) * 170, ty = p.y + Math.sin(p.face) * 170;
    G.bullets.push({ x1: p.x, y1: p.y, x2: tx, y2: ty, life: 0.18, kind: 'throw' });
    setTimeout(() => {
      if (G.screen !== 'game') return;
      G.fires.push({ x: tx, y: ty, r: 62, life: 3.4, maxlife: 3.4, tick: 0 });
      addParts(tx, ty, 8, '#e2793a', 140, 3);
      Sfx.crunch();
      attractZombies(tx, ty, 420, 6);
    }, 180);
  }

  /* ------------------------------------------------------------ zombies */
  function updateZombies(dt) {
    const p = G.p;
    const night = G.phase === 'night';
    const wmul = (WEATHER[G.weather.kind] || WEATHER.clear).zspd;
    for (let i = 0; i < G.zombies.length; i++) {
      const z = G.zombies[i];
      z.atk = Math.max(0, z.atk - dt);
      z.stun = Math.max(0, z.stun - dt);
      z.flash = Math.max(0, z.flash - dt * 4);
      z.aggroT = Math.max(0, z.aggroT - dt);
      /* bleeding damage over time */
      if (z.bleed > 0) {
        z.bleed -= dt;
        z.bleedT = (z.bleedT || 0) - dt;
        if (z.bleedT <= 0) {
          z.bleedT = 0.55;
          z.hp -= 3 + G.day * 0.5;
          addParts(z.x, z.y, 2, '#8e2418', 50, 1.8);
          if (z.hp <= 0) { killZombie(z, Math.random() * TAU); continue; }
        }
      }
      const dBase = dist(z.x, z.y, G.base.x, G.base.y);
      const dP = dist(z.x, z.y, p.x, p.y);
      /* special zombie behaviours */
      if (z.type === 'charger') {
        z.rushCd = Math.max(0, (z.rushCd || 0) - dt);
        if (z.windup > 0) {
          z.windup -= dt;
          if (z.windup <= 0) { z.rushT = 0.5; z.rushAng = Math.atan2(p.y - z.y, p.x - z.x); }
        } else if (z.rushT > 0) {
          z.rushT -= dt;
          if (z.rushT <= 0) z.rushCd = 2.2 + Math.random() * 1.5;
        } else if (z.rushCd <= 0 && z.stun <= 0 && dP < 300 && dP > 40) {
          z.windup = 0.65; z.rushAng = Math.atan2(p.y - z.y, p.x - z.x);
          Sfx.groan();
        }
      } else if (z.type === 'screamer') {
        z.screamCd = Math.max(0, (z.screamCd || 0) - dt);
        z.screamT = Math.max(0, (z.screamT || 0) - dt);
        if (z.screamCd <= 0 && z.stun <= 0 && dP < 420) {
          z.screamCd = 6 + Math.random() * 4; z.screamT = 0.8;
          Sfx.tone(1500, 0.35, 'sawtooth', 0.12, 900);
          addText(z.x, z.y - z.r - 10, '비명!', '#e08fd0');
          attractZombies(z.x, z.y, 460, 6);
        }
      }
      /* base defence: horde members that cannot see the player go for the base */
      const target = (z.mode === 'base' && dP > 260) ? { x: G.base.x, y: G.base.y } : { x: p.x, y: p.y };
      const dT = dist(z.x, z.y, target.x, target.y);
      const aggroRange = night ? 460 : 320;
      const chase = z.aggroT > 0 || dP < aggroRange || (z.mode === 'base' && dBase > 60);

      let mvx = 0, mvy = 0;
      if (chase && z.stun <= 0) {
        if (z.type === 'charger' && z.rushT > 0) {
          mvx = Math.cos(z.rushAng) * 330; mvy = Math.sin(z.rushAng) * 330;
          z.face = z.rushAng;
        } else if (z.type === 'charger' && z.windup > 0) {
          const ang = Math.atan2(target.y - z.y, target.x - z.x);
          z.face = lerp(z.face, ang, 0.2);
        } else {
          const ang = Math.atan2(target.y - z.y, target.x - z.x) + Math.sin(G.t * 1.4 + z.seed * 9) * 0.12;
          mvx = Math.cos(ang) * z.spd * wmul;
          mvy = Math.sin(ang) * z.spd * wmul;
          z.face = lerp(z.face, ang, 0.2);
        }
      } else {
        z.wt -= dt;
        if (z.wt <= 0) { z.wT = 0; z.wander = Math.random() * TAU; z.wt = 1.5 + Math.random() * 3; }
        mvx = Math.cos(z.wander) * z.spd * 0.26 * wmul;
        mvy = Math.sin(z.wander) * z.spd * 0.26 * wmul;
        z.face = lerp(z.face, z.wander, 0.05);
      }

      /* knockback impulse decays */
      const nx = z.x + (z.vx + mvx) * dt;
      const ny = z.y + (z.vy + mvy) * dt;
      z.vx *= 0.86; z.vy *= 0.86;

      const solid = structSolidAt(nx, ny, z.r);
      if (solid && chase) {
        /* chew through the barricade */
        if (z.atk <= 0) {
          z.atk = 0.85;
          solid.hp -= z.type === 'brute' ? 34 : 13;
          addParts(solid.x, solid.y, 2, '#a9784a', 70, 2);
          if (solid.hp <= 0) { toast(STRUCTS[solid.t].name + '이(가) 부서졌다', 'warn'); addShake(4); }
        }
      } else if (!blockedFor(nx, ny, z.r, true)) {
        z.x = nx; z.y = ny;
      } else if (!blockedFor(nx, z.y, z.r, true)) {
        z.x = nx;
      } else if (!blockedFor(z.x, ny, z.r, true)) {
        z.y = ny;
      } else if (z.rushT > 0) {
        z.rushT = 0; z.stun = Math.max(z.stun, 0.9); z.rushCd = 2.5;
        addText(z.x, z.y - z.r - 8, '벽에 충돌', '#f6c26a');
        addParts(z.x, z.y, 4, '#8b939a', 90, 2);
      } else if (z.rushT > 0) {
        z.rushT = 0; z.stun = Math.max(z.stun, 0.9); z.rushCd = 2.5;
      }
      z.x = clamp(z.x, z.r, WORLD - z.r);
      z.y = clamp(z.y, z.r, WORLD - z.r);

      /* reach the base core */
      if (!G.base.broken && dBase < 46 && night && z.atk <= 0) {
        z.atk = 1.1;
        G.base.hp -= (z.type === 'brute' ? 16 : z.type === 'charger' && z.rushT > 0 ? 12 : 6) * (hasMateEff('guard') ? 0.8 : 1);
        addParts(G.base.x, G.base.y, 3, '#c9c2aa', 70, 2);
        if (G.base.hp <= 0) breakBase();
      }

      /* attack the player — or the car they are riding in */
      if (p.veh) {
        if (dP < z.r + 22 && z.atk <= 0 && z.stun <= 0) {
          z.atk = 0.9;
          G.lastCombatAt = G.t;
          const v = p.veh;
          v.hull -= z.type === 'brute' ? 8 : 2.4;
          addParts(p.x, p.y, 3, '#8b939a', 80, 2);
          addShake(1.5);
          Sfx.hit();
          if (v.hull <= 0) breakVehicle(v);
        }
      } else if (dP < z.r + p.r + 4 && z.atk <= 0 && z.stun <= 0) {
        z.atk = 0.9;
        let zd = z.dmg;
        if (z.type === 'charger' && z.rushT > 0) { zd *= 1.6; z.rushT = 0; z.rushCd = 2.4; addShake(4); }
        hurtPlayer(zd, z.infect);
      }
    }
  }

  function breakBase() {
    G.base.hp = 0;
    G.base.broken = true;
    if (G.mates.length) {
      toast('거점이 무너졌다 — 동료 ' + G.mates.length + '명을 잃었다', 'warn');
      G.mates = [];
    } else {
      toast('거점이 무너졌다 — 새벽에 응급 복구된다', 'warn');
    }
    for (let i = 0; i < G.structs.length; i++) G.structs[i].hp = Math.max(0, G.structs[i].hp * 0.3);
    addShake(10);
    Sfx.wave();
    syncMates();
  }

  /* -------------------------------------------------------- structures */
  function updateStructs(dt) {
    const p = G.p;
    for (let i = 0; i < G.structs.length; i++) {
      const s = G.structs[i];
      if (s.hp <= 0) continue;
      s.cd = Math.max(0, (s.cd || 0) - dt);
      if (s.t === 'trap') {
        for (let j = 0; j < G.zombies.length; j++) {
          const z = G.zombies[j];
          if (dist(z.x, z.y, s.x, s.y) < 24) {
            if (!z.trapCd || z.trapCd <= 0) {
              z.trapCd = 1.1;
              const tdmg = 26 * (hasMateEff('herb') ? 1.6 : 1);
              z.hp -= tdmg;
              if (hasMateEff('herb')) z.bleed = Math.max(z.bleed || 0, 2.4);
              z.flash = 0.6;
              s.hp -= 4;
              addParts(z.x, z.y, 3, '#5c1610', 90, 2);
              if (z.hp <= 0) killZombie(z, 0);
            }
          }
        }
      } else if (s.t === 'turret') {
        if (G.inv.ammo > 0 && s.cd <= 0) {
          let best = null, bd = 320;
          for (let j = 0; j < G.zombies.length; j++) {
            const z = G.zombies[j];
            const d = dist(z.x, z.y, s.x, s.y);
            if (d < bd) { bd = d; best = z; }
          }
          if (best) {
            const gd = hasMateEff('guard');
            s.cd = (gd ? 0.48 : 0.7) * (trusted('guard') ? 0.8 : 1);
            s.aim = Math.atan2(best.y - s.y, best.x - s.x);
            G.inv.ammo--;
            const a = s.aim + (Math.random() - 0.5) * 0.12;
            const tmul = (gd ? 23 : 17) * (trusted('toolmaker') ? 1.25 : 1);
            hitscan(s.x, s.y, a, 340, tmul, 'pellet');
            Sfx.shot();
          }
        }
      } else if (s.t === 'campfire') {
        s.hp -= dt * 0.6 * (hasMateEff('cook') ? 0.7 : 1) * (CD().fireSave ? 0.7 : 1);
      } else if (s.t === 'heater') {
        s.hp -= dt * 0.12;
      }
    }
    for (let i = G.zombies.length - 1; i >= 0; i--) {
      const z = G.zombies[i];
      if (z.trapCd != null) z.trapCd = Math.max(0, z.trapCd - dt);
    }
    G.structs = G.structs.filter((s) => s.hp > 0);
  }

  function updateFires(dt) {
    for (let i = G.fires.length - 1; i >= 0; i--) {
      const f = G.fires[i];
      f.life -= dt;
      f.tick -= dt;
      if (f.tick <= 0) {
        f.tick = 0.4;
        for (let j = G.zombies.length - 1; j >= 0; j--) {
          const z = G.zombies[j];
          if (dist(z.x, z.y, f.x, f.y) < f.r + z.r * 0.5) damageZombie(z, 8, 20, Math.atan2(z.y - f.y, z.x - f.x));
        }
        if (G.p && dist(G.p.x, G.p.y, f.x, f.y) < f.r * 0.8) hurtPlayer(1.6, 0);
      }
      if (f.life <= 0) G.fires.splice(i, 1);
    }
  }

  function updateParticles(dt) {
    for (let i = G.parts.length - 1; i >= 0; i--) {
      const q = G.parts[i];
      q.life -= dt;
      q.x += q.vx * dt; q.y += q.vy * dt;
      q.vx *= 0.94; q.vy *= 0.94;
      if (q.text) q.vy += dt * 12;
      if (q.life <= 0) G.parts.splice(i, 1);
    }
    for (let i = G.bullets.length - 1; i >= 0; i--) {
      G.bullets[i].life -= dt;
      if (G.bullets[i].life <= 0) G.bullets.splice(i, 1);
    }
    G.shake = Math.max(0, G.shake - dt * 26);
    G.dmgFlash = Math.max(0, G.dmgFlash - dt * 2.2);
    if (G.noiseRings && G.noiseRings.length) {
      for (let i = G.noiseRings.length - 1; i >= 0; i--) {
        G.noiseRings[i].life -= dt;
        if (G.noiseRings[i].life <= 0) G.noiseRings.splice(i, 1);
      }
    }
    for (let i = 0; i < G.decals.length; i++) G.decals[i].a = Math.max(0.12, G.decals[i].a - dt * 0.012);
  }

  /* ---------------------------------------------------------- clock/events */
  function onNightfall() {
    G.phase = 'night';
    G.lastHordeDay = G.day;
    const size = Math.min(34, 7 + G.day * 3);
    toast('밤이 왔다 — 호드 ' + size + '마리 접근', 'warn');
    Sfx.wave();
    for (let i = 0; i < size; i++) {
      const a = Math.random() * TAU, r = 520 + Math.random() * 240;
      const x = clamp(G.p.x + Math.cos(a) * r, 40, WORLD - 40);
      const y = clamp(G.p.y + Math.sin(a) * r, 40, WORLD - 40);
      const z = spawnZombie(x, y, zombieType());
      if (z) { z.aggroT = 26; z.mode = Math.random() < 0.35 ? 'base' : 'player'; }
    }
    addShake(4);
    if (G.day % 3 === 0) startDefense(Math.min(34, 22 + G.day * 1.5), '밤의 대형 웨이브');
    addJournal('밤이 왔다 — 호드 ' + size + '마리가 접근한다.', 'warn');
  }
  function onDawn() {
    G.phase = 'day';
    toast('D+' + G.day + ' — 해가 떴다. 살아 있다.', 'good');
    if (G.base.broken) {
      G.base.broken = false;
      G.base.hp = Math.round(G.base.maxhp * 0.45);
      toast('거점을 응급 복구했다', 'good');
    } else {
      G.base.hp = Math.min(G.base.maxhp, G.base.hp + 40);
    }
    for (let i = 0; i < G.mates.length; i++) G.mates[i].hp = 100;
    if (hasMateEff('pharm')) {
      addMat('med', 1);
      if (G.day % 2 === 0) addMat('antibiot', 1);
      toast('약사가 약을 만들었다 — 구급약 +1' + (G.day % 2 === 0 ? ', 항생제 +1' : ''), 'good');
    }
    if (G.mates.length) { gMorale(2); addJournal('D+' + G.day + ' — 해가 떴다. 함께 살아 있다.', 'good'); }
    if (trusted('counselor')) { gTension(-5); gMorale(2); }
    if (G.mates.some((m) => m.t === 'youtuber')) { addMat('battery', 1); }
    if (hasMateEff('scout')) {
      const nx = G.world.zones.filter((z) => z.id !== 'safe' && G.visited.indexOf(z.id) < 0)[0];
      if (nx) addJournal('정찰 보고 — 다음 목표: ' + nx.name, 'story');
    }
    if (G.day >= 2 && !G.mission && Math.random() < 0.55) G.pendingMission = true;
    if (Math.random() < 0.2) G.pendingTrouble = true;
  }

  function updateClock(dt) {
    const before = G.phase;
    G.clock += dt;
    if (G.clock >= CYCLE) {
      G.clock -= CYCLE;
      G.day++;
      G.phase = 'day';
      onDawn();
      saveRun();
    } else {
      G.phase = phaseOf(G.clock);
      if (before !== 'night' && G.phase === 'night') onNightfall();
    }
    G.elapsed += dt;
  }

  function updateBeacon(dt) {
    G.eventT -= dt;
    if (!G.beacon && G.eventT <= 0) {
      G.eventT = 75 + Math.random() * 55;
      const canRescue = G.mates.length < MAX_MATES;
      const roll = Math.random();
      let kind;
      if (canRescue && roll < 0.34) kind = 'rescue';
      else if (canRescue && roll < 0.46) kind = 'trapped';
      else if (roll < 0.84) kind = 'supply';
      else kind = 'cache';
      const w = G.world;
      let spot = null, guard = 0;
      while (!spot && guard < 40) {
        guard++;
        const z = w.zones[(Math.random() * w.zones.length) | 0];
        if (z.id === 'safe') continue;
        spot = { x: (z.x + z.w / 2) * TILE + (Math.random() - 0.5) * 60, y: (z.y + z.h / 2) * TILE + (Math.random() - 0.5) * 60 };
      }
      if (spot) {
        G.beacon = { x: spot.x, y: spot.y, kind: kind, born: G.t };
        const bi = beaconInfo(kind);
        toast(bi.label + ' — 지도에 좌표 표시 (' + bi.act + ')', 'good');
        Sfx.rescue();
      }
    }
    if (G.beacon && G.t - G.beacon.born > 260) {
      toast('신호가 끊겼다', 'warn');
      G.beacon = null;
    }
  }

  function isNamedMate(m) { return !!m && m.t !== GENERIC_TYPE; }
  function namedMateCount() {
    let n = 0;
    for (let i = 0; i < G.mates.length; i++) if (isNamedMate(G.mates[i])) n++;
    return n;
  }
  function pickSurvivorType() {
    const fresh = SURV_IDS.filter((id) => !G.mates.some((m) => m.t === id));
    const arr = fresh.length ? fresh : SURV_IDS;
    return arr[(Math.random() * arr.length) | 0];
  }
  /* 구출 후보 추첨 — 일반 생존자와 특정 인물(네임드)을 섞어 스토리·직업 해금 템포를 조절한다 */
  function rollRescueType(allowNamedAtCap) {
    const nc = namedMateCount();
    let namedP;
    if (nc >= NAMED_MAX) namedP = allowNamedAtCap ? 0.3 : 0;
    else if (nc >= 3) namedP = 0.35;
    else if (nc >= 1) namedP = 0.5;
    else namedP = 0.6;
    if (Math.random() < namedP) return pickSurvivorType();
    return GENERIC_TYPE;
  }
  function nextGenericName() {
    let n = G.genericSeq | 0, name;
    do {
      n++;
      name = '생존자 ' + n;
    } while (G.mates.some((m) => m.name === name) || (G.fallen || []).some((f) => f.name === name));
    G.genericSeq = n;
    return name;
  }
  function pickSurvivorName(t) {
    if (t === GENERIC_TYPE) return nextGenericName();
    const sv = SURVIVORS[t] || SURVIVORS.guard;
    const usedNames = G.mates.map((m) => m.name);
    const cand = sv.names.filter((n) => usedNames.indexOf(n) < 0);
    const pool = cand.length ? cand : sv.names;
    return pool[(Math.random() * pool.length) | 0];
  }

  function addMate(forcedType, mode, presetName) {
    let t;
    if (forcedType === GENERIC_TYPE) t = GENERIC_TYPE;
    else if (forcedType && SURVIVORS[forcedType]) t = forcedType;
    else t = rollRescueType(false);
    if (t !== GENERIC_TYPE && namedMateCount() >= NAMED_MAX) return null;
    if (G.mates.length >= MAX_MATES) return null;
    const sv = SURVIVORS[t];
    const name = presetName || pickSurvivorName(t);
    let trustBase = 50;
    if (G.classId === 'locksmith') trustBase = 38;
    if (G.classId === 'counselor') trustBase = 55;
    if (G.classId === 'police') trustBase = 55;
    const mate = { name: name, t: t, role: sv.role, hp: 100, mode: mode || 'base', x: null, y: null, trust: trustBase, talkDay: -1, giftDay: -1, warned: false, betrayT: null };
    G.mates.push(mate);
    G.stats.rescued++;
    if (t !== GENERIC_TYPE) unlockClassFromRescue(t);
    addJournal(name + ' (' + sv.role + ')이(가) 합류했다.', 'good');
    if (G.stats.rescued === 1) unlockAch('first_rescue');
    spawnMateVisuals();
    syncMates();
    return mate;
  }

  /* 특정 인물(네임드) 정원 초과 — 기존 인물 1명과 교체하거나 새 인물을 돌려보낸다 */
  function replaceNamedMate(oldMate, newType, mode, newName) {
    const idx = G.mates.indexOf(oldMate);
    if (idx >= 0) G.mates.splice(idx, 1);
    addJournal(oldMate.name + ' (' + oldMate.role + ')을(를) 내보내고 새 인물을 맞이했다.', 'story');
    const mate = addMate(newType, mode, newName);
    if (mate) {
      gMorale(-2);
      toast(mate.name + ' (' + mate.role + ') 합류 — ' + oldMate.name + '이(가) 거점을 떠났다', 'good');
    }
    saveRunSoon();
    return mate;
  }
  function openNamedSwapModal(newType, mode) {
    const sv = SURVIVORS[newType] || SURVIVORS.guard;
    const newName = pickSurvivorName(newType);
    const named = G.mates.filter(isNamedMate);
    const cur = named.map((m) => esc(m.name) + ' (' + esc(m.role) + ')').join(' · ');
    const choices = [];
    for (let i = 0; i < named.length; i++) {
      const m = named[i];
      choices.push({
        label: newName + ' (' + sv.role + ') 맞이하기 — ' + m.name + ' 내보내기',
        hint: m.name + ' · ' + m.role + ' · 신뢰 ' + Math.round(m.trust || 0) + ' · 사기 -2',
        fn: function () {
          closeModal();
          replaceNamedMate(m, newType, mode, newName);
          renderPanelSoon();
        }
      });
    }
    choices.push({
      label: '새 인물을 돌려보낸다', hint: '특정 인물 자리는 그대로 · 보급품 통조림 2 · 물 2 · 구급약 1',
      fn: function () {
        closeModal();
        addMat('food', 2); addMat('water', 2); addMat('med', 1);
        addJournal(newName + ' (' + sv.role + ')을(를) 돌려보내고 보급품을 받았다.', '');
        toast('특정 인물 자리가 가득 차 ' + newName + '을(를) 돌려보냈다 — 보급품만 챙겼다', 'warn');
        saveRunSoon();
      }
    });
    openModal({
      type: 'reloc', stamp: '거점 · 동료',
      title: '특정 인물 자리가 가득 찼다 (' + namedMateCount() + '/' + NAMED_MAX + ')',
      body: '<div class="evline"><p>거점에 함께 둘 수 있는 특정 인물은 ' + NAMED_MAX + '명까지다. 지금 ' + esc(cur) + '.</p><p>새로 구출한 <b>' + esc(newName) + ' (' + esc(sv.role) + ')</b>을(를) 들이려면 기존 인물 한 명을 내보내야 한다. — ' + esc(sv.perk) + '</p></div>',
      choices: choices
    });
  }
  function openDismissMate(i) {
    const m = G.mates[i];
    if (!m) return;
    const sv = SURVIVORS[m.t] || SURVIVORS.guard;
    openModal({
      type: 'reloc', stamp: '거점 · 동료',
      title: m.name + '을(를) 내보낼까?',
      body: '<div class="evline"><p>' + esc(m.name) + ' (' + esc(sv.role) + ')이(가) 거점을 떠난다. ' + (isNamedMate(m) ? '특정 인물 자리가 1칸 비워진다.' : '일반 생존자 한 명이 빠진다.') + '</p></div>',
      choices: [
        { label: '내보낸다', hint: '사기 -3 · 긴장 -3', primary: true, fn: function () {
            closeModal();
            mateLeave(m, '거점을 떠나게 했다');
            gMorale(-3); gTension(-3);
            toast(m.name + '을(를) 내보냈다', 'good');
            saveRunSoon(); renderPanelSoon();
          } },
        { label: '취소', fn: function () { closeModal(); } }
      ]
    });
  }

  function toggleMate(i) {
    const m = G.mates[i];
    if (!m) return;
    m.mode = m.mode === 'follow' ? 'base' : 'follow';
    if (m.mode === 'follow') { m.x = G.p.x + (Math.random() - 0.5) * 30; m.y = G.p.y + (Math.random() - 0.5) * 30; }
    toast(m.name + ' — ' + (m.mode === 'follow' ? '동행 모드: 플레이어를 따라다니며 싸운다' : '방어 모드: 거점을 지킨다'), 'good');
    saveRunSoon();
    renderPanel();
  }

  function resolveBeacon() {
    const b = G.beacon;
    if (!b) return;
    if (b.kind === 'rescue' || b.kind === 'trapped') {
      const mode = b.kind === 'trapped' ? 'follow' : 'base';
      const rollT = rollRescueType(true);
      if (rollT !== GENERIC_TYPE && namedMateCount() >= NAMED_MAX) {
        /* 특정 인물 4명 정원 — 교체/돌려보내기 선택 모달 */
        openNamedSwapModal(rollT, mode);
        if (b.kind === 'trapped') {
          addMat('food', 1); addMat('med', 1); addMat('ammo', 4);
          toast('고립 생존자와 함께 비품도 챙겼다', 'good');
        }
      } else if (G.mates.length >= MAX_MATES) {
        toast('동료가 가득 찼다 (최대 ' + MAX_MATES + '명) — 보급품만 챙겼다', 'warn');
        addMat('food', 2); addMat('water', 2); addMat('med', 1);
        if (b.kind === 'trapped') { addMat('food', 1); addMat('med', 1); addMat('ammo', 4); }
      } else {
        const mate = addMate(rollT, mode);
        if (!mate) {
          toast('동료가 가득 찼다 (최대 ' + MAX_MATES + '명) — 보급품만 챙겼다', 'warn');
          addMat('food', 2); addMat('water', 2); addMat('med', 1);
        } else {
          const sv = SURVIVORS[mate.t];
          toast(mate.name + ' (' + sv.role + ') 구조 완료 — ' + sv.perk, 'good');
          if (b.kind === 'trapped') {
            addMat('food', 1); addMat('med', 1); addMat('ammo', 4);
            toast('고립 생존자와 함께 비품도 챙겼다', 'good');
          }
        }
      }
      Sfx.rescue();
      const n = b.kind === 'trapped' ? 9 : 5;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, r = 90 + Math.random() * 60;
        const z = spawnZombie(clamp(b.x + Math.cos(a) * r, 40, WORLD - 40), clamp(b.y + Math.sin(a) * r, 40, WORLD - 40), zombieType());
        if (z) { z.aggroT = 30; z.mode = 'player'; }
      }
      toast('구조 신호에 좀비들이 몰려온다!', 'warn');
    } else if (b.kind === 'cache') {
      addMat('ammo', 14); addMat('parts', 5); addMat('battery', 3); addMat('scrap', 6); addMat('chem', 2); addMat('fuel', 1);
      toast('비품 보관함 · 탄약 14, 부품 5, 배터리 3, 고철 6, 화학약품 2, 연료통 1', 'good');
      Sfx.craft();
    } else {
      addMat('ammo', 12); addMat('food', 3); addMat('water', 3); addMat('med', 2);
      addMat('parts', 4); addMat('battery', 2); addMat('scrap', 6);
      toast('보급 상자 · 탄약 12, 통조림 3, 물 3, 구급약 2, 부품 4', 'good');
      Sfx.craft();
    }
    G.beacon = null;
  }

  function spawnMateVisuals() {
    for (let i = 0; i < G.mates.length; i++) {
      const m = G.mates[i];
      const a = (i / Math.max(1, G.mates.length)) * TAU;
      m.x = G.base.x + Math.cos(a) * 52;
      m.y = G.base.y + Math.sin(a) * 52;
    }
  }
  function syncMates() { spawnMateVisuals(); }

  function updateMates(dt) {
    /* mates guard the base by default, or follow the player in follow mode */
    const guardEff = hasMateEff('guard');
    const p = G.p;
    for (let i = 0; i < G.mates.length; i++) {
      const m = G.mates[i];
      m.cd = Math.max(0, (m.cd || 0) - dt);
      const follow = m.mode === 'follow';
      if (follow) {
        if (m.x == null) { m.x = p.x + (Math.random() - 0.5) * 40; m.y = p.y + (Math.random() - 0.5) * 40; }
        const d = dist(m.x, m.y, p.x, p.y);
        const minD = p.veh ? 96 : 64;
        if (d > minD) {
          const a = Math.atan2(p.y - m.y, p.x - m.x);
          const sp = Math.min(170, 70 + d * 1.6);
          moveEntity(m, Math.cos(a) * sp * dt, Math.sin(a) * sp * dt, 8);
        }
      } else {
        const a = (i / Math.max(1, G.mates.length)) * TAU + G.t * 0.15;
        const tx = G.base.x + Math.cos(a) * 54, ty = G.base.y + Math.sin(a) * 54;
        m.x = lerp(m.x == null ? tx : m.x, tx, 0.02);
        m.y = lerp(m.y == null ? ty : m.y, ty, 0.02);
      }
      if (m.cd <= 0 && !G.base.broken) {
        const range = follow ? 260 : 300;
        const ox = follow ? m.x : G.base.x, oy = follow ? m.y : G.base.y;
        let best = null, bd = range;
        for (let j = 0; j < G.zombies.length; j++) {
          const z = G.zombies[j];
          const d = dist(z.x, z.y, ox, oy);
          if (d < bd) { bd = d; best = z; }
        }
        if (best) {
          const moodMul = G.group.morale < 30 ? 1.4 : 1;
          m.cd = ((guardEff ? 0.82 : 1.25) * (trusted('guard') ? 0.75 : 1) * moodMul) + Math.random() * 0.6;
          const ang = Math.atan2(best.y - m.y, best.x - m.x);
          G.bullets.push({ x1: m.x, y1: m.y, x2: m.x + Math.cos(ang) * bd, y2: m.y + Math.sin(ang) * bd, life: 0.08, kind: 'pellet' });
          let mdmg = (guardEff ? 12 : 9) * (trusted('guard') ? 1.25 : 1);
          if (best.type === 'armored') mdmg *= 0.6;
          best.hp -= mdmg; best.flash = 0.4;
          if (best.hp <= 0) killZombie(best, 0);
        }
      }
    }
  }

  function updateSpawns(dt) {
    const cap = G.phase === 'night' ? 54 + G.day * 4 : 26 + G.day * 3;
    G.spawnT -= dt;
    if (G.spawnT <= 0 && G.zombies.length < cap) {
      G.spawnT = G.phase === 'night' ? 0.55 : 1.5;
      const n = G.phase === 'night' ? (Math.random() < 0.4 ? 2 : 1) : 1;
      for (let i = 0; i < n; i++) spawnZombie(null, null, zombieType());
    }
  }

  /* ------------------------------------------------------------ simulate */
  function simulate(dt) {
    if (G.screen !== 'game' || G.paused || G.modal) return;
    processPending();
    if (G.modal) return;
    if (G.hitstop > 0) {
      G.hitstop -= dt;
      dt *= 0.18;
    }
    G.t += dt;
    updatePlayer(dt);
    if (G.screen !== 'game') return;
    updateAutoUse(dt);
    updateWarnings();
    updateWeather(dt);
    updateClock(dt);
    updateZombies(dt);
    updateStructs(dt);
    updateFires(dt);
    updateMates(dt);
    updateParticles(dt);
    updateBeacon(dt);
    updateSpawns(dt);
    updateDefense(dt);
    updateHoldout(dt);
    updateMissions(dt);
    updateTimers(dt);
    updateTrusts(dt);
    updateSecretInf(dt);
    G.saveT += dt;
    if (G.saveT > 14) { G.saveT = 0; saveRun(); }
  }

  /* ================================================== v3.0 helpers */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function CD() { return CLASSES[G.classId] || CLASSES.survivor; }
  function AV() { return CHARS[G.charId] || CHARS.m; }
  function hasMateOfType(t) { for (let i = 0; i < G.mates.length; i++) if (G.mates[i].t === t) return G.mates[i]; return null; }
  function trusted(t) { for (let i = 0; i < G.mates.length; i++) if (G.mates[i].t === t && (G.mates[i].trust || 0) >= 80) return true; return false; }
  function maxHpOf() { return (CD().hpMax || 100) + (AV().hpBonus || 0); }
  function meleeMulOf() { return (CD().meleeMul || 1) * (AV().meleeMul || 1); }
  function healMulOf() { let m = (CD().healMul || 1) * (AV().healMul || 1); if (trusted('doctor')) m *= 1.15; return m; }
  function infectResOf() { return clamp((CD().infectRes || 0) + (AV().infectRes || 0), 0, 0.9); }
  function craftSaveOf() {
    let s = CD().craftSave || 0;
    if (hasMateEff('tool') && G.classId !== 'toolmaker') s += 0.1;
    if (trusted('toolmaker')) s += 0.15;
    return clamp(s, 0, 0.65);
  }
  function barricadeMulOf() { return (CD().barricadeMul || 1); }
  function moveMulOf() { let m = CD().moveMul || 1; if (trusted('scout')) m *= 1.08; if (G.p && G.p.dogT > 0) m *= 1.05; return m; }
  function fuelMulOf() { let m = CD().fuelMul || 1; if (trusted('driver')) m *= 0.85; return m; }
  function addJournal(text, kind) {
    if (!G.journal) G.journal = [];
    G.journal.push({ d: G.day || 1, m: G.map || 0, k: kind || '', t: text });
    if (G.journal.length > 70) G.journal.shift();
  }
  function gMorale(d) { G.group.morale = clamp(G.group.morale + d, 0, 100); }
  function gTension(d) {
    if (d > 0) {
      d *= (CD().tensionMul || 1);
      if (hasMateEff('police') && G.classId !== 'police') d *= 0.75;
      if (trusted('counselor')) d *= 0.7;
      if (hasMateOfType('police') && (hasMateOfType('police').trust || 0) >= 80) d *= 0.75;
    }
    G.group.tension = clamp(G.group.tension + d, 0, 100);
    if (G.group.tension >= 100 && !G.pendingEnding) G.pendingEnding = 'collapse';
  }
  function chgTrust(m, d) {
    if (!m) return;
    m.trust = clamp((m.trust == null ? 50 : m.trust) + d, 0, 100);
    if (m.trust >= 80) unlockAch('trust80');
    if (m.trust > 30) { m.warned = false; m.betrayT = null; }
  }
  function trustAll(d) { for (let i = 0; i < G.mates.length; i++) chgTrust(G.mates[i], d); }
  function chgSuspicion(d) {
    G.suspicion = clamp((G.suspicion || 0) + d, 0, 100);
    if (d > 0) addJournal('의심도가 올랐다 (' + Math.round(G.suspicion) + ')', 'warn');
  }
  function randomMate() { if (!G.mates.length) return null; return G.mates[(Math.random() * G.mates.length) | 0]; }
  function evSpawnNear(n, radius, aggro) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, r = radius || 180;
      const z = spawnZombie(clamp(G.p.x + Math.cos(a) * r, 40, WORLD - 40), clamp(G.p.y + Math.sin(a) * r, 40, WORLD - 40), zombieType());
      if (z) { z.aggroT = aggro || 30; z.mode = 'player'; }
    }
  }
  function killMate(m, cause) {
    if (!m) return;
    const i = G.mates.indexOf(m);
    if (i >= 0) G.mates.splice(i, 1);
    G.fallen.push({ name: m.name, t: m.t, role: m.role, cause: cause || '탐험 중 희생', day: G.day });
    addJournal(m.name + ' (' + m.role + ') — ' + (cause || '탐험 중 희생'), 'warn');
    syncMates();
  }
  function mateLeave(m, why) {
    if (!m) return;
    const i = G.mates.indexOf(m);
    if (i >= 0) G.mates.splice(i, 1);
    addJournal(m.name + '이(가) 거점을 떠났다 — ' + (why || '신뢰 상실'), 'warn');
    syncMates();
  }

  /* ------------------------------------------------ noise waves / aggro */
  function noisePulse(x, y, radius, kind) {
    if (!G.noiseRings) G.noiseRings = [];
    G.noiseRings.push({ x: x, y: y, r: 14, max: Math.max(60, radius), life: 0.72, maxlife: 0.72, kind: kind || 'noise' });
    if (G.noiseRings.length > 16) G.noiseRings.shift();
  }
  function spawnReinforce(n, distMin) {
    if (!G.world) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, r = (distMin || 560) + Math.random() * 180;
      const z = spawnZombie(clamp(G.p.x + Math.cos(a) * r, 30, WORLD - 30), clamp(G.p.y + Math.sin(a) * r, 30, WORLD - 30), zombieType());
      if (z) { z.aggroT = 34; z.mode = Math.random() < 0.3 ? 'base' : 'player'; }
    }
  }

  /* ------------------------------------------------ zones / travel */
  function zoneAt(x, y) {
    if (!G.world) return null;
    const tx = x / TILE, ty = y / TILE;
    const zs = G.world.zones;
    for (let i = 0; i < zs.length; i++) {
      const z = zs[i];
      if (tx >= z.x - 0.25 && tx <= z.x + z.w + 0.25 && ty >= z.y - 0.25 && ty <= z.y + z.h + 0.25) return z;
    }
    return null;
  }
  function poiCount() { if (!G.world) return 0; return G.world.zones.filter(function (z) { return z.id !== 'safe'; }).length; }
  function visitedCount() { return (G.visited || []).length; }
  const RELOC_WINDOW = 150;
  function inSafeBase() {
    if (!G.p) return false;
    const z = evZoneInside();
    if (z && z.safe) return true;
    return dist(G.p.x, G.p.y, G.base.x, G.base.y) < 150;
  }
  function relocAvailable() {
    if (G.map >= 2 || !G.world) return false;
    if (G.flags['relocDone' + G.map]) return false;
    return relocateReady();
  }
  function checkRelocReady() {
    if (!relocAvailable()) return;
    if (G.relocT != null && G.relocT >= 0) return;   /* 이미 카운트다운 중이거나 시간 초과 */
    G.relocT = RELOC_WINDOW;
    toast('모든 구역 탐색 완료! ' + RELOC_WINDOW + '초 안에 안전 거점으로 돌아가 이전을 확인하세요.', 'good');
    addJournal('모든 구역 탐색 완료 — ' + RELOC_WINDOW + '초 안에 안전 거점으로 돌아가 거점 이전을 확인하자.', 'story');
    saveRunSoon();
  }
  function markZoneVisited(x, y) {
    const z = zoneAt(x, y);
    if (!z || z.id === 'safe') return;
    if (G.visited.indexOf(z.id) < 0) {
      G.visited.push(z.id);
      addJournal('구역 탐험 — ' + z.name, 'good');
      toast('탐험 기록 — ' + z.name + ' (' + G.visited.length + '/' + poiCount() + ')', 'good');
      checkRelocReady();
      saveRunSoon();
    }
  }
  function checkZoneVisit() { if (G.p) markZoneVisited(G.p.x, G.p.y); }
  function relocateReady() {
    if (G.map >= 2 || !G.world) return false;
    const pois = G.world.zones.filter(function (z) { return z.id !== 'safe'; });
    if (!pois.length) return false;
    for (let i = 0; i < pois.length; i++) if (G.visited.indexOf(pois[i].id) < 0) return false;
    return true;
  }
  function pickTravelVehicle() {
    if (G.p && G.p.veh && !G.p.veh.broken && G.p.veh.fuel >= 30) return G.p.veh;
    let best = null, bd = Infinity;
    if (!G.world) return null;
    for (let i = 0; i < G.world.cars.length; i++) {
      const c = G.world.cars[i];
      if (!c.drv || c.broken || c.fuel < 30) continue;
      const d = dist(c.cx, c.cy, G.p.x, G.p.y);
      if (d < bd) { bd = d; best = c; }
    }
    return best;
  }
  function carriedStructs(oldStructs, oldBase) {
    const out = [];
    if (!oldStructs || !oldStructs.length || !G.world) return out;
    const nb = G.world.base;
    const safe = G.world.zones.filter(function (z) { return z.id === 'safe'; })[0];
    for (let i = 0; i < oldStructs.length; i++) {
      const s = oldStructs[i];
      if (!s || !STRUCTS[s.t] || (s.hp != null && s.hp <= 0)) continue;
      const dx = oldBase ? s.x - oldBase.x : 0;
      const dy = oldBase ? s.y - oldBase.y : 0;
      let nx = nb.x + dx, ny = nb.y + dy;
      if (safe) {
        nx = clamp(nx, safe.x * TILE + 16, (safe.x + safe.w) * TILE - 16);
        ny = clamp(ny, safe.y * TILE + 16, (safe.y + safe.h) * TILE - 16);
      }
      const maxhp = s.maxhp || STRUCTS[s.t].hp;
      const hp = Math.min(s.hp != null ? s.hp : maxhp, maxhp);
      if (hp <= 0) continue;
      out.push({ t: s.t, x: Math.round(nx), y: Math.round(ny), hp: hp, maxhp: maxhp, cd: 0, aim: s.aim != null ? s.aim : -Math.PI / 2 });
    }
    return out;
  }
  function structSummary(list) {
    const names = {}, order = [];
    for (let i = 0; i < list.length; i++) {
      const nm = (STRUCTS[list[i].t] || {}).name || '시설';
      if (!names[nm]) { names[nm] = 0; order.push(nm); }
      names[nm]++;
    }
    return order.slice(0, 4).map(function (nm) { return nm + (names[nm] > 1 ? ' ' + names[nm] : ''); }).join(' · ');
  }
  function doTravel(mapId, mode) {
    G.modal = null; const ov = $('evOv'); if (ov) ov.hidden = true;
    const prev = G.map;
    const oldStructs = (G.structs || []).slice();
    const oldBase = G.base ? { x: G.base.x, y: G.base.y } : null;
    const vc = mode === 'vehicle' ? G.travelVeh : null;
    G.travelVeh = null;
    G.map = mapId;
    if (G.p.veh) G.p.veh.engine = false;
    G.p.veh = null;
    G.world = buildWorld(G.seed, mapId);
    bakeGround();
    G.zombies = []; G.bullets = []; G.parts = []; G.drops = []; G.decals = []; G.fires = []; G.noiseRings = [];
    G.structs = []; G.beacon = null; G.mission = null; G.holdout = null; G.defense = null; G.secretInf = null;
    G.visited = [];
    G.base = { x: G.world.base.x, y: G.world.base.y, hp: 300, maxhp: 300, broken: false };
    /* 이전 거점에 설치한 시설(모닥불·난로·바리케이드·함정·터렛)을 새 거점으로 그대로 옮긴다 */
    G.structs = carriedStructs(oldStructs, oldBase);
    G.relocT = -1;
    G.p.x = G.base.x; G.p.y = G.base.y + 34; G.p.face = -Math.PI / 2; G.p.dashT = 0; G.p.inv = 0.6;
    G.cam = { x: G.p.x - 220, y: G.p.y - 350, s: 1, vw: 440, vh: 760 };
    G.weather = { kind: mapId === 2 ? 'fog' : mapId === 1 ? 'rain' : 'clear', t: 100 };
    if (mode === 'vehicle' && vc) {
      const car = { x: 0, y: 0, w: 52, h: 30, c: vc.c, drv: true };
      car.L = 52; car.B = 30; car.ang = 0; car.cx = G.base.x; car.cy = G.base.y + 124;
      car.fuel = clamp(vc.fuel, 5, 100); car.batt = clamp(vc.batt, 5, 100);
      car.armor = !!vc.armor; car.hullMax = vc.armor ? 160 : 100; car.hull = clamp(vc.hull, 10, car.hullMax);
      car.cargo = !!vc.cargo; car.broken = false; car.engine = false; car.spd = 0;
      syncCarAABB(car);
      G.world.cars.push(car);
      toast('차량과 함께 도착했다 — 연료 30 소모', 'good');
      addJournal('차량으로 ' + MAPS[mapId].name + '에 도착했다.', 'story');
    } else {
      G.p.hp = Math.max(1, G.p.hp - Math.max(8, G.p.hpMax * 0.12));
      G.inv.food = Math.max(0, (G.inv.food || 0) - 1);
      G.inv.water = Math.max(0, (G.inv.water || 0) - 1);
      gTension(2);
      toast('도보로 ' + MAPS[mapId].name + '에 도착했다 — 체력이 조금 빠졌다', 'good');
      addJournal('도보로 ' + MAPS[mapId].name + '에 도착했다.', 'story');
    }
    if (G.structs.length) {
      const moved = '기존 설치물 ' + G.structs.length + '개(' + structSummary(G.structs) + ')도 함께 옮겼습니다.';
      toast(moved, 'good');
      addJournal('거점 이전 — ' + moved, 'story');
    }
    G.flags['relocDone' + prev] = true;
    for (let i = 0; i < 10; i++) spawnZombie(null, null, zombieType());
    spawnMateVisuals();
    if (mapId >= 1) unlockAch('all_maps');
    G.evT = 150; G.weT = 150; G.misT = 90; G.arcCd = 60;
    G.evCd = Math.max(G.evCd || 0, EV_GRACE);
    G.evZoneId = null; G.evZoneAt = -999; G.lastCombatAt = -999;
    G.pendingTrouble = Math.random() < 0.5; G.pendingMission = true;
    G.spawnT = 2; G.saveT = 0;
    saveRun(); updateHud();
  }

  function openRelocChoices() {
    const next = MAPS[G.map + 1];
    const veh = pickTravelVehicle();
    const choices = [];
    choices.push({ label: '차량으로 이동한다', hint: veh ? '연료 30 소모 · 차량·동료·물자 유지' : '연료 30 이상인 운전 가능 차량이 없다', disabled: !veh, primary: true,
      fn: function () {
        const v = veh; v.fuel -= 30; G.travelVeh = v;
        showCutscene(['차량에 짐을 싣고 ' + next.name + '으로 향한다.', '봉쇄선 너머, 새로운 구역의 윤곽이 다가온다.'], function () { doTravel(G.map + 1, 'vehicle'); });
      } });
    choices.push({ label: '도보로 이동한다', hint: '체력 -12% · 통조림 1 · 물 1 소모 · 차량은 두고 간다',
      fn: function () {
        showCutscene(['짐을 추려 메고 ' + next.name + '으로 발걸음을 옮긴다.', '밤이 오기 전에 새 거점을 잡아야 한다.'], function () { doTravel(G.map + 1, 'foot'); });
      } });
    choices.push({ label: '아직 더 머문다', hint: '안전 거점의 "거점 이전 확인" 버튼으로 언제든 다시 확인할 수 있다',
      fn: function () { closeModal(); addJournal('거점 이전을 잠시 미뤘다.', ''); saveRunSoon(); } });
    openModal({
      type: 'reloc', stamp: '거점 이전 · 스토리', title: next.name + '으로 거점을 옮길까?',
      body: '<div class="evline"><p>모든 구역을 뒤졌다. 남은 것은 떠날 준비뿐이다. ' + esc(next.name) + '에 아직 길이 남아 있다.</p></div>',
      choices: choices
    });
  }
  function openRelocStory() {
    if (G.map >= 2) return;
    const next = MAPS[G.map + 1];
    const m1 = G.mates[0], m2 = G.mates[1], m3 = G.mates[2];
    const lines = [
      { who: m1 ? m1.name : '생존자들', text: '여긴 이제 다 털었다. 상자도, 약도, 연료도.' },
      { who: m2 ? m2.name : '무전기', text: '여기 불빛이 밤마다 퍼지고 있어. 녀석들이 몰려올 거다.' },
      { who: m3 ? m3.name : (G.classId === 'counselor' ? '나' : '생존자들'), text: '거점을 옮기자. ' + next.name + ' 쪽에 아직 길이 남아 있다.' }
    ];
    showCutscene(lines, function () { openRelocChoices(); });
  }

  /* ------------------------------------------------ ending flow */
  function buildCodexHTML(showHints) {
    const un = loadEndingsUnlocked();
    let html = '<div class="codex">';
    for (let i = 0; i < ENDINGS.length; i++) {
      const e = ENDINGS[i];
      const on = un.indexOf(e.id) >= 0;
      const slotTxt = e.slot + (e.dark ? ' · 다크' : '');
      html += '<div class="cx' + (on ? ' on' : '') + (e.bad ? ' bad' : '') + '"><b>' + slotTxt + '</b>' + (on ? esc(e.title) : (showHints ? esc(e.hint) : '???')) + '</div>';
    }
    html += '</div>';
    return html;
  }
  function mainEndingCount() {
    const un = loadEndingsUnlocked();
    let n = 0;
    for (let i = 0; i < MAIN_ENDINGS.length; i++) if (un.indexOf(MAIN_ENDINGS[i].id) >= 0) n++;
    return n + '/' + MAIN_ENDINGS.length;
  }
  function calcRunPoints(endingId) {
    const st = G.stats || {};
    let p = (G.day || 1) * 3 + (st.kills || 0) * 0.2 + (st.rescued || 0) * 8 + (st.crafted || 0) * 1 + (st.looted || 0) * 0.4 + (G.map || 0) * 5;
    if (endingId && ENDING_BY_ID[endingId]) p += ENDING_BY_ID[endingId].main ? 30 : 8;
    p += (st.waves || 0) * 10 + (st.missions || 0) * 8 + (st.locks || 0) * 3;
    return Math.max(1, Math.round(p));
  }
  function settleRun(endingId) {
    const pts = calcRunPoints(endingId);
    const meta = loadMeta();
    meta.points += pts;
    saveMeta(meta);
    G.lastPts = pts;
    if (endingId) {
      unlockEndingGlobal(endingId);
      const unlocked = loadEndingsUnlocked();
      let any = false, all = true;
      for (let i = 0; i < MAIN_ENDINGS.length; i++) {
        if (unlocked.indexOf(MAIN_ENDINGS[i].id) >= 0) any = true; else all = false;
      }
      if (any) unlockAch('ending_first');
      if (all) unlockAch('ending_all');
    }
    store.del(K.run);
    updateSaveInfo();
    return pts;
  }
  function endingEpilogues(id) {
    const out = [];
    if (id === 'survivor') {
      for (let i = 0; i < G.mates.length; i++) {
        const m = G.mates[i];
        out.push({ name: m.name, role: m.role, text: '거점에 남겨졌다. 마지막 무전은 잡음으로 끊겼다.' });
      }
      out.push({ name: G.classId === 'counselor' ? '나 (심리상담가)' : '나', role: '설계자', text: '"이해하면 된다"던 말은, 끝까지 나만 이해하겠다는 뜻이었다. 새벽 바다 위에서 나는 처음으로 숨을 쉬었다.' });
      return out;
    }
    for (let i = 0; i < G.mates.length; i++) {
      const m = G.mates[i];
      const sv = SURVIVORS[m.t] || SURVIVORS.guard;
      let line = sv.epi || '';
      const arc = G.arcs[m.t] || 0;
      if (m.t === 'doctor' && G.flags.docPeace) line = '잊지 못했던 환자를 편히 보내 준 뒤, 그는 조금 더 가벼운 눈으로 하늘을 봤다. ' + line;
      else if (m.t === 'doctor' && G.flags.docPatientSaved) line = '다시는 아무도 놓치지 않겠다고 다짐했다. ' + line;
      else if (m.t === 'toolmaker' && G.flags.toolLetter) line = '딸의 마지막 기록을 품에 안고, 그는 다시 공구를 들었다. ' + line;
      else if (m.t === 'pharmacist' && G.flags.pharmTruth) line = '오래된 배신의 진실을 약 이름처럼 정확히 밝혀냈다. ' + line;
      else if (m.t === 'counselor' && G.flags.counselExposed) line = '가면이 벗겨진 채로 남았다. 그래도 끝까지 함께했다. ' + line;
      else if (m.t === 'counselor' && G.flags.counselDeal) line = '거래의 대가는 끝내 알려지지 않았다. ' + line;
      else if (m.t === 'locksmith' && G.flags.lockKey) line = '잠긴 것들을 열어 준 그는 이번에는 도망치지 않았다. ' + line;
      if (arc >= 2) line += ' (개인 서사 완료)';
      out.push({ name: m.name, role: m.role, text: line });
    }
    for (let i = 0; i < G.fallen.length; i++) {
      const f = G.fallen[i];
      out.push({ name: f.name, role: f.role || '', text: f.cause + ' — 그 이름은 기억에 남았다.' });
    }
    if (!out.length) out.push({ name: '혼자', role: '—', text: '곁에 남은 동료가 없었다. 발자국도 하나뿐이었다.' });
    return out;
  }
  function endingStoryText(id) {
    const e = ENDING_BY_ID[id];
    let s = e ? e.story : '';
    if (id && id !== 'survivor' && id !== 'collapse' && id !== 'alone' && id !== 'exile') {
      if (G.flags.counselMaster) s += ' 하지만 그 밤, 누군가는 모두가 잠든 사이 조용히 이름을 지웠다. — 완벽한 설계였다.';
      if (G.flags.docPatientSaved) s += ' 살려 낸 환자의 이름이 생존자 명단 맨 앞에 적혀 있었다.';
      if (G.flags.toolLetter) s += ' 딸이 남긴 설계도의 마지막 쪽에는 "아빠와 함께"라고 적혀 있었다.';
    }
    return s;
  }
  function finishEnding(id) {
    if (G.screen === 'end') return;
    const e = ENDING_BY_ID[id] || ENDING_BY_ID.collapse;
    G.screen = 'end';
    G.paused = true;
    G.modal = null;
    const ov = $('evOv'); if (ov) ov.hidden = true;
    hidePlaceBar(); closePanel();
    const pts = settleRun(e.id);
    const prev = store.get(K.best, { day: 0, kills: 0 });
    if (G.day > prev.day || (G.day === prev.day && G.stats.kills > (prev.kills || 0))) store.set(K.best, { day: G.day, kills: G.stats.kills, time: Math.round(G.elapsed) });
    const stamp = e.bad ? '배드 엔딩 · ' + e.kind : (e.dark ? '히든 엔딩 · ' + e.kind : '탈출 성공 · ' + e.kind);
    $('endStamp').textContent = stamp;
    $('endTitle').textContent = e.title;
    $('endSub').textContent = 'D+' + G.day + ' · 생존 포인트 +' + pts + ' (보유 ' + loadMeta().points + ') · 엔딩 도감 ' + mainEndingCount();
    let html = '<p class="endstory">' + esc(endingStoryText(e.id)) + '</p>';
    html += '<div class="statgrid" style="margin-top:12px;">'
      + '<div class="stat"><span>생존 일수</span><b>' + G.day + '<small>일</small></b></div>'
      + '<div class="stat"><span>처치</span><b>' + G.stats.kills + '<small>마리</small></b></div>'
      + '<div class="stat"><span>구조</span><b>' + G.stats.rescued + '<small>명</small></b></div>'
      + '<div class="stat"><span>도달 구역</span><b>' + (G.map + 1) + '<small>/3</small></b></div>'
      + '</div>';
    html += '<div class="sect-t">생존자 후일담</div><div class="epis">';
    const epis = endingEpilogues(e.id);
    for (let i = 0; i < epis.length; i++) {
      const ep = epis[i];
      html += '<div class="epi"><div><b>' + esc(ep.name) + ' · ' + esc(ep.role) + '</b>' + esc(ep.text) + '</div></div>';
    }
    html += '</div>';
    html += '<div class="sect-t">엔딩 도감 · 탈출 ' + mainEndingCount() + ' (배드 포함 전체)</div>' + buildCodexHTML(true);
    $('endBody').innerHTML = html;
    $('endOv').hidden = false;
    updateSaveInfo();
  }

  /* ------------------------------------------------ modal system */
  function openModal(cfg) {
    G.modal = cfg;
    const ov = $('evOv');
    if (!ov) return;
    $('evStamp').textContent = cfg.stamp || '기록';
    $('evTitle').textContent = cfg.title || '';
    $('evBody').innerHTML = cfg.body || '';
    /* v3.2 — 이벤트·서사 모달 초상화 */
    const epEl = $('evPortrait'), epImg = $('evPortraitImg'), eWho = $('evWho');
    if (epEl && epImg) {
      if (cfg.portrait) { epImg.src = cfg.portrait; epImg.alt = cfg.who || ''; epEl.hidden = false; }
      else { epEl.hidden = true; epImg.removeAttribute('src'); epImg.alt = ''; }
    }
    if (eWho) { if (cfg.who) { eWho.textContent = cfg.who; eWho.hidden = false; } else { eWho.textContent = ''; eWho.hidden = true; } }
    const box = $('evChoices');
    box.innerHTML = '';
    const list = cfg.choices || [];
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      const b = document.createElement('button');
      b.className = 'btn sm evchoice' + (c.disabled ? ' ghost' : (c.primary ? ' primary' : ''));
      if (c.disabled) b.disabled = true;
      let inner = '<span class="lbl">' + (c.badge ? '<b class="clstag">' + esc(c.badge) + '</b> ' : '') + esc(c.label) + '</span>';
      if (c.hint) inner += '<span class="hint">' + esc(c.hint) + '</span>';
      b.innerHTML = inner;
      if (!c.disabled) {
        b.addEventListener('click', function () { Sfx.init(); Sfx.click(); c.fn(); });
      }
      box.appendChild(b);
    }
    ov.hidden = false;
  }
  function closeModal() {
    const wasEv = !!(G.modal && (G.modal.type === 'event' || G.modal.type === 'result' || G.modal.type === 'cutscene'));
    G.modal = null;
    const ov = $('evOv'); if (ov) ov.hidden = true;
    /* v3.1 — 이벤트를 닫은 직후엔 최소 유예 시간을 보장해 연달아 뜨지 않게 한다 */
    if (wasEv && G.screen === 'game') G.evCd = Math.max(G.evCd || 0, EV_GRACE);
    saveRunSoon(); renderPanelSoon();
  }
  function showCutscene(lines, done) {
    let idx = 0;
    function step() {
      if (idx >= lines.length || idx < 0) {
        G.modal = null;
        const ov = $('evOv'); if (ov) ov.hidden = true;
        if (done) done();
        return;
      }
      const text = typeof lines[idx] === 'string' ? lines[idx] : lines[idx].text;
      const who = typeof lines[idx] === 'string' ? '' : (lines[idx].who || '');
      const last = idx === lines.length - 1;
      openModal({
        type: 'cutscene', stamp: '스토리', title: '',
        body: '<div class="evline">' + (who ? '<span class="who">' + esc(who) + '</span>' : '') + '<p>' + esc(text) + '</p></div>',
        choices: [{ label: idx === 0 && lines.length > 1 ? '다음' : (last ? '계속' : '다음'), primary: true, fn: function () { idx++; step(); } }]
      });
    }
    /* first line must show before the button; start at 0 */
    step();
  }
  let evPersona = null;
  function evPersonaFor(ev, ctx) {
    if (ctx && ctx.mate && (ev.needMate || (ev.id && ev.id.indexOf('arc_') === 0))) return matePersonaOf(ctx.mate);
    if (ctx && ctx.type && CLASSES[ctx.type]) return classPersonaOf(ctx.type);
    return classPersonaOf(G.classId);
  }
  function showEventResult(stamp, out, onDone) {
    const body = '<div class="evres">' + (out.res || '') + (out.delta ? '<span class="delta">' + esc(out.delta) + '</span>' : '') + '</div>';
    openModal({ type: 'result', stamp: stamp || '기록', title: '', body: body, choices: [{ label: '계속', primary: true, fn: onDone }],
      portrait: evPersona ? evPersona.portrait : null, who: evPersona ? evPersona.who : '' });
  }
  function runEvent(ev, ctx) {
    ctx = ctx || {};
    if (ev.needMate && !ctx.mate) ctx.mate = randomMate();
    if (ev.needMate && !ctx.mate) { if (ev.fallback) return ev.fallback(G, ctx); return; }
    const choiceDefs = ev.choices.map(function (c) {
      let disabled = false, badge = c.badge || null, hint = c.hint || '';
      let lbl = c.label;
      if (lbl.charAt(0) === '[' && lbl.indexOf(']') > 0) {
        const pre = lbl.slice(1, lbl.indexOf(']'));
        if (pre.indexOf('전용') >= 0) { if (!badge) badge = '[' + pre + ']'; lbl = lbl.slice(lbl.indexOf(']') + 1).trim(); }
      }
      if (c.reqClass) {
        const cn = CLASSES[c.reqClass] ? CLASSES[c.reqClass].name : c.reqClass;
        badge = '[' + cn + ' 전용' + (c.tag ? ' · ' + c.tag : '') + ']';
        const mateOk = c.trust80 && ctx && ctx.mate && (ctx.mate.trust || 0) >= 80;
        if (G.classId !== c.reqClass && !mateOk) {
          disabled = true;
          hint = cn + '로 시작' + (c.trust80 ? '하거나 해당 동료 신뢰도 80 이상이면' : '하면') + ' 선택 가능' + (hint ? ' · ' + hint : '');
        } else if (typeof c.need === 'function' && !c.need(G, ctx)) {
          disabled = true;
          hint = (c.needText || '조건 부족') + (hint ? ' · ' + hint : '');
        }
      }
      return { label: lbl, hint: hint, badge: badge, disabled: disabled, primary: false, fn: function () {
        let out;
        try { out = c.apply(G, ctx); } catch (err) { out = { res: '선택을 적용하지 못했다.' }; }
        if (typeof out === 'string') out = { res: out };
        if (!out) out = { res: '' };
        showEventResult(ev.stamp, out, function () { closeModal(); });
      } };
    });
    const title = typeof ev.title === 'function' ? ev.title(G, ctx) : ev.title;
    const text = typeof ev.text === 'function' ? ev.text(G, ctx) : ev.text;
    /* v3.1 — 자동 이벤트가 실제로 열리면 전역 쿨다운을 다시 채운다 (90~145초) */
    G.evCd = EV_CD_MIN + Math.random() * EV_CD_RAND;
    evPersona = evPersonaFor(ev, ctx);
    openModal({ type: 'event', stamp: ev.stamp || '생존자 갈등', title: title, body: text, choices: choiceDefs,
      portrait: evPersona ? evPersona.portrait : null, who: evPersona ? evPersona.who : '' });
  }

  /* ================================================== v3.1 event pacing / safety gate */
  const EV_DANGER_R = 300;      // 이 반경 안의 추적·경계 좀비는 '전투 중'으로 본다
  const EV_CLOSE_R = 150;       // 추적 중이 아니어도 이만큼 가까우면 위험
  const EV_COMBAT_QUIET = 9;    // 마지막 전투·피격·발사 뒤 이 시간(초)은 조용히
  const EV_GRACE = 45;          // 이벤트를 닫은 직후 최소 유예(초)
  const EV_CD_MIN = 90;         // 자동 이벤트 간 전역 최소 간격(초)
  const EV_CD_RAND = 55;        // 추가 랜덤 → 90~145초
  const EV_ARC_CD_MIN = 110;    // 개인 서사 다음 단계까지 최소 간격(초)
  const EV_ARC_CD_RAND = 60;

  function evIsCombatArea() {
    const p = G.p;
    if (!p) return true;
    if (G.t - (G.lastCombatAt == null ? -999 : G.lastCombatAt) < EV_COMBAT_QUIET) return true;
    if ((p.hurtCd || 0) > 0) return true;
    const zs = G.zombies || [];
    for (let i = 0; i < zs.length; i++) {
      const z = zs[i];
      const d = dist(z.x, z.y, p.x, p.y);
      if (d > EV_DANGER_R) continue;
      const keen = z.mode === 'player' || z.mode === 'base' || (z.aggroT || 0) > 0 || (z.windup || 0) > 0 || (z.rushT || 0) > 0;
      if (keen) return true;
      if (d < EV_CLOSE_R) return true;
    }
    return false;
  }

  /* 벽 안쪽(구역 사각형)에 들어와 있는지 — 문틱 바깥의 여백은 제외 */
  function evZoneInside() {
    if (!G.world || !G.p) return null;
    const tx = G.p.x / TILE, ty = G.p.y / TILE;
    const zs = G.world.zones;
    for (let i = 0; i < zs.length; i++) {
      const z = zs[i];
      if (tx >= z.x && tx <= z.x + z.w && ty >= z.y && ty <= z.y + z.h) return z;
    }
    return null;
  }

  function updateEvZone() {
    const z = evZoneInside();
    const id = z ? (G.map + ':' + z.id) : null;
    if (id !== G.evZoneId) { G.evZoneId = id; G.evZoneAt = G.t; }
  }

  /* 이벤트가 떠도 되는 '안전한 자리': 안전 거점 / 건물 진입 직후 / 정차·서행 중인 차 안 */
  function evSafeVenue() {
    const p = G.p;
    if (!p) return null;
    if (G.defense || G.holdout) return null;
    if (p.veh) {
      if (p.veh.broken) return null;
      if ((p.veh.spd || 0) > 40) return null;   /* 달리는 중에는 띄우지 않는다 */
      return 'vehicle';
    }
    const z = evZoneInside();
    if (!z) return null;
    if (z.safe) return 'base';
    /* 진입한 직후에 가장 먼저 여기가 잡힌다 — 길거리에서는 절대 열리지 않는다 */
    return 'building';
  }

  function evGateOpen() {
    if (G.modal || G.screen !== 'game') return false;
    if ((G.evCd || 0) > 0) return false;
    if (!evSafeVenue()) return false;
    if (evIsCombatArea()) return false;
    return true;
  }

  function processPending() {
    if (G.modal || G.screen !== 'game') return;
    /* 불가피한 시스템 진행 — 전투 중에도 그대로 진행 */
    if (G.pendingEnding) { const id = G.pendingEnding; G.pendingEnding = null; finishEnding(id); return; }
    /* 거점 이전은 자동으로 열지 않는다 — 150초 카운트다운 뒤 안전 거점에서 '거점 이전 확인' 버튼으로 진행 */
    /* 시스템 경고 — 전투 중엔 보류하고, 거점·건물·차 안에서 조용할 때만 띄운다 */
    const calm = !!evSafeVenue() && !evIsCombatArea();
    if (calm) {
      if (G.pendingSeizure) { G.pendingSeizure = false; openSeizure(); return; }
      if (G.pendingVote) { G.pendingVote = false; openExileVote(); return; }
      if (G.pendingWarn) { const m = G.pendingWarn; G.pendingWarn = null; openBetrayWarn(m); return; }
      if (G.pendingInf) { G.pendingInf = false; openInfSuspect(); return; }
    }
    if (G.pendingMission) { G.pendingMission = false; startMission(); }
    /* 자동 스토리·트러블·월드·서사 이벤트 — 안전한 자리 + 전투 아님 + 쿨다운 경과 시에만, 한 번에 1건 */
    if (!evGateOpen()) return;
    if (G.pendingTrouble) { G.pendingTrouble = false; if (tryOpenTrouble()) { G.pendingWorld = false; return; } }
    if (G.pendingWorld) { G.pendingWorld = false; if (tryOpenWorldEvent()) { G.pendingTrouble = false; return; } }
    if ((G.arcCd || 0) <= 0) { if (tryOpenArc()) { G.pendingTrouble = false; G.pendingWorld = false; return; } }
  }

  /* ------------------------------------------------ infection suspicion / seizure */
  function openInfSuspect() {
    evPersona = classPersonaOf(G.classId);
    openModal({
      type: 'event', stamp: '초기 감염 의심', title: '물린 자리가 붓고 열이 오른다',
      portrait: evPersona.portrait, who: evPersona.who,
      body: '<div class="evline"><p>팔에 난 긁힌 자리가 욱신거린다. 동료들은 아직 모른다. <b>솔직히 말할 것인가, 숨길 것인가.</b></p></div>',
      choices: [
        { label: '솔직히 고백한다', hint: '항생제 보유 시 즉시 투여(감염 -35) · 신뢰 +6 · 사기 +3', primary: true, fn: function () {
          let res;
          if ((G.inv.antibiot || 0) > 0) { G.inv.antibiot--; G.p.infection = clamp(G.p.infection - 35, 0, 100); chgTrust(randomMate(), 6); gMorale(3); res = '<b>동료들이 항생제를 찾아와</b> 상처를 소독해 주었다. 감염 수치가 낮아졌다.'; }
          else { gTension(5); gMorale(-2); res = '항생제가 없었다. 동료들이 상처를 살펴보며 긴장했다. <b>감염 -0.</b>'; }
          G.secretInf = null;
          showEventResult('초기 감염 의심', { res: res }, closeModal);
        } },
        { label: '숨긴다 (비밀 카운트다운 시작)', hint: '시간이 지나면 발작… 동료 희생 또는 관계 붕괴 위험', fn: function () {
          G.secretInf = { t: 110 };
          G.flags.infHidden = true;
          addJournal('초기 감염을 동료들에게 숨겼다.', 'warn');
          showEventResult('초기 감염 의심', { res: '아무 일 없는 척 웃었다. <b>감염 수치가 오를 때까지 버틸 수는 없다.</b>' }, closeModal);
        } }
      ]
    });
  }
  function updateSecretInf(dt) {
    if (!G.secretInf || G.modal) return;
    G.secretInf.t -= dt;
    if (G.secretInf.t <= 0 || G.p.infection >= 55) {
      G.secretInf = null;
      G.pendingSeizure = true;
    }
  }
  function openSeizure() {
    G.p.infection = clamp(G.p.infection + 12, 0, 100);
    evPersona = classPersonaOf(G.classId);
    openModal({
      type: 'event', stamp: '감염 발작', title: '숨긴 감염이 발작했다',
      portrait: evPersona.portrait, who: evPersona.who,
      body: '<div class="evline"><p>갑자기 시야가 뒤집히고 손이 떨린다. 동료들이 놀란 눈으로 물러선다. <b>숨겨 둔 감염이 드러났다.</b></p></div>',
      choices: [
        { label: '동료를 밀치고 자리를 피한다', hint: '동료 1명 부상·관계 붕괴 · 사기 -8 · 긴장 +10 · 신뢰 -15', fn: function () {
          gMorale(-8); gTension(10); trustAll(-15); chgSuspicion(10);
          showEventResult('감염 발작', { res: '동료 하나가 넘어졌다. <b>관계가 금이 갔다.</b> 감염 수치는 더 올랐다.' }, closeModal);
        } },
        { label: '스스로 격리한다', hint: '감염 -20 · 사기 -2 · 긴장 +4', primary: true, fn: function () {
          G.p.infection = clamp(G.p.infection - 20, 0, 100); gMorale(-2); gTension(4);
          showEventResult('감염 발작', { res: '스스로 창고 구석에 몸을 가뒀다. <b>동료들이 바깥에서 지켜봤다.</b>' }, closeModal);
        } }
      ]
    });
  }

  /* ------------------------------------------------ betrayal warning / exile vote */
  function openBetrayWarn(m) {
    evPersona = matePersonaOf(m) || classPersonaOf(G.classId);
    openModal({
      type: 'event', stamp: '동료 이탈 위기', title: m.name + '의 신뢰가 바닥났다',
      portrait: evPersona.portrait, who: evPersona.who,
      body: '<div class="evline"><p>' + esc(m.name) + '이(가) 밤마다 혼자 짐을 살핀다. <b>곧 식량을 들고 떠날 것 같다.</b></p></div>',
      choices: [
        { label: '달래준다 — 통조림 1 건넨다', hint: '통조림 1 소모 · 신뢰 +18 · 긴장 -2', primary: true, fn: function () {
          if ((G.inv.food || 0) > 0) { G.inv.food--; chgTrust(m, 18); gTension(-2); showEventResult('동료 이탈 위기', { res: '통조림 하나로 표정이 조금 풀렸다. <b>' + esc(m.name) + '의 신뢰가 올랐다.</b>' }, closeModal); }
          else { chgTrust(m, 6); showEventResult('동료 이탈 위기', { res: '건넬 통조림이 없었다. <b>말로만 달랬다.</b>' }, closeModal); }
        } },
        { label: '단단히 경고한다', hint: '신뢰 +6 · 긴장 +4', fn: function () {
          chgTrust(m, 6); gTension(4);
          showEventResult('동료 이탈 위기', { res: '한동안 기가 눌린 것 같다. <b>경고는 먹혔다.</b>' }, closeModal);
        } },
        { label: '내보낸다', hint: '이탈 · 사기 -3 · 긴장 -3', fn: function () {
          mateLeave(m, '거점을 떠나게 했다'); gMorale(-3); gTension(-3);
          showEventResult('동료 이탈 위기', { res: esc(m.name) + '이(가) 짐을 챙겨 떠났다. <b>등 뒤에서 문이 닫혔다.</b>' }, closeModal);
        } }
      ]
    });
  }
  function openExileVote() {
    const ccount = G.mates.length;
    evPersona = classPersonaOf(G.classId);
    openModal({
      type: 'event', stamp: '동료 투표 · 배신자 낙인', title: '당신을 두고 표를 매긴다',
      portrait: evPersona.portrait, who: evPersona.who,
      body: '<div class="evline"><p>의심도가 임계치에 달했다. 동료들이 둘러앉았다. <b>"이 사람을 어떻게 할까."</b></p></div>',
      choices: [
        { label: '해명한다', hint: '의심도 -35 · 성공하면 넘어간다 (경찰 신뢰 높으면 추가 -15)', fn: function () {
          const red = 35 + (trusted('police') || G.classId === 'police' ? 15 : 0);
          chgSuspicion(-red); gTension(-4);
          if (G.suspicion >= 70) { G.pendingEnding = 'exile'; showEventResult('동료 투표', { res: '변명은 통하지 않았다. <b>짐을 싸라는 말만 돌아왔다.</b>' }, closeModal); }
          else { chgTrust(randomMate(), 4); showEventResult('동료 투표', { res: '단단히 설득한 끝에 고개들이 천천히 끄덕였다. <b>낙인이 조금 옅어졌다.</b>' }, closeModal); }
        } },
        { label: '물자를 나눠주며 달랜다', hint: '통조림 1 · 물 1 소모 · 의심도 -25 · 사기 +2', fn: function () {
          if ((G.inv.food || 0) > 0) G.inv.food--;
          if ((G.inv.water || 0) > 0) G.inv.water--;
          chgSuspicion(-25); gMorale(2);
          if (G.suspicion >= 70) { G.pendingEnding = 'exile'; showEventResult('동료 투표', { res: '물자로는 마음을 돌리지 못했다. <b>표는 만장일치였다.</b>' }, closeModal); }
          else showEventResult('동료 투표', { res: '물자를 나눠 주자 분위기가 조금 누그러졌다. <b>의심도가 내려갔다.</b>' }, closeModal);
        } },
        { label: '추방을 받아들이고 혼자 살아남는다', hint: '추방 엔딩 (배드 엔딩 도감 등록)', fn: function () {
          G.pendingEnding = 'exile';
          showEventResult('동료 투표', { res: '아무것도 답하지 않았다. <b>문이 열렸다.</b>' }, closeModal);
        } }
      ]
    });
  }
  function updateTrusts(dt) {
    if (G.modal) return;
    if (!G.mates.length) return;
    for (let i = 0; i < G.mates.length; i++) {
      const m = G.mates[i];
      if (m.trust == null) m.trust = 50;
      if (m.trust <= 20 && !m.warned && !m.betrayT) { m.warned = true; G.pendingWarn = m; return; }
      if (m.betrayT != null) {
        m.betrayT -= dt;
        if (m.betrayT <= 0) {
          m.betrayT = null;
          if (m.trust <= 20) {
            const f = Math.min(2, G.inv.food || 0), w = Math.min(1, G.inv.water || 0), a = Math.min(5, G.inv.ammo || 0);
            G.inv.food = (G.inv.food || 0) - f; G.inv.water = (G.inv.water || 0) - w; G.inv.ammo = (G.inv.ammo || 0) - a;
            mateLeave(m, '식량과 물자를 들고 이탈');
            gMorale(-5); gTension(10); chgSuspicion(8);
            toast(m.name + '이(가) 식량 ' + f + '·물 ' + w + '·탄약 ' + a + '을 들고 떠났다', 'warn');
            addJournal(m.name + '이(가) 물자를 들고 탈주했다.', 'warn');
            evSpawnNear(3, 220, 20);
            return;
          }
        }
      }
    }
    if (G.suspicion >= 70 && !G.flags.voted && G.mates.length >= 1 && !G.pendingVote && !G.modal) {
      G.flags.voted = true; G.pendingVote = true;
    }
  }
  if (settings && !settings.auto) settings.auto = { food: false, warm: false, heal: false };
  function updateAutoUse(dt) {
    G.autoT = Math.max(0, (G.autoT || 0) - dt);
    if (G.autoT > 0 || !settings.auto || G.screen !== 'game' || !G.p) return;
    const p = G.p, a = settings.auto;
    if (a.heal && p.hp <= p.hpMax * 0.3) {
      if (p.bleed > 0 && (G.inv.bandage || 0) > 0) { useItem('bandage'); toast('자동 — 붕대로 출혈을 멈췄다', 'good'); G.autoT = 0.8; return; }
      if ((G.inv.medkit || 0) > 0) { useItem('medkit'); toast('자동 — 응급 키트를 사용했다', 'good'); G.autoT = 0.8; return; }
      if ((G.inv.med || 0) > 0) { healWithMed(); toast('자동 — 구급약을 사용했다', 'good'); G.autoT = 0.8; return; }
      if ((G.inv.bandage || 0) > 0) { useItem('bandage'); toast('자동 — 붕대를 사용했다', 'good'); G.autoT = 0.8; return; }
    }
    if (a.food) {
      if (p.hunger <= 25) {
        const order = ['food', 'stew2', 'stew', 'fieldration', 'cupramen', 'ramen', 'fruitcan', 'jerky', 'energybar', 'choco'];
        for (let i = 0; i < order.length; i++) if ((G.inv[order[i]] || 0) > 0) { useItem(order[i]); toast('자동 — ' + ITEMS[order[i]].name + '을(를) 먹었다', 'good'); G.autoT = 0.8; return; }
      }
      if (p.thirst <= 25) {
        const order = ['water', 'energy', 'coffee', 'fruitcan'];
        for (let i = 0; i < order.length; i++) if ((G.inv[order[i]] || 0) > 0) { useItem(order[i]); toast('자동 — ' + ITEMS[order[i]].name + '을(를) 마셨다', 'good'); G.autoT = 0.8; return; }
      }
    }
    if (a.warm && p.warmth <= 30) {
      const order = ['blanket', 'stew2', 'stew', 'cupramen', 'herbtea', 'coffee', 'choco'];
      for (let i = 0; i < order.length; i++) if ((G.inv[order[i]] || 0) > 0) { useItem(order[i]); toast('자동 — ' + ITEMS[order[i]].name + '으로 몸을 녹였다', 'good'); G.autoT = 0.8; return; }
    }
  }
  function showAlert(kind, text) {
    const box = $('alertBox'); const vg = $('vignette');
    if (box) {
      box.textContent = text;
      box.className = 'alertbox ' + kind;
      box.hidden = false;
      clearTimeout(G.alertT);
      G.alertT = setTimeout(function () { box.hidden = true; }, 4200);
    }
    if (vg) {
      vg.className = 'vignette ' + kind;
      clearTimeout(G.vgnT);
      G.vgnT = setTimeout(function () { vg.className = 'vignette'; }, 3200);
    }
    addShake(kind === 'pulse' ? 3 : kind === 'cold' ? 2 : 1.5);
    addJournal('위험 경고 — ' + text, 'warn');
    toast(text, 'warn');
  }
  function updateWarnings() {
    const p = G.p; if (!p) return;
    if (!G.warn) G.warn = { cold: false, food: false, hp: false };
    const w = G.warn;
    if (p.warmth <= 25 && !w.cold) { w.cold = true; showAlert('cold', '손끝이 시리고 오한이 엄습한다... 불을 피우거나 따뜻한 곳에 들어가야 한다.'); }
    else if (p.warmth > 45) w.cold = false;
    if ((p.hunger <= 20 || p.thirst <= 20) && !w.food) { w.food = true; showAlert('dizzy', '현기증이 나고 시야가 흐려진다... 당장 음식이나 물이 필요하다.'); }
    else if (p.hunger > 35 && p.thirst > 35) w.food = false;
    if ((p.hp <= p.hpMax * 0.25 || p.infection >= 80) && !w.hp) {
      w.hp = true;
      showAlert('pulse', p.infection >= 80 && p.hp > p.hpMax * 0.25 ? '몸속이 뜨겁고 심장이 미친 듯이 뛴다. 감염이 말기로 치닫는다.' : '심장이 미친 듯이 뛴다. 이대로는 버티기 힘들다.');
    }
    else if (p.hp > p.hpMax * 0.45 && p.infection < 70) w.hp = false;
  }

  /* ------------------------------------------------ locks */
  function lockFastBy(lk) {
    if (CD().lockMaster || hasMateEff('lock') || G.flags.lockKey) return true;
    if (lk && G.flags.guardCode && lk.zone === 'checkpoint') return true;
    if (lk && G.flags.policeOrder && lk.zone === 'pol') return true;
    return false;
  }
  function openLock(lk) {
    const fast = lockFastBy(lk);
    for (let i = 0; i < G.world.locks.length; i++) if (G.world.locks[i].zone === lk.zone) G.world.locks[i].open = true;
    G.stats.locks++;
    unlockAch('locksmith');
    const zdef = G.world.zones.filter(function (z) { return z.id === lk.zone; })[0];
    const zname = zdef ? zdef.name : '건물';
    if (fast) {
      toast(zname + ' 잠금 해제 — 무소음', 'good');
      addJournal(zname + '의 잠금을 무소음으로 해제했다.', 'good');
    } else {
      toast(zname + ' 잠금 해제 — 소음이 주변에 퍼졌다', 'warn');
      addJournal(zname + '의 잠금을 공구로 땄다 (소음 발생).', 'warn');
      G.p.noise = Math.max(G.p.noise, 300);
      attractZombies(lk.x, lk.y, 360, 5);
      if (Math.random() < 0.5) spawnZombie(clamp(lk.x + 70, 24, WORLD - 24), clamp(lk.y + 10, 24, WORLD - 24), zombieType());
    }
    saveRunSoon();
  }

  /* ------------------------------------------------ escape / holdout / ending triggers */
  function escReqList(id) {
    const d = ESCAPE_DEFS[id];
    if (!d || !d.reqs) return [];
    return d.reqs();
  }
  function nearEscapeZone(id) {
    const d = ESCAPE_DEFS[id];
    if (!d) return false;
    if (id === 'solo') return true;
    if (!G.world || !G.world.nodes) return false;
    for (let i = 0; i < G.world.nodes.length; i++) {
      const n = G.world.nodes[i];
      if (n.kind !== id) continue;
      if (id === 'convoy') { if (dist(n.x, n.y, G.p.x, G.p.y) < 150) return true; }
      else if (dist(n.x, n.y, G.p.x, G.p.y) < 120) return true;
    }
    return false;
  }
  function tryEscape(id) {
    if (G.screen !== 'game') return;
    if (G.modal) return;
    if (G.map !== 2 && id !== 'solo') { toast('탈출 루트는 최종 구역(외곽 항구)에서 열린다', 'warn'); return; }
    const d = ESCAPE_DEFS[id];
    if (!d) return;
    if (id === 'solo' && !G.flags.counselMaster) { toast('아직 혼자 떠날 수 없다', 'warn'); return; }
    if (G.map === 2 && id !== 'solo' && G.holdout) { toast('이미 구조 신호를 보내고 있다 — 버텨라!', 'warn'); return; }
    if (!nearEscapeZone(id)) { toast(d.node + ' 근처에서만 실행할 수 있다', 'warn'); return; }
    if (id === 'convoy' && !G.p.veh) { toast('차량에 탑승한 상태에서만 돌파할 수 있다', 'warn'); return; }
    const reqs = escReqList(id);
    const bad = reqs.filter(function (r) { return !r.ok; });
    if (bad.length) {
      toast('조건 부족 — ' + bad.map(function (b) { return b.label; }).join(' · '), 'warn');
      addJournal('탈출 준비 부족 (' + d.name + '): ' + bad.map(function (b) { return b.label; }).join(', '), 'warn');
      return;
    }
    if (id === 'solo') {
      showCutscene(d.lines, function () { finishEnding('survivor'); });
      return;
    }
    d.consume();
    saveRunSoon();
    showCutscene(d.lines, function () {
      if (d.holdout) {
        const total = Math.max(20, d.holdout - (G.flags.broadcastBoost ? 12 : 0) - (trusted('youtuber') || G.classId === 'youtuber' ? 5 : 0));
        startHoldout(total, d.ending);
      } else {
        finishEnding(d.ending);
      }
    });
  }
  function startHoldout(sec, endingId) {
    G.holdout = { kind: endingId, t: sec, total: sec, spawnT: 0.5 };
    toast('구조 신호 송신 완료 — ' + Math.round(sec) + '초간 버텨라!', 'warn');
    addJournal('구조 신호를 보냈다. ' + Math.round(sec) + '초간 버텨야 한다.', 'story');
    Sfx.wave();
  }
  function updateHoldout(dt) {
    if (!G.holdout) return;
    const h = G.holdout;
    h.t -= dt;
    h.spawnT -= dt;
    if (h.spawnT <= 0) {
      h.spawnT = 5.5;
      const n = 3 + Math.floor(G.day * 0.6);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, r = 260 + Math.random() * 160;
        const z = spawnZombie(clamp(G.p.x + Math.cos(a) * r, 30, WORLD - 30), clamp(G.p.y + Math.sin(a) * r, 30, WORLD - 30), zombieType());
        if (z) { z.aggroT = 30; z.mode = 'player'; }
      }
      Sfx.groan();
    }
    if (h.t <= 0) {
      const eid = h.kind;
      G.holdout = null;
      finishEnding(eid);
    }
  }
  function startDefense(sec, label) {
    if (G.defense) return;
    G.defense = { t: sec, total: sec, spawnT: 0.2, label: label || '거점 방어', repairT: 1 };
    toast((label || '거점 방어') + ' — ' + Math.round(sec) + '초간 거점을 지켜라!', 'warn');
    addJournal((label || '거점 방어') + ' 웨이브가 시작됐다.', 'warn');
    Sfx.wave();
  }
  function updateDefense(dt) {
    if (!G.defense) return;
    const df = G.defense;
    df.t -= dt;
    df.spawnT -= dt;
    df.repairT -= dt;
    if (df.spawnT <= 0) {
      df.spawnT = 6;
      const n = 3 + Math.floor(G.day * 0.7);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, r = 240 + Math.random() * 140;
        const z = spawnZombie(clamp(G.base.x + Math.cos(a) * r, 30, WORLD - 30), clamp(G.base.y + Math.sin(a) * r, 30, WORLD - 30), zombieType());
        if (z) { z.aggroT = 30; z.mode = 'base'; }
      }
    }
    if (df.repairT <= 0) {
      df.repairT = 1;
      if (hasMateEff('tool') || G.classId === 'toolmaker') {
        for (let i = 0; i < G.structs.length; i++) G.structs[i].hp = Math.min(G.structs[i].maxhp, G.structs[i].hp + 6);
        G.base.hp = Math.min(G.base.maxhp, G.base.hp + 3);
      }
      if (hasMateEff('infect') && dist(G.p.x, G.p.y, G.base.x, G.base.y) < 160) G.p.hp = Math.min(G.p.hpMax, G.p.hp + 2);
    }
    if (G.base.broken) {
      G.defense = null;
      addJournal('거점 방어 실패 — 거점이 무너졌다.', 'warn');
      return;
    }
    if (df.t <= 0) {
      G.defense = null;
      G.stats.waves++;
      unlockAch('night_wave');
      const bonus = 12 + G.day * 2;
      G.runPoints = (G.runPoints || 0) + bonus;
      addMat('ammo', 6); addMat('med', 1); addMat('parts', 2);
      gMorale(6); gTension(-4);
      toast('거점 방어 성공! 보상 — 탄약 6 · 구급약 1 · 부품 2 · 사기 +6', 'good');
      addJournal('야간 웨이브 방어 성공 — 생존 포인트 +' + bonus, 'good');
    }
  }

  /* ------------------------------------------------ radio timed missions */
  const MISSION_KINDS = [
    { id: 'rescue', title: '갇힌 생존자 구조 요청', text: '무전에서 다급한 목소리가 들린다. 좌표가 찍혔다.', reward: 'newmate' },
    { id: 'supply', title: '보급 투하 지점 확보', text: '하늘에서 보급 상자가 떨어졌다. 누가 먼저 닿을지 모른다.', reward: 'supply' },
    { id: 'medical', title: '의료품 긴급 회수', text: '안전기지의 무전 — 약품 캐시가 근처에 있다. 지금 가야 한다.', reward: 'med' },
    { id: 'cache', title: '군용 부품 캐시 확보', text: '암호화된 좌표가 잡혔다. 희귀 부품이 있을지 모른다.', reward: 'parts' },
    { id: 'signal', title: '미상의 구조 신호', text: '잡음 섞인 좌표 하나. 누군가 아직 살아 있을지도 모른다.', reward: 'hint' }
  ];
  function startMission() {
    if (G.mission || !G.world) return;
    const k = MISSION_KINDS[(Math.random() * MISSION_KINDS.length) | 0];
    const zs = G.world.zones.filter(function (z) { return z.id !== 'safe'; });
    if (!zs.length) return;
    const z = zs[(Math.random() * zs.length) | 0];
    const x = (z.x + z.w / 2) * TILE + (Math.random() - 0.5) * 40;
    const y = (z.y + z.h / 2) * TILE + (Math.random() - 0.5) * 40;
    let t = 120 + Math.random() * 40;
    if (CD().radioBonus) t *= 1.25;
    G.mission = { kind: k, title: k.title, x: x, y: y, t: t, total: t };
    toast('라디오 신호 — ' + k.title + ' (제한 ' + Math.round(t) + '초)', 'good');
    addJournal('라디오 신호: ' + k.title + ' — 제한 시간 ' + Math.round(t) + '초', 'story');
    Sfx.rescue();
  }
  function resolveMission() {
    const m = G.mission;
    if (!m) return;
    const bonus = CD().radioBonus ? 2 : 1;
    let res = '';
    if (m.kind.reward === 'newmate') {
      if (G.mates.length < MAX_MATES) {
        const mate = addMate(null, 'follow');
        if (mate) {
          const sv = SURVIVORS[mate.t];
          res = '<b>' + esc(mate.name) + ' (' + sv.role + ')</b>을(를) 구조했다! ' + esc(sv.perk);
          if (bonus > 1) { addMat('ammo', 8); addMat('med', 2); res += '<br>방송 보너스 — 탄약 8 · 구급약 2'; }
        } else {
          addMat('ammo', 10); addMat('food', 3); addMat('med', 2);
          res = '동료가 가득 차 보급품만 챙겼다 — 탄약 10 · 통조림 3 · 구급약 2';
        }
      } else {
        addMat('ammo', 10); addMat('food', 3); addMat('med', 2);
        res = '동료가 가득 차 보급품만 챙겼다 — 탄약 10 · 통조림 3 · 구급약 2';
      }
    } else if (m.kind.reward === 'supply') {
      addMat('ammo', 10 * bonus); addMat('food', 2); addMat('water', 2); addMat('med', 1); addMat('battery', 1);
      res = '보급 상자 확보 — 탄약 ' + (10 * bonus) + ' · 통조림 2 · 물 2 · 구급약 1 · 배터리 1';
    } else if (m.kind.reward === 'med') {
      addMat('med', 2 * bonus); addMat('antibiot', 1); addMat('herb', 2); addMat('chem', 1);
      if (m.kind.reward === 'med' && !G.flags.missionHint) { G.flags.missionHint = true; addMat('clue', 1); res = '의료품 캐시 확보 — 구급약 ' + (2 * bonus) + ' · 항생제 1 · 약초 2 · <b>환자 기록 1</b>'; }
      else res = '의료품 캐시 확보 — 구급약 ' + (2 * bonus) + ' · 항생제 1 · 약초 2 · 화학약품 1';
    } else if (m.kind.reward === 'parts') {
      addMat('parts', 4 * bonus); addMat('battery', 2); addMat('scrap', 6);
      if (Math.random() < 0.5) { addMat('powercell', 1); res = '군용 부품 캐시 — 부품 ' + (4 * bonus) + ' · 배터리 2 · <b>고전압 전지 1</b>'; }
      else res = '군용 부품 캐시 — 부품 ' + (4 * bonus) + ' · 배터리 2 · 고철 6';
    } else {
      addMat('parts', 2); addMat('battery', 1); addMat('clue', 1);
      res = '미상의 신호를 추적했다 — 부품 2 · 배터리 1 · <b>환자 기록 1</b> (엔딩 힌트)';
    }
    gMorale(3);
    G.stats.missions++;
    unlockAch('radio_hero');
    addJournal('긴급 미션 완료 — ' + m.title, 'good');
    Sfx.craft();
    G.mission = null;
    showEventResult('긴급 미션 완료', { res: res }, closeModal);
  }
  function updateMissions(dt) {
    G.misT = (G.misT || 0) - dt;
    if (!G.mission && G.misT <= 0) {
      G.misT = 180 + Math.random() * 80;
      if (G.day >= 2) G.pendingMission = true;
    }
    if (G.mission) {
      G.mission.t -= dt;
      if (G.mission.t <= 0) {
        addJournal('긴급 미션 실패 — ' + G.mission.title + ' (시간 초과)', 'warn');
        toast('신호가 끊겼다 — ' + G.mission.title, 'warn');
        gMorale(-2);
        G.mission = null;
      }
    }
  }

  /* ================================================== survivor trouble events */
  const EVENTS = [
    { id: 'ration', needMate: true, title: '식량 배분 다툼',
      text: function (g, c) { return '<div class="evline"><p>' + esc(c.mate.name) + '이(가) 마지막 통조림 하나를 두고 눈치를 본다. 모두의 배가 고프다.</p></div>'; },
      choices: [
        { label: '공평하게 나눠 먹는다', hint: '통조림 1 소모 · 사기 +5 · 긴장 -3', apply: function (g) {
          if ((g.inv.food || 0) > 0) { g.inv.food--; gMorale(5); gTension(-3); return { res: '통조림 하나를 반으로 갈라 나눴다. <b>불만이 잦아들었다.</b>' }; }
          gMorale(2); return { res: '나눌 통조림이 없었다. <b>빈 손을 보여주고 씁쓸하게 웃었다.</b>' };
        } },
        { label: '일하는 사람부터 준다', hint: '사기 -3 · 긴장 +5', apply: function () { gMorale(-3); gTension(5); return { res: '몸을 쓰는 쪽이 먼저 받았다. <b>약한 쪽의 표정이 굳었다.</b>' }; } },
        { label: '아껴두고 굶긴다', hint: '사기 -6 · 긴장 +8', apply: function () { gMorale(-6); gTension(8); return { res: '통조림은 창고에 다시 들어갔다. <b>배고픔은 불평으로 돌아왔다.</b>' }; } }
      ] },
    { id: 'medicine', needMate: true, title: '부상자 치료제',
      text: function (g, c) { return '<div class="evline"><p>' + esc(c.mate.name) + '의 팔에 상처가 깊다. 구급약이 남아 있다.</p></div>'; },
      choices: [
        { label: '구급약을 쓴다', hint: '구급약 1 소모 · 사기 +9 · 긴장 -5', apply: function (g) {
          if ((g.inv.med || 0) > 0) { g.inv.med--; gMorale(9); gTension(-5); chgTrust(evMateLast, 8); return { res: '상처를 꿰매고 약을 발랐다. <b>' + esc(evMateLast.name) + '의 신뢰가 올랐다.</b>' }; }
          gMorale(-2); return { res: '구급약이 없었다. <b>붕대로 대신 감아 주었다.</b>' };
        } },
        { label: '붕대로 대신 감는다', hint: '붕대 1 소모 · 사기 +3', apply: function (g) {
          if ((g.inv.bandage || 0) > 0) { g.inv.bandage--; gMorale(3); return { res: '피를 멈추고 붕대를 감았다. <b>일단은 버틸 수 있겠다.</b>' }; }
          return { res: '붕대도 없었다. <b>그냥 지켜보는 수밖에.</b>' };
        } },
        { label: '아껴두고 지켜본다', hint: '사기 -5 · 긴장 +8', apply: function () { gMorale(-5); gTension(8); trustAll(-2); return { res: '약은 아껴 두었다. <b>다른 동료들의 시선이 차가워졌다.</b>' }; } }
      ] },
    { id: 'stranger', needMate: false, title: '낯선 생존자가 문을 두드린다',
      text: function () { return '<div class="evline"><p>떨리는 목소리로 합류를 청한다. 손에는 아무것도 없지만, 눈빛만은 살아 있다.</p></div>'; },
      choices: [
        { label: '받아들인다', hint: '합류 · 사기 +4 (숨은 위험 있음)', apply: function (g) {
          if (g.mates.length >= MAX_MATES) { gMorale(2); return { res: '자리가 없다. <b>물 한 모금만 주고 돌려보냈다.</b>' }; }
          if (Math.random() < 0.68) { const m = addMate(null, 'base'); gMorale(4); gTension(-2); return { res: '<b>' + esc(m.name) + ' (' + esc(SURVIVORS[m.t].role) + ')</b>이(가) 합류했다.' }; }
          gTension(8); gMorale(-4); g.inv.food = Math.max(0, (g.inv.food || 0) - 2); chgSuspicion(4);
          return { res: '받아들였지만 밤새 식량이 조금 사라졌다. <b>낯선 자의 손버릇이 나빴다.</b>' };
        } },
        { label: '문전에서 돌려보낸다', hint: '사기 -2 · 긴장 +3', apply: function () { gMorale(-2); gTension(3); return { res: '문을 잠갔다. <b>발걸음이 멀어지고, 침묵이 남았다.</b>' }; } },
        { label: '물자만 나눠주고 보낸다', hint: '통조림 1 · 물 1 소모 · 사기 +6', apply: function (g) {
          if ((g.inv.food || 0) > 0) g.inv.food--;
          if ((g.inv.water || 0) > 0) g.inv.water--;
          gMorale(6); return { res: '통조림과 물을 건넸다. <b>동료들이 고개를 끄덕였다.</b>' };
        } }
      ] },
    { id: 'watch', needMate: true, title: '야간 경비 태만',
      text: function (g, c) { return '<div class="evline"><p>' + esc(c.mate.name) + '이(가) 경비 교대 시간에 잠들어 있었다. 다행히 아무도 거점에 닿지 않았지만…</p></div>'; },
      choices: [
        { label: '단단히 혼낸다', hint: '사기 -4 · 긴장 +6', apply: function () { gMorale(-4); gTension(6); return { res: '호통이 거점에 울렸다. <b>분위기가 얼어붙었다.</b>' }; } },
        { label: '교대표를 다시 짠다', hint: '사기 +5 · 긴장 -3', apply: function () { gMorale(5); gTension(-3); return { res: '교대 시간을 다시 나눴다. <b>모두가 고개를 끄덕였다.</b>' }; } },
        { label: '청소·수리 벌칙을 준다', hint: '긴장 +5 · 사기 -1', apply: function () { gTension(5); gMorale(-1); return { res: '벌칙이 웃음으로 넘어갔다. <b>그래도 기분은 썩 좋지 않다.</b>' }; } }
      ] },
    { id: 'noise', needMate: false, title: '소음 — 녹슨 셔터',
      text: function () { return '<div class="evline"><p>누군가 철제 셔터를 잘못 건드려 요란한 소리가 났다. 곧이어 멀리서 발소리가 몰려온다.</p></div>'; },
      choices: [
        { label: '즉시 자세를 잡고 막아낸다', hint: '좀비 4마리 습격 · 사기 +4 · 긴장 -2', apply: function () { evSpawnNear(4, 220, 30); gMorale(4); gTension(-2); return { res: '자세를 낮추고 <b>밀려오는 좀비를 받아냈다.</b>' }; } },
        { label: '자리를 옮긴다', hint: '통조림 1 · 물 1 소모 · 긴장 -2', apply: function (g) { if ((g.inv.food || 0) > 0) g.inv.food--; if ((g.inv.water || 0) > 0) g.inv.water--; gTension(-2); return { res: '조용히 자리를 피했다. <b>발소리가 멀어졌다.</b>' }; } },
        { label: '그냥 버틴다', hint: '좀비 7마리 유인 · 긴장 +6', apply: function () { evSpawnNear(7, 260, 30); gTension(6); return { res: '소리를 무시했다. <b>어둠 속에서 눈들이 몰려온다.</b>' }; } }
      ] },
    { id: 'move', needMate: false, title: '거점 이전, 언제 움직일까',
      text: function () { return '<div class="evline"><p>동료들이 지도를 둘러싸고 말이 갈린다. 떠날 곳과 남을 이유가 동시에 눈에 밟힌다.</p></div>'; },
      choices: [
        { label: '다음 구역이 보이면 바로 떠난다', hint: '사기 +4 · 긴장 -3', apply: function () { gMorale(4); gTension(-3); g.flags.moveReady = true; return { res: '모두가 떠날 준비를 다짐했다. <b>발걸음이 가벼워졌다.</b>' }; } },
        { label: '하나 더 정리하고 움직인다', hint: '사기 -1 · 긴장 +3 · 고철 2·부품 1', apply: function (g) { addMat('scrap', 2); addMat('parts', 1); gMorale(-1); gTension(3); return { res: '조금 더 털기로 했다. <b>고철 2 · 부품 1 확보.</b>' }; } },
        { label: '투표로 정한다', hint: '사기 +3 · 긴장 -4', apply: function () { gMorale(3); gTension(-4); return { res: '손을 들어 정했다. <b>결정의 책임을 나눠 가졌다.</b>' }; } }
      ] },
    { id: 'hoard', needMate: true, title: '비밀 창고',
      text: function (g, c) { return '<div class="evline"><p>' + esc(c.mate.name) + '의 침구 밑에서 말린 육포와 통조림이 나왔다. 숨긴 이유는 말하지 않는다.</p></div>'; },
      choices: [
        { label: '몰수해서 전부 공유한다', hint: '식량 +2 · 사기 +5 · 긴장 -2 · 신뢰 -6', apply: function (g, c) { addMat('food', 2); gMorale(5); gTension(-2); chgTrust(c.mate, -6); return { res: '창고에 넣고 모두와 나눴다. <b>통조림 2개를 되찾았다.</b>' }; } },
        { label: '모르는 척 넘긴다', hint: '긴장 +6 · 사기 -2 · 의심도 +6', apply: function () { gTension(6); gMorale(-2); chgSuspicion(6); return { res: '모른 척했다. <b>불신이 조용히 쌓였다.</b>' }; } },
        { label: '해당 동료를 내보낸다', hint: '동료 1명 이탈 · 긴장 -6 · 사기 -4', apply: function (g, c) { mateLeave(c.mate, '비밀 창고 은닉'); gTension(-6); gMorale(-4); return { res: esc(c.mate.name) + '이(가) 짐을 싸서 떠났다. <b>표정은 아무도 보지 않았다.</b>' }; } }
      ] },
    { id: 'radio_own', needMate: true, title: '무전기 독점 사용',
      text: function (g, c) { return '<div class="evline"><p>' + esc(c.mate.name) + '이(가) 밤마다 무전기를 붙들고 있다. 다른 이들은 신호를 못 잡는다며 볼멘소리다.</p></div>'; },
      choices: [
        { label: '교대로 쓰게 한다', hint: '사기 +4 · 긴장 -2', apply: function () { gMorale(4); gTension(-2); return { res: '시간표를 정했다. <b>모두가 잡음을 나눠 들었다.</b>' }; } },
        { label: '무전으로 구조 신호를 보낸다', hint: '보급 신호 좌표 획득 · 긴장 +2', apply: function (g) {
          if (!g.beacon) { const z = g.world.zones.filter(function (zz) { return zz.id !== 'safe'; })[0]; g.beacon = { x: (z.x + z.w / 2) * TILE, y: (z.y + z.h / 2) * TILE, kind: 'supply', born: g.t }; }
          gTension(2); return { res: '무전 주파수를 맞췄다. <b>지도에 보급 신호가 찍혔다.</b>' };
        } },
        { label: '무전기를 회수한다', hint: '사기 -4 · 긴장 +4', apply: function () { gMorale(-4); gTension(4); return { res: '무전기를 거둬들였다. <b>침묵이 더 커졌다.</b>' }; } }
      ] },
    { id: 'pet', needMate: true, title: '버려둔 것을 찾아 달라고 한다',
      text: function (g, c) { return '<div class="evline"><p>' + esc(c.mate.name) + '의 목소리가 갈라진다. 예전 집 근처에 남겨 둔 반려동물, 또는 가족의 유품이 생각난다는 것이다.</p></div>'; },
      choices: [
        { label: '같이 찾아 나선다', hint: '체력 -8 · 사기 +9 · 긴장 -5 · 신뢰 +10', apply: function (g, c) { g.p.hp = Math.max(1, g.p.hp - 8); gMorale(9); gTension(-5); chgTrust(c.mate, 10); return { res: '위험한 길을 함께 갔다. <b>작은 물건 하나를 건져 왔다.</b>' }; } },
        { label: '위험하니 포기하게 한다', hint: '사기 -4 · 긴장 +3', apply: function (g, c) { gMorale(-4); gTension(3); chgTrust(c.mate, -5); return { res: '고개를 저었다. <b>' + esc(c.mate.name) + '은(는) 더 묻지 않았다.</b>' }; } },
        { label: '대신 작은 유품을 챙겨준다', hint: '사기 +2 · 신뢰 +4', apply: function (g, c) { gMorale(2); chgTrust(c.mate, 4); return { res: '주머니에서 나온 작은 물건을 건넸다. <b>손이 조금 떨렸다.</b>' }; } }
      ] },
    { id: 'betray_plan', needMate: true, title: '짐을 싸는 소리',
      text: function (g, c) { return '<div class="evline"><p>' + esc(c.mate.name) + '이(가) 밤을 틈타 배낭을 챙기고 있다. 물자를 들고 떠나려는 듯하다.</p></div>'; },
      choices: [
        { label: '붙잡아 설득한다', hint: '신뢰 +8 · 사기 +2', apply: function (g, c) {
          chgTrust(c.mate, 8); gMorale(2);
          if (Math.random() < 0.7) { gTension(-5); return { res: '이야기를 끝까지 들었다. <b>배낭을 내려놓았다.</b>' }; }
          gTension(5); return { res: '말이 통하지 않았다. <b>그래도 일단은 남기로 했다.</b>' };
        } },
        { label: '조용히 감시한다', hint: '긴장 +4 · 의심도 +4', apply: function () { gTension(4); chgSuspicion(4); return { res: '잠든 척 지켜봤다. <b>그는 결국 짐을 풀지 않았다.</b>' }; } },
        { label: '보내준다', hint: '동료 1명 이탈 · 사기 -3 · 긴장 -4', apply: function (g, c) { mateLeave(c.mate, '이별을 택했다'); gMorale(-3); gTension(-4); return { res: '문을 열어 주었다. <b>뒷모습이 어둠에 묻혔다.</b>' }; } }
      ] },
    { id: 'rookie', needMate: true, title: '떨어진 탄약',
      text: function (g, c) { return '<div class="evline"><p>' + esc(c.mate.name) + '이(가) 탄약 상자를 떨어뜨렸다. 탄피가 바닥에 흩어지고, 모두의 시선이 쏠린다.</p></div>'; },
      choices: [
        { label: '같이 줍는다', hint: '탄약 -2 · 사기 +4 · 신뢰 +4', apply: function (g, c) { g.inv.ammo = Math.max(0, (g.inv.ammo || 0) - 2); gMorale(4); chgTrust(c.mate, 4); return { res: '무릎을 굽혀 같이 주웠다. <b>웃음이 터졌다.</b>' }; } },
        { label: '호통친다', hint: '사기 -3 · 긴장 +5', apply: function () { gMorale(-3); gTension(5); return { res: '호통이 울렸다. <b>고개가 숙여졌다.</b>' }; } },
        { label: '격려하고 넘긴다', hint: '사기 +6 · 긴장 -3', apply: function (g, c) { gMorale(6); gTension(-3); chgTrust(c.mate, 3); return { res: '괜찮다고 말해 줬다. <b>표정이 밝아졌다.</b>' }; } }
      ] },
    { id: 'water', needMate: false, title: '물 분배',
      text: function () { return '<div class="evline"><p>물통이 바닥을 보인다. 목이 마른 사람이 먼저 손을 뻗는다.</p></div>'; },
      choices: [
        { label: '필터로 물을 거른다', hint: '정수 필터 보유 시 사기 +7 · 긴장 -4 / 없으면 물 1 소모', apply: function (g) {
          if (g.mods && g.mods.filter) { gMorale(7); gTension(-4); return { res: '거른 물을 돌렸다. <b>모두가 시원하게 목을 축였다.</b>' }; }
          if ((g.inv.water || 0) > 0) { g.inv.water--; gMorale(4); return { res: '남은 물을 나눠 마셨다. <b>물 1 소모.</b>' }; }
          gMorale(-1); return { res: '거를 필터도 물도 없다. <b>침만 삼켰다.</b>' };
        } },
        { label: '오늘은 아낀다', hint: '수분 -15 · 사기 -2', apply: function (g) { g.p.thirst = clamp(g.p.thirst - 15, 0, 100); gMorale(-2); return { res: '물통을 다시 덮었다. <b>목이 더 말라온다.</b>' }; } },
        { label: '차례로 나눈다', hint: '사기 +2 · 긴장 -3', apply: function () { gMorale(2); gTension(-3); return { res: '한 모금씩 돌렸다. <b>순서가 지켜졌다.</b>' }; } }
      ] },
    { id: 'song', needMate: false, title: '밤의 노래',
      text: function () { return '<div class="evline"><p>누가 낮게 노래를 흥얼거린다. 오랜만에 듣는 목소리에 모두가 잠시 멈춘다.</p></div>'; },
      choices: [
        { label: '불러도 좋다고 한다', hint: '사기 +8 · 좀비 3마리 유인', apply: function () { gMorale(8); evSpawnNear(3, 240, 20); return { res: '노랫소리가 밤에 퍼졌다. <b>멀리서 발소리가 섞였다.</b>' }; } },
        { label: '조용히 하라고 한다', hint: '사기 -3', apply: function () { gMorale(-3); return { res: '노래가 끊겼다. <b>침묵이 더 무겁게 내려앉았다.</b>' }; } },
        { label: '아주 작게만 부르게 한다', hint: '사기 +4 · 긴장 -2', apply: function () { gMorale(4); gTension(-2); return { res: '입술만 움직이는 노래가 이어졌다. <b>나직한 온기가 퍼졌다.</b>' }; } }
      ] },
    { id: 'sick', needMate: true, title: '발열',
      text: function (g, c) { return '<div class="evline"><p>' + esc(c.mate.name) + '이(가) 식은땀을 흘리며 열이 오른다. 물린 자국은 없다고 하지만, 모두가 그 팔을 본다.</p></div>'; },
      choices: [
        { label: '따로 격리해 지켜본다', hint: '사기 -3 · 긴장 -4', apply: function (g, c) { gMorale(-3); gTension(-4); chgTrust(c.mate, -3); return { res: '작은 방에 따로 눕혔다. <b>다음 아침 열은 내렸다.</b>' }; } },
        { label: '항생제를 투여한다', hint: '항생제 1 소모 · 사기 +8 · 신뢰 +8', apply: function (g, c) {
          if ((g.inv.antibiot || 0) > 0) { g.inv.antibiot--; gMorale(8); chgTrust(c.mate, 8); return { res: '항생제를 먹였다. <b>' + esc(c.mate.name) + '의 열이 내려갔다.</b>' }; }
          gMorale(-2); return { res: '항생제가 없다. <b>물수건만 얹어 두었다.</b>' };
        } },
        { label: '모른 척한다', hint: '긴장 +8 · 사기 -2 · 신뢰 -6', apply: function (g, c) { gTension(8); gMorale(-2); chgTrust(c.mate, -6); return { res: '외면했다. <b>기침 소리가 밤새 들렸다.</b>' }; } }
      ] },
    { id: 'trade', needMate: false, title: '지나가는 무리와 교역',
      text: function () { return '<div class="evline"><p>철조망 너머로 낯선 생존자 무리가 물건을 흔든다. 통조림과 탄약을 바꾸겠단다.</p></div>'; },
      choices: [
        { label: '탄약 4 ↔ 통조림 3', hint: '탄약 4 ↔ 통조림 3', apply: function (g) {
          if ((g.inv.ammo || 0) < 4) return { res: '탄약이 부족해 거래가 무산됐다.' };
          g.inv.ammo -= 4; addMat('food', 3); g.stats.trades++; if (g.stats.trades >= 3) unlockAch('trader');
          return { res: '탄약 4발을 내주고 <b>통조림 3개를 받았다.</b>' };
        } },
        { label: '고철 4 ↔ 부품 2', hint: '고철 4 ↔ 부품 2', apply: function (g) {
          if ((g.inv.scrap || 0) < 4) return { res: '고철이 부족해 거래가 무산됐다.' };
          g.inv.scrap -= 4; addMat('parts', 2); g.stats.trades++; if (g.stats.trades >= 3) unlockAch('trader');
          return { res: '고철 4개를 내주고 <b>부품 2개를 받았다.</b>' };
        } },
        { label: '거래하지 않는다', hint: '긴장 -1', apply: function () { gTension(-1); return { res: '손을 흔들어 보냈다. <b>무리가 어둠 속으로 사라졌다.</b>' }; } }
      ] },
    { id: 'fire_seat', needMate: false, title: '불 곁의 자리',
      text: function () { return '<div class="evline"><p>모닥불 곁은 늘 좁다. 오늘은 유난히 서로의 어깨가 부딪힌다.</p></div>'; },
      choices: [
        { label: '교대로 불 곁에 앉게 한다', hint: '사기 +4 · 긴장 -3', apply: function () { gMorale(4); gTension(-3); return { res: '순서를 정했다. <b>불빛 아래 표정들이 조금 누그러졌다.</b>' }; } },
        { label: '내가 밤새 불을 지킨다', hint: '체력 -6 · 사기 +6', apply: function (g) { g.p.hp = Math.max(1, g.p.hp - 6); gMorale(6); return { res: '밤새 장작을 넣었다. <b>아침의 얼굴들이 밝았다.</b>' }; } },
        { label: '불을 더 크게 피운다', hint: '목재 2 소모 · 사기 +5 · 긴장 -2', apply: function (g) {
          if ((g.inv.wood || 0) >= 2) { g.inv.wood -= 2; gMorale(5); gTension(-2); return { res: '불길이 커졌다. <b>모두가 손을 녹였다.</b>' }; }
          gMorale(2); return { res: '넣을 장작이 부족했다. <b>불빛이 잠깐 일렁였다.</b>' };
        } }
      ] },
    { id: 'sacrifice', needMate: true, title: '무너지는 천장',
      text: function (g, c) { return '<div class="evline"><p>뒤지던 건물의 천장이 삐걱거린다. 문이 막혔다. 누군가 버팀목을 잡아야 나머지가 빠져나갈 수 있다.</p></div>'; },
      choices: [
        { label: '내가 버틴다', hint: '체력 -30% · 사기 +10 · 신뢰 +10', apply: function (g) {
          g.p.hp = Math.max(1, g.p.hp - g.p.hpMax * 0.3); gMorale(10); trustAll(10);
          return { res: '버팀목을 어깨로 받쳤다. <b>모두가 빠져나갔다. 어깨가 찢어질 듯 아프다.</b>' };
        } },
        { label: '한 명이 남아 버틴다', hint: '동료 1명 희생 · 사기 -10 · 긴장 -5', apply: function (g, c) {
          killMate(c.mate, '무너지는 천장을 붙들다 희생'); gMorale(-10); gTension(-5);
          return { res: esc(c.mate.name) + '이(가) 버팀목을 잡았다. <b>천장이 내려앉았다.</b> 이름은 기억에 남는다.' };
        } },
        { label: '모두 후퇴한다', hint: '통조림 1 · 물 1 소모 · 긴장 +4', apply: function (g) {
          if ((g.inv.food || 0) > 0) g.inv.food--; if ((g.inv.water || 0) > 0) g.inv.water--; gTension(4);
          return { res: '전리품을 버리고 뛰쳐나왔다. <b>건물이 등 뒤에서 무너졌다.</b>' };
        } }
      ] }
  ];
  /* helper to pick the event's target mate consistently */
  let evMateLast = null;
  function tryOpenTrouble(forceId) {
    if (G.modal || G.screen !== 'game') return false;
    const pool = EVENTS.filter(function (e) {
      if (forceId && e.id !== forceId) return false;
      if (e.needMate && G.mates.length === 0) return false;
      if (G.evUsed[e.id] === G.day) return false;
      if (e.id === 'sacrifice' && G.mates.length === 0) return false;
      if (e.id === 'sacrifice' && G.day < 3) return false;
      return true;
    });
    if (!pool.length) return false;
    const ev = pool[(Math.random() * pool.length) | 0];
    G.evUsed[ev.id] = G.day;
    const ctx = { mate: randomMate() };
    evMateLast = ctx.mate;
    runEvent(ev, ctx);
    return true;
  }
  function queueWorldEvent(chance) {
    if (Math.random() < (chance == null ? 1 : chance)) G.pendingWorld = true;
  }
  /* ================================================== world / exploration events */
  const WORLD_EVENTS = [
    { id: 'trader', title: '방랑 거래상', stamp: '탐험 이벤트 · 거래',
      text: function () { return '<div class="evline"><p>큰 배낭을 멘 사내가 어둠에서 걸어 나온다. \"물건은 있다. 값은 정직하게 받지.\"</p></div>'; },
      choices: [
        { label: '탄약 6 ↔ 부품 4', hint: '탄약 6 소모 → 부품 4', apply: function (g) { if ((g.inv.ammo || 0) < 6) return { res: '탄약이 부족하다. 거래상이 고개를 저었다.' }; g.inv.ammo -= 6; addMat('parts', 4); g.stats.trades++; if (g.stats.trades >= 3) unlockAch('trader'); return { res: '탄약 6발을 내주고 <b>부품 4개를 받았다.</b>' }; } },
        { label: '통조림 3 ↔ 배터리 2', hint: '통조림 3 소모 → 배터리 2', apply: function (g) { if ((g.inv.food || 0) < 3) return { res: '통조림이 부족하다.' }; g.inv.food -= 3; addMat('battery', 2); g.stats.trades++; if (g.stats.trades >= 3) unlockAch('trader'); return { res: '통조림 3개를 내주고 <b>배터리 2개를 받았다.</b>' }; } },
        { label: '고철 6 ↔ 연료통 1', hint: '고철 6 소모 → 연료통 1', apply: function (g) { if ((g.inv.scrap || 0) < 6) return { res: '고철이 부족하다.' }; g.inv.scrap -= 6; addMat('fuel', 1); g.stats.trades++; if (g.stats.trades >= 3) unlockAch('trader'); return { res: '고철 6개를 내주고 <b>연료통 1개를 받았다.</b>' }; } },
        { label: '그냥 보낸다', hint: '정중히 거절', apply: function () { return { res: '손을 흔들었다. 거래상은 금세 사라졌다.' }; } }
      ] },
    { id: 'safe', title: '잠긴 금고', stamp: '탐험 이벤트 · 잠금',
      text: function () { return '<div class="evline"><p>구석에 묵직한 금고가 박혀 있다. 다이얼에는 먼지가 두껍게 앉았다.</p></div>'; },
      choices: [
        { label: '공구로 비틀어 연다', hint: '부품 1 소모 · 성공 시 탄약 12·부품 3·구급약 1 / 실패 시 소음·좀비 4', apply: function (g) {
          if ((g.inv.parts || 0) < 1) return { res: '공구로 쓸 부품이 없다. <b>장비 부족.</b>' };
          g.inv.parts--; g.stats.locks++;
          if (Math.random() < 0.7) { addMat('ammo', 12); addMat('parts', 3); addMat('med', 1); unlockAch('locksmith'); return { res: '금고가 열렸다! <b>탄약 12 · 부품 3 · 구급약 1</b>' }; }
          evSpawnNear(4, 200, 30); gTension(2); return { res: '걸쇠가 부러지며 요란한 소리가 났다. <b>좀비 4마리가 몰려온다.</b>' };
        } },
        { label: '비밀번호를 추리한다', hint: '단서 보유 시 자동 성공 · 아니면 절반 확률', apply: function (g) {
          const hasClue = (g.inv.clue || 0) > 0 || (g.flags && g.flags.moveReady);
          if (hasClue || Math.random() < 0.5) { addMat('ammo', 10); addMat('med', 2); addMat('parts', 2); g.stats.locks++; unlockAch('locksmith'); return { res: '다이얼이 맞았다. <b>탄약 10 · 구급약 2 · 부품 2</b>' }; }
          gTension(3); return { res: '번호가 맞지 않았다. <b>쓸데없이 시간을 보냈다.</b>' };
        } },
        { label: '[공구전문가 전용 · 무소음 해체] 경첩부터 뜯어낸다', reqClass: 'toolmaker', hint: '부품 소모 없음 · 소음 없음 · 탄약 12·부품 4·구급약 2', apply: function (g) {
          addMat('ammo', 12); addMat('parts', 4); addMat('med', 2); g.stats.locks++; unlockAch('locksmith');
          return { res: '걸쇠를 건드리지 않고 경첩만 들어냈다. <b>아무 소리도 나지 않았다.</b> 탄약 12 · 부품 4 · 구급약 2' };
        } },
        { label: '그냥 지나간다', hint: '아무 일 없음', apply: function () { return { res: '금고를 뒤로하고 걸음을 옮겼다.' }; } }
      ] },
    { id: 'ambush', title: '매복', stamp: '탐험 이벤트 · 전투',
      text: function () { return '<div class="evline"><p>골목의 그림자가 움직인다. 여러 쌍의 눈이 당신을 보고 있다.</p></div>'; },
      choices: [
        { label: '은신해서 빠져나간다', hint: '정찰병/스카우트 高확률 · 실패 시 체력 -12', apply: function (g) {
          const good = g.classId === 'scout' ? 0.85 : (hasMateEff('scout') ? 0.72 : 0.55);
          if (Math.random() < good) return { res: '숨을 죽이고 그림자로 녹아들었다. <b>아무도 눈치채지 못했다.</b>' };
          hurtPlayerNoDeath(12); return { res: '발밑의 유리 조각이 울렸다. <b>체력 -12</b>' };
        } },
        { label: '정면 돌파한다', hint: '좀비 4마리와 전투 → 탄약·천·구급약', apply: function () { evSpawnNear(4, 150, 40); gMorale(2); return { res: '먼저 움직였다. <b>좀비 4마리가 달려든다.</b> 쓰러뜨리면 전리품이 남는다.' }; } },
        { label: '[정찰병 전용 · 미끼 던지기] 엉뚱한 곳으로 유인한다', reqClass: 'scout', hint: '전투 없이 우회 · 배터리 1 확보', apply: function (g) { addMat('battery', 1); return { res: '빈 통을 반대편으로 굴렸다. <b>그림자들이 소리를 따라 달려갔다.</b> 배터리 1 확보.' }; } }
      ] },
    { id: 'weather', title: '날씨가 몰아친다', stamp: '탐험 이벤트 · 환경',
      text: function () { return '<div class="evline"><p>하늘이 빠르게 어두워진다. 폭우인가, 정전인가. 시야가 흐려진다.</p></div>'; },
      choices: [
        { label: '실내 대피한다', hint: '시간을 보내고 체온 +10', apply: function (g) { g.p.warmth = clamp(g.p.warmth + 10, 0, 100); g.clock += 12; return { res: '문간에 몸을 숨겼다. <b>비가 지나가기를 기다렸다.</b>' }; } },
        { label: '손전등 배터리로 밝히고 이동한다', hint: '배터리 1 소모 · 사기 +3', apply: function (g) {
          if ((g.inv.battery || 0) > 0) { g.inv.battery--; gMorale(3); return { res: '배터리를 갈아 끼우고 어둠을 밀고 나갔다. <b>길이 보인다.</b>' }; }
          gTension(2); return { res: '배터리가 없다. <b>어둠 속을 더듬어 걸었다.</b>' };
        } },
        { label: '그냥 이동한다', hint: '체온 -12 · 감염 +2', apply: function (g) { g.p.warmth = clamp(g.p.warmth - 12, 0, 100); g.p.infection = clamp(g.p.infection + 2, 0, 100); return { res: '젖은 옷이 몸에 달라붙었다. <b>체온이 뚝 떨어졌다.</b>' }; } }
      ] },
    { id: 'drone', title: '추락 드론', stamp: '탐험 이벤트 · 부품',
      text: function () { return '<div class="evline"><p>포장도로 옆에 통신 드론이 박혀 있다. 프로펠러 하나가 부러졌지만 몸체는 멀쩡하다.</p></div>'; },
      choices: [
        { label: '해체해서 부품을 챙긴다', hint: '부품 3 · 배터리 2 · 고철 2', apply: function () { addMat('parts', 3); addMat('battery', 2); addMat('scrap', 2); return { res: '드론을 분해했다. <b>부품 3 · 배터리 2 · 고철 2</b>' }; } },
        { label: '수리를 시도한다', hint: '부품 2 소모 · 성공 시 고전압 전지 1 or 부품 5·배터리 4', apply: function (g) {
          if ((g.inv.parts || 0) < 2) return { res: '부품이 부족해 손을 댈 수 없었다.' };
          g.inv.parts -= 2;
          if (Math.random() < 0.55) { addMat('powercell', 1); return { res: '모터에 불이 들어왔다! <b>고전압 전지 1</b>' }; }
          addMat('parts', 5); addMat('battery', 4); return { res: '프로펠러를 살려냈다. <b>부품 5 · 배터리 4</b>' };
        } },
        { label: '[유튜버 전용 · 송출 시험] 드론 카메라를 살려 방송한다', reqClass: 'youtuber', hint: '사기 +5 · 배터리 2', apply: function (g) { gMorale(5); addMat('battery', 2); return { res: '찌그러진 카메라에 불이 들어왔다. <b>"여기까지 보이세요?"</b> 사기 +5 · 배터리 2' }; } }
      ] },
    { id: 'truck', title: '버려진 군용 트럭', stamp: '탐험 이벤트 · 군수품',
      text: function () { return '<div class="evline"><p>차도 옆에 군용 트럭이 비스듬히 멈춰 있다. 적재함은 아직 닫혀 있다.</p></div>'; },
      choices: [
        { label: '적재함을 연다', hint: '탄약 10 · 구급약 2 · 통조림 2 · 소음', apply: function () { addMat('ammo', 10); addMat('med', 2); addMat('food', 2); evSpawnNear(3, 220, 20); return { res: '짐을 챙기다 쇠소리가 났다. <b>탄약 10 · 구급약 2 · 통조림 2</b>' }; } },
        { label: '연료를 뺀다', hint: '연료통 1 · 배터리 1', apply: function () { addMat('fuel', 1); addMat('battery', 1); return { res: '연료 탱크를 비웠다. <b>연료통 1 · 배터리 1</b>' }; } },
        { label: '[군인 전용 · 보안 코드] 봉인을 해제한다', reqClass: 'guard', hint: '무소음 · 탄약 14 · 부품 4 · 배터리 2', apply: function () { addMat('ammo', 14); addMat('parts', 4); addMat('battery', 2); return { res: '군용 코드를 입력하자 봉인이 조용히 풀렸다. <b>탄약 14 · 부품 4 · 배터리 2</b>' }; } },
        { label: '지나간다', hint: '아무 일 없음', apply: function () { return { res: '트럭을 뒤로하고 걸었다.' }; } }
      ] },
    { id: 'note', title: '비밀 연구 메모', stamp: '탐험 이벤트 · 단서',
      text: function () { return '<div class="evline"><p>젖은 서류뭉치가 바닥에 흩어져 있다. 제목은 <b>"항체 반응 실험 기록"</b>이다.</p></div>'; },
      choices: [
        { label: '읽고 챙긴다', hint: '환자 기록(단서) 1 확보 · 사기 +2', apply: function (g) { addMat('clue', 1); gMorale(2); addJournal('연구 메모에서 백신 단서를 찾았다 — 안전기지에 전달하라.', 'story'); return { res: '기록을 접어 넣었다. <b>환자 기록 1 확보 — 백신 엔딩의 단서.</b>' }; } },
        { label: '종이로 불을 피운다', hint: '목재 2 · 체온 +15', apply: function (g) { addMat('wood', 2); g.p.warmth = clamp(g.p.warmth + 15, 0, 100); return { res: '종이를 모아 작은 불을 피웠다. <b>손이 녹았다.</b>' }; } },
        { label: '버린다', hint: '아무 일 없음', apply: function () { return { res: '서류를 밟고 지나갔다.' }; } }
      ] },
    { id: 'nest', title: '돌연변이 둥지', stamp: '탐험 이벤트 · 오염 구역',
      text: function () { return '<div class="evline"><p>축축한 지하실에서 검붉은 덩어리가 숨을 쉰다. 오염 구역이다. 안쪽에 무언가 반짝인다.</p></div>'; },
      choices: [
        { label: '정면으로 진입한다', hint: '좀비 4마리 · 화학약품 3·항생제 1·부품 2', apply: function () { evSpawnNear(4, 160, 40); addMat('chem', 3); addMat('antibiot', 1); addMat('parts', 2); g.p.infection = clamp(g.p.infection + 4, 0, 100); return { res: '오염된 안개를 뚫고 들어갔다. <b>화학약품 3 · 항생제 1 · 부품 2</b> (감염 +4)' }; } },
        { label: '우회한다', hint: '체력 -5', apply: function (g) { g.p.hp = Math.max(1, g.p.hp - 5); return { res: '멀리 돌아갔다. <b>체력 -5.</b>' }; } },
        { label: '[제초전문가 전용 · 독성 제거] 약초로 오염을 중화한다', reqClass: 'herbalist', hint: '전투 없음 · 약초 5 · 화학약품 2 · 환자 기록 1', apply: function () { addMat('herb', 5); addMat('chem', 2); addMat('clue', 1); return { res: '약초 즙을 뿌리자 덩어리가 움츠러들었다. <b>약초 5 · 화학약품 2 · 환자 기록 1</b>' }; } }
      ] },
    { id: 'dog', title: '유기견', stamp: '탐험 이벤트 · 동물',
      text: function () { return '<div class="evline"><p>마른 개 한 마리가 담벼락 아래에서 떨고 있다. 목줄은 끊어졌지만, 아직 사람을 두려워하지 않는다.</p></div>'; },
      choices: [
        { label: '먹이를 준다', hint: '통조림 1 소모 → 2일간 동행 보너스 (이동 +5%, 공격 +10%)', apply: function (g) {
          if ((g.inv.food || 0) > 0) { g.inv.food--; g.p.dogT = 240; g.p.buff = true; return { res: '개가 꼬리를 흔들었다. <b>2일간 옆을 따라온다. 이동 +5%, 공격 +10%.</b>' }; }
          return { res: '먹이로 줄 게 없다. 개는 먼 길을 따라오지 않았다.' };
        } },
        { label: '쫓아낸다', hint: '아무 일 없음', apply: function () { return { res: '돌을 던지자 개가 어둠 속으로 달아났다.' }; } },
        { label: '쓰다듬어 준다', hint: '사기 +2', apply: function () { gMorale(2); return { res: '잠깐 손등을 핥았다. <b>마음이 조금 따뜻해졌다.</b>' }; } }
      ] },
    { id: 'diary', title: '생존 일지 발견', stamp: '탐험 이벤트 · 스토리',
      text: function () { return '<div class="evline"><p>찢어진 수첩이 상자 위에 놓여 있다. 마지막 페이지에는 날짜와 짧은 글씨가 남아 있다.</p></div>'; },
      choices: [
        { label: '끝까지 읽는다', hint: '사기 +3 · 일지 기록 · 엔딩 힌트', apply: function (g) { gMorale(3); addJournal('생존 일지 — "항구 쪽에 연구소가 있다고 한다. 백신은 거기 있다."', 'story'); return { res: '일지를 다 읽었다. <b>"항구 쪽 연구소에 백신이 있다."</b> 사기 +3.' }; } },
        { label: '종이만 챙긴다', hint: '천 1', apply: function () { addMat('cloth', 1); return { res: '종이를 챙겨 주머니에 넣었다. <b>천 1</b>' }; } },
        { label: '버린다', hint: '아무 일 없음', apply: function () { return { res: '수첩을 덮었다. 누군가의 마지막 기록이었다.' }; } }
      ] },
    { id: 'crate', title: '버려진 보급 상자', stamp: '탐험 이벤트 · 보급',
      text: function () { return '<div class="evline"><p>파란 천으로 덮인 보급 상자가 길가에 놓여 있다. 아직 봉인이 뜯기지 않았다.</p></div>'; },
      choices: [
        { label: '봉인을 뜯는다', hint: '탄약 8·통조림 2·물 2·구급약 1 (소음 위험)', apply: function () { addMat('ammo', 8); addMat('food', 2); addMat('water', 2); addMat('med', 1); if (Math.random() < 0.35) evSpawnNear(3, 200, 20); return { res: '상자 안이 가득했다. <b>탄약 8 · 통조림 2 · 물 2 · 구급약 1</b>' }; } },
        { label: '해체해 부품만 챙긴다', hint: '부품 4 · 배터리 2 · 조용함', apply: function () { addMat('parts', 4); addMat('battery', 2); return { res: '조용히 분해했다. <b>부품 4 · 배터리 2</b>' }; } },
        { label: '[열쇠공 전용 · 무소음 개봉] 봉인을 자물쇠처럼 연다', reqClass: 'locksmith', hint: '소음 없음 · 추가 배터리 1·부품 2', apply: function () { addMat('ammo', 8); addMat('food', 2); addMat('water', 2); addMat('med', 1); addMat('battery', 1); addMat('parts', 2); return { res: '봉인을 흔적도 없이 열었다. <b>탄약 8 · 통조림 2 · 물 2 · 구급약 1 · 배터리 1 · 부품 2</b>' }; } },
        { label: '그냥 둔다', hint: '아무 일 없음', apply: function () { return { res: '상자를 지나쳤다.' }; } }
      ] },
    { id: 'acidrain', title: '오염된 비', stamp: '탐험 이벤트 · 환경',
      text: function () { return '<div class="evline"><p>시큼한 냄새가 나는 비가 내리기 시작한다. 피부에 닿으면 따갑다.</p></div>'; },
      choices: [
        { label: '천으로 얼굴을 감는다', hint: '천 1 소모 · 감염 무사', apply: function (g) {
          if ((g.inv.cloth || 0) > 0) { g.inv.cloth--; return { res: '천을 둘러 얼굴을 가렸다. <b>비를 피할 수 있었다.</b>' }; }
          g.p.infection = clamp(g.p.infection + 5, 0, 100); return { res: '천이 부족했다. <b>감염 +5</b>' };
        } },
        { label: '맞으며 이동한다', hint: '감염 +8 · 체온 -8', apply: function (g) { g.p.infection = clamp(g.p.infection + 8, 0, 100); g.p.warmth = clamp(g.p.warmth - 8, 0, 100); return { res: '비를 정면으로 맞았다. <b>감염 +8 · 체온 -8</b>' }; } },
        { label: '대피한다', hint: '시간 소모 · 체온 +6', apply: function (g) { g.clock += 10; g.p.warmth = clamp(g.p.warmth + 6, 0, 100); return { res: '처마 밑에서 비를 피했다.' }; } }
      ] },
    { id: 'camp', title: '버려진 야영지', stamp: '탐험 이벤트 · 야영지',
      text: function () { return '<div class="evline"><p>꺼진 모닥불과 찢어진 텐트가 남아 있다. 다른 사람들이 한때 여기 머물렀다.</p></div>'; },
      choices: [
        { label: '뒤져 본다', hint: '통조림 2 · 천 2 · 구급약 1', apply: function () { addMat('food', 2); addMat('cloth', 2); addMat('med', 1); return { res: '텐트 안에서 물건을 챙겼다. <b>통조림 2 · 천 2 · 구급약 1</b>' }; } },
        { label: '잠깐 쉬어간다', hint: '체력 +15 · 기력 +30', apply: function (g) { g.p.hp = Math.min(g.p.hpMax, g.p.hp + 15); g.p.stam = Math.min(g.p.stamMax, g.p.stam + 30); return { res: '잿더미 옆에 앉아 숨을 돌렸다. <b>체력 +15 · 기력 +30</b>' }; } },
        { label: '흔적을 살핀다', hint: '일지 기록 · 사기 +2', apply: function (g) { gMorale(2); addJournal('야영지의 흔적 — 이들은 항구 쪽으로 갔다고 적혀 있었다.', 'story'); return { res: '이들의 행선지는 <b>항구 쪽</b>이었다. 사기 +2.' }; } }
      ] },
    { id: 'tunnel', title: '무너진 지하 통로', stamp: '탐험 이벤트 · 구조',
      text: function () { return '<div class="evline"><p>무너진 지하 통로에서 희미한 불빛이 보인다. 누군가 갇혀 있는 것 같다.</p></div>'; },
      choices: [
        { label: '잔해를 치운다', hint: '체력 -8 · 생존자 1명 합류(자리 있으면) · 통조림 1', apply: function (g) {
          g.p.hp = Math.max(1, g.p.hp - 8); addMat('food', 1);
          if (g.mates.length < MAX_MATES) { const m = addMate(null, 'base'); return { res: '잔해를 치우자 <b>' + esc(m.name) + ' (' + esc(SURVIVORS[m.t].role) + ')</b>이(가) 기어 나왔다.' }; }
          addMat('ammo', 6); return { res: '사람이 가득 차 구호품만 건넸다. <b>탄약 6</b>' };
        } },
        { label: '무전으로 구조 신호를 보낸다', hint: '보급 신호 좌표 · 사기 +2', apply: function (g) {
          if (!g.beacon) { const z = g.world.zones.filter(function (zz) { return zz.id !== 'safe'; })[0]; g.beacon = { x: (z.x + z.w / 2) * TILE, y: (z.y + z.h / 2) * TILE, kind: 'supply', born: g.t }; }
          gMorale(2); return { res: '무전을 쳤다. <b>지도에 보급 신호가 찍혔다.</b>' };
        } },
        { label: '지나간다', hint: '아무 일 없음', apply: function () { return { res: '불빛을 뒤로하고 걸음을 재촉했다.' }; } }
      ] }
  ];
  function tryOpenWorldEvent(forceId) {
    if (G.modal || G.screen !== 'game') return false;
    const pool = WORLD_EVENTS.filter(function (e) {
      if (forceId) return e.id === forceId;
      if (G.evUsed['w_' + e.id] === G.day) return false;
      if (e.id === 'tunnel' && G.mates.length >= MAX_MATES && false) return false;
      return true;
    });
    if (!pool.length) return false;
    const ev = pool[(Math.random() * pool.length) | 0];
    G.evUsed['w_' + ev.id] = G.day;
    runEvent(ev, {});
    return true;
  }
  function hurtPlayerNoDeath(d) { G.p.hp = Math.max(1, G.p.hp - d); G.dmgFlash = Math.min(1, G.dmgFlash + 0.4); addShake(3); }

  /* ================================================== personal story arcs */
  function arcTrust(ctx, d) {
    if (ctx && ctx.mate) chgTrust(ctx.mate, d);
    else gMorale(Math.round(d / 2));
    if (d >= 10) unlockAch('trust80');
  }
  function arcFinish(ctx, stage) {
    const t = ctx.type;
    const prev = G.arcs[t] || 0;
    if (stage + 1 > prev) G.arcs[t] = stage + 1;
    G.arcCd = EV_ARC_CD_MIN + Math.random() * EV_ARC_CD_RAND;
    if (G.arcs[t] >= (STORY_ARCS[t] ? STORY_ARCS[t].stages.length : 99)) unlockAch('arc_done');
  }
  const STORY_ARCS = {
    doctor: { stages: [
      { title: '응급실의 기억', stamp: '개인 서사 · 의사',
        cond: function (g) { return g.day >= 2 || g.map >= 1 || g.elapsed > 120; },
        text: function (g, c) { return '<div class="evline"><p>' + esc(c.name) + '이(가) 밤하늘을 오래 본다. 그날 밤, 밤새 붙들고도 끝내 살려내지 못한 환자가 있었다.</p></div>'; },
        choices: [
          { label: '기록을 다시 정리한다', hint: '사기 +2 · 신뢰 +4', apply: function (g, c) { gMorale(2); arcTrust(c, 4); arcFinish(c, 0); return { res: '처방 노트를 정리했다. <b>마음이 조금 가벼워졌다.</b>' }; } },
          { label: '동료들에게 털어놓는다', hint: '긴장 -3 · 사기 +3', apply: function (g, c) { gTension(-3); gMorale(3); arcTrust(c, 3); arcFinish(c, 0); return { res: '처음으로 그 이야기를 꺼냈다. <b>듣고 있던 동료들이 고개를 끄덕였다.</b>' }; } },
          { label: '다음 환자를 본다', hint: '신뢰 +2', apply: function (g, c) { arcTrust(c, 2); arcFinish(c, 0); return { res: '지금 살릴 수 있는 사람에게 집중하기로 했다.' }; } }
        ] },
      { title: '돕지 못한 환자와의 재회', stamp: '개인 서사 · 의사',
        cond: function (g) { return g.map >= 1 || g.day >= 3; },
        text: function (g, c) { return '<div class="evline"><p>잔해 사이에서 익숙한 얼굴이 비틀거리며 걸어 나온다. <b>' + esc(c.name) + '이(가) 끝내 살려내지 못한 옛 환자</b>였다. 눈은 이미 흐려졌지만, 가슴은 아직 아주 느리게 뛰고 있다.</p></div>'; },
        choices: [
          { label: '편히 보내 준다 (안식)', hint: '사기 -3 · 소음 · 환자 기록 1 · 의사 신뢰 +12', apply: function (g, c) {
            g.flags.docPeace = true; addMat('clue', 1); gMorale(-3); evSpawnNear(3, 220, 20); arcTrust(c, 12); arcFinish(c, 1);
            addJournal('의사가 옛 환자를 편히 보내 주었다. (환자 기록 확보)', 'story');
            return { res: '이름을 한 번 더 불러 주고, 조용히 끝냈다. <b>환자 기록 1 확보.</b> 소리가 주변을 깨웠다.' };
          } },
          { label: '그대로 지나쳐 도망친다', hint: '안전 · 의사 신뢰 -10 · 사기 -4 · 내면 갈등', apply: function (g, c) {
            arcTrust(c, -10); gMorale(-4); arcFinish(c, 1);
            addJournal('돕지 못한 환자를 그냥 지나쳤다. 내면의 갈등이 남았다.', 'warn');
            return { res: '발을 돌렸다. 뒤에서 낮은 신음이 들려왔다. <b>그 소리는 잊히지 않을 것이다.</b>' };
          } },
          { label: '기억의 물건(팔찌)만 회수한다', hint: '위험 감수 · 성공 시 환자 기록 1·구급약 1 / 실패 시 체력 -15', apply: function (g, c) {
            arcFinish(c, 1);
            if (Math.random() < 0.65) { addMat('clue', 1); addMat('med', 1); arcTrust(c, 5); return { res: '흔들리는 손으로 팔찌를 건졌다. 안쪽에 작은 이름이 새겨져 있다. <b>환자 기록 1 · 구급약 1</b>' }; }
            hurtPlayerNoDeath(15); arcTrust(c, -2); return { res: '손이 닿는 순간 휘둘렀다. <b>체력 -15</b> 겨우 물러났다.' };
          } },
          { label: '항생제를 급히 투여해 살려 낸다', reqClass: 'doctor', hint: '항생제(또는 구급약) 1 소모 · 환자 합류 · 환자 기록 1 · 사기 +10 · 신뢰 +15',
            need: function (g) { return (g.inv.antibiot || 0) >= 1 || (g.inv.med || 0) >= 1; }, needText: '항생제 또는 구급약이 필요하다',
            apply: function (g, c) {
              if ((g.inv.antibiot || 0) > 0) g.inv.antibiot--; else g.inv.med--;
              g.flags.docPatientSaved = true; addMat('clue', 1); gMorale(10); arcTrust(c, 15); arcFinish(c, 1);
              let joined = '';
              if (g.mates.length < MAX_MATES && namedMateCount() < NAMED_MAX && !hasMateOfType('patient')) { const pm = addMate('patient', 'base'); joined = ' <b>' + esc(pm.name) + '이(가) 합류했다!</b>'; }
              addJournal('의사가 옛 환자를 긴급 투여로 살려 냈다 — 환자 기록 확보.', 'story');
              return { res: '주사를 꽂고 체온을 덮었다. 경련이 잦아들더니, 눈이 천천히 초점을 찾는다. <b>늦지 않았다.</b> 환자 기록 1 확보.' + joined };
            } }
        ] }
    ] },
    pharmacist: { stages: [
      { title: '약품 창고의 기억', stamp: '개인 서사 · 약사',
        cond: function (g) { return g.day >= 2 || g.map >= 1 || g.elapsed > 120; },
        text: function (g, c) { return '<div class="evline"><p>봉쇄 초기, 약국 선배가 비상약을 빼돌렸다. <b>' + esc(c.name) + '의 어머니는 그날 밤 흉통약을 먹지 못했다.</b> 그 뒤로 약 이름만 봐도 성분이 읽힌다.</p></div>'; },
        choices: [
          { label: '빈 약봉지를 살펴본다', hint: '사기 +2 · 신뢰 +4', apply: function (g, c) { gMorale(2); arcTrust(c, 4); arcFinish(c, 0); return { res: '약봉지 뒷면의 성분표를 오래 들여다봤다. <b>손이 떨리지 않는다.</b>' }; } },
          { label: '동료들에게 털어놓는다', hint: '긴장 -3 · 신뢰 +5', apply: function (g, c) { gTension(-3); arcTrust(c, 5); arcFinish(c, 0); return { res: '처음으로 이야기를 꺼냈다. <b>동료들이 약 이름을 하나씩 물어봤다.</b>' }; } },
          { label: '잊으려 한다', hint: '신뢰 +1', apply: function (g, c) { arcTrust(c, 1); arcFinish(c, 0); return { res: '고개를 저었다. 잊히지 않는다.' }; } }
        ] },
      { title: '배신자와의 조우', stamp: '개인 서사 · 약사',
        cond: function (g) { return g.map >= 1 || g.day >= 3; },
        text: function (g, c) { return '<div class="evline"><p>낡은 약국 트럭 안에서 <b>그 선배</b>가 ' + esc(c.name) + ' 앞에 무릎을 꿇는다. \"비상약을 다시 모아 왔어. 이번에는 내가 챙겼다.\"</p></div>'; },
        choices: [
          { label: '복수한다', hint: '사기 -4 · 긴장 +4 · 의심도 +5', apply: function (g, c) { gMorale(-4); gTension(4); chgSuspicion(5); arcFinish(c, 1); return { res: '주먹이 먼저 나갔다. <b>트럭 안이 조용해졌다.</b> 복수해도 아무것도 돌아오지 않았다.' }; } },
          { label: '용서한다', hint: '사기 +6 · 긴장 -5 · 신뢰 +8 · 구급약 1', apply: function (g, c) { gMorale(6); gTension(-5); arcTrust(c, 8); addMat('med', 1); arcFinish(c, 1); return { res: '고개를 끄덕였다. <b>선배가 구급약 상자를 밀어 줬다.</b> (구급약 1)' }; } },
          { label: '약품만 회수한다', hint: '구급약 2 · 항생제 1 · 화학약품 2', apply: function (g, c) { addMat('med', 2); addMat('antibiot', 1); addMat('chem', 2); arcTrust(c, 2); arcFinish(c, 1); return { res: '트럭의 약품을 챙겼다. <b>구급약 2 · 항생제 1 · 화학약품 2</b>' }; } },
          { label: '추방한다', hint: '긴장 -3 · 사기 -1 · 신뢰 +3', apply: function (g, c) { gTension(-3); gMorale(-1); arcTrust(c, 3); arcFinish(c, 1); return { res: '트럭에서 내리라고 말했다. <b>선배는 아무 말 없이 사라졌다.</b>' }; } },
          { label: '성분을 감정하고 해독제를 조합한다', reqClass: 'pharmacist', hint: '항생제 2 · 화학약품 2 · 사기 +6 · 신뢰 +12 · 배신의 진실',
            apply: function (g, c) {
              g.flags.pharmTruth = true; addMat('antibiot', 2); addMat('chem', 2); gMorale(6); arcTrust(c, 12); arcFinish(c, 1);
              addJournal('약사가 배신자의 약을 감정해 해독제를 만들었다.', 'story');
              return { res: '알약을 쪼개 색과 냄새를 읽었다. \"이건 가짜야. 대신 내가 해독제를 만들었어.\" <b>항생제 2 · 화학약품 2 · 진실이 밝혀졌다.</b>' };
            } }
        ] }
    ] },
    toolmaker: { stages: [
      { title: '낡은 수첩', stamp: '개인 서사 · 공구전문가',
        cond: function (g) { return g.day >= 2 || g.map >= 1 || g.elapsed > 120; },
        text: function (g, c) { return '<div class="evline"><p>' + esc(c.name) + '의 주머니에서 낡은 수첩과 머리핀 한 쌍이 나온다. 첫 페이지에 서툰 글씨로 <b>"아빠랑 만들기"</b>. 아내와 딸을 잃고 혼자 남았다.</p></div>'; },
        choices: [
          { label: '수첩을 같이 읽어 준다', hint: '사기 +3 · 신뢰 +6 · 긴장 -2', apply: function (g, c) { gMorale(3); arcTrust(c, 6); gTension(-2); arcFinish(c, 0); return { res: '한 장씩 넘기며 이야기를 들었다. <b>목소리가 조금 떨렸다.</b>' }; } },
          { label: '머리핀을 고쳐 준다', hint: '신뢰 +5 · 사기 +2', apply: function (g, c) { arcTrust(c, 5); gMorale(2); arcFinish(c, 0); return { res: '부러진 머리핀을 조심스레 맞췄다. <b>작은 손이 기뻐했던 기억.</b>' }; } },
          { label: '덮어 둔다', hint: '신뢰 +1', apply: function (g, c) { arcTrust(c, 1); arcFinish(c, 0); return { res: '수첩을 덮었다. 그는 한참 바닥을 봤다.' }; } }
        ] },
      { title: '옛 공방의 유품함', stamp: '개인 서사 · 공구전문가',
        cond: function (g) { return g.map >= 1 || g.day >= 3; },
        text: function (g, c) { return '<div class="evline"><p>폐업한 공방의 작업대 아래, 딸이 같이 만들던 <b>유품함</b>이 잠긴 채 놓여 있다. 이름표에는 서툰 글씨로 \"아빠와 함께\"라고 적혀 있다.</p></div>'; },
        choices: [
          { label: '공구로 억지로 연다', hint: '소음 · 좀비 3 · 부품 2 · 배터리 1', apply: function (g, c) { evSpawnNear(3, 220, 20); addMat('parts', 2); addMat('battery', 1); arcFinish(c, 1); return { res: '걸쇠가 비명을 지르며 열렸다. <b>부품 2 · 배터리 1</b> 소리가 밖으로 퍼졌다.' }; } },
          { label: '그냥 챙긴다', hint: '사기 +2 · 목재 2', apply: function (g, c) { gMorale(2); addMat('wood', 2); arcTrust(c, 2); arcFinish(c, 1); return { res: '통째로 챙겼다. 언젠가 열 수 있을지 모른다.' }; } },
          { label: '잠긴 유품함을 무소음으로 완벽하게 연다', reqClass: 'toolmaker', trust80: true,
            hint: '딸의 마지막 녹음·편지 · 차량 장갑 설계도(장갑 키트 1) · 사기 +5 · 신뢰 +15',
            apply: function (g, c) {
              g.flags.toolLetter = true; addMat('armorkit', 1); addMat('parts', 2); gMorale(5); arcTrust(c, 15); arcFinish(c, 1);
              addJournal('공구전문가가 딸의 유품함을 열었다 — 딸의 마지막 편지와 차량 장갑 설계도를 얻었다.', 'story');
              return { res: '자물쇠가 <b>소리 없이 풀렸다.</b> 머리핀, 수첩, 차량 장갑 설계도가 들어 있었다. 테이프에는 딸의 목소리 — \"아빠, 이거 꼭 완성해 줘!\" <b>장갑 키트 1 · 부품 2</b>' };
            } }
        ] }
    ] },
    herbalist: { stages: [
      { title: '누군가의 정원', stamp: '개인 서사 · 제초전문가',
        cond: function (g) { return g.day >= 2 || g.map >= 1 || g.elapsed > 120; },
        text: function (g, c) { return '<div class="evline"><p>공원 잡초를 뽑던 시절, ' + esc(c.name) + '에게 약초밭을 만들어 준 은사가 있었다. 봉쇄선이 닫히던 날 그 은사는 끝내 나오지 못했다.</p></div>'; },
        choices: [
          { label: '약초밭을 떠올린다', hint: '사기 +2 · 신뢰 +4', apply: function (g, c) { gMorale(2); arcTrust(c, 4); arcFinish(c, 0); return { res: '풀잎 냄새가 떠올랐다. <b>손끝에 남은 기억.</b>' }; } },
          { label: '씨앗을 주워 모은다', hint: '약초 2', apply: function (g, c) { addMat('herb', 2); arcTrust(c, 3); arcFinish(c, 0); return { res: '주머니에 씨앗을 담았다. <b>약초 2</b>' }; } },
          { label: '지나간다', hint: '신뢰 +1', apply: function (g, c) { arcTrust(c, 1); arcFinish(c, 0); return { res: '고개를 저으며 걸음을 옮겼다.' }; } }
        ] },
      { title: '오염 구역의 둥지', stamp: '개인 서사 · 제초전문가',
        cond: function (g) { return g.map >= 1 || g.day >= 3; },
        text: function (g, c) { return '<div class="evline"><p>검붉은 덩어리가 숨 쉬는 <b>오염 구역</b>. 안쪽에서 희귀 약초가 빛난다. 은사가 말했던 바로 그 풀이다.</p></div>'; },
        choices: [
          { label: '직접 들어가 캔다', hint: '좀비 4 · 약초 4 · 화학약품 2 · 체력 -6', apply: function (g, c) { evSpawnNear(4, 170, 40); addMat('herb', 4); addMat('chem', 2); g.p.hp = Math.max(1, g.p.hp - 6); arcFinish(c, 1); return { res: '오염 안개를 뚫고 약초를 캤다. <b>약초 4 · 화학약품 2</b> 체력 -6.' }; } },
          { label: '우회한다', hint: '체력 -3', apply: function (g, c) { g.p.hp = Math.max(1, g.p.hp - 3); arcFinish(c, 1); return { res: '멀리 돌아갔다. <b>체력 -3.</b>' }; } },
          { label: '독성을 제거하고 희귀 약초를 수확한다', reqClass: 'herbalist', trust80: true,
            hint: '약초 6 · 화학약품 2 · 항생제 1 · 환자 기록 1 · 신뢰 +12',
            apply: function (g, c) {
              addMat('herb', 6); addMat('chem', 2); addMat('antibiot', 1); addMat('clue', 1); gMorale(4); arcTrust(c, 12); arcFinish(c, 1);
              addJournal('제초전문가가 오염 구역을 정화하고 희귀 약초를 수확했다.', 'story');
              return { res: '풀즙을 낮게 뿌리자 덩어리가 움츠러들었다. 오염이 걷히고 약초밭이 드러난다. <b>약초 6 · 화학약품 2 · 항생제 1 · 환자 기록 1</b>' };
            } }
        ] }
    ] },
    cook: { stages: [
      { title: '빈 식당', stamp: '개인 서사 · 요리사',
        cond: function (g) { return g.day >= 2 || g.map >= 1 || g.elapsed > 120; },
        text: function (g, c) { return '<div class="evline"><p>작은 식당을 차렸다가 문을 닫았다. ' + esc(c.name) + '은(는) 가족과 <b>"다음엔 꼭 다 같이 밥을 먹자"</b>고 약속했다.</p></div>'; },
        choices: [
          { label: '가족 레시피를 적는다', hint: '사기 +3 · 신뢰 +4', apply: function (g, c) { gMorale(3); arcTrust(c, 4); arcFinish(c, 0); return { res: '레시피를 한 줄씩 적어 내려갔다. <b>기억은 사라지지 않는다.</b>' }; } },
          { label: '냄비에 물을 끓인다', hint: '체온 +10', apply: function (g, c) { addWarmth(10); arcTrust(c, 2); arcFinish(c, 0); return { res: '김 서린 냄비를 보며 한숨을 내쉬었다.' }; } },
          { label: '잊는다', hint: '신뢰 +1', apply: function (g, c) { arcTrust(c, 1); arcFinish(c, 0); return { res: '고개를 저었다.' }; } }
        ] },
      { title: '옛 약속', stamp: '개인 서사 · 요리사',
        cond: function (g) { return g.map >= 1 || g.day >= 3; },
        text: function (g, c) { return '<div class="evline"><p>동료들이 지친 얼굴로 돌아왔다. ' + esc(c.name) + '이(가) 팔을 걷어붙인다. \"오늘은 제대로 한 끼 먹자.\"</p></div>'; },
        choices: [
          { label: '잘 차려서 대접한다', hint: '통조림 2 소모 · 사기 +10 · 긴장 -5 · 신뢰 +10 · 체력 +15', apply: function (g, c) {
            if ((g.inv.food || 0) >= 2) { g.inv.food -= 2; gMorale(10); gTension(-5); arcTrust(c, 10); g.p.hp = Math.min(g.p.hpMax, g.p.hp + 15); gift_hotmeal(); arcFinish(c, 1); return { res: '모처럼 따뜻한 한 상이 차려졌다. <b>사기 +10 · 긴장 -5 · 체력 +15</b>' }; }
            gMorale(3); arcFinish(c, 1); return { res: '재료가 부족해 간단한 죽만 끓였다.' };
          } },
          { label: '간단히 라면만 끓인다', hint: '사기 +3 · 신뢰 +3', apply: function (g, c) { gMorale(3); arcTrust(c, 3); arcFinish(c, 1); return { res: '김 냄새가 퍼지자 얼굴들이 풀렸다.' }; } },
          { label: '영양 스튜로 기운을 되살린다', reqClass: 'cook', trust80: true, hint: '영양 스튜 1 · 사기 +12 · 긴장 -5 · 신뢰 +12', apply: function (g, c) { addMat('stew2', 1); gMorale(12); gTension(-5); arcTrust(c, 12); arcFinish(c, 1); return { res: '진한 국물 냄새가 거점을 채웠다. <b>영양 스튜 1 · 모두의 눈에 생기가 돌았다.</b>' }; } }
        ] }
    ] },
    mechanic: { stages: [
      { title: '무너진 차고', stamp: '개인 서사 · 정비사',
        cond: function (g) { return g.day >= 2 || g.map >= 1 || g.elapsed > 120; },
        text: function (g, c) { return '<div class="evline"><p>옛 거점이 무너진 날, ' + esc(c.name) + '은(는) 브레이크가 아니라 <b>연료 탱크가 비어 있었다</b>고 말했다.</p></div>'; },
        choices: [
          { label: '연료 탱크를 점검한다', hint: '부품 2', apply: function (g, c) { addMat('parts', 2); arcTrust(c, 3); arcFinish(c, 0); return { res: '연료 탱크를 열어 보았다. <b>버릴 수 있는 부품 2개를 건졌다.</b>' }; } },
          { label: '탓하지 않는다', hint: '사기 +2 · 신뢰 +4', apply: function (g, c) { gMorale(2); arcTrust(c, 4); arcFinish(c, 0); return { res: '누구 탓도 하지 않기로 했다. <b>그가 고개를 끄덕였다.</b>' }; } },
          { label: '차고를 떠올린다', hint: '신뢰 +1', apply: function (g, c) { arcTrust(c, 1); arcFinish(c, 0); return { res: '오래된 엔진 소리가 귓가에 남아 있다.' }; } }
        ] },
      { title: '폐차 더미', stamp: '개인 서사 · 정비사',
        cond: function (g) { return g.map >= 1 || g.day >= 3; },
        text: function (g, c) { return '<div class="evline"><p>폐차 더미 속에서 쓸 만한 부품들이 반짝인다. ' + esc(c.name) + '의 눈이 반짝인다.</p></div>'; },
        choices: [
          { label: '부품을 뜯는다', hint: '부품 3 · 고철 4 · 소음(좀비 2)', apply: function (g, c) { addMat('parts', 3); addMat('scrap', 4); evSpawnNear(2, 230, 20); arcTrust(c, 3); arcFinish(c, 1); return { res: '부품을 뜯어냈다. <b>부품 3 · 고철 4</b> 소리가 났다.' }; } },
          { label: '지나간다', hint: '신뢰 +1', apply: function (g, c) { arcTrust(c, 1); arcFinish(c, 1); return { res: '폐차 더미를 뒤로했다.' }; } },
          { label: '엔진을 재생한다', reqClass: 'mechanic', trust80: true, hint: '연료통 1 · 배터리 2 · 부품 4 · 신뢰 +12', apply: function (g, c) { addMat('fuel', 1); addMat('battery', 2); addMat('parts', 4); arcTrust(c, 12); arcFinish(c, 1); return { res: '버려진 엔진이 다시 고동을 울렸다. <b>연료통 1 · 배터리 2 · 부품 4</b>' }; } }
        ] }
    ] },
    scout: { stages: [
      { title: '지도에 없는 표식', stamp: '개인 서사 · 정찰병',
        cond: function (g) { return g.day >= 2 || g.map >= 1 || g.elapsed > 120; },
        text: function (g, c) { return '<div class="evline"><p>짝과 둘만의 지도 표식. ' + esc(c.name) + '이(가) 골목 벽에서 그 표식을 발견한다. 짝은 아직 돌아오지 않았다.</p></div>'; },
        choices: [
          { label: '표식을 따라간다', hint: '배터리 1 · 신뢰 +3', apply: function (g, c) { addMat('battery', 1); arcTrust(c, 3); arcFinish(c, 0); return { res: '표식을 따라가다 <b>배터리 1개</b>를 주웠다.' }; } },
          { label: '흔적을 기록한다', hint: '사기 +2 · 신뢰 +5', apply: function (g, c) { gMorale(2); arcTrust(c, 5); arcFinish(c, 0); return { res: '지도에 표식을 옮겨 적었다. <b>돌아올 길이 조금 선명해졌다.</b>' }; } },
          { label: '모른 척한다', hint: '신뢰 +1', apply: function (g, c) { arcTrust(c, 1); arcFinish(c, 0); return { res: '벽의 표식을 지나쳤다.' }; } }
        ] },
      { title: '짝의 흔적', stamp: '개인 서사 · 정찰병',
        cond: function (g) { return g.map >= 1 || g.day >= 3; },
        text: function (g, c) { return '<div class="evline"><p>표식이 끝나는 곳에 <b>짝의 배낭</b>이 놓여 있다. 반쯤 마른 전지와 지도 한 장이 들어 있다.</p></div>'; },
        choices: [
          { label: '배낭을 챙긴다', hint: '배터리 2 · 통조림 1 · 사기 -2 · 신뢰 +4', apply: function (g, c) { addMat('battery', 2); addMat('food', 1); gMorale(-2); arcTrust(c, 4); arcFinish(c, 1); return { res: '배낭을 메었다. <b>배터리 2 · 통조림 1</b> 마음이 무겁다.' }; } },
          { label: '묻어 준다', hint: '사기 +4 · 신뢰 +8 · 긴장 -3', apply: function (g, c) { gMorale(4); arcTrust(c, 8); gTension(-3); arcFinish(c, 1); return { res: '배낭 곁에 흙을 쌓아 무덤을 만들었다. <b>그가 오래 서 있었다.</b>' }; } },
          { label: '표식을 따라 은밀히 추적한다', reqClass: 'scout', trust80: true, hint: '고전압 전지 1 · 환자 기록 1 · 신뢰 +10', apply: function (g, c) { addMat('powercell', 1); addMat('clue', 1); arcTrust(c, 10); arcFinish(c, 1); return { res: '배낭 밑에 숨겨진 표식을 찾아냈다. <b>고전압 전지 1 · 환자 기록 1</b> 짝이 남긴 마지막 단서다.' }; } }
        ] }
    ] },
    guard: { stages: [
      { title: '철수 명령', stamp: '개인 서사 · 군인',
        cond: function (g) { return g.day >= 2 || g.map >= 1 || g.elapsed > 120; },
        text: function (g, c) { return '<div class="evline"><p>철수 명령이 떨어지던 밤, ' + esc(c.name) + '은(는) 소대를 남겨 두고 빠져나왔다. 그 이름들은 아직 부르지 못한다.</p></div>'; },
        choices: [
          { label: '이름을 하나씩 부른다', hint: '사기 +3 · 긴장 -3 · 신뢰 +5', apply: function (g, c) { gMorale(3); gTension(-3); arcTrust(c, 5); arcFinish(c, 0); return { res: '이름을 하나씩 불렀다. <b>그가 처음으로 고개를 들었다.</b>' }; } },
          { label: '입을 다문다', hint: '신뢰 +1', apply: function (g, c) { arcTrust(c, 1); arcFinish(c, 0); return { res: '아무 말도 하지 않았다.' }; } },
          { label: '동료들과 훈련을 한다', hint: '사기 +2 · 신뢰 +3', apply: function (g, c) { gMorale(2); arcTrust(c, 3); arcFinish(c, 0); return { res: '체계를 다시 잡았다. <b>손이 조금 덜 떨린다.</b>' }; } }
        ] },
      { title: '검문소의 보안 코드', stamp: '개인 서사 · 군인',
        cond: function (g) { return g.map >= 1 || g.day >= 3; },
        text: function (g, c) { return '<div class="evline"><p>군 검문소의 통신기에 익숙한 부대 코드가 떠오른다. ' + esc(c.name) + '의 손이 저절로 움직인다.</p></div>'; },
        choices: [
          { label: '통신기를 부순다', hint: '부품 2 · 소음(좀비 2)', apply: function (g, c) { addMat('parts', 2); evSpawnNear(2, 230, 20); arcFinish(c, 1); return { res: '통신기를 내려쳤다. <b>부품 2</b> 소리가 났다.' }; } },
          { label: '지나간다', hint: '신뢰 +1', apply: function (g, c) { arcTrust(c, 1); arcFinish(c, 1); return { res: '통신기를 지나쳤다.' }; } },
          { label: '보안 코드로 검문소와 봉쇄선을 연다', reqClass: 'guard', trust80: true, hint: '검문소·터널 잠금 무소음 우회 · 탄약 12 · 무전기 부품 1 · 신뢰 +12', apply: function (g, c) {
            g.flags.guardCode = true; addMat('ammo', 12); addMat('radiopart', 1); gMorale(4); arcTrust(c, 12); arcFinish(c, 1);
            addJournal('군인이 보안 코드를 확보했다 — 검문소·봉쇄선을 무소음으로 통과할 수 있다.', 'story');
            return { res: '부대 코드를 입력하자 잠금이 조용히 풀렸다. <b>탄약 12 · 무전기 부품 1</b> 앞으로 검문소와 터널의 잠금을 무소음으로 통과한다.' };
          } }
        ] }
    ] },
    youtuber: { stages: [
      { title: '끊긴 라이브', stamp: '개인 서사 · 유튜버',
        cond: function (g) { return g.day >= 2 || g.map >= 1 || g.elapsed > 120; },
        text: function (g, c) { return '<div class="evline"><p>마지막 라이브 방송 중 친구의 구조 요청이 끊겼다. 채팅창에는 마지막 줄만 남았다. <b>"살려줘"</b> — ' + esc(c.name) + '은(는) 아직 그 화면을 기억한다.</p></div>'; },
        choices: [
          { label: '방송 장비를 챙긴다', hint: '배터리 1 · 사기 +1', apply: function (g, c) { addMat('battery', 1); gMorale(1); arcTrust(c, 3); arcFinish(c, 0); return { res: '카메라와 배터리를 챙겼다. <b>배터리 1</b>' }; } },
          { label: '친구의 좌표를 적는다', hint: '사기 +2 · 신뢰 +4', apply: function (g, c) { gMorale(2); arcTrust(c, 4); arcFinish(c, 0); addJournal('유튜버의 친구가 남긴 좌표 — 산악 방송국 근처.', 'story'); return { res: '좌표를 수첩에 적었다. <b>산악 방송국 근처다.</b>' }; } },
          { label: '전원을 끈다', hint: '신뢰 +1', apply: function (g, c) { arcTrust(c, 1); arcFinish(c, 0); return { res: '카메라 전원을 껐다.' }; } }
        ] },
      { title: '전파가 잡힌다', stamp: '개인 서사 · 유튜버',
        cond: function (g) { return g.map >= 1 || g.day >= 3; },
        text: function (g, c) { return '<div class="evline"><p>낡은 무전기에서 익숙한 주파수가 잡힌다. 라이브 방송 때 쓰던 채널이다. 잡음 사이로 누군가 말한다. <b>"들리면 대답해."</b></p></div>'; },
        choices: [
          { label: '조용히 끈다', hint: '신뢰 +1', apply: function (g, c) { arcTrust(c, 1); arcFinish(c, 1); return { res: '무전기를 껐다. 잡음이 멎었다.' }; } },
          { label: '구조 신호를 송출한다', hint: '배터리 1 · 사기 +3 · 좀비 3', apply: function (g, c) { addMat('battery', 1); gMorale(3); evSpawnNear(3, 220, 20); arcTrust(c, 4); arcFinish(c, 1); return { res: '주파수를 맞춰 신호를 보냈다. <b>사기 +3</b> 멀리서 발소리가 몰려온다.' }; } },
          { label: '긴급 송출로 구조 신호를 증폭한다', reqClass: 'youtuber', trust80: true, hint: '구조 헬기 대기 −12초 · 무전기 부품 1 · 사기 +8 · 신뢰 +12', apply: function (g, c) {
            g.flags.broadcastBoost = true; addMat('radiopart', 1); gMorale(8); arcTrust(c, 12); arcFinish(c, 1);
            addJournal('유튜버가 긴급 송출로 구조 신호를 증폭했다 — 헬기 대기 시간 단축.', 'story');
            return { res: '"여기 생존자 있습니다. 듣는 분 누구든 대답해 주세요." 전파가 멀리 퍼졌다. <b>구조 헬기 대기 −12초 · 무전기 부품 1</b>' };
          } }
        ] }
    ] },
    driver: { stages: [
      { title: '빈 뒷자리', stamp: '개인 서사 · 차량기사',
        cond: function (g) { return g.day >= 2 || g.map >= 1 || g.elapsed > 120; },
        text: function (g, c) { return '<div class="evline"><p>마지막 운행에서 문이 안 닫힌 승객을 두고 떠났다. 사이드미러에 남은 손짓이 ' + esc(c.name) + '의 눈에 아직 붙어 있다.</p></div>'; },
        choices: [
          { label: '차 키를 챙긴다', hint: '연료통 1 · 신뢰 +2', apply: function (g, c) { addMat('fuel', 1); arcTrust(c, 2); arcFinish(c, 0); return { res: '차 열쇠를 주머니에 넣었다. <b>연료통 1</b>' }; } },
          { label: '운전석에 앉아 숨을 고른다', hint: '사기 +2 · 신뢰 +4', apply: function (g, c) { gMorale(2); arcTrust(c, 4); arcFinish(c, 0); return { res: '핸들을 쥐고 오래 숨을 내쉬었다.' }; } },
          { label: '신경 끄려 한다', hint: '신뢰 +1', apply: function (g, c) { arcTrust(c, 1); arcFinish(c, 0); return { res: '시선을 거뒀다.' }; } }
        ] },
      { title: '검문소를 지나서', stamp: '개인 서사 · 차량기사',
        cond: function (g) { return g.map >= 1 || g.day >= 3; },
        text: function (g, c) { return '<div class="evline"><p>검문소 앞, 브레이크 페달이 떨린다. ' + esc(c.name) + '의 손이 핸들을 다시 잡는다.</p></div>'; },
        choices: [
          { label: '천천히 우회한다', hint: '시간 소모', apply: function (g, c) { g.clock += 12; arcTrust(c, 2); arcFinish(c, 1); return { res: '멀리 돌아갔다. <b>시간이 흘렀다.</b>' }; } },
          { label: '그냥 지나간다', hint: '신뢰 +1', apply: function (g, c) { arcTrust(c, 1); arcFinish(c, 1); return { res: '엔진 소리를 낮추고 지나쳤다.' }; } },
          { label: '무사고로 검문소를 돌파한다', reqClass: 'driver', trust80: true, hint: '봉쇄선 돌파 시 장갑 불필요·연료 65 · 연료통 1 · 신뢰 +12', apply: function (g, c) {
            g.flags.driverPass = true; addMat('fuel', 1); gMorale(4); arcTrust(c, 12); arcFinish(c, 1);
            addJournal('차량기사가 검문소를 무사고로 통과했다 — 봉쇄선 돌파 조건 완화.', 'story');
            return { res: '핸들이 떨리지 않았다. 사이드미러 속 검문소가 멀어졌다. <b>이제 봉쇄선 돌파에 장갑 개조가 필요 없다 (연료 65).</b> 연료통 1' };
          } }
        ] }
    ] },
    police: { stages: [
      { title: '사라진 후배', stamp: '개인 서사 · 경찰',
        cond: function (g) { return g.day >= 2 || g.map >= 1 || g.elapsed > 120; },
        text: function (g, c) { return '<div class="evline"><p>무기고 열쇠를 들고 사라진 후배가 마지막으로 남긴 말은 <b>"형, 나 먼저 갑니다"</b>였다. ' + esc(c.name) + '은(는) 그 열쇠를 아직 찾지 못했다.</p></div>'; },
        choices: [
          { label: '수배 전단을 접는다', hint: '사기 +2 · 신뢰 +3', apply: function (g, c) { gMorale(2); arcTrust(c, 3); arcFinish(c, 0); return { res: '전단을 접어 주머니에 넣었다.' }; } },
          { label: '무기고를 찾아 나선다', hint: '탄약 4 · 신뢰 +3', apply: function (g, c) { addMat('ammo', 4); arcTrust(c, 3); arcFinish(c, 0); return { res: '근처 무기함에서 <b>탄약 4발</b>을 찾았다.' }; } },
          { label: '잊는다', hint: '신뢰 +1', apply: function (g, c) { arcTrust(c, 1); arcFinish(c, 0); return { res: '고개를 저었다.' }; } }
        ] },
      { title: '경찰서의 이름', stamp: '개인 서사 · 경찰',
        cond: function (g) { return g.map >= 1 || g.day >= 3; },
        text: function (g, c) { return '<div class="evline"><p>경찰서 무기고 문 앞. ' + esc(c.name) + '이(가) 배지를 꺼내 든다. 후배의 이름이 아직 문패에 남아 있다.</p></div>'; },
        choices: [
          { label: '그냥 돌아간다', hint: '신뢰 +1', apply: function (g, c) { arcTrust(c, 1); arcFinish(c, 1); return { res: '문패를 한 번 보고 돌아섰다.' }; } },
          { label: '무기고를 뒤진다', hint: '탄약 8 · 소음(좀비 2)', apply: function (g, c) { addMat('ammo', 8); evSpawnNear(2, 230, 20); arcTrust(c, 2); arcFinish(c, 1); return { res: '무기고를 열어 <b>탄약 8발</b>을 챙겼다. 소리가 났다.' }; } },
          { label: '질서를 회복하고 무기고를 확보한다', reqClass: 'police', trust80: true, hint: '탄약 12 · 긴장 -8 · 사기 +6 · 경찰서 잠금 우회 · 신뢰 +12', apply: function (g, c) {
            g.flags.policeOrder = true; addMat('ammo', 12); gMorale(6); gTension(-8); arcTrust(c, 12); arcFinish(c, 1);
            addJournal('경찰이 질서를 회복하고 경찰서 무기고를 확보했다.', 'story');
            return { res: '배지를 걸고 무기고를 열었다. <b>탄약 12 · 긴장 -8 · 사기 +6</b> 경찰서와 검문소의 잠금을 우회할 수 있다.' };
          } }
        ] }
    ] },
    counselor: { stages: [
      { title: '따뜻한 상담', stamp: '개인 서사 · 심리상담가',
        cond: function (g) { return g.day >= 2 || g.map >= 1 || g.elapsed > 120; },
        text: function (g, c) { return '<div class="evline"><p>' + esc(c.name) + '이(가) 동료들의 이야기를 하나씩 들어 준다. 말이 통하는 느낌이다. 모두가 조금씩 마음을 연다.</p></div>'; },
        choices: [
          { label: '모두와 이야기를 나눈다', hint: '사기 +6 · 긴장 -6 · 신뢰 +6', apply: function (g, c) { gMorale(6); gTension(-6); arcTrust(c, 6); arcFinish(c, 0); return { res: '이야기를 나누자 얼굴들이 풀렸다. <b>사기 +6 · 긴장 -6</b>' }; } },
          { label: '한 사람만 따로 만난다', hint: '신뢰 +8 · 긴장 +2', apply: function (g, c) { arcTrust(c, 8); gTension(2); arcFinish(c, 0); return { res: '밤새 둘만의 대화를 나눴다. <b>신뢰가 깊어졌다.</b>' }; } },
          { label: '조용히 지켜본다', hint: '사기 +2', apply: function (g, c) { gMorale(2); arcTrust(c, 1); arcFinish(c, 0); return { res: '말없이 곁을 지켰다.' }; } }
        ] },
      { title: '비밀 기록 — 설계도', stamp: '개인 서사 · 심리상담가',
        cond: function (g) { return g.map >= 1 || g.day >= 4; },
        text: function (g, c) { return '<div class="evline"><p>거점 구석에서 ' + esc(c.name) + '의 가방에서 <b>검은 수첩</b>이 굴러떨어진다. 이름 옆에 촘촘한 심리 표와 연락처 — <b>연구소</b>와 <b>외부 세력</b>의 주파수가 적혀 있다. 동료들 사이의 갈등은 우연이 아니었다.</p></div>'; },
        choices: [
          { label: '증거를 모두에게 공개한다', hint: '사기 -4 · 긴장 -8 · 신뢰 +6 · 흑막 정체 폭로 (동료면 추방)', apply: function (g, c) {
            g.flags.counselExposed = true; addMat('clue', 1); gMorale(-4); gTension(-8); trustAll(6);
            if (c.mate && g.classId !== 'counselor') mateLeave(c.mate, '흑막 진실이 드러나 추방');
            unlockAch('mastermind'); arcFinish(c, 1);
            addJournal('심리상담가의 비밀 수첩이 공개됐다 — 갈등을 설계한 흑막이었다.', 'story');
            return { res: '수첩을 동료들 앞에 던졌다. <b>침묵이 길게 이어졌다.</b> 갈등의 실체가 드러났다. (환자 기록 1)' };
          } },
          { label: '거래로 덮는다 — 정보만 챙긴다', hint: '환자 기록 1 · 고전압 전지 1 · 긴장 +4 · 의심도 +10', apply: function (g, c) {
            g.flags.counselDeal = true; addMat('clue', 1); addMat('powercell', 1); gTension(4); chgSuspicion(10); arcFinish(c, 1);
            addJournal('심리상담가의 비밀을 덮고 거래로 정보를 얻었다.', 'warn');
            return { res: '수첩을 덮고 고개를 끄덕였다. <b>환자 기록 1 · 고전압 전지 1</b> 이 거래는 아무도 모른다.' };
          } },
          { label: '진실을 쥐고 모두를 설계한다 — 흑막 루트', reqClass: 'counselor', tag: '흑막',
            hint: '흑막 루트 해금 · 긴장 +8 · 사기 -4 · 최종 구역에서 혼자 탈출 가능',
            apply: function (g, c) {
              g.flags.counselMaster = true; gTension(8); gMorale(-4); unlockAch('mastermind'); arcFinish(c, 1);
              addJournal('심리상담가가 흑막 루트를 택했다 — 혼자 탈출할 수 있다.', 'story');
              return { res: '수첩을 주머니에 넣고 웃었다. 이제 모든 퍼즐이 맞춰진다. <b>최종 구역에서 나만 떠날 수 있다 (히든 엔딩 「유일한 생존자」).</b>' };
            } },
          { label: '모두에게 고백하고 데이터를 넘긴다 — 속죄 루트', reqClass: 'counselor', tag: '속죄',
            hint: '환자 기록 1 · 사기 +8 · 긴장 -10 · 동료 신뢰 +10',
            apply: function (g, c) {
              g.flags.counselRepent = true; addMat('clue', 1); gMorale(8); gTension(-10); trustAll(10); arcTrust(c, 10); arcFinish(c, 1);
              addJournal('심리상담가가 모든 것을 고백했다 — 속죄 루트.', 'story');
              return { res: '동료들 앞에 수첩을 놓고 고개를 숙였다. <b>용서는 아니어도, 다시 함께 걷기로 했다.</b> (환자 기록 1 · 사기 +8 · 긴장 -10)' };
            } }
        ] }
    ] },
    locksmith: { stages: [
      { title: '과거의 버릇', stamp: '개인 서사 · 열쇠공',
        cond: function (g) { return g.day >= 2 || g.map >= 1 || g.elapsed > 120; },
        text: function (g, c) { return '<div class="evline"><p>잠긴 것만 보면 손이 근질거린다. ' + esc(c.name) + '은(는) 여전히 사람들의 경계하는 시선을 안다.</p></div>'; },
        choices: [
          { label: '이번엔 모두를 위해 연다', hint: '사기 +3 · 긴장 -2 · 신뢰 +6', apply: function (g, c) { gMorale(3); gTension(-2); arcTrust(c, 6); arcFinish(c, 0); return { res: '잠긴 문을 모두를 위해 열어 주었다. <b>시선이 조금 누그러졌다.</b>' }; } },
          { label: '혼자만 챙긴다', hint: '통조림 1 · 의심도 +5 · 신뢰 -4', apply: function (g, c) { addMat('food', 1); chgSuspicion(5); arcTrust(c, -4); arcFinish(c, 0); return { res: '몰래 챙겼다. <b>통조림 1</b> 누군가 보고 있었다.' }; } },
          { label: '지나간다', hint: '신뢰 +1', apply: function (g, c) { arcTrust(c, 1); arcFinish(c, 0); return { res: '손을 주머니에 넣고 지나쳤다.' }; } }
        ] },
      { title: '버려진 열쇠 꾸러미', stamp: '개인 서사 · 열쇠공',
        cond: function (g) { return g.map >= 1 || g.day >= 3; },
        text: function (g, c) { return '<div class="evline"><p>옛 집 창고에서 녹슨 열쇠 꾸러미가 나온다. ' + esc(c.name) + '의 손은 오래된 자물쇠를 기억한다.</p></div>'; },
        choices: [
          { label: '열쇠를 챙긴다', hint: '부품 2 · 신뢰 +2', apply: function (g, c) { addMat('parts', 2); arcTrust(c, 2); arcFinish(c, 1); return { res: '쓸 만한 열쇠를 골라 챙겼다. <b>부품 2</b>' }; } },
          { label: '만능 열쇠를 완성한다', reqClass: 'locksmith', trust80: true, hint: '모든 잠금 무소음 해제 · 사기 +3 · 신뢰 +12', apply: function (g, c) {
            g.flags.lockKey = true; gMorale(3); arcTrust(c, 12); arcFinish(c, 1);
            addJournal('열쇠공이 만능 열쇠를 완성했다 — 모든 잠금을 무소음으로 연다.', 'story');
            return { res: '녹슨 열쇠들을 갈아 맞물려 하나의 꾸러미로 묶었다. <b>이제 모든 잠금을 무소음으로 연다.</b> 신뢰 +12' };
          } },
          { label: '꾸러미를 버린다', hint: '신뢰 +1', apply: function (g, c) { arcTrust(c, 1); arcFinish(c, 1); return { res: '꾸러미를 상자에 도로 넣었다.' }; } }
        ] }
    ] },
    scavenger: { stages: [
      { title: '버리지 못한 것', stamp: '개인 서사 · 재활용가',
        cond: function (g) { return g.day >= 2 || g.map >= 1 || g.elapsed > 120; },
        text: function (g, c) { return '<div class="evline"><p>' + esc(c.name) + '은(는) 남들이 버린 것만 주워 살아왔다. 가방 속엔 온갖 잡동사니가 있다. \"쓸모가 없는 건 없어.\"</p></div>'; },
        choices: [
          { label: '쓸 만한 것을 골라 챙긴다', hint: '부품 1 · 고철 2', apply: function (g, c) { addMat('parts', 1); addMat('scrap', 2); arcTrust(c, 2); arcFinish(c, 0); return { res: '쓸 만한 것을 골랐다. <b>부품 1 · 고철 2</b>' }; } },
          { label: '동료들에게 나눠 준다', hint: '사기 +3 · 신뢰 +5', apply: function (g, c) { gMorale(3); arcTrust(c, 5); arcFinish(c, 0); return { res: '잡동사니를 하나씩 나눠 줬다. <b>웃음이 퍼졌다.</b>' }; } },
          { label: '버린다', hint: '신뢰 +1', apply: function (g, c) { arcTrust(c, 1); arcFinish(c, 0); return { res: '가방을 비웠다.' }; } }
        ] },
      { title: '골목의 눈', stamp: '개인 서사 · 재활용가',
        cond: function (g) { return g.map >= 1 || g.day >= 3; },
        text: function (g, c) { return '<div class="evline"><p>' + esc(c.name) + '의 눈에 반짝이는 것이 걸린다. 상자 뒤에 숨겨진 작은 보관함.</p></div>'; },
        choices: [
          { label: '열어본다', hint: '고철 3 · 부품 2 · 배터리 1', apply: function (g, c) { addMat('scrap', 3); addMat('parts', 2); addMat('battery', 1); arcTrust(c, 3); arcFinish(c, 1); return { res: '보관함을 열었다. <b>고철 3 · 부품 2 · 배터리 1</b>' }; } },
          { label: '그냥 간다', hint: '신뢰 +1', apply: function (g, c) { arcTrust(c, 1); arcFinish(c, 1); return { res: '보관함을 지나쳤다.' }; } },
          { label: '완벽하게 해체해 나눈다', reqClass: 'scavenger', trust80: true, hint: '부품 4 · 배터리 2 · 고철 6 · 사기 +3 · 신뢰 +10', apply: function (g, c) { addMat('parts', 4); addMat('battery', 2); addMat('scrap', 6); gMorale(3); arcTrust(c, 10); arcFinish(c, 1); return { res: '나사 하나 남기지 않고 분해했다. <b>부품 4 · 배터리 2 · 고철 6</b>' }; } }
        ] }
    ] }
  };
  function gift_hotmeal() { G.p.warmth = clamp(G.p.warmth + 20, 0, 100); G.p.stam = G.p.stamMax; }
  function activeArcTypes() {
    const types = [];
    for (let i = 0; i < G.mates.length; i++) if (STORY_ARCS[G.mates[i].t] && types.indexOf(G.mates[i].t) < 0) types.push(G.mates[i].t);
    if (STORY_ARCS[G.classId] && types.indexOf(G.classId) < 0) types.push(G.classId);
    return types;
  }
  function tryOpenArc() {
    if (G.modal || G.screen !== 'game') return false;
    const types = activeArcTypes();
    for (let i = 0; i < types.length; i++) {
      const t = types[i];
      const arc = STORY_ARCS[t];
      if (!arc) continue;
      const stage = G.arcs[t] || 0;
      if (stage >= arc.stages.length) continue;
      const st = arc.stages[stage];
      const mate = hasMateOfType(t);
      const ctx = { type: t, mate: mate, isClass: G.classId === t, name: mate ? mate.name : (CLASSES[t] ? CLASSES[t].name : t) };
      if (!st.cond(G, ctx)) continue;
      G.arcCd = EV_ARC_CD_MIN + Math.random() * EV_ARC_CD_RAND;
      runEvent({ id: 'arc_' + t + '_' + stage, title: st.title, stamp: st.stamp, text: st.text, choices: st.choices }, ctx);
      return true;
    }
    return false;
  }
  function updateTimers(dt) {
    G.evCd = Math.max(0, (G.evCd || 0) - dt);
    G.arcCd = Math.max(0, (G.arcCd || 0) - dt);
    updateEvZone();
    G.evT = (G.evT || 0) - dt;
    if (G.evT <= 0) {
      G.evT = 150 + Math.random() * 90;      /* v3.1: 55~100초 → 150~240초 */
      if (G.mates.length > 0 && G.phase !== 'night') G.pendingTrouble = true;
    }
    G.weT = (G.weT || 0) - dt;
    if (G.weT <= 0) {
      G.weT = 150 + Math.random() * 100;     /* v3.1: 45~80초 → 150~250초 */
      if (G.phase !== 'night') G.pendingWorld = true;
    }
    /* 거점 이전 150초 카운트다운 — 자동으로 열지 않고, 시간 초과는 가벼운 알림만 남긴다 */
    if (G.relocT != null && G.relocT > 0) {
      G.relocT = Math.max(0, G.relocT - dt);
      if (G.relocT <= 0) {
        G.relocT = 0;
        toast('시간 초과 — 거점 이동이 미뤄졌습니다. 준비가 되면 안전 거점에서 다시 확인하세요.', 'warn');
        addJournal('거점 이전 시간 초과 — 준비가 되면 안전 거점에서 다시 확인할 수 있다.', 'warn');
        saveRunSoon();
      }
    }
  }


  /* ======================================================== CRAFT / ITEMS */
  function canAfford(cost) {
    for (const k in cost) if ((G.inv[k] || 0) < cost[k]) return false;
    return true;
  }
  function costHTML(cost) {
    const parts = [];
    for (const k in cost) {
      const have = G.inv[k] || 0, need = cost[k];
      const col = have >= need ? '#b7cf74' : '#e0533c';
      parts.push('<span style="color:' + col + '">' + ITEMS[k].name + ' ' + have + '/' + need + '</span>');
    }
    return parts.join(' <span style="color:#4a5344">·</span> ');
  }

  function recipeUnlocked(r) {
    if (!r.unlock) return true;
    if (r.unlock === 'pharmHigh') return trusted('pharmacist') || G.classId === 'pharmacist';
    if (r.unlock === 'cookHigh') return trusted('cook') || G.classId === 'cook';
    return true;
  }

  function craft(id) {
    const r = RECIPES.filter((x) => x.id === id)[0];
    if (!r) return;
    if (!recipeUnlocked(r)) { toast('아직 이 조리법을 모른다 — 해당 생존자의 신뢰도를 높여라', 'warn'); return; }
    if (G.place) { toast('설치를 먼저 끝내라', 'warn'); return; }
    if (r.needFire && !nearFire()) { toast('모닥불이나 난로 곁에서만 조리할 수 있다', 'warn'); return; }
    if (!canAfford(r.cost)) { toast('재료가 부족하다', 'warn'); return; }
    for (const k in r.cost) G.inv[k] -= r.cost[k];
    const cs = craftSaveOf();
    if (cs > 0 && Math.random() < cs) {
      const keys = Object.keys(r.cost);
      const k = keys[(Math.random() * keys.length) | 0];
      G.inv[k] = (G.inv[k] || 0) + 1;
      toast('제작 효율 — ' + ITEMS[k].name + ' 1개를 아꼈다', 'good');
    }
    G.stats.crafted++;
    Sfx.craft();
    if (r.kind === 'weapon') {
      const wdef = WEAPONS[r.id];
      const isGun = wdef && wdef.kind === 'gun';
      if (isGun) {
        if (G.w.owned.gun.indexOf(r.id) < 0) G.w.owned.gun.push(r.id);
        G.w.gun = r.id; G.w.cur = 'gun';
      } else {
        if (G.w.owned.melee.indexOf(r.id) < 0) G.w.owned.melee.push(r.id);
        G.w.melee = r.id; G.w.cur = 'melee';
        if (wdef && wdef.dura) G.dura[r.id] = wdef.dura;
      }
      codexMark('items', r.id);
      toast(r.name + ' 제작 완료 — 장착했다', 'good');
      updateWeaponBtn();
    } else if (r.kind === 'item') {
      const n = r.giveN || 1;
      addMat(r.give, n);
      if (r.cooked) { G.stats.cooked++; codexMark('dishes', r.give); if (G.stats.cooked >= 5) unlockAch('chef'); }
      toast(r.name + ' ' + n + '개 제작' + (r.cooked ? ' — 따뜻하게 조리됐다' : ''), 'good');
    } else if (r.kind === 'mod') {
      G.mods.filter = true;
      toast('정수 필터 완성 — 이제 물을 안전하게 마실 수 있다', 'good');
    } else if (r.kind === 'build') {
      G.place = { t: r.build, refund: Object.assign({}, r.cost), name: r.name };
      closePanel();
      showPlaceBar();
    }
    saveRun();
    renderPanelSoon();
  }

  function addWarmth(v) { G.p.warmth = clamp(G.p.warmth + v, 0, 100); }
  function addBuff(k, t, v) { G.p.buffs[k] = { t: t, v: v }; }
  function eatBonus() {
    const mateCook = G.mates.some((m) => m.t === 'cook');
    return (G.classId === 'cook' ? 1.25 : 1) * (mateCook ? 1.25 : 1) * (trusted('cook') ? 1.15 : 1);
  }

  function useItem(k) {
    const p = G.p;
    if (!p.buffs) p.buffs = {};
    if (k === 'food') {
      if ((G.inv.food || 0) <= 0) { toast('통조림이 없다', 'warn'); return; }
      G.inv.food--;
      p.hunger = clamp(p.hunger + 38, 0, 100);
      p.thirst = clamp(p.thirst + 4, 0, 100);
      Sfx.eat();
      addText(p.x, p.y - 18, '+38 허기', '#d6a75c');
    } else if (k === 'water') {
      if ((G.inv.water || 0) <= 0) { toast('물병이 없다', 'warn'); return; }
      G.inv.water--;
      if (G.mods.filter) {
        p.thirst = clamp(p.thirst + 50, 0, 100);
        addText(p.x, p.y - 18, '+50 수분', '#7fb0cd');
      } else {
        p.thirst = clamp(p.thirst + 42, 0, 100);
        p.infection = clamp(p.infection + 5, 0, 100);
        addText(p.x, p.y - 18, '+42 수분 (비정수)', '#7fb0cd');
        toast('정수하지 않은 물 — 감염 +5', 'warn');
      }
      Sfx.drink();
    } else if (k === 'ramen') {
      if ((G.inv.ramen || 0) <= 0) return;
      G.inv.ramen--;
      p.hunger = clamp(p.hunger + 20, 0, 100);
      p.thirst = clamp(p.thirst - 6, 0, 100);
      p.stam = clamp(p.stam + 10, 0, p.stamMax);
      Sfx.eat();
      addText(p.x, p.y - 18, '+20 허기', '#d6a75c');
    } else if (k === 'cupramen') {
      if ((G.inv.cupramen || 0) <= 0) return;
      G.inv.cupramen--;
      const m = eatBonus();
      p.hunger = clamp(p.hunger + 50 * m, 0, 100);
      p.thirst = clamp(p.thirst + 6 * m, 0, 100);
      addWarmth(20 * m);
      Sfx.eat();
      addText(p.x, p.y - 18, '+50 허기 · 체온↑', '#f0a85e');
    } else if (k === 'energybar') {
      if ((G.inv.energybar || 0) <= 0) return;
      G.inv.energybar--;
      p.hunger = clamp(p.hunger + 16, 0, 100);
      p.stam = clamp(p.stam + 30, 0, p.stamMax);
      Sfx.eat();
      addText(p.x, p.y - 18, '허기 +16 · 기력 +30', '#b9cf7e');
    } else if (k === 'choco') {
      if ((G.inv.choco || 0) <= 0) return;
      G.inv.choco--;
      p.hunger = clamp(p.hunger + 12, 0, 100);
      p.stam = clamp(p.stam + 12, 0, p.stamMax);
      p.hp = clamp(p.hp + 4, 0, p.hpMax);
      addWarmth(10);
      Sfx.eat();
      addText(p.x, p.y - 18, '+12 허기 · 체온↑', '#f0a85e');
    } else if (k === 'jerky') {
      if ((G.inv.jerky || 0) <= 0) return;
      G.inv.jerky--;
      p.hunger = clamp(p.hunger + 26, 0, 100);
      p.thirst = clamp(p.thirst - 4, 0, 100);
      addBuff('atk', 45, 0.12);
      Sfx.eat();
      addText(p.x, p.y - 18, '공격력 +12% (45초)', '#ef8b3c');
    } else if (k === 'energy') {
      if ((G.inv.energy || 0) <= 0) return;
      G.inv.energy--;
      p.thirst = clamp(p.thirst + 20, 0, 100);
      p.stam = clamp(p.stam + 55, 0, p.stamMax);
      addBuff('stam', 30, 0.6);
      Sfx.drink();
      addText(p.x, p.y - 18, '기력 +55 · 회복 +60%', '#b9cf7e');
    } else if (k === 'coffee') {
      if ((G.inv.coffee || 0) <= 0) return;
      G.inv.coffee--;
      p.thirst = clamp(p.thirst + 18, 0, 100);
      p.stam = clamp(p.stam + 20, 0, p.stamMax);
      addWarmth(14);
      Sfx.drink();
      addText(p.x, p.y - 18, '+18 수분 · 체온↑', '#f0a85e');
    } else if (k === 'fruitcan') {
      if ((G.inv.fruitcan || 0) <= 0) return;
      G.inv.fruitcan--;
      p.hunger = clamp(p.hunger + 18, 0, 100);
      p.thirst = clamp(p.thirst + 20, 0, 100);
      p.hp = clamp(p.hp + 8, 0, p.hpMax);
      Sfx.eat();
      addText(p.x, p.y - 18, '+18 허기 · +20 수분', '#d6a75c');
    } else if (k === 'stew') {
      if ((G.inv.stew || 0) <= 0) return;
      G.inv.stew--;
      const m = eatBonus();
      p.hunger = clamp(p.hunger + 60 * m, 0, 100);
      p.thirst = clamp(p.thirst + 10 * m, 0, 100);
      p.hp = clamp(p.hp + 15 * m, 0, p.hpMax);
      addWarmth(25 * m);
      addBuff('regen', 30, 0.7);
      Sfx.eat();
      addText(p.x, p.y - 18, '스튜 — 체온↑ · 재생', '#f0a85e');
    } else if (k === 'porridge') {
      if ((G.inv.porridge || 0) <= 0) return;
      G.inv.porridge--;
      const m = eatBonus();
      p.hunger = clamp(p.hunger + 40 * m, 0, 100);
      p.hp = clamp(p.hp + 25 * m, 0, p.hpMax);
      p.infection = clamp(p.infection - 8, 0, 100);
      addWarmth(18 * m);
      Sfx.eat();
      addText(p.x, p.y - 18, '+25 체력 · 감염 -8', '#b7cf74');
    } else if (k === 'grilled') {
      if ((G.inv.grilled || 0) <= 0) return;
      G.inv.grilled--;
      const m = eatBonus();
      p.hunger = clamp(p.hunger + 46 * m, 0, 100);
      addWarmth(16 * m);
      addBuff('atk', 60, 0.15);
      Sfx.eat();
      addText(p.x, p.y - 18, '구운 고기 — 공격력 +15%', '#ef8b3c');
    } else if (k === 'meat') {
      if ((G.inv.meat || 0) <= 0) return;
      G.inv.meat--;
      p.hunger = clamp(p.hunger + 12, 0, 100);
      Sfx.eat();
      if (Math.random() < 0.4) {
        p.infection = clamp(p.infection + 6, 0, 100);
        toast('생고기를 먹었다 — 감염 +6', 'warn');
      }
      addText(p.x, p.y - 18, '생식 +12 허기', '#d6a75c');
    } else if (k === 'blanket') {
      if ((G.inv.blanket || 0) <= 0) return;
      G.inv.blanket--;
      addWarmth(55);
      Sfx.craft();
      addText(p.x, p.y - 18, '체온 +55', '#f0a85e');
      toast('담요로 몸을 감쌌다 — 체온 ' + fmt(p.warmth), 'good');
    } else if (k === 'bandage') {
      if ((G.inv.bandage || 0) <= 0) return healWithMed();
      G.inv.bandage--;
      const heal = 26 * healMulOf();
      p.hp = clamp(p.hp + heal, 0, p.hpMax);
      if (p.bleed > 0) { p.bleed = 0; toast('붕대로 출혈을 멈췄다', 'good'); }
      Sfx.eat();
      addText(p.x, p.y - 18, '+' + fmt(heal) + ' 체력', '#d9523c');
    } else if (k === 'med') {
      healWithMed();
    } else if (k === 'medkit') {
      if ((G.inv.medkit || 0) <= 0) return;
      G.inv.medkit--;
      const heal = 80 * healMulOf();
      p.hp = clamp(p.hp + heal, 0, p.hpMax);
      p.infection = clamp(p.infection - 10, 0, 100);
      if (p.bleed > 0) p.bleed = 0;
      Sfx.craft();
      addText(p.x, p.y - 18, '응급 키트 — 체력↑', '#d9523c');
    } else if (k === 'antibiot') {
      if ((G.inv.antibiot || 0) <= 0) { toast('항생제가 없다', 'warn'); return; }
      G.inv.antibiot--;
      p.infection = clamp(p.infection - 35, 0, 100);
      Sfx.drink();
      addText(p.x, p.y - 18, '-35 감염', '#b7cf74');
      toast('항생제 투여 — 감염 ' + fmt(p.infection) + '%', 'good');
    } else if (k === 'antibiot2') {
      if ((G.inv.antibiot2 || 0) <= 0) { toast('고농도 항생제가 없다', 'warn'); return; }
      G.inv.antibiot2--;
      p.infection = clamp(p.infection - 65, 0, 100);
      Sfx.drink();
      addText(p.x, p.y - 18, '-65 감염', '#b7cf74');
      toast('고농도 항생제 투여 — 감염 ' + fmt(p.infection) + '%', 'good');
    } else if (k === 'herbtea') {
      if ((G.inv.herbtea || 0) <= 0) return;
      G.inv.herbtea--;
      const m = eatBonus();
      p.hunger = clamp(p.hunger + 10 * m, 0, 100);
      p.infection = clamp(p.infection - 6, 0, 100);
      addWarmth(22 * m);
      Sfx.drink();
      addText(p.x, p.y - 18, '허브차 — 체온↑ · 감염 -6', '#b7cf74');
    } else if (k === 'fieldration') {
      if ((G.inv.fieldration || 0) <= 0) return;
      G.inv.fieldration--;
      const m = eatBonus();
      p.hunger = clamp(p.hunger + 70 * m, 0, 100);
      p.stam = clamp(p.stam + 25, 0, p.stamMax);
      addWarmth(10);
      Sfx.eat();
      addText(p.x, p.y - 18, '야전식량 — 허기 +70', '#d6a75c');
    } else if (k === 'stew2') {
      if ((G.inv.stew2 || 0) <= 0) return;
      G.inv.stew2--;
      const m = eatBonus();
      p.hunger = clamp(p.hunger + 80 * m, 0, 100);
      p.thirst = clamp(p.thirst + 15 * m, 0, 100);
      p.hp = clamp(p.hp + 25 * m, 0, p.hpMax);
      addWarmth(35 * m);
      addBuff('regen', 40, 0.9);
      Sfx.eat();
      addText(p.x, p.y - 18, '영양 스튜 — 체온↑ · 재생', '#f0a85e');
    } else if (k === 'molotov') {
      if ((G.inv.molotov || 0) <= 0) { toast('화염병이 없다', 'warn'); return; }
      G.w.cur = 'throw';
      updateWeaponBtn();
      toast('화염병 투척 자세 — 공격 버튼', 'good');
    }
    saveRunSoon();
    renderPanelSoon();
  }
  function healWithMed() {
    const p = G.p;
    if ((G.inv.med || 0) > 0) {
      G.inv.med--;
      const heal = 48 * healMulOf();
      p.hp = clamp(p.hp + heal, 0, p.hpMax);
      if (p.bleed > 0) { p.bleed = 0; toast('구급약으로 출혈을 멈췄다', 'good'); }
      Sfx.craft();
      addText(p.x, p.y - 18, '+' + fmt(heal) + ' 체력', '#d9523c');
      return;
    }
    if ((G.inv.bandage || 0) > 0) { useItem('bandage'); return; }
    toast('붕대도 구급약도 없다', 'warn');
  }

  function doDash() {
    const p = G.p;
    const cost = 26 * (CD().dashCost || 1);
    if (!p || p.dashCd > 0 || p.stam < cost) return;
    p.dashCd = 0.6; p.stam -= cost; p.dashT = 0.19; p.inv = 0.28;
    Sfx.noise(0.12, 620, 1.2, 0.09);
    addParts(p.x, p.y, 4, '#cfe0f2', 70, 2);
  }

  function updateWeaponBtn() {
    const b = $('btnWeap');
    if (!b) return;
    const map = { melee: '근접', gun: '총기', throw: '투척' };
    b.textContent = map[G.w.cur] || '근접';
  }
  function cycleWeapon() {
    const opts = ['melee'];
    if (G.w.gun) opts.push('gun');
    if ((G.inv.molotov || 0) > 0) opts.push('throw');
    const i = opts.indexOf(G.w.cur);
    G.w.cur = opts[(i + 1) % opts.length];
    updateWeaponBtn();
    Sfx.click();
    const nm = G.w.cur === 'melee' ? WEAPONS[G.w.melee].name : G.w.cur === 'gun' ? WEAPONS[G.w.gun].name : '화염병 (' + (G.inv.molotov || 0) + ')';
    toast('무기 · ' + nm);
  }

  /* ------------------------------------------------------------ placement */
  function showPlaceBar() {
    let bar = $('placeBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'placeBar';
      bar.className = 'placebar';
      bar.innerHTML = '<span id="placeTxt">설치할 자리를 탭하세요</span><button class="btn sm ghost" id="placeCancel">취소</button>';
      const view = document.querySelector('#game .view');
      if (view) view.appendChild(bar);
      bar.addEventListener('click', (e) => {
        if (e.target && e.target.id === 'placeCancel') cancelPlace();
      });
    }
    if (G.place) {
      const t = $('placeTxt');
      if (t) t.textContent = (STRUCTS[G.place.t] ? STRUCTS[G.place.t].name : '시설') + ' — 거점 안을 탭';
    }
    bar.hidden = false;
  }
  function hidePlaceBar() {
    const bar = $('placeBar');
    if (bar) bar.hidden = true;
  }
  function cancelPlace() {
    if (!G.place) return;
    const refund = G.place.refund;
    if (refund) for (const k in refund) G.inv[k] = (G.inv[k] || 0) + refund[k];
    toast('설치를 취소하고 재료를 돌려받았다');
    G.place = null;
    hidePlaceBar();
    saveRun();
  }
  function tryPlace(wx, wy) {
    if (!G.place) return false;
    const safe = G.world.zones.filter((z) => z.id === 'safe')[0];
    const x1 = safe.x * TILE + 8, y1 = safe.y * TILE + 8;
    const x2 = (safe.x + safe.w) * TILE - 8, y2 = (safe.y + safe.h) * TILE - 8;
    if (wx < x1 || wx > x2 || wy < y1 || wy > y2) { toast('거점 안에만 설치할 수 있다', 'warn'); return false; }
    const sx = Math.round(wx / 16) * 16, sy = Math.round(wy / 16) * 16;
    if (blockedFor(sx, sy, 13, true)) { toast('여기엔 세울 수 없다', 'warn'); return false; }
    if (dist(sx, sy, G.base.x, G.base.y) < 30) { toast('거점 본체와 너무 가깝다', 'warn'); return false; }
    if (dist(sx, sy, G.p.x, G.p.y) < 26) { toast('내 발밑에는 못 세운다', 'warn'); return false; }
    for (let i = 0; i < G.structs.length; i++) {
      if (dist(G.structs[i].x, G.structs[i].y, sx, sy) < 34) { toast('다른 시설과 너무 가깝다', 'warn'); return false; }
    }
    const def = STRUCTS[G.place.t];
    const mul = G.place.t === 'barricade' ? barricadeMulOf() : 1;
    const maxhp = Math.round(def.hp * mul);
    G.structs.push({ t: G.place.t, x: sx, y: sy, hp: maxhp, maxhp: maxhp, cd: 0, aim: -Math.PI / 2 });
    G.stats.built++;
    if (G.stats.built >= 5) unlockAch('builder');
    toast(def.name + ' 설치 완료', 'good');
    Sfx.build();
    addParts(sx, sy, 6, '#a9784a', 90, 2);
    G.place = null;
    hidePlaceBar();
    saveRun();
    renderPanelSoon();
    return true;
  }

  /* =============================================================== SAVES */
  let saveTimer = null;
  function saveRunSoon() {
    if (saveTimer) return;
    saveTimer = setTimeout(() => { saveTimer = null; saveRun(); }, 900);
  }
  function saveRun() {
    if (!G.p || !G.world) return;
    if (G.screen !== 'game') return;
    const looted = [];
    for (let i = 0; i < G.world.containers.length; i++) if (G.world.containers[i].looted) looted.push(G.world.containers[i].id);
    const locks = [];
    if (G.world.locks) for (let i = 0; i < G.world.locks.length; i++) if (G.world.locks[i].open && locks.indexOf(G.world.locks[i].zone) < 0) locks.push(G.world.locks[i].zone);
    const data = {
      v: 2, seed: G.seed, char: G.charId, class: G.classId, map: G.map,
      day: G.day, clock: G.clock, elapsed: G.elapsed,
      p: { x: G.p.x, y: G.p.y, face: G.p.face, hp: G.p.hp, hunger: G.p.hunger, thirst: G.p.thirst, stam: G.p.stam, infection: G.p.infection, warmth: G.p.warmth, bleed: G.p.bleed, dogT: G.p.dogT || 0 },
      inv: G.inv, w: G.w, mods: G.mods, stats: Object.assign({}, G.stats),
      structs: G.structs.map((s) => ({ t: s.t, x: s.x, y: s.y, hp: s.hp, maxhp: s.maxhp })),
      mates: G.mates.map((m) => ({ name: m.name, t: m.t, role: m.role, hp: m.hp, mode: m.mode || 'base', trust: m.trust, talkDay: m.talkDay, giftDay: m.giftDay, warned: !!m.warned })),
      base: { hp: G.base.hp, broken: G.base.broken },
      looted: looted, locks: locks, eventT: G.eventT,
      weather: { kind: G.weather.kind, t: G.weather.t },
      dura: G.dura,
      visited: G.visited, group: G.group, flags: G.flags, journal: G.journal,
      arcs: G.arcs, fallen: G.fallen, suspicion: G.suspicion, runPoints: G.runPoints || 0,
      secretInf: G.secretInf ? { t: G.secretInf.t } : null,
      relocT: (typeof G.relocT === 'number') ? G.relocT : -1, genericSeq: G.genericSeq | 0,
      veh: G.p.veh ? G.world.cars.indexOf(G.p.veh) : -1,
      vehicles: G.world.cars.map((c, i) => c.drv ? { i: i, cx: c.cx, cy: c.cy, ang: c.ang, fuel: c.fuel, batt: c.batt, hull: c.hull, hullMax: c.hullMax, armor: !!c.armor, broken: c.broken, cargo: c.cargo } : null).filter(Boolean),
      savedAt: Date.now()
    };
    store.set(K.run, data);
    updateSaveInfo();
  }
  function hasSave() {
    const d = store.get(K.run, null);
    return !!(d && d.v && d.seed);
  }
  function loadRun(data) {
    G.charId = data.char === 'f' ? 'f' : 'm';
    G.classId = (data.class && CLASSES[data.class]) ? data.class : 'survivor';
    G.map = clamp(data.map | 0, 0, 2);
    G.seed = data.seed;
    G.rng = mulberry32(G.seed + 7);
    G.world = buildWorld(G.seed, G.map);
    bakeGround();
    if (Array.isArray(data.looted)) {
      for (let i = 0; i < G.world.containers.length; i++) {
        const c = G.world.containers[i];
        if (data.looted.indexOf(c.id) >= 0) c.looted = true;
      }
    }
    if (Array.isArray(data.locks) && G.world.locks) {
      for (let i = 0; i < G.world.locks.length; i++) {
        if (data.locks.indexOf(G.world.locks[i].zone) >= 0) G.world.locks[i].open = true;
      }
    }
    G.day = data.day || 1;
    G.clock = typeof data.clock === 'number' ? data.clock : 30;
    G.elapsed = data.elapsed || 0;
    G.phase = phaseOf(G.clock);
    G.weather = data.weather && WEATHER[data.weather.kind] ? { kind: data.weather.kind, t: data.weather.t || 80 } : { kind: 'clear', t: 90 };
    G.warmWarn = false;
    G.dura = (data.dura && typeof data.dura === 'object') ? data.dura : {};
    if (Array.isArray(data.vehicles)) {
      for (let i = 0; i < data.vehicles.length; i++) {
        const v = data.vehicles[i], c = G.world.cars[v.i];
        if (!c || !c.drv) continue;
        if (v.cx != null) { c.cx = v.cx; c.cy = v.cy; c.ang = v.ang != null ? v.ang : c.ang; syncCarAABB(c); }
        if (v.fuel != null) c.fuel = v.fuel;
        if (v.batt != null) c.batt = v.batt;
        c.armor = !!v.armor; c.hullMax = v.hullMax || (c.armor ? 160 : 100);
        if (v.hull != null) c.hull = Math.min(v.hull, c.hullMax);
        c.broken = !!v.broken;
        c.cargo = !!v.cargo;
        c.engine = false; c.spd = 0;
      }
    }
    resetInv();
    const inv = data.inv || {};
    for (const k in inv) G.inv[k] = inv[k];
    G.w = data.w && data.w.owned ? data.w : { owned: { melee: ['fist', 'pipe'], gun: [] }, melee: 'pipe', gun: null, cur: 'melee' };
    if (!G.w.owned.melee) G.w.owned.melee = ['fist'];
    if (!G.w.owned.gun) G.w.owned.gun = [];
    if (G.w.owned.melee.indexOf('fist') < 0) G.w.owned.melee.push('fist');
    G.mods = data.mods || { filter: false };
    const defStats = { kills: 0, crafted: 0, looted: 0, rescued: 0, shots: 0, melee: 0, cooked: 0, built: 0, locks: 0, waves: 0, missions: 0, trades: 0 };
    G.stats = Object.assign(defStats, data.stats || {});
    G.zombies = []; G.bullets = []; G.parts = []; G.drops = []; G.decals = []; G.fires = []; G.noiseRings = [];
    G.structs = [];
    if (Array.isArray(data.structs)) {
      G.structs = data.structs.map((s) => ({ t: s.t, x: s.x, y: s.y, hp: s.hp, maxhp: s.maxhp || (STRUCTS[s.t] ? STRUCTS[s.t].hp : 100), cd: 0, aim: -Math.PI / 2 }));
    }
    G.mates = Array.isArray(data.mates) ? data.mates.map((m) => {
      const mt = m.t && SURVIVORS[m.t] ? m.t : 'guard';
      return { name: m.name, t: mt, role: m.role || SURVIVORS[mt].role, hp: m.hp || 100, mode: m.mode === 'follow' ? 'follow' : 'base', x: null, y: null, trust: m.trust != null ? m.trust : 50, talkDay: m.talkDay != null ? m.talkDay : -1, giftDay: m.giftDay != null ? m.giftDay : -1, warned: !!m.warned, betrayT: null };
    }) : [];
    G.base = { x: G.world.base.x, y: G.world.base.y, hp: (data.base && data.base.hp) || 300, maxhp: 300, broken: !!(data.base && data.base.broken) };
    G.visited = Array.isArray(data.visited) ? data.visited.slice() : [];
    if (!Array.isArray(data.visited)) {
      for (let i = 0; i < G.world.zones.length; i++) {
        const z = G.world.zones[i];
        if (z.id === 'safe') continue;
        let any = false, all = true;
        for (let j = 0; j < G.world.containers.length; j++) {
          const c = G.world.containers[j];
          if (c.x > z.x * TILE && c.x < (z.x + z.w) * TILE && c.y > z.y * TILE && c.y < (z.y + z.h) * TILE) { any = true; if (!c.looted) all = false; }
        }
        if (any && all) G.visited.push(z.id);
      }
    }
    G.group = (data.group && typeof data.group === 'object') ? { morale: clamp(data.group.morale != null ? data.group.morale : 60, 0, 100), tension: clamp(data.group.tension != null ? data.group.tension : 20, 0, 100) } : { morale: 60, tension: 20 };
    G.flags = (data.flags && typeof data.flags === 'object') ? data.flags : {};
    G.journal = Array.isArray(data.journal) ? data.journal : [];
    G.arcs = (data.arcs && typeof data.arcs === 'object') ? data.arcs : {};
    G.fallen = Array.isArray(data.fallen) ? data.fallen : [];
    G.suspicion = data.suspicion || 0;
    G.runPoints = data.runPoints || 0;
    G.secretInf = data.secretInf ? { t: Math.min(110, Math.max(10, data.secretInf.t || 60)) } : null;
    const pd = data.p || {};
    G.p = makePlayer(G.charId, pd.x || G.world.base.x, pd.y || G.world.base.y + 34);
    G.p.face = pd.face != null ? pd.face : -Math.PI / 2;
    G.p.hp = pd.hp != null ? clamp(pd.hp, 1, G.p.hpMax) : G.p.hp;
    G.p.hunger = pd.hunger != null ? pd.hunger : 100;
    G.p.thirst = pd.thirst != null ? pd.thirst : 100;
    G.p.stam = pd.stam != null ? pd.stam : 100;
    G.p.infection = pd.infection || 0;
    G.p.warmth = pd.warmth != null ? clamp(pd.warmth, 0, 100) : 80;
    G.p.bleed = pd.bleed || 0;
    G.p.dogT = pd.dogT || 0;
    G.cam = { x: G.p.x - 220, y: G.p.y - 350, s: 1, vw: 440, vh: 760 };
    G.spawnT = 2; G.eventT = data.eventT || 70; G.saveT = 0;
    G.evT = 150; G.weT = 140; G.misT = 120; G.arcCd = 60;
    G.evCd = 0; G.lastCombatAt = -999; G.evZoneId = null; G.evZoneAt = -999;
    G.pendingEnding = null; G.pendingWarn = null; G.pendingVote = false; G.pendingSeizure = false; G.pendingInf = false; G.pendingTrouble = false; G.pendingWorld = false; G.pendingMission = false; G.relocPending = false; G.pendingRelocStory = false;
    G.relocT = (typeof data.relocT === 'number') ? data.relocT : -1;
    G.genericSeq = data.genericSeq | 0;
    G.holdout = null; G.defense = null; G.mission = null; G.modal = null; G.evUsed = {};
    G.hitstop = 0; G.shake = 0; G.dmgFlash = 0;
    G.loot = null; G.near = null; G.place = null; G.panel = null; G.beacon = null;
    G.invTab = 'all'; G.craftTab = 'all'; G.logTab = 'party';
    G.deathCause = ''; G.nightWave = 0;
    if (typeof data.veh === 'number' && data.veh >= 0) {
      const vc = G.world.cars[data.veh];
      if (vc && vc.drv && !vc.broken) {
        G.p.veh = vc; vc.engine = vc.fuel > 0 && vc.batt > 5;
        G.p.x = vc.cx; G.p.y = vc.cy; G.p.face = vc.ang;
      }
    }
    for (let i = 0; i < 8; i++) spawnZombie(null, null, zombieType());
    spawnMateVisuals();
    hidePlaceBar();
    checkRelocReady();
  }

  /* ======================================================== PANELS */
  function panelTitle(tab) {
    const mname = (MAPS[G.map] || MAPS[0]).name;
    if (tab === 'map') return '지도 · ' + mname;
    if (tab === 'inv') return '가방';
    if (tab === 'craft') return '제작 · 조립';
    if (tab === 'veh') return '차량 · 운전';
    if (tab === 'log') return '기록 · 도감';
    return '거점';
  }
  let panelRenderTimer = null;
  function renderPanelSoon() {
    if (!G.panel) return;
    if (panelRenderTimer) return;
    panelRenderTimer = setTimeout(() => { panelRenderTimer = null; if (G.panel) renderPanel(); }, 80);
  }
  function openPanel(tab) {
    if (G.screen !== 'game' || G.modal) return;
    if (G.place) { toast('설치를 먼저 끝내라', 'warn'); return; }
    G.panel = tab;
    G.paused = true;
    const sheet = $('sheet');
    sheet.classList.add('open');
    $('game').classList.add('panel-open');
    const tabs = document.querySelectorAll('.tab');
    for (let i = 0; i < tabs.length; i++) tabs[i].classList.toggle('on', tabs[i].getAttribute('data-tab') === tab);
    renderPanel();
    Sfx.click();
  }
  function closePanel() {
    G.panel = null;
    G.paused = false;
    const sheet = $('sheet');
    if (sheet) sheet.classList.remove('open');
    const g = $('game');
    if (g) g.classList.remove('panel-open');
    const tabs = document.querySelectorAll('.tab');
    for (let i = 0; i < tabs.length; i++) tabs[i].classList.remove('on');
    saveRunSoon();
  }
  const PANEL_TABS = [
    { id: 'map', label: '지도', icon: '<svg viewBox="0 0 24 24"><path d="M9 4l6 2 6-2v16l-6 2-6-2-6 2V6l6-2zM9 4v16M15 6v16"/></svg>' },
    { id: 'inv', label: '가방', icon: '<svg viewBox="0 0 24 24"><path d="M4 8h16v12H4zM9 8V5a3 3 0 0 1 6 0v3"/></svg>' },
    { id: 'craft', label: '제작', icon: '<svg viewBox="0 0 24 24"><path d="M14 3l7 7-4 1-4-4 1-4zM10 7l7 7-6 6-3-1-3 4-2-2 4-3-1-3 4-4z"/></svg>' },
    { id: 'veh', label: '차량', icon: '<svg viewBox="0 0 24 24"><path d="M3 14l2-5h14l2 5v4h-3M6 18a2 2 0 1 0 4 0M14 18a2 2 0 1 0 4 0M3 14v4h1M21 14v4h-1M8 18h6"/></svg>' },
    { id: 'base', label: '거점', icon: '<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7M6 10v10h12V10"/></svg>' },
    { id: 'log', label: '기록', icon: '<svg viewBox="0 0 24 24"><path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"/></svg>' }
  ];
  function renderPanelTabs(tab) {
    const box = $('panelTabs');
    if (!box) return;
    let html = '';
    for (let i = 0; i < PANEL_TABS.length; i++) {
      const t = PANEL_TABS[i];
      html += '<button data-ptab="' + t.id + '" class="' + (t.id === tab ? 'on' : '') + '">' + t.icon + t.label + '</button>';
    }
    box.innerHTML = html;
  }
  function renderPanel() {
    const tab = G.panel;
    if (!tab) return;
    renderPanelTabs(tab);
    const pt = $('panelT'); if (pt) pt.textContent = panelTitle(tab);
    const sub = $('panelSub');
    if (sub) sub.textContent = 'D+' + G.day + ' · ' + (G.phase === 'day' ? '낮' : G.phase === 'dusk' ? '황혼' : '밤') + ' · ' + (MAPS[G.map] || MAPS[0]).short;
    const b = $('panelB');
    if (tab === 'map') b.innerHTML = mapPanelHTML();
    else if (tab === 'inv') b.innerHTML = invPanelHTML();
    else if (tab === 'craft') b.innerHTML = craftPanelHTML();
    else if (tab === 'veh') b.innerHTML = vehPanelHTML();
    else if (tab === 'log') b.innerHTML = logPanelHTML();
    else b.innerHTML = basePanelHTML();
    if (tab === 'map') drawMapPanel();
  }

  /* ------------- sector tabs ------------- */
  const INV_SECTORS = [ { id: 'all', label: '전체' }, { id: 'weapon', label: '무기' }, { id: 'food', label: '음식' }, { id: 'home', label: '가정용품' }, { id: 'parts', label: '부품·의료' } ];
  const CRAFT_SECTORS = [ { id: 'all', label: '전체' }, { id: 'weapon', label: '무기' }, { id: 'food', label: '음식' }, { id: 'home', label: '가정용품' }, { id: 'parts', label: '부품·의료' } ];
  const LOG_TABS = [ { id: 'party', label: '생존자' }, { id: 'map', label: '탐험·탈출' }, { id: 'codex', label: '도감' }, { id: 'achv', label: '업적' }, { id: 'journal', label: '일지' } ];
  const FOOD_KEYS = ['food', 'water', 'ramen', 'cupramen', 'energybar', 'choco', 'jerky', 'energy', 'coffee', 'fruitcan', 'stew', 'porridge', 'grilled', 'meat', 'herbtea', 'fieldration', 'stew2'];
  const MED_KEYS = ['bandage', 'med', 'antibiot', 'antibiot2', 'medkit', 'molotov'];
  function invSectorForConsum(k) {
    if (FOOD_KEYS.indexOf(k) >= 0) return 'food';
    if (k === 'blanket') return 'home';
    if (k === 'bolt' || k === 'repairkit' || k === 'fuel') return 'parts';
    return 'parts';
  }
  function invSectorCount(id) {
    let n = 0;
    if (id === 'all') {
      for (let i = 0; i < MATS.length; i++) if ((G.inv[MATS[i]] || 0) > 0) n++;
      for (let i = 0; i < KEY_ITEMS.length; i++) if ((G.inv[KEY_ITEMS[i]] || 0) > 0) n++;
      for (let i = 0; i < CONSUMABLES.length; i++) if ((G.inv[CONSUMABLES[i].k] || 0) > 0) n++;
      let wc = 0;
      for (let i = 0; i < G.w.owned.melee.length; i++) if (G.w.owned.melee[i] !== 'fist') wc++;
      wc += G.w.owned.gun.length;
      return n + wc;
    }
    if (id === 'weapon') {
      let wc = 0;
      for (let i = 0; i < G.w.owned.melee.length; i++) if (G.w.owned.melee[i] !== 'fist') wc++;
      return wc + G.w.owned.gun.length;
    }
    if (id === 'food') { for (let i = 0; i < FOOD_KEYS.length; i++) if ((G.inv[FOOD_KEYS[i]] || 0) > 0) n++; return n; }
    if (id === 'home') {
      if ((G.inv.wood || 0) > 0) n++; if ((G.inv.cloth || 0) > 0) n++; if ((G.inv.blanket || 0) > 0) n++;
      return n;
    }
    for (let i = 0; i < MATS.length; i++) if (MATS[i] !== 'wood' && MATS[i] !== 'cloth' && (G.inv[MATS[i]] || 0) > 0) n++;
    for (let i = 0; i < KEY_ITEMS.length; i++) if ((G.inv[KEY_ITEMS[i]] || 0) > 0) n++;
    for (let i = 0; i < CONSUMABLES.length; i++) { const k = CONSUMABLES[i].k; if (invSectorForConsum(k) === 'parts' && (G.inv[k] || 0) > 0) n++; }
    return n;
  }
  function recipeSector(r) {
    if (r.cat === '무기') return 'weapon';
    if (r.cat === '음식') return 'food';
    if (r.cat === '거점') return 'home';
    return 'parts';
  }
  function recipeOk(r) {
    if (!recipeUnlocked(r)) return false;
    if (r.needFire && !nearFire()) return false;
    if (!canAfford(r.cost)) return false;
    if (r.kind === 'weapon') {
      if (WEAPONS[r.id] && WEAPONS[r.id].kind === 'gun') { if (G.w.owned.gun.indexOf(r.id) >= 0) return false; }
      else if (G.w.owned.melee.indexOf(r.id) >= 0) return false;
    }
    if (r.kind === 'mod' && G.mods.filter) return false;
    return true;
  }
  function craftSectorCount(id) {
    let n = 0;
    for (let i = 0; i < RECIPES.length; i++) {
      const r = RECIPES[i];
      if (id !== 'all' && recipeSector(r) !== id) continue;
      if (recipeOk(r)) n++;
    }
    return n;
  }
  function subtabsHTML(kind, list, cur, countFn) {
    let h = '<div class="subtabs" role="tablist">';
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      const c = countFn ? countFn(s.id) : 0;
      h += '<button class="subtab' + (s.id === cur ? ' on' : '') + '" data-act="' + kind + ':' + s.id + '">' + s.label + '<em>' + c + '</em></button>';
    }
    h += '</div>';
    return h;
  }

  function mapPanelHTML() {
    const md = MAPS[G.map] || MAPS[0];
    let html = '<div class="gstat" style="margin-bottom:8px"><span class="lbl">방문</span><span class="bar"><i style="width:' + (poiCount() ? Math.round(visitedCount() / poiCount() * 100) : 0) + '%"></i></span><span class="num" style="width:44px">' + visitedCount() + '/' + poiCount() + '</span></div>';
    html += '<canvas id="mapCanvas" width="560" height="560"></canvas>';
    html += '<div class="legend">'
      + '<span><i style="background:#2f4a2a"></i>안전 거점</span>'
      + '<span><i style="background:#3d4a31"></i>건물</span>'
      + '<span><i style="background:#b7cf74"></i>미탐색 상자</span>'
      + '<span><i style="background:#6f9fbf"></i>차량</span>'
      + '<span><i style="background:#d9523c"></i>좀비</span>'
      + '<span><i style="background:#ef8b3c"></i>보급·신호·잠금</span>'
      + '<span><i style="background:#e9e4d2"></i>나</span></div>';
    if (relocAvailable()) {
      if (inSafeBase()) html += '<div class="rows" style="margin-top:8px"><button class="btn sm primary" data-act="reloc">거점 이전 확인 — ' + esc(MAPS[G.map + 1].name) + '으로</button></div>';
      else if (G.relocT > 0) html += '<div class="notice" style="border-color:#6f8a4a;color:#dcecbc">모든 구역 탐색 완료! ' + Math.ceil(G.relocT) + '초 안에 안전 거점으로 돌아가 이전을 확인하세요.</div>';
      else html += '<div class="notice">시간 초과 — 준비가 되면 안전 거점에서 거점 이전을 확인하세요.</div>';
    }
    html += '<div class="sect-t">' + md.name + ' · 구역 ' + visitedCount() + '/' + poiCount() + '</div>';
    html += '<div class="rows">';
    const z = G.world.zones.filter((zz) => zz.id !== 'safe');
    for (let i = 0; i < z.length; i++) {
      const zz = z[i];
      let left = 0, total = 0;
      for (let j = 0; j < G.world.containers.length; j++) {
        const c = G.world.containers[j];
        if (c.x > zz.x * TILE && c.x < (zz.x + zz.w) * TILE && c.y > zz.y * TILE && c.y < (zz.y + zz.h) * TILE) { total++; if (!c.looted) left++; }
      }
      const vis = G.visited.indexOf(zz.id) >= 0;
      let locked = false;
      if (zz.locked && G.world.locks) for (let k = 0; k < G.world.locks.length; k++) if (G.world.locks[k].zone === zz.id && !G.world.locks[k].open) locked = true;
      let st = locked ? '잠김 — 해제 필요' : (vis ? '방문 완료 · ' : '미방문 · ') + (left > 0 ? '남은 상자 ' + left + '개' : '모두 뒤졌다');
      html += '<div class="poi' + (vis && !locked ? ' ok' : '') + '"><span>' + esc(zz.name) + (zz.key ? ' <small style="color:#f6c99a">핵심</small>' : '') + '</span><small style="color:' + (locked ? '#ef8b3c' : (vis ? '#b7cf74' : '#6d765f')) + '">' + st + '</small></div>';
    }
    html += '</div>';
    if (G.beacon) {
      const bi = beaconInfo(G.beacon.kind);
      html += '<div class="notice" style="border-color:' + bi.color + ';color:#dcecbc">' + bi.label + ' — 지도에서 ' + bi.label + ' 표식을 따라가라. (' + bi.act + ')</div>';
    }
    if (G.mission) {
      html += '<div class="notice" style="border-color:#6f9fbf;color:#cfe3ef">긴급 미션 · ' + esc(G.mission.title) + ' — 남은 시간 ' + Math.ceil(G.mission.t) + '초. 지도의 파란 원을 따라가라.</div>';
    }
    let drv = 0;
    for (let i = 0; i < G.world.cars.length; i++) if (G.world.cars[i].drv && !G.world.cars[i].broken) drv++;
    html += '<div class="notice">운전 가능한 차량 ' + drv + '대 (지도에 파란 사각형). 모든 구역을 방문하면 거점 이전 스토리가 시작된다.</div>';
    return html;
  }

  function drawMapPanel() {
    const c = $('mapCanvas');
    if (!c) return;
    const g = c.getContext('2d');
    const S = c.width, k = S / WORLD;
    g.clearRect(0, 0, S, S);
    g.fillStyle = '#0a0d08';
    g.fillRect(0, 0, S, S);
    g.fillStyle = '#171c14';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < G.world.zones.length; i++) {
      const z = G.world.zones[i];
      if (z.open) continue;
      const vis = G.visited.indexOf(z.id) >= 0;
      g.fillStyle = z.id === 'safe' ? '#33492c' : vis ? '#33421f' : '#2a3323';
      g.fillRect(z.x * TILE * k, z.y * TILE * k, z.w * TILE * k, z.h * TILE * k);
      g.strokeStyle = z.id === 'safe' ? '#7f9560' : vis ? '#6f8a4a' : '#4a5a3e';
      g.lineWidth = 1;
      g.strokeRect(z.x * TILE * k, z.y * TILE * k, z.w * TILE * k, z.h * TILE * k);
    }
    if (G.world.locks) {
      for (let i = 0; i < G.world.locks.length; i++) {
        const l = G.world.locks[i];
        if (l.open) continue;
        g.fillStyle = '#ef8b3c';
        g.fillRect(l.x * k - 2, l.y * k - 2, 4, 4);
      }
    }
    if (G.world.nodes) {
      for (let i = 0; i < G.world.nodes.length; i++) {
        const nd = G.world.nodes[i];
        const pulse = 0.5 + Math.sin(G.t * 4 + i) * 0.5;
        g.strokeStyle = 'rgba(246,201,154,' + (0.5 + pulse * 0.5).toFixed(2) + ')';
        g.lineWidth = 1.6;
        g.beginPath(); g.arc(nd.x * k, nd.y * k, 6 + pulse * 4, 0, TAU); g.stroke();
        g.fillStyle = '#f6c99a';
        g.fillRect(nd.x * k - 2, nd.y * k - 2, 4, 4);
      }
    }
    for (let i = 0; i < G.world.cars.length; i++) {
      const v = G.world.cars[i];
      if (!v.drv) continue;
      g.fillStyle = v.broken ? '#7a3a1a' : '#6f9fbf';
      g.fillRect(v.cx * k - 3, v.cy * k - 3, 6, 6);
      g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1;
      g.strokeRect(v.cx * k - 3, v.cy * k - 3, 6, 6);
    }
    for (let i = 0; i < G.world.containers.length; i++) {
      const cn = G.world.containers[i];
      if (cn.looted) continue;
      g.fillStyle = cn.keyItem ? 'rgba(246,201,154,.95)' : 'rgba(183,207,116,.85)';
      g.fillRect(cn.x * k - 1.4, cn.y * k - 1.4, cn.keyItem ? 3.6 : 2.8, cn.keyItem ? 3.6 : 2.8);
    }
    for (let i = 0; i < G.structs.length; i++) {
      const s = G.structs[i];
      g.fillStyle = '#c98a4a';
      g.fillRect(s.x * k - 2, s.y * k - 2, 4, 4);
    }
    for (let i = 0; i < G.mates.length; i++) {
      const m = G.mates[i];
      if (m.x == null) continue;
      const sv = SURVIVORS[m.t] || SURVIVORS.guard;
      g.fillStyle = sv.accent;
      g.beginPath(); g.arc(m.x * k, m.y * k, 3, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1; g.stroke();
    }
    for (let i = 0; i < G.zombies.length; i++) {
      const z = G.zombies[i];
      g.fillStyle = 'rgba(217,82,60,.75)';
      g.fillRect(z.x * k - 1, z.y * k - 1, 2, 2);
    }
    if (G.beacon) {
      const bi = beaconInfo(G.beacon.kind);
      const pulse = 0.5 + Math.sin(G.t * 4) * 0.5;
      g.strokeStyle = bi.ring + (0.5 + pulse * 0.5) + ')';
      g.lineWidth = 2;
      g.beginPath(); g.arc(G.beacon.x * k, G.beacon.y * k, 6 + pulse * 5, 0, TAU); g.stroke();
      g.fillStyle = bi.color;
      g.beginPath(); g.arc(G.beacon.x * k, G.beacon.y * k, 3, 0, TAU); g.fill();
    }
    if (G.mission) {
      const pulse = 0.5 + Math.sin(G.t * 5) * 0.5;
      g.strokeStyle = 'rgba(111,159,191,' + (0.5 + pulse * 0.5).toFixed(2) + ')';
      g.lineWidth = 2;
      g.beginPath(); g.arc(G.mission.x * k, G.mission.y * k, 7 + pulse * 5, 0, TAU); g.stroke();
      g.fillStyle = '#6f9fbf';
      g.beginPath(); g.arc(G.mission.x * k, G.mission.y * k, 3.4, 0, TAU); g.fill();
    }
    g.strokeStyle = '#b7cf74';
    g.lineWidth = 1.4;
    g.strokeRect(G.base.x * k - 5, G.base.y * k - 5, 10, 10);
    g.save();
    g.translate(G.p.x * k, G.p.y * k);
    g.rotate(G.p.face);
    g.fillStyle = '#f2ecdb';
    g.beginPath(); g.moveTo(6, 0); g.lineTo(-4, 4); g.lineTo(-4, -4); g.closePath(); g.fill();
    g.restore();
    g.font = 'bold 10px Galmuri11, monospace';
    for (let i = 0; i < G.world.zones.length; i++) {
      const z = G.world.zones[i];
      const x = (z.x + z.w / 2) * TILE * k, y = z.y * TILE * k - 4;
      g.fillStyle = 'rgba(8,12,8,.7)';
      const w = g.measureText(z.name).width;
      g.fillRect(x - w / 2 - 3, y - 10, w + 6, 13);
      g.fillStyle = 'rgba(220,232,196,.9)';
      g.textAlign = 'center';
      g.fillText(z.name, x, y);
      g.textAlign = 'left';
    }
  }

  function invConsumRow(it) {
    const n = G.inv[it.k] || 0;
    let desc = it.desc;
    if (it.k === 'water') desc = G.mods.filter ? '수분 +50 (정수됨)' : '수분 +42, 감염 +5';
    if (it.k === 'bandage') desc = '체력 +' + fmt(26 * healMulOf()) + ' · 출혈 정지';
    if (it.k === 'med') desc = '체력 +' + fmt(48 * healMulOf()) + ' · 출혈 정지';
    return '<div class="row">' + ic(it.k) + '<div class="tx"><b>' + it.name + '</b><span>' + desc + '</span></div>'
      + '<div class="rt">' + n + '</div>'
      + (it.noUse ? '<div class="rt" style="font-size:10px;color:#6d765f">차량용</div>' : '<button class="btn sm" data-act="use:' + it.k + '">사용</button>') + '</div>';
  }
  function invWeaponRows() {
    let html = '';
    for (let i = 0; i < G.w.owned.melee.length; i++) {
      const id = G.w.owned.melee[i], wp = WEAPONS[id];
      const on = G.w.cur === 'melee' && G.w.melee === id;
      let extra = '';
      if (wp.bleed) extra += ' · 출혈';
      if (wp.stun) extra += wp.shock ? ' · 감전 기절' : ' · 기절';
      if (wp.dura) extra += ' · 내구 ' + fmt(clamp(weaponDura(id) / wp.dura, 0, 1) * 100) + '%';
      html += '<div class="row">' + ic(id) + '<div class="tx"><b>' + wp.name + '</b><span>근접 · 피해 ' + fmt(wp.dmg * meleeMulOf()) + ' · 사거리 ' + wp.range + extra + '</span></div>'
        + '<div class="rt" style="font-size:11px;color:' + (on ? '#b7cf74' : '#6d765f') + '">' + (on ? '장착' : '') + '</div>'
        + '<button class="btn sm" data-act="equip:melee:' + id + '">' + (on ? '사용중' : '장착') + '</button></div>';
    }
    for (let i = 0; i < G.w.owned.gun.length; i++) {
      const id = G.w.owned.gun[i], wp = WEAPONS[id];
      const on = G.w.cur === 'gun' && G.w.gun === id;
      const ac = wp.ammo === 'bolt' ? (G.inv.bolt || 0) : (G.inv.ammo || 0);
      html += '<div class="row">' + ic(id) + '<div class="tx"><b>' + wp.name + '</b><span>총기 · 피해 ' + fmt(wp.dmg * (CD().gunMul || 1)) + (wp.pellets ? '×' + wp.pellets : '') + (wp.pierce ? ' · 관통 ' + wp.pierce : '') + ' · ' + (wp.ammo === 'bolt' ? '화살 ' : '탄약 ') + ac + '발</span></div>'
        + '<div class="rt" style="font-size:11px;color:' + (on ? '#b7cf74' : '#6d765f') + '">' + (on ? '장착' : '') + '</div>'
        + '<button class="btn sm" data-act="equip:gun:' + id + '">' + (on ? '사용중' : '장착') + '</button></div>';
    }
    const cw = WEAPONS[G.w.melee];
    if (cw && cw.dura && weaponDura(G.w.melee) < cw.dura) {
      const tmk = G.classId === 'toolmaker' || hasMateEff('tool');
      html += '<div class="row"><div class="tx"><b>무기 수리</b><span>고철 ' + (tmk ? 1 : 2) + ' · 부품 ' + (tmk ? 1 : 2) + ' → ' + cw.name + ' 내구도 회복</span></div><button class="btn sm" data-act="fixweapon">수리</button></div>';
    }
    if (!G.w.owned.gun.length && G.w.owned.melee.length <= 2) html += '<div class="empty">제작 탭(무기)에서 총기와 근접 무기를 만들 수 있다.</div>';
    return html;
  }
  function invKeyItemsHTML() {
    let html = '';
    for (let i = 0; i < KEY_ITEMS.length; i++) {
      const k = KEY_ITEMS[i], n = G.inv[k] || 0;
      if (n <= 0) continue;
      html += '<div class="row">' + ic(k) + '<div class="tx"><b>' + ITEMS[k].name + ' × ' + n + '</b><span>' + (KEY_ITEM_DESC[k] || '') + '</span></div>'
        + ((k === 'antibiot2' || k === 'medkit') ? '<button class="btn sm" data-act="use:' + k + '">사용</button>' : '') + '</div>';
    }
    return html;
  }
  function invPanelHTML() {
    let html = subtabsHTML('invtab', INV_SECTORS, G.invTab, invSectorCount);
    const sec = G.invTab;
    const keysHtml = invKeyItemsHTML();
    if (sec === 'all' || sec === 'parts') {
      html += (sec === 'all' ? '<div class="sect-t">재료</div>' : '<div class="sect-t">부품 · 의료 재료</div>') + '<div class="matgrid">';
      for (let i = 0; i < MATS.length; i++) {
        const k = MATS[i];
        if (sec === 'parts' && (k === 'wood' || k === 'cloth')) continue;
        const n = G.inv[k] || 0;
        html += '<div class="mat' + (n === 0 ? ' zero' : '') + '" title="' + ITEMS[k].name + '">' + ic(k) + '<b>' + n + '</b><span>' + ITEMS[k].name + '</span></div>';
      }
      html += '</div>';
      if (keysHtml) html += '<div class="sect-t">핵심 단서 · 탈출 물자</div><div class="rows">' + keysHtml + '</div>';
      html += '<div class="sect-t">' + (sec === 'all' ? '소지품 · 음식 · 의약' : '의약 · 도구') + '</div><div class="rows">';
      let any = false;
      for (let i = 0; i < CONSUMABLES.length; i++) {
        const it = CONSUMABLES[i], n = G.inv[it.k] || 0;
        if (n <= 0) continue;
        if (sec === 'parts' && invSectorForConsum(it.k) !== 'parts') continue;
        any = true;
        html += invConsumRow(it);
      }
      if (!any) html += '<div class="empty">' + (sec === 'parts' ? '부품·의료 소지품이 없다. 상자를 뒤져라.' : '먹을 것도 약도 없다. 상자를 뒤져라.') + '</div>';
      html += '</div>';
    }
    if (sec === 'food') {
      html += '<div class="sect-t">음식 · 물</div><div class="rows">';
      let any = false;
      for (let i = 0; i < CONSUMABLES.length; i++) {
        const it = CONSUMABLES[i], n = G.inv[it.k] || 0;
        if (n <= 0 || invSectorForConsum(it.k) !== 'food') continue;
        any = true; html += invConsumRow(it);
      }
      if (!any) html += '<div class="empty">먹을 것이 없다. 상자를 뒤지거나 불 곁에서 조리하라.</div>';
      html += '</div>';
    }
    if (sec === 'home') {
      html += '<div class="sect-t">가정용품 재료</div><div class="matgrid">';
      const hk = ['wood', 'cloth'];
      for (let i = 0; i < hk.length; i++) {
        const k = hk[i], n = G.inv[k] || 0;
        html += '<div class="mat' + (n === 0 ? ' zero' : '') + '" title="' + ITEMS[k].name + '">' + ic(k) + '<b>' + n + '</b><span>' + ITEMS[k].name + '</span></div>';
      }
      html += '</div><div class="sect-t">난방 · 생활</div><div class="rows">';
      let any = false;
      for (let i = 0; i < CONSUMABLES.length; i++) {
        const it = CONSUMABLES[i], n = G.inv[it.k] || 0;
        if (n <= 0 || invSectorForConsum(it.k) !== 'home') continue;
        any = true; html += invConsumRow(it);
      }
      if (!any) html += '<div class="empty">담요 같은 생활용품이 없다. 천으로 만들 수 있다.</div>';
      html += '</div>';
    }
    if (sec === 'weapon' || sec === 'all') {
      html += '<div class="sect-t">무기</div><div class="rows">' + invWeaponRows() + '</div>';
    }
    let st = '';
    if (p_warmText()) st += ' · ' + p_warmText();
    html += '<div class="notice">' + esc((CLASSES[G.classId] || CLASSES.survivor).name) + ' (' + esc(CHARS[G.charId].name) + ') · ' + esc((CLASSES[G.classId] || CLASSES.survivor).perk) + (G.mods.filter ? ' · 정수 필터 보유' : '') + st + '</div>';
    html += '<div class="sect-t">초보자 자동 사용</div><div class="subtabs">';
    const autos = [ { k: 'food', l: '음식·물 자동' }, { k: 'warm', l: '추위 자동' }, { k: 'heal', l: '구급키트 자동' } ];
    for (let i = 0; i < autos.length; i++) {
      const on = !!(settings.auto && settings.auto[autos[i].k]);
      html += '<button class="subtab' + (on ? ' on' : '') + '" data-act="auto:' + autos[i].k + '">' + autos[i].l + '<em>' + (on ? 'ON' : 'OFF') + '</em></button>';
    }
    html += '</div><div class="notice">허기/갈증 25%↓, 체온 30↓, 체력 30%↓에서 보유 중인 음식·따뜻한 것·붕대/구급약을 자동으로 사용한다. 설정은 저장된다.</div>';
    return html;
  }

  function p_warmText() {
    const p = G.p;
    if (!p) return '';
    const w = WEATHER[G.weather.kind] || WEATHER.clear;
    return '체온 ' + fmt(p.warmth) + ' · 날씨 ' + w.name + (p.bleed > 0 ? ' · 출혈 중' : '');
  }

  function craftRowsFor(list) {
    const fire = nearFire();
    let html = '';
    for (let i = 0; i < list.length; i++) {
      const r = list[i];
      const unlocked = recipeUnlocked(r);
      const fireOk = !r.needFire || fire;
      const ok = unlocked && canAfford(r.cost) && fireOk;
      if (G.craftOnly && !recipeOk(r)) continue;
      let owned = '';
      if (r.kind === 'weapon') owned = (G.w.owned.melee.indexOf(r.id) >= 0 || G.w.owned.gun.indexOf(r.id) >= 0) ? ' · 보유중' : '';
      if (r.kind === 'mod' && G.mods.filter) owned = ' · 완료';
      if (r.kind === 'item') owned = ' · 보유 ' + (G.inv[r.give] || 0);
      if (r.needFire && !fire) owned += ' · 모닥불 필요';
      if (!unlocked) owned += ' · 잠김(신뢰 80 또는 전용 직업)';
      html += '<div class="craftrow">' + ic(r.id)
        + '<div class="tx"><b>' + r.name + owned + '</b><span>' + r.desc + '</span>'
        + '<div class="cost">' + costHTML(r.cost) + '</div></div>'
        + '<button class="btn sm' + (ok ? '' : ' ghost') + '" data-act="craft:' + r.id + '"' + (ok ? '' : ' disabled') + '>' + (r.kind === 'build' ? '설치' : r.needFire ? '조리' : '제작') + '</button></div>';
    }
    return html;
  }
  function craftPanelHTML() {
    let html = subtabsHTML('crafttab', CRAFT_SECTORS, G.craftTab, craftSectorCount);
    html += '<div class="subtabs"><button class="subtab' + (G.craftOnly ? ' on' : '') + '" data-act="craftonly">제작 가능만 보기<em>' + (G.craftOnly ? 'ON' : 'OFF') + '</em></button></div>';
    const fire = nearFire();
    const sec = G.craftTab;
    const groups = [ { id: 'weapon', name: '무기' }, { id: 'food', name: '음식' }, { id: 'home', name: '가정용품 · 거점' }, { id: 'parts', name: '부품·의료 · 차량 · 탈출' } ];
    let shown = 0;
    for (let gi = 0; gi < groups.length; gi++) {
      if (sec !== 'all' && sec !== groups[gi].id) continue;
      const list = RECIPES.filter(function (r) { return recipeSector(r) === groups[gi].id; });
      const rows = craftRowsFor(list);
      if (!rows) continue;
      shown++;
      html += '<div class="sect-t">' + groups[gi].name + '</div><div class="rows">' + rows + '</div>';
    }
    if (!shown) html += '<div class="empty">지금 제작 가능한 항목이 없다. 재료를 모으거나 모닥불 곁으로 가라.</div>';
    html += '<div class="notice">거점 시설(가정용품)은 제작하면 설치 모드로 들어간다. 거점 안의 빈 자리를 탭하면 세워진다. 음식 조리(' + (fire ? '지금 가능' : '모닥불·난로 가까이서 가능') + ').</div>';
    return html;
  }

  function vehPanelHTML() {
    const c = activeVehicle();
    if (!c) {
      return '<div class="empty">근처에 운전 가능한 차량이 없다.<br>지도에서 파란 표식(차량)을 찾아 다가가라.</div>'
        + '<div class="notice">운전 가능한 차량은 지도에 파란 사각형으로 표시된다. 차 앞에서 탐색 버튼(탐색 → 탑승)을 누르고 있으면 탑승한다. 조이스틱 방향으로 차가 돌고 가속하며, 하차 버튼(E)으로 내린다.</div>';
    }
    const inCar = G.p.veh === c;
    const bar = (lbl, val, col, max) => '<div style="display:flex;justify-content:space-between;font-family:var(--mono);font-size:11px;color:var(--muted)"><span>' + lbl + '</span><b style="color:' + col + '">' + fmt(val) + ' / ' + (max || 100) + '</b></div><div class="bar-wide"><i style="width:' + clamp(val / (max || 100) * 100, 0, 100) + '%;background:' + col + '"></i></div>';
    let html = '<div class="sect-t">차량 상태' + (inCar ? ' · 탑승 중' : ' · 근처') + '</div>';
    html += '<div class="row" style="flex-direction:column;align-items:stretch;gap:7px">';
    html += bar('연료', c.fuel, c.fuel > 25 ? '#d6a75c' : '#e0533c');
    html += bar('배터리', c.batt, c.batt > 20 ? '#b7cf74' : '#e0533c');
    html += bar('차체', c.hull, c.hull > c.hullMax * 0.4 ? '#6f9fbf' : '#e0533c', c.hullMax);
    html += '<div style="font-family:var(--mono);font-size:10px;color:var(--muted2)">시동: ' + (c.broken ? '차체 파손 — 수리 필요' : c.engine ? '켜짐 (엔진 소음이 좀비를 부른다)' : '꺼짐') + ' · ' + (c.armor ? '장갑 장착됨' : '장갑 없음') + ' · 트렁크: ' + (c.cargo ? '뒤지지 않음' : '비었음') + '</div>';
    html += '</div>';
    html += '<div class="sect-t">정비</div><div class="rows">';
    html += '<div class="craftrow">' + ic('fuel') + '<div class="tx"><b>주유</b><span>연료통 1개 → 연료 +45 (보유 ' + (G.inv.fuel || 0) + ')</span></div><button class="btn sm' + ((G.inv.fuel || 0) > 0 && c.fuel < 100 ? '' : ' ghost') + '" data-act="veh:fuel"' + ((G.inv.fuel || 0) > 0 && c.fuel < 100 ? '' : ' disabled') + '>주유</button></div>';
    html += '<div class="craftrow">' + ic('battery') + '<div class="tx"><b>배터리 교체</b><span>배터리 1개 → 배터리 +40 (보유 ' + (G.inv.battery || 0) + ')</span></div><button class="btn sm' + ((G.inv.battery || 0) > 0 && c.batt < 100 ? '' : ' ghost') + '" data-act="veh:batt"' + ((G.inv.battery || 0) > 0 && c.batt < 100 ? '' : ' disabled') + '>교체</button></div>';
    html += '<div class="craftrow">' + ic('repairkit') + '<div class="tx"><b>차체 수리</b><span>수리 키트 1개 → 차체 +' + fmt((hasMateEff('mechanic') ? 80 : 55) * (trusted('mechanic') ? 1.25 : 1)) + ' (보유 ' + (G.inv.repairkit || 0) + ')</span></div><button class="btn sm' + ((G.inv.repairkit || 0) > 0 && c.hull < c.hullMax ? '' : ' ghost') + '" data-act="veh:repair"' + ((G.inv.repairkit || 0) > 0 && c.hull < c.hullMax ? '' : ' disabled') + '>수리</button></div>';
    html += '<div class="craftrow">' + ic('armorkit') + '<div class="tx"><b>차량 장갑 장착</b><span>' + (c.armor ? '이미 장갑이 장착되어 있다 (차체 160)' : '장갑 키트 1개 → 차체 최대 160 · 봉쇄선 돌파에 필요 (보유 ' + (G.inv.armorkit || 0) + ')') + '</span></div><button class="btn sm' + (!c.armor && (G.inv.armorkit || 0) > 0 ? '' : ' ghost') + '" data-act="veh:armor"' + (!c.armor && (G.inv.armorkit || 0) > 0 ? '' : ' disabled') + '>장착</button></div>';
    html += '<div class="craftrow">' + ic('trunk') + '<div class="tx"><b>트렁크 뒤지기</b><span>' + (c.cargo ? '아직 열지 않은 화물칸이 있다' : '비어 있다') + '</span></div><button class="btn sm' + (c.cargo ? '' : ' ghost') + '" data-act="veh:trunk"' + (c.cargo ? '' : ' disabled') + '>열기</button></div>';
    html += '</div>';
    if (inCar) {
      html += '<div class="sect-t">운전</div><div class="rows"><div class="two">'
        + '<button class="btn sm" data-act="veh:engine">' + (c.engine ? '시동 끄기' : '시동 걸기') + '</button>'
        + '<button class="btn sm ghost" data-act="veh:exit">하차</button></div></div>';
    } else {
      html += '<div class="notice">차 앞에서 탐색 버튼을 누르고 있으면 탑승한다.</div>';
    }
    html += '<div class="notice">주행: 조이스틱 방향으로 차가 회전·가속한다. 좀비를 치면 차체가 닳고, 좀비가 차를 때리면 차체가 빠진다. 밤에는 헤드라이트가 켜진다.</div>';
    return html;
  }

  const ROLE_QUESTS = {
    doctor: { item: 'med', n: 2, reward: '신뢰 +14 · 사기 +3' },
    pharmacist: { item: 'herb', n: 3, reward: '신뢰 +14 · 사기 +3 · 항생제 1' },
    mechanic: { item: 'parts', n: 4, reward: '신뢰 +14 · 사기 +3 · 수리 키트 1' },
    cook: { item: 'food', n: 3, reward: '신뢰 +14 · 사기 +4' },
    guard: { item: 'ammo', n: 10, reward: '신뢰 +14 · 사기 +4 · 긴장 -3' },
    scavenger: { item: 'scrap', n: 6, reward: '신뢰 +14 · 사기 +3 · 부품 2' },
    herbalist: { item: 'herb', n: 3, reward: '신뢰 +14 · 사기 +3 · 약초 2' },
    toolmaker: { item: 'scrap', n: 5, reward: '신뢰 +14 · 사기 +3 · 부품 2' },
    scout: { item: 'battery', n: 2, reward: '신뢰 +14 · 사기 +3' },
    youtuber: { item: 'battery', n: 2, reward: '신뢰 +14 · 사기 +3' },
    driver: { item: 'fuel', n: 1, reward: '신뢰 +14 · 사기 +3' },
    police: { item: 'ammo', n: 8, reward: '신뢰 +14 · 사기 +4 · 긴장 -4' },
    counselor: { item: 'coffee', n: 1, reward: '신뢰 +12 · 사기 +3 · 긴장 -3' },
    locksmith: { item: 'scrap', n: 4, reward: '신뢰 +14 · 사기 +3' },
    patient: { item: 'food', n: 1, reward: '신뢰 +14 · 사기 +4' }
  };
  function trustBar(m) {
    const t = clamp(m.trust == null ? 50 : m.trust, 0, 100);
    const col = t >= 80 ? '#b7cf74' : t <= 20 ? '#e0533c' : '#c9a24a';
    return '<div class="gstat" style="margin-top:4px"><span class="lbl" style="width:34px">신뢰</span><span class="bar"><i style="width:' + t + '%;background:' + col + '"></i></span><span class="num">' + Math.round(t) + '</span></div>';
  }
  function groupBarsHTML() {
    const mo = Math.round(G.group.morale), te = Math.round(G.group.tension), su = Math.round(G.suspicion || 0);
    return '<div class="gbar">'
      + '<div class="gstat"><span class="lbl">신뢰도</span><span class="bar"><i style="width:' + mo + '%"></i></span><span class="num">' + mo + '</span></div>'
      + '<div class="gstat tens"><span class="lbl">갈등</span><span class="bar"><i style="width:' + te + '%"></i></span><span class="num">' + te + '</span></div>'
      + '<div class="gstat tens"><span class="lbl">의심도</span><span class="bar"><i style="width:' + su + '%;background:linear-gradient(180deg,#c9a24a,#7a5a1a)"></i></span><span class="num">' + su + '</span></div>'
      + '</div>';
  }

  function basePanelHTML() {
    const ratio = clamp(G.base.hp / G.base.maxhp, 0, 1) * 100;
    let html = '';
    if (relocAvailable()) {
      const nextName = (MAPS[G.map + 1] || { name: '다음 구역' }).name;
      html += '<div class="sect-t">거점 이전</div><div class="rows">';
      if (inSafeBase()) {
        html += '<div class="row"><div class="tx"><b>' + (G.relocT > 0 ? '거점 이전 확인 — ' + Math.ceil(G.relocT) + '초 남음' : '거점 이전 확인 준비됨') + '</b><span>모든 구역을 탐색했다. 확인하면 이전 스토리가 열리고 ' + esc(nextName) + '으로 옮긴다. 설치된 시설도 함께 옮겨진다.</span></div><button class="btn sm primary" data-act="reloc">거점 이전 확인</button></div>';
      } else {
        html += '<div class="row"><div class="tx"><b>거점 이전 — 안전 거점으로 돌아가기</b><span>' + (G.relocT > 0 ? Math.ceil(G.relocT) + '초 안에 안전 거점으로 돌아가면 \'거점 이전 확인\' 버튼이 열린다.' : '시간 초과 — 준비가 되면 안전 거점에서 거점 이전을 확인할 수 있다.') + '</span></div><button class="btn sm ghost" data-act="reloc" disabled>거점 이전 확인</button></div>';
      }
      html += '</div>';
    }
    html += '<div class="sect-t">거점 상태</div>';
    html += '<div class="row" style="flex-direction:column;align-items:stretch;gap:7px">'
      + '<div style="display:flex;justify-content:space-between;font-family:var(--mono);font-size:11px;color:var(--muted)"><span>내구도</span><b style="color:' + (ratio > 60 ? '#b7cf74' : ratio > 25 ? '#d6a75c' : '#e0533c') + '">' + fmt(G.base.hp) + ' / ' + G.base.maxhp + '</b></div>'
      + '<div class="bar-wide seg"><i style="width:' + ratio + '%"></i></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm" data-act="repair">목재 6 · 고철 4로 보수</button></div>'
      + '<div style="font-family:var(--mono);font-size:10px;color:var(--muted2)">밤에 좀비가 거점 본체에 닿으면 내구도가 줄어든다. 0이 되면 동료를 모두 잃는다.</div>'
      + '</div>';
    html += '<div class="sect-t">거점 분위기</div>' + groupBarsHTML();
    html += '<div class="sect-t">동료 ' + G.mates.length + ' / ' + MAX_MATES + '명 · 네임드 ' + namedMateCount() + '/' + NAMED_MAX + '명</div>';
    if (!G.mates.length) html += '<div class="empty">아직 동료가 없다. 무전 신호를 따라가 생존자를 구하라. 유명 인물(네임드)은 특기를 갖고, 일반 생존자는 특기 없이 함께 싸운다.</div>';
    else {
      html += '<div class="rows">';
      for (let i = 0; i < G.mates.length; i++) {
        const m = G.mates[i];
        const sv = SURVIVORS[m.t] || SURVIVORS.guard;
        const follow = m.mode === 'follow';
        const q = ROLE_QUESTS[m.t];
        const canTalk = m.talkDay !== G.day;
        const canGift = m.giftDay !== G.day && (G.inv.food || 0) > 0;
        const canQuest = q && !m.questDone && (G.inv[q.item] || 0) >= q.n;
        let high = isNamedMate(m) && (m.trust || 0) >= 80;
        html += '<div class="row" style="flex-direction:column;align-items:stretch;gap:5px">'
          + '<div style="display:flex;align-items:center;gap:8px">' + mph(m.t) + '<div class="tx"><b>' + esc(m.name) + ' · ' + esc(sv.role) + (high ? ' <small style="color:#b7cf74">전용 기술</small>' : '') + '</b><span>' + esc(sv.perk) + '</span></div>'
          + '<button class="btn sm' + (follow ? '' : ' ghost') + '" data-act="mate:' + i + '">' + (follow ? '방어로' : '동행으로') + '</button></div>'
          + trustBar(m)
          + (high ? '<div style="font-size:11px;color:#b7cf74">★ ' + esc(sv.highSkill.name) + ' — ' + esc(sv.highSkill.desc) + '</div>' : '')
          + (q ? '<div style="font-size:11px;color:' + (m.questDone ? '#6d765f' : '#d6a75c') + '">개인 목표: ' + ITEMS[q.item].name + ' ' + q.n + '개 전달 → ' + q.reward + (m.questDone ? ' (완료)' : ' (보유 ' + (G.inv[q.item] || 0) + ')') + '</div>' : '')
          + '<div style="display:flex;gap:5px;flex-wrap:wrap">'
          + '<button class="btn sm' + (canTalk ? ' ghost' : ' ghost') + '" data-act="talk:' + i + '"' + (canTalk ? '' : ' disabled') + '>' + (canTalk ? '대화 (신뢰+4)' : '대화 완료') + '</button>'
          + '<button class="btn sm ghost" data-act="gift:' + i + '"' + (canGift ? '' : ' disabled') + '>통조림 선물 (신뢰+10)</button>'
          + (q && !m.questDone ? '<button class="btn sm' + (canQuest ? '' : ' ghost') + '" data-act="quest:' + i + '"' + (canQuest ? '' : ' disabled') + '>목표 전달</button>' : '')
          + '<button class="btn sm ghost" data-act="dismiss:' + i + '">내보내기</button>'
          + '</div></div>';
      }
      html += '</div>';
      html += '<div class="notice">동행으로 바꾼 동료는 플레이어를 따라다니며 싸운다. 신뢰 80 이상이면 전용 기술이 열리고, 20 이하가 되면 경고 후 물자를 들고 떠난다. 특정 인물(네임드)은 최대 ' + NAMED_MAX + '명까지 — 자리가 가득 찬 상태에서 새 인물을 구하면 교체하거나 돌려보낼 수 있다.</div>';
    }
    html += '<div class="sect-t">휴식</div><div class="rows">';
    const canRest = G.phase === 'night' && !G.base.broken && dist(G.p.x, G.p.y, G.base.x, G.base.y) < 150;
    html += '<div class="row"><div class="tx"><b>밤 넘기기 · 거점 휴식</b><span>아침까지 잠들어 체력·기력을 회복한다. 습격당하면 야간 방어 웨이브가 시작된다.</span></div>'
      + '<button class="btn sm' + (canRest ? '' : ' ghost') + '" data-act="rest"' + (canRest ? '' : ' disabled') + '>휴식</button></div></div>';
    if (!canRest) html += '<div class="notice">' + (G.phase !== 'night' ? '밤이 되어야 거점에서 휴식할 수 있다.' : G.base.broken ? '거점이 무너져 휴식할 수 없다.' : '거점 안에 있어야 휴식할 수 있다.') + '</div>';
    html += '<div class="sect-t">설치된 시설 ' + G.structs.length + '개</div>';
    if (!G.structs.length) html += '<div class="empty">텅 비어 있다. 제작 탭(가정용품)에서 바리케이드·함정·모닥불·난로·터렛을 만들어 세워라.</div>';
    else {
      html += '<div class="rows">';
      for (let i = 0; i < G.structs.length; i++) {
        const s = G.structs[i];
        const def = STRUCTS[s.t];
        const pr = clamp(s.hp / s.maxhp, 0, 1) * 100;
        html += '<div class="row">' + ic(def.icon) + '<div class="tx"><b>' + def.name + '</b><span>' + fmt(s.hp) + ' / ' + s.maxhp + '</span>'
          + '<div class="bar-wide" style="height:4px;margin-top:4px"><i style="width:' + pr + '%"></i></div></div></div>';
      }
      html += '</div>';
    }
    html += '<div class="sect-t">설치 대기</div><div class="rows"><div class="row"><div class="tx"><b>거점 시설 만들기</b><span>제작 탭(가정용품)에서 고르면 이곳에 세울 수 있다.</span></div><button class="btn sm ghost" data-act="tab:craft">제작 탭</button></div></div>';
    return html;
  }

  function logPanelHTML() {
    let html = '<div class="subtabs">';
    for (let i = 0; i < LOG_TABS.length; i++) {
      const t = LOG_TABS[i];
      html += '<button class="subtab' + (t.id === G.logTab ? ' on' : '') + '" data-act="logtab:' + t.id + '">' + t.label + '</button>';
    }
    html += '</div>';
    if (G.logTab === 'party') {
      html += '<div class="sect-t">거점 분위기</div>' + groupBarsHTML();
      html += '<div class="notice">신뢰도가 60 이상이면 백신 엔딩이 열린다. 갈등이 100에 도달하면 내분 엔딩, 의심도 70 이상이면 동료 투표가 열린다.</div>';
      const mycl = CLASSES[G.classId] || CLASSES.survivor;
      const mynm = mycl.persona || (CHARS[G.charId] || CHARS.m).name;
      html += '<div class="sect-t">내 직업</div><div class="row">' + mph(mycl.id) + '<div class="tx"><b>' + esc(mycl.name) + ' <small style="font-family:var(--mono);font-size:10px;color:var(--rust2);font-weight:400">' + esc(mynm) + '</small></b><span>' + esc(mycl.perk) + '</span></div></div>';
      html += '<div class="sect-t">생존자 ' + G.mates.length + '명 (네임드 ' + namedMateCount() + '/' + NAMED_MAX + ') · 희생 ' + G.fallen.length + '명</div><div class="rows">';
      if (!G.mates.length) html += '<div class="empty">함께하는 동료가 없다.</div>';
      for (let i = 0; i < G.mates.length; i++) {
        const m = G.mates[i], sv = SURVIVORS[m.t] || SURVIVORS.guard;
        const isGen = !isNamedMate(m);
        const arc = G.arcs[m.t] || 0;
        const maxSt = STORY_ARCS[m.t] ? STORY_ARCS[m.t].stages.length : 0;
        html += '<div class="row" style="align-items:flex-start;gap:8px">' + mph(m.t) + '<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px"><div style="display:flex;justify-content:space-between;gap:8px"><b style="font-size:13.5px">' + esc(m.name) + ' · ' + esc(sv.role) + '</b><span style="font-family:var(--mono);font-size:10px;color:var(--muted2)">' + (m.mode === 'follow' ? '동행' : '방어') + ' · 서사 ' + arc + '/' + maxSt + '</span></div>'
          + trustBar(m)
          + '<div style="font-size:11.5px;color:var(--muted);line-height:1.55">' + esc(sv.bg) + '</div>'
          + '<div style="font-size:11px;color:var(--muted2)">' + (isGen ? '일반 생존자 — 개인 서사 없음' : (arc >= maxSt && maxSt > 0 ? '개인 서사 완료 — ' + esc(sv.epi) : '다음 서사: ' + esc(STORY_ARCS[m.t] ? STORY_ARCS[m.t].stages[arc].title : ''))) + '</div></div></div>';
      }
      for (let i = 0; i < G.fallen.length; i++) {
        const f = G.fallen[i];
        html += '<div class="jrow warn"><b>희생</b>' + esc(f.name) + ' (' + esc(f.role) + ') — ' + esc(f.cause) + '</div>';
      }
      html += '</div>';
      return html;
    }
    if (G.logTab === 'map') {
      const md = MAPS[G.map] || MAPS[0];
      html += '<div class="sect-t">' + esc(md.name) + ' · 방문 ' + visitedCount() + '/' + poiCount() + '</div>';
      html += '<div class="gstat" style="margin-bottom:6px"><span class="lbl">탐험</span><span class="bar"><i style="width:' + (poiCount() ? Math.round(visitedCount() / poiCount() * 100) : 0) + '%"></i></span><span class="num" style="width:44px">' + visitedCount() + '/' + poiCount() + '</span></div>';
      html += '<div class="notice">' + esc(md.sub) + '</div>';
      html += '<div class="rows" style="margin-top:8px">';
      for (let i = 0; i < G.world.zones.length; i++) {
        const z = G.world.zones[i];
        if (z.id === 'safe') continue;
        const vis = G.visited.indexOf(z.id) >= 0;
        let locked = false;
        if (z.locked && G.world.locks) for (let k = 0; k < G.world.locks.length; k++) if (G.world.locks[k].zone === z.id && !G.world.locks[k].open) locked = true;
        html += '<div class="poi' + (vis && !locked ? ' ok' : '') + '" style="min-height:40px"><span>' + esc(z.name) + '</span><small style="color:' + (locked ? '#ef8b3c' : vis ? '#b7cf74' : '#6d765f') + '">' + (locked ? '잠김' : vis ? '방문' : '미방문') + '</small></div>';
      }
      html += '</div>';
      if (relocAvailable()) {
        if (inSafeBase()) html += '<div class="rows" style="margin-top:8px"><button class="btn sm primary" data-act="reloc">거점 이전 확인 — ' + esc(MAPS[G.map + 1].name) + '으로</button></div>';
        else html += '<div class="notice" style="border-color:#6f8a4a;color:#dcecbc">' + (G.relocT > 0 ? '모든 구역 탐색 완료! ' + Math.ceil(G.relocT) + '초 안에 안전 거점으로 돌아가 이전을 확인하세요.' : '시간 초과 — 준비가 되면 안전 거점에서 거점 이전을 확인하세요.') + '</div>';
      }
      if (G.map < 2) html += '<div class="notice">모든 구역을 방문하면 150초 안에 안전 거점으로 돌아가 이전을 확인할 수 있다. 다음 구역: ' + esc(MAPS[G.map + 1].name) + '</div>';
      if (G.map === 2) {
        html += '<div class="sect-t">탈출 루트</div><div class="rows">';
        for (let i = 0; i < ESCAPE_ORDER.length; i++) {
          const id = ESCAPE_ORDER[i], d = ESCAPE_DEFS[id];
          const reqs = escReqList(id);
          const allOk = reqs.every(function (r) { return r.ok; });
          const near = nearEscapeZone(id);
          html += '<div class="row" style="flex-direction:column;align-items:stretch;gap:4px"><div style="display:flex;justify-content:space-between"><b>' + esc(d.name) + '</b><span style="font-size:10px;font-family:var(--mono);color:' + (allOk ? '#b7cf74' : '#d6a75c') + '">' + (allOk ? '조건 충족' : '조건 부족') + '</span></div>'
            + '<div style="font-size:11px;color:var(--muted);line-height:1.5">' + reqs.map(function (r) { return '<span style="color:' + (r.ok ? '#b7cf74' : '#e0533c') + '">' + esc(r.label) + '</span>'; }).join(' · ') + (id === 'convoy' ? ' (' + esc(convoyNeeds().note) + ')' : '') + '</div>'
            + '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="font-size:10px;color:var(--muted2)">' + esc(d.node) + (near ? ' · 도착' : ' · 이동 필요') + '</span><button class="btn sm' + (allOk && near ? '' : ' ghost') + '" data-act="escape:' + id + '"' + (allOk && near ? '' : ' disabled') + '>실행</button></div></div>';
        }
        if (G.flags.counselMaster) {
          html += '<div class="row" style="flex-direction:column;align-items:stretch;gap:4px;border-color:#7a2a20"><div style="display:flex;justify-content:space-between"><b style="color:#f6c99a">나만 떠난다 — 설계자의 탈출</b><span style="font-size:10px;font-family:var(--mono);color:#e0533c">히든 엔딩</span></div><div style="font-size:11px;color:var(--muted);line-height:1.5">동료들을 모두 남기고 혼자 탈출한다. 엔딩 도감에 「유일한 생존자」로 기록된다.</div><button class="btn sm ghost" data-act="escape:solo">혼자 떠난다</button></div>';
        }
        html += '</div>';
        html += '<div class="notice">부두 선착장(해상) · 산악 방송국(헬기) · 북쪽 봉쇄선 터널(장갑차, 탑승 필요) · 안전 거점(백신). 해당 장소 근처에서 실행하라.</div>';
      }
      return html;
    }
    if (G.logTab === 'codex') {
      html += '<div class="sect-t">엔딩 도감 · 탈출 ' + mainEndingCount() + (loadEndingsUnlocked().length ? ' · 전체 ' + loadEndingsUnlocked().length + '/' + ENDINGS.length : '') + '</div>' + buildCodexHTML(true);
      const cx = loadCodex();
      html += '<div class="sect-t">아이템 도감</div><div class="codex">';
      for (const k in ITEMS) {
        const on = !!(cx.items && cx.items[k]);
        html += '<div class="cx' + (on ? ' on' : '') + '"><b>' + (on ? '획득' : '???') + '</b>' + (on ? esc(ITEMS[k].name) : '—') + '</div>';
      }
      html += '</div>';
      html += '<div class="sect-t">요리 도감</div><div class="codex">';
      for (let i = 0; i < DISH_ITEMS.length; i++) {
        const k = DISH_ITEMS[i];
        const on = !!(cx.dishes && cx.dishes[k]);
        html += '<div class="cx' + (on ? ' on' : '') + '"><b>' + (on ? '조리 완료' : '???') + '</b>' + (on ? esc(ITEMS[k].name) : '—') + '</div>';
      }
      html += '</div>';
      html += '<div class="sect-t">좀비 도감</div><div class="rows">';
      for (let i = 0; i < ZOMBIE_CODEX.length; i++) {
        const z = ZOMBIE_CODEX[i];
        const on = z.id === 'walker' ? true : !!(cx.zombies && cx.zombies[z.id]);
        html += '<div class="row"><div class="tx"><b>' + (on ? esc(z.name) : '???') + '</b><span>' + (on ? esc(z.desc) : '아직 마주치지 않았다.') + '</span></div><div class="rt" style="font-size:10px;color:' + (on ? '#b7cf74' : '#6d765f') + '">' + (on ? '조우' : '미발견') + '</div></div>';
      }
      html += '</div>';
      return html;
    }
    if (G.logTab === 'achv') {
      const un = loadAchv();
      html += '<div class="sect-t">업적 배지 ' + un.length + '/' + ACHIEVEMENTS.length + '</div><div class="rows">';
      for (let i = 0; i < ACHIEVEMENTS.length; i++) {
        const a = ACHIEVEMENTS[i];
        const on = un.indexOf(a.id) >= 0;
        html += '<div class="row" style="border-color:' + (on ? '#4d6b34' : '#2b3524') + '"><div class="tx"><b style="color:' + (on ? '#dcecbc' : '#6d765f') + '">' + esc(a.name) + '</b><span>' + esc(a.desc) + '</span></div><div class="rt" style="font-size:10px;color:' + (on ? '#b7cf74' : '#6d765f') + '">' + (on ? '달성' : '—') + '</div></div>';
      }
      html += '</div>';
      return html;
    }
    /* journal */
    html += '<div class="sect-t">탐험 일지</div><div class="rows" style="gap:4px">';
    const j = (G.journal || []).slice(-40).reverse();
    if (!j.length) html += '<div class="empty">아직 기록이 없다.</div>';
    for (let i = 0; i < j.length; i++) {
      html += '<div class="jrow ' + (j[i].k || '') + '"><b>D+' + j[i].d + '</b><span>' + esc(j[i].t) + '</span></div>';
    }
    html += '</div>';
    return html;
  }

  function talkMate(i) {
    const m = G.mates[i];
    if (!m || m.talkDay === G.day) return;
    m.talkDay = G.day;
    chgTrust(m, 4); gMorale(1);
    toast(m.name + '과(와) 이야기를 나눴다 — 신뢰 +4', 'good');
    addJournal(m.name + '과(와) 대화를 나눴다 (신뢰 +4).', '');
    saveRunSoon(); renderPanel();
  }
  function giftMate(i) {
    const m = G.mates[i];
    if (!m || m.giftDay === G.day) return;
    if ((G.inv.food || 0) <= 0) { toast('선물할 통조림이 없다', 'warn'); return; }
    G.inv.food--; m.giftDay = G.day;
    chgTrust(m, 10); gMorale(2);
    toast(m.name + '에게 통조림을 건넸다 — 신뢰 +10', 'good');
    addJournal(m.name + '에게 통조림을 선물했다 (신뢰 +10).', '');
    saveRunSoon(); renderPanel();
  }
  function deliverQuest(i) {
    const m = G.mates[i];
    if (!m || m.questDone) return;
    const q = ROLE_QUESTS[m.t];
    if (!q) return;
    if ((G.inv[q.item] || 0) < q.n) { toast(ITEMS[q.item].name + ' ' + q.n + '개가 필요하다', 'warn'); return; }
    G.inv[q.item] -= q.n;
    m.questDone = true;
    chgTrust(m, 14); gMorale(3);
    if (m.t === 'pharmacist') addMat('antibiot', 1);
    if (m.t === 'mechanic') addMat('repairkit', 1);
    if (m.t === 'scavenger' || m.t === 'toolmaker') addMat('parts', 2);
    if (m.t === 'herbalist') addMat('herb', 2);
    if (m.t === 'guard' || m.t === 'police') gTension(-3);
    if (m.t === 'counselor') gTension(-3);
    toast(m.name + '의 개인 목표 완료 — 신뢰 +14 · 사기 +3', 'good');
    addJournal(m.name + '의 개인 목표를 채워 줬다 (신뢰 +14).', 'good');
    saveRunSoon(); renderPanel();
  }
  function toggleAuto(k) {
    if (!settings.auto) settings.auto = { food: false, warm: false, heal: false };
    settings.auto[k] = !settings.auto[k];
    store.set(K.settings, settings);
    toast('자동 사용 · ' + (k === 'food' ? '음식·물' : k === 'warm' ? '추위' : '구급키트') + ' — ' + (settings.auto[k] ? '켜짐' : '꺼짐'), 'good');
    renderPanel();
  }

  function repairBase() {
    if ((G.inv.wood || 0) < 6 || (G.inv.scrap || 0) < 4) { toast('목재 6 · 고철 4가 필요하다', 'warn'); return; }
    G.inv.wood -= 6; G.inv.scrap -= 4;
    G.base.hp = Math.min(G.base.maxhp, G.base.hp + 90);
    G.base.broken = false;
    Sfx.build();
    toast('거점 보수 완료', 'good');
    saveRunSoon();
    renderPanelSoon();
  }

  /* ============================================================== HUD */
  let hudAcc = 0, miniAcc = 0;
  function buildConsumeBar() {
    const box = $('consume');
    if (!box) return;
    const list = ['food', 'water', 'bandage', 'antibiot'];
    let html = '';
    for (let i = 0; i < list.length; i++) {
      const k = list[i];
      html += '<button class="cons" data-use="' + k + '" aria-label="' + ITEMS[k].name + '">' + ic(k) + '<span class="qty" id="q_' + k + '">0</span></button>';
    }
    box.innerHTML = html;
    box.addEventListener('click', (e) => {
      const b = e.target.closest ? e.target.closest('[data-use]') : null;
      if (!b) return;
      Sfx.init();
      useItem(b.getAttribute('data-use'));
    });
  }
  function updateHud() {
    const p = G.p;
    if (!p) return;
    $('hDay').textContent = 'D+' + G.day;
    const ph = $('hPhase');
    ph.textContent = G.phase === 'day' ? '낮' : G.phase === 'dusk' ? '황혼' : '밤';
    ph.className = 'phase' + (G.phase === 'night' ? ' night' : '');
    $('hClock').style.width = clamp(G.clock / CYCLE * 100, 0, 100) + '%';
    $('mHp').style.width = clamp(p.hp / p.hpMax * 100, 0, 100) + '%';
    $('nHp').textContent = fmt(Math.max(0, p.hp));
    $('mSt').style.width = clamp(p.stam / p.stamMax * 100, 0, 100) + '%';
    $('nSt').textContent = fmt(p.stam);
    $('mHu').style.width = clamp(p.hunger, 0, 100) + '%';
    $('nHu').textContent = fmt(p.hunger);
    $('mTh').style.width = clamp(p.thirst, 0, 100) + '%';
    $('nTh').textContent = fmt(p.thirst);
    $('mIn').style.width = clamp(p.infection, 0, 100) + '%';
    $('nIn').textContent = fmt(p.infection) + '%';
    const infMeter = $('meterInf');
    if (infMeter) infMeter.classList.toggle('warn', p.infection > 55);
    $('cKill').textContent = G.stats.kills;
    $('cMate').textContent = G.mates.length;
    const cvEl = $('cVisit');
    if (cvEl) cvEl.textContent = visitedCount() + '/' + poiCount();
    const hm = $('hMap');
    if (hm) hm.textContent = (MAPS[G.map] || MAPS[0]).short + ' · 방문 ' + visitedCount() + '/' + poiCount();
    const ht = $('hTension');
    if (ht) ht.hidden = G.group.tension < 70;
    const hw = $('hWave');
    if (hw) {
      if (G.defense) { hw.hidden = false; hw.textContent = (G.defense.label || '거점 방어') + ' ' + Math.ceil(G.defense.t) + 's'; }
      else if (G.phase === 'night') { hw.hidden = false; hw.textContent = '야간 웨이브'; }
      else hw.hidden = true;
    }
    const hh = $('hHold');
    if (hh) {
      if (G.holdout) { hh.hidden = false; hh.textContent = '구조 신호 ' + Math.ceil(G.holdout.t) + 's — 버텨라!'; }
      else hh.hidden = true;
    }
    const hn = $('hNoise');
    if (hn) {
      const lvl = p.noise || 0;
      if (lvl > 160) { hn.hidden = false; hn.textContent = '소음 ' + (lvl > 600 ? '매우 큼' : lvl > 350 ? '큼' : '주의'); }
      else hn.hidden = true;
    }
    const hmi = $('hMission');
    if (hmi) {
      if (G.mission) { hmi.hidden = false; hmi.textContent = '긴급 미션 ' + Math.ceil(G.mission.t) + 's'; }
      else hmi.hidden = true;
    }
    /* 거점 이전 알림 — 모든 구역 탐색 완료 시 150초 카운트다운 배지 */
    const hr = $('hReloc');
    if (hr) {
      if (relocAvailable()) {
        hr.hidden = false;
        if (G.relocT > 0) { hr.className = 'badge reloc'; hr.textContent = '모든 구역 탐색 완료! ' + Math.ceil(G.relocT) + '초 안에 안전 거점으로'; }
        else { hr.className = 'badge reloc warn'; hr.textContent = '시간 초과 — 안전 거점에서 이전 확인'; }
      } else hr.hidden = true;
    }
    const brc = $('btnReloc');
    if (brc) {
      const showRc = relocAvailable() && inSafeBase() && !G.modal && !G.place;
      if (brc.hidden !== !showRc) brc.hidden = !showRc;
      if (showRc) brc.textContent = G.relocT > 0 ? '거점 이전 확인 (' + Math.ceil(G.relocT) + '초)' : '거점 이전 확인';
    }
    const qs = ['food', 'water', 'bandage', 'antibiot'];
    for (let i = 0; i < qs.length; i++) {
      const el = $('q_' + qs[i]);
      if (el) el.textContent = G.inv[qs[i]] || 0;
      const btn = document.querySelector('.cons[data-use="' + qs[i] + '"]');
      if (btn) btn.classList.toggle('off', (G.inv[qs[i]] || 0) <= 0);
    }
    /* warmth, weather, bleed, buffs */
    const mWm = $('mWm'), nWm = $('nWm'), meterWarm = $('meterWarm');
    if (mWm) mWm.style.width = clamp(p.warmth, 0, 100) + '%';
    if (nWm) nWm.textContent = fmt(p.warmth);
    if (meterWarm) meterWarm.classList.toggle('warn', p.warmth < 30);
    const wEl = $('hWeather');
    if (wEl) {
      const w = WEATHER[G.weather.kind] || WEATHER.clear;
      wEl.textContent = w.name;
      wEl.className = 'phase' + (G.weather.kind === 'clear' ? '' : ' w-' + G.weather.kind);
    }
    const bEl = $('hBleed');
    if (bEl) bEl.hidden = !(p.bleed > 0);
    const bfEl = $('hBuff');
    if (bfEl) {
      const bt = [];
      if (p.buffs && p.buffs.atk) bt.push('공격 +' + Math.round(p.buffs.atk.v * 100) + '% ' + Math.ceil(p.buffs.atk.t) + 's');
      if (p.buffs && p.buffs.stam) bt.push('기력회복 +' + Math.round(p.buffs.stam.v * 100) + '% ' + Math.ceil(p.buffs.stam.t) + 's');
      if (p.buffs && p.buffs.regen) bt.push('재생 ' + Math.ceil(p.buffs.regen.t) + 's');
      bfEl.hidden = bt.length === 0;
      bfEl.textContent = bt.join(' · ');
    }
    /* weapon / vehicle chip */
    const wName = $('wName'), wInfo = $('wInfo'), wChip = $('wChip'), vChip = $('vChip');
    if (p.veh) {
      if (wChip) wChip.hidden = true;
      if (vChip) {
        vChip.hidden = false;
        const nn = $('vName'), ii = $('vInfo');
        if (nn) nn.textContent = p.veh.engine ? '운전 중 · 엔진 켜짐' : '차량 탑승 · 시동 꺼짐';
        if (ii) ii.textContent = '연료 ' + fmt(p.veh.fuel) + '% · 배터리 ' + fmt(p.veh.batt) + '% · 차체 ' + fmt(p.veh.hull) + '%';
      }
    } else {
      if (vChip) vChip.hidden = true;
      if (wChip) wChip.hidden = false;
      if (wName && wInfo) {
        if (G.w.cur === 'melee') {
          const wp = WEAPONS[G.w.melee];
          wName.textContent = wp.name;
          wInfo.textContent = wp.dura ? '내구 ' + fmt(clamp(weaponDura(G.w.melee) / wp.dura, 0, 1) * 100) + '%' + (p.combo ? ' · 연속 ' + p.combo : '') : '근접' + (p.combo ? ' · 연속 ' + p.combo : '');
        } else if (G.w.cur === 'gun' && G.w.gun) {
          const wp = WEAPONS[G.w.gun];
          wName.textContent = wp.name;
          wInfo.textContent = (wp.ammo === 'bolt' ? '화살 ' : '탄약 ') + (G.inv[wp.ammo === 'bolt' ? 'bolt' : 'ammo'] || 0);
        } else {
          wName.textContent = '화염병';
          wInfo.textContent = '보유 ' + (G.inv.molotov || 0);
        }
      }
    }
  }
  function drawMini() {
    const S = mini.width, k = S / WORLD;
    mctx.clearRect(0, 0, S, S);
    mctx.fillStyle = '#0b0f09';
    mctx.fillRect(0, 0, S, S);
    for (let i = 0; i < G.world.zones.length; i++) {
      const z = G.world.zones[i];
      if (z.open) continue;
      mctx.fillStyle = z.id === 'safe' ? '#33492c' : '#242c1e';
      mctx.fillRect(z.x * TILE * k, z.y * TILE * k, z.w * TILE * k, z.h * TILE * k);
    }
    mctx.fillStyle = 'rgba(183,207,116,.75)';
    for (let i = 0; i < G.world.containers.length; i++) {
      const c = G.world.containers[i];
      if (c.looted) continue;
      mctx.fillRect(c.x * k, c.y * k, 1.6, 1.6);
    }
    for (let i = 0; i < G.world.cars.length; i++) {
      const v = G.world.cars[i];
      if (!v.drv) continue;
      mctx.fillStyle = v.broken ? '#7a3a1a' : '#6f9fbf';
      mctx.fillRect(v.cx * k - 1.2, v.cy * k - 1.2, 2.4, 2.4);
    }
    for (let i = 0; i < G.mates.length; i++) {
      const m = G.mates[i];
      if (m.x == null) continue;
      const sv = SURVIVORS[m.t] || SURVIVORS.guard;
      mctx.fillStyle = sv.accent;
      mctx.fillRect(m.x * k - 1, m.y * k - 1, 2, 2);
    }
    if (G.beacon) {
      const bi = beaconInfo(G.beacon.kind);
      const pulse = 0.5 + Math.sin(G.t * 5) * 0.5;
      mctx.fillStyle = bi.color;
      mctx.beginPath(); mctx.arc(G.beacon.x * k, G.beacon.y * k, 2.5 + pulse * 2, 0, TAU); mctx.fill();
    }
    if (G.mission) {
      const pulse = 0.5 + Math.sin(G.t * 5) * 0.5;
      mctx.fillStyle = '#6f9fbf';
      mctx.beginPath(); mctx.arc(G.mission.x * k, G.mission.y * k, 2 + pulse * 2, 0, TAU); mctx.fill();
    }
    if (G.world.nodes) {
      mctx.fillStyle = '#f6c99a';
      for (let i = 0; i < G.world.nodes.length; i++) mctx.fillRect(G.world.nodes[i].x * k - 1.4, G.world.nodes[i].y * k - 1.4, 2.8, 2.8);
    }
    mctx.fillStyle = 'rgba(217,82,60,.8)';
    for (let i = 0; i < G.zombies.length; i++) mctx.fillRect(G.zombies[i].x * k - 0.8, G.zombies[i].y * k - 0.8, 1.8, 1.8);
    mctx.strokeStyle = '#b7cf74'; mctx.lineWidth = 1;
    mctx.strokeRect(G.base.x * k - 3, G.base.y * k - 3, 6, 6);
    mctx.fillStyle = '#f2ecdb';
    mctx.beginPath(); mctx.arc(G.p.x * k, G.p.y * k, 2.6, 0, TAU); mctx.fill();
    /* view ring */
    mctx.strokeStyle = 'rgba(233,228,210,.16)';
    mctx.strokeRect(0.5, 0.5, S - 1, S - 1);
  }

  /* ============================================================ TITLE UI */
  function unpackedClassCount() {
    let n = 0;
    for (let i = 0; i < CLASS_IDS.length; i++) if (isClassUnlocked(CLASS_IDS[i])) n++;
    return n;
  }
  function buildTitleUI() {
    const cp = $('classPick');
    if (!cp) return;
    if (!isClassUnlocked(G.classId)) G.classId = 'survivor';
    let html = '';
    for (let i = 0; i < CLASS_IDS.length; i++) {
      const id = CLASS_IDS[i], cl = CLASSES[id];
      const un = isClassUnlocked(id);
      const on = G.classId === id;
      const pimg = jobPortrait(id);
      const pname = cl.persona || (CHARS[G.charId] || CHARS.m).name;
      html += '<button class="cls clsjob' + (un ? '' : ' lock') + '" data-cls="' + id + '" aria-pressed="' + (on ? 'true' : 'false') + '"' + (un ? '' : ' disabled') + '>'
        + '<span class="cph">' + (pimg ? '<img src="' + pimg + '" alt="' + esc(pname) + '" loading="lazy">' : '') + '</span>'
        + '<span class="cinfo"><span class="cnm"><b>' + esc(cl.name) + (un ? '' : ' 🔒') + '</b><i>' + esc(pname) + '</i></span>'
        + '<span class="cperk">' + esc(un ? cl.perk : '해당 직업 생존자 구출 시 해금') + '</span></span></button>';
    }
    cp.innerHTML = html;
    const cc = $('classCount');
    if (cc) cc.textContent = '해금 ' + unpackedClassCount() + '/' + CLASS_IDS.length;
    const meta = loadMeta();
    const sb = $('shopBox');
    if (sb) {
      let sh = '';
      for (let i = 0; i < SHOP_ITEMS.length; i++) {
        const it = SHOP_ITEMS[i];
        const bought = meta.prep.indexOf(it.id) >= 0;
        const can = meta.points >= it.cost;
        sh += '<button class="cls' + (bought ? ' on' : '') + '" data-shop="' + it.id + '" aria-pressed="' + (bought ? 'true' : 'false') + '"' + (can || bought ? '' : ' disabled') + '>'
          + '<b>' + esc(it.name) + ' <small style="color:#b7cf74">' + it.cost + 'P</small></b><span>' + (bought ? '구매 완료 — 시작 시 지급' : (can ? '눌러서 구매' : '포인트 부족')) + '</span></button>';
      }
      sb.innerHTML = sh;
    }
    const pp = $('spigPoints');
    if (pp) pp.textContent = meta.points;
    const tc = $('titleCodex');
    if (tc) {
      const un = loadEndingsUnlocked();
      let cg = '';
      for (let i = 0; i < ENDINGS.length; i++) {
        const e = ENDINGS[i];
        cg += '<span' + (un.indexOf(e.id) >= 0 ? ' class="on"' : '') + '>' + (un.indexOf(e.id) >= 0 ? esc(e.title) : '???') + '</span>';
      }
      tc.innerHTML = '<h3>엔딩 도감 · 탈출 ' + mainEndingCount() + ' · 업적 ' + loadAchv().length + '/' + ACHIEVEMENTS.length + '</h3><div class="tcg">' + cg + '</div>'
        + '<p>게임 중 생존자를 구출하면 그 직업이 영구 해금됩니다. 엔딩·엔딩 힌트·도감·업적은 오른쪽 "도감 · 업적 보기"에서 확인하세요.</p>';
    }
  }
  function buyShop(id) {
    const it = SHOP_ITEMS.filter(function (x) { return x.id === id; })[0];
    if (!it) return;
    const meta = loadMeta();
    const idx = meta.prep.indexOf(id);
    if (idx >= 0) { meta.prep.splice(idx, 1); meta.points += it.cost; saveMeta(meta); }
    else if (meta.points >= it.cost) { meta.points -= it.cost; meta.prep.push(id); saveMeta(meta); }
    Sfx.init(); Sfx.click();
    buildTitleUI();
  }
  function openTitleCodex() {
    const cx = loadCodex();
    const un = loadEndingsUnlocked();
    let html = '<div class="sect-t">엔딩 도감 · 탈출 ' + mainEndingCount() + '</div>' + buildCodexHTML(true);
    html += '<div class="sect-t">아이템 도감 (' + Object.keys(cx.items || {}).length + '/' + Object.keys(ITEMS).length + ')</div><div class="codex">';
    for (const k in ITEMS) {
      const on = !!(cx.items && cx.items[k]);
      html += '<div class="cx' + (on ? ' on' : '') + '"><b>' + (on ? '획득' : '???') + '</b>' + (on ? esc(ITEMS[k].name) : '—') + '</div>';
    }
    html += '</div><div class="sect-t">요리 도감</div><div class="codex">';
    for (let i = 0; i < DISH_ITEMS.length; i++) {
      const k = DISH_ITEMS[i];
      const on = !!(cx.dishes && cx.dishes[k]);
      html += '<div class="cx' + (on ? ' on' : '') + '"><b>' + (on ? '조리 완료' : '???') + '</b>' + (on ? esc(ITEMS[k].name) : '—') + '</div>';
    }
    html += '</div><div class="sect-t">좀비 도감</div><div class="codex">';
    for (let i = 0; i < ZOMBIE_CODEX.length; i++) {
      const z = ZOMBIE_CODEX[i];
      const on = z.id === 'walker' ? true : !!(cx.zombies && cx.zombies[z.id]);
      html += '<div class="cx' + (on ? ' on' : '') + '"><b>' + (on ? '조우' : '???') + '</b>' + (on ? esc(z.name) + ' — ' + esc(z.desc) : '—') + '</div>';
    }
    html += '</div><div class="sect-t">업적 배지 ' + loadAchv().length + '/' + ACHIEVEMENTS.length + '</div><div class="codex">';
    const ach = loadAchv();
    for (let i = 0; i < ACHIEVEMENTS.length; i++) {
      const a = ACHIEVEMENTS[i];
      const on = ach.indexOf(a.id) >= 0;
      html += '<div class="cx' + (on ? ' on' : '') + '"><b>' + (on ? '달성' : '—') + '</b>' + esc(a.name) + ' — ' + esc(a.desc) + '</div>';
    }
    html += '</div>';
    openModal({ type: 'codex', stamp: '도감 · 업적', title: '기록 보관소', body: html, choices: [{ label: '닫기', primary: true, fn: closeModal }] });
  }

  /* ============================================================ OVERLAYS */
  function updateSaveInfo() {
    const info = $('saveInfo');
    const btn = $('btnContinue');
    const d = store.get(K.run, null);
    if (d && d.v) {
      const cl = CLASSES[d.class] || CLASSES.survivor;
      const mn = (MAPS[clamp(d.map | 0, 0, 2)] || MAPS[0]).short;
      if (info) info.textContent = '저장됨 · D+' + d.day + ' · ' + cl.name + ' · ' + mn + (Array.isArray(d.visited) ? ' (구역 ' + d.visited.length + ')' : '');
      if (btn) btn.hidden = false;
    } else {
      if (info) info.textContent = '저장 없음';
      if (btn) btn.hidden = true;
    }
    const best = store.get(K.best, null);
    const bs = $('bestStamp');
    if (bs) bs.textContent = best ? '최고 D+' + best.day + ' · 처치 ' + best.kills : '최고 기록 —';
    const cs = $('codexSummary');
    if (cs) cs.textContent = '탈출 엔딩 ' + mainEndingCount();
    if (typeof buildTitleUI === 'function') buildTitleUI();
  }

  function startRun(charId) {
    Sfx.init();
    G.modal = null;
    const ev = $('evOv'); if (ev) ev.hidden = true;
    const en = $('endOv'); if (en) en.hidden = true;
    newRun(charId);
    G.screen = 'game';
    G.paused = false;
    $('title').hidden = true;
    $('game').hidden = false;
    $('deadOv').hidden = true;
    $('pauseOv').hidden = true;
    closePanel();
    buildConsumeBar();
    updateWeaponBtn();
    updateHud();
    const cl = CD();
    toast('D+1 · ' + cl.name + '로 시작한다 — ' + MAPS[0].short, 'good');
    toast('상자를 뒤지고, 해가 지기 전에 돌아와라', '');
    saveRun();
    startBgm();
    cv.focus && cv.focus();
  }

  function die(cause) {
    if (G.screen !== 'game') return;
    G.screen = 'dead';
    G.paused = true;
    G.modal = null;
    const ev = $('evOv'); if (ev) ev.hidden = true;
    G.deathCause = cause || '이유는 알 수 없다';
    Sfx.die();
    const prev = store.get(K.best, { day: 0, kills: 0 });
    const rec = { day: G.day, kills: G.stats.kills, time: Math.round(G.elapsed) };
    const better = rec.day > prev.day || (rec.day === prev.day && rec.kills > (prev.kills || 0));
    if (better) store.set(K.best, rec);
    const pts = settleRun(null);
    $('deadTitle').textContent = 'D+' + G.day + '에 쓰러졌다';
    $('deadFlavor').innerHTML = cause + '. <em>기록은 남았다.</em> D+' + G.day + ' · ' + (MAPS[G.map] || MAPS[0]).short + '에서의 흔적은 남아 있다.';
    $('dDay').innerHTML = G.day + '<small>일</small>';
    $('dKill').innerHTML = G.stats.kills + '<small>마리</small>';
    $('dCraft').innerHTML = G.stats.crafted + '<small>개</small>';
    $('dLoot').innerHTML = G.stats.looted + '<small>회</small>';
    $('dRescue').innerHTML = G.stats.rescued + '<small>명</small>';
    $('dTime').innerHTML = Math.max(1, Math.round(G.elapsed / 60)) + '<small>분</small>';
    const best = store.get(K.best, null);
    $('dBest').textContent = (better
      ? '최고 기록 갱신 — D+' + rec.day + ', 처치 ' + rec.kills
      : '최고 기록 — D+' + (best ? best.day : rec.day) + ', 처치 ' + (best ? best.kills : rec.kills))
      + ' · 생존 포인트 +' + pts + ' (보유 ' + loadMeta().points + ') · 탈출 엔딩 ' + mainEndingCount();
    hidePlaceBar();
    closePanel();
    $('deadOv').hidden = false;
    updateSaveInfo();
  }

  function toTitle() {
    G.screen = 'title';
    G.paused = false;
    G.modal = null;
    const ev = $('evOv'); if (ev) ev.hidden = true;
    const en = $('endOv'); if (en) en.hidden = true;
    $('game').hidden = true;
    $('title').hidden = false;
    $('deadOv').hidden = true;
    $('pauseOv').hidden = true;
    hidePlaceBar();
    closePanel();
    updateSaveInfo();
    if (bgmA) { try { bgmA.pause(); } catch (e) { } }
  }

  function togglePause(force) {
    if (G.screen !== 'game' || G.modal) return;
    const next = force != null ? force : $('pauseOv').hidden;
    if (next) {
      if (G.panel) { closePanel(); }
      G.paused = true;
      $('pvDay').textContent = 'D+' + G.day;
      $('pvKill').textContent = G.stats.kills;
      $('pvMate').textContent = G.mates.length;
      $('pvBase').textContent = Math.round(G.base.hp / G.base.maxhp * 100) + '%';
      $('pauseOv').hidden = false;
      saveRun();
    } else {
      G.paused = false;
      $('pauseOv').hidden = true;
    }
  }

  /* ============================================================== AUDIO */
  const bgmA = $('bgmA');
  let bgmStarted = false;
  function startBgm() {
    if (!bgmA || settings.mute) return;
    bgmA.volume = 0.42;
    bgmA.muted = false;
    try {
      const pr = bgmA.play();
      if (pr && pr.catch) pr.catch(() => { });
      bgmStarted = true;
    } catch (e) { }
  }
  function applyMute() {
    Sfx.muted = !!settings.mute;
    if (bgmA) bgmA.muted = !!settings.mute;
    if (!settings.mute && G.screen === 'game') startBgm();
    const b1 = $('btnMute'), b2 = $('btnMute2');
    if (b1) { b1.textContent = settings.mute ? '소리 꺼짐' : '소리 켜짐'; b1.setAttribute('aria-pressed', settings.mute ? 'true' : 'false'); }
    if (b2) b2.style.color = settings.mute ? '#6d765f' : '';
    store.set(K.settings, settings);
  }
  function toggleMute() {
    settings.mute = !settings.mute;
    applyMute();
    if (!settings.mute) Sfx.click();
    toast(settings.mute ? '소리 꺼짐' : '소리 켜짐');
  }

  /* ============================================================== INPUT */
  const Input = { mx: 0, my: 0, keys: {}, attack: false, act: false, joy: { active: false, x: 0, y: 0, id: null } };

  function computeInput() {
    let x = 0, y = 0;
    if (Input.keys.left) x -= 1;
    if (Input.keys.right) x += 1;
    if (Input.keys.up) y -= 1;
    if (Input.keys.down) y += 1;
    if (Input.joy.active) { x = Input.joy.x; y = Input.joy.y; }
    const m = Math.hypot(x, y);
    if (m > 1) { x /= m; y /= m; }
    Input.mx = x; Input.my = y;
  }

  function bindInput() {
    /* joystick */
    const zone = $('stickzone'), stick = $('stick'), knob = $('knob');
    if (zone) {
      const R = 52;
      const setKnob = (dx, dy) => { if (knob) knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; };
      const start = (e) => {
        Sfx.init();
        const r = stick.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        Input.joy.active = true; Input.joy.id = e.pointerId;
        const move = (ev) => {
          const dx = ev.clientX - cx, dy = ev.clientY - cy;
          const d = Math.hypot(dx, dy) || 1;
          const cl = Math.min(d, R);
          const nx = dx / d * cl, ny = dy / d * cl;
          Input.joy.x = nx / R; Input.joy.y = ny / R;
          setKnob(nx, ny);
          knob && knob.classList.add('on');
        };
        const up = () => {
          Input.joy.active = false; Input.joy.x = 0; Input.joy.y = 0;
          setKnob(0, 0);
          knob && knob.classList.remove('on');
          zone.removeEventListener('pointermove', move);
          zone.removeEventListener('pointerup', up);
          zone.removeEventListener('pointercancel', up);
        };
        zone.setPointerCapture && zone.setPointerCapture(e.pointerId);
        move(e);
        zone.addEventListener('pointermove', move);
        zone.addEventListener('pointerup', up);
        zone.addEventListener('pointercancel', up);
        e.preventDefault();
      };
      zone.addEventListener('pointerdown', start);
    }
    /* action buttons */
    const hold = (el, on, off) => {
      if (!el) return;
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); Sfx.init(); on(); });
      el.addEventListener('pointerup', (e) => { e.preventDefault(); if (off) off(); });
      el.addEventListener('pointercancel', () => { if (off) off(); });
      el.addEventListener('pointerleave', () => { if (off) off(); });
    };
    hold($('btnAtk'), () => { Input.attack = true; doAttack(); }, () => { Input.attack = false; });
    hold($('btnAct'), () => { Input.act = true; }, () => { Input.act = false; });
    const dashBtn = $('btnDash');
    if (dashBtn) dashBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); Sfx.init(); doDash(); });
    const wb = $('btnWeap');
    if (wb) wb.addEventListener('pointerdown', (e) => { e.preventDefault(); Sfx.init(); cycleWeapon(); });
    /* tabs */
    const tabs = document.querySelectorAll('.tab');
    for (let i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', () => {
        const t = tabs[i].getAttribute('data-tab');
        if (G.panel === t) closePanel(); else openPanel(t);
      });
    }
    const pc = $('panelClose');
    if (pc) pc.addEventListener('click', closePanel);
    const sbd = $('sheetBd');
    if (sbd) sbd.addEventListener('click', closePanel);
    const ptabs = $('panelTabs');
    if (ptabs) ptabs.addEventListener('click', (e) => {
      const b = e.target.closest ? e.target.closest('[data-ptab]') : null;
      if (!b) return;
      const t = b.getAttribute('data-ptab');
      if (t !== G.panel) openPanel(t);
    });
    const pb = $('panelB');
    if (pb) pb.addEventListener('click', (e) => {
      const el = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!el) return;
      const act = el.getAttribute('data-act');
      const seg = act.split(':');
      if (seg[0] === 'craft') craft(seg[1]);
      else if (seg[0] === 'use') useItem(seg[1]);
      else if (seg[0] === 'equip') {
        if (seg[1] === 'melee') { G.w.melee = seg[2]; G.w.cur = 'melee'; }
        else { G.w.gun = seg[2]; G.w.cur = 'gun'; }
        updateWeaponBtn();
        Sfx.click();
        renderPanel();
      } else if (seg[0] === 'repair') repairBase();
      else if (seg[0] === 'tab') openPanel(seg[1]);
      else if (seg[0] === 'veh') vehAction(seg[1]);
      else if (seg[0] === 'mate') toggleMate(parseInt(seg[1], 10));
      else if (seg[0] === 'fixweapon') repairWeapon();
      else if (seg[0] === 'rest') restAtBase();
      else if (seg[0] === 'invtab') { G.invTab = seg[1]; renderPanel(); }
      else if (seg[0] === 'crafttab') { G.craftTab = seg[1]; renderPanel(); }
      else if (seg[0] === 'craftonly') { G.craftOnly = !G.craftOnly; renderPanel(); }
      else if (seg[0] === 'logtab') { G.logTab = seg[1]; renderPanel(); }
      else if (seg[0] === 'auto') toggleAuto(seg[1]);
      else if (seg[0] === 'reloc') {
        if (relocAvailable() && inSafeBase()) { closePanel(); openRelocStory(); }
        else if (!inSafeBase()) toast('안전 거점 안으로 돌아가면 거점 이전을 확인할 수 있다', 'warn');
      }
      else if (seg[0] === 'escape') { closePanel(); tryEscape(seg[1]); }
      else if (seg[0] === 'talk') talkMate(parseInt(seg[1], 10));
      else if (seg[0] === 'gift') giftMate(parseInt(seg[1], 10));
      else if (seg[0] === 'quest') deliverQuest(parseInt(seg[1], 10));
      else if (seg[0] === 'dismiss') openDismissMate(parseInt(seg[1], 10));
    });
    /* canvas: placement tap / mouse attack */
    cv.addEventListener('pointerdown', (e) => {
      if (G.screen !== 'game' || G.paused || G.modal) return;
      const rect = cv.getBoundingClientRect();
      const wx = G.cam.x + (e.clientX - rect.left) / (G.cam.s || 1);
      const wy = G.cam.y + (e.clientY - rect.top) / (G.cam.s || 1);
      if (G.place) {
        tryPlace(wx, wy);
        return;
      }
      if (e.pointerType === 'mouse' && !G.p.veh) {
        Sfx.init();
        G.p.face = Math.atan2(wy - G.p.y, wx - G.p.x);
        doAttack();
      }
    });
    /* 거점 이전 확인 (안전 거점 안에서만 노출) */
    const brcEl = $('btnReloc');
    if (brcEl) brcEl.addEventListener('click', () => {
      if (!relocAvailable()) return;
      if (!inSafeBase()) { toast('안전 거점 안에서 확인할 수 있다', 'warn'); return; }
      Sfx.init(); Sfx.click();
      openRelocStory();
    });
    /* pause / mute */
    const pb2 = $('btnPause');
    if (pb2) pb2.addEventListener('click', () => togglePause());
    const mb = $('btnMute2');
    if (mb) mb.addEventListener('click', toggleMute);
    const mb1 = $('btnMute');
    if (mb1) mb1.addEventListener('click', toggleMute);
    const res = $('btnResume');
    if (res) res.addEventListener('click', () => togglePause(false));
    const quit = $('btnQuit');
    if (quit) quit.addEventListener('click', () => { saveRun(); toTitle(); });
    const rs1 = $('btnRestart1');
    if (rs1) rs1.addEventListener('click', () => { startRun(G.charId); });
    const again = $('btnAgain');
    if (again) again.addEventListener('click', () => { startRun(G.charId); });
    const tt = $('btnToTitle');
    if (tt) tt.addEventListener('click', toTitle);
    const ea = $('btnEndAgain');
    if (ea) ea.addEventListener('click', () => { startRun(G.charId); });
    const et = $('btnEndTitle');
    if (et) et.addEventListener('click', toTitle);
    /* title */
    const cpEl = $('classPick');
    if (cpEl) cpEl.addEventListener('click', (e) => {
      const b = e.target.closest ? e.target.closest('[data-cls]') : null;
      if (!b) return;
      const id = b.getAttribute('data-cls');
      if (!isClassUnlocked(id)) return;
      G.classId = id;
      Sfx.init(); Sfx.click();
      buildTitleUI();
    });
    const sbEl = $('shopBox');
    if (sbEl) sbEl.addEventListener('click', (e) => {
      const b = e.target.closest ? e.target.closest('[data-shop]') : null;
      if (!b) return;
      buyShop(b.getAttribute('data-shop'));
    });
    const tcb = $('btnTitleCodex');
    if (tcb) tcb.addEventListener('click', () => { if (!G.modal) openTitleCodex(); });
    const cM = $('charM'), cF = $('charF');
    const sel = (id) => {
      G.charId = id;
      cM.setAttribute('aria-pressed', id === 'm' ? 'true' : 'false');
      cF.setAttribute('aria-pressed', id === 'f' ? 'true' : 'false');
      Sfx.init(); Sfx.click();
      buildTitleUI();   /* 생존자(기본) 카드의 초상화·이름이 고른 외형을 따라간다 */
    };
    if (cM) cM.addEventListener('click', () => sel('m'));
    if (cF) cF.addEventListener('click', () => sel('f'));
    const bs = $('btnStart');
    if (bs) bs.addEventListener('click', () => startRun(G.charId));
    const bc = $('btnContinue');
    if (bc) bc.addEventListener('click', () => {
      const d = store.get(K.run, null);
      if (!d) { startRun(G.charId); return; }
      Sfx.init();
      G.modal = null;
      const ev = $('evOv'); if (ev) ev.hidden = true;
      const en = $('endOv'); if (en) en.hidden = true;
      loadRun(d);
      G.screen = 'game';
      G.paused = false;
      $('title').hidden = true;
      $('game').hidden = false;
      $('deadOv').hidden = true;
      $('pauseOv').hidden = true;
      buildConsumeBar();
      updateWeaponBtn();
      updateHud();
      toast('D+' + G.day + ' — ' + (MAPS[G.map] || MAPS[0]).short + '에서 이어서 시작한다', 'good');
      startBgm();
    });
    /* keyboard */
    const keyMap = {
      w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down', a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right'
    };
    window.addEventListener('keydown', (e) => {
      const k = (e.key || '').toLowerCase();
      if (G.modal) return;
      if (G.screen === 'title' && (k === 'enter' || k === ' ')) { startRun(G.classId === undefined ? 'm' : G.charId); return; }
      if (G.screen !== 'game') return;
      if (keyMap[k]) { Input.keys[keyMap[k]] = true; e.preventDefault(); return; }
      if (k === ' ' || k === 'j') { if (!e.repeat) { Input.attack = true; doAttack(); } e.preventDefault(); return; }
      if (k === 'shift' || k === 'k') { doDash(); return; }
      if (k === 'e') { Input.act = true; e.preventDefault(); return; }
      if (k === 'q') { useItem('bandage'); return; }
      if (k === 'r') { useItem('food'); return; }
      if (k === 'f') { useItem('water'); return; }
      if (k === '1') { G.w.cur = 'melee'; updateWeaponBtn(); return; }
      if (k === '2') { if (G.w.gun) { G.w.cur = 'gun'; updateWeaponBtn(); } return; }
      if (k === '3') { if ((G.inv.molotov || 0) > 0) { G.w.cur = 'throw'; updateWeaponBtn(); } return; }
      if (k === 'tab') { e.preventDefault(); if (G.panel) closePanel(); else openPanel('map'); return; }
      if (k === 'i') { if (G.panel === 'inv') closePanel(); else openPanel('inv'); return; }
      if (k === 'c') { if (G.panel === 'craft') closePanel(); else openPanel('craft'); return; }
      if (k === 'b') { if (G.panel === 'base') closePanel(); else openPanel('base'); return; }
      if (k === 'v') { if (G.panel === 'veh') closePanel(); else openPanel('veh'); return; }
      if (k === 'escape') {
        if (G.place) { cancelPlace(); return; }
        if (G.panel) { closePanel(); return; }
        togglePause();
        return;
      }
      if (k === 'm') { toggleMute(); }
    });
    window.addEventListener('keyup', (e) => {
      const k = (e.key || '').toLowerCase();
      if (keyMap[k]) Input.keys[keyMap[k]] = false;
      if (k === ' ' || k === 'j') Input.attack = false;
      if (k === 'e') Input.act = false;
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && G.screen === 'game') { saveRun(); }
    });
    window.addEventListener('beforeunload', () => { if (G.screen === 'game') saveRun(); });
  }

  /* ================================================================ LOOP */
  let lastTs = 0;
  function frame(ts) {
    const dt = lastTs ? Math.min(0.045, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    if (G.screen === 'game') {
      computeInput();
      simulate(dt);
      render();
      hudAcc += dt; miniAcc += dt;
      if (hudAcc > 0.1) { hudAcc = 0; updateHud(); }
      if (miniAcc > 0.22) { miniAcc = 0; drawMini(); }
      if (G.panel === 'map' && Math.random() < 0.04) drawMapPanel();
    } else if (G.screen === 'title') {
      /* nothing to animate on the title; the hero image carries it */
    }
    requestAnimationFrame(frame);
  }

  /* ================================================================ BOOT */
  function boot() {
    bindInput();
    applyMute();
    buildTitleUI();
    updateSaveInfo();
    const saved = store.get(K.run, null);
    if (saved && saved.char) {
      G.charId = saved.char === 'f' ? 'f' : 'm';
      $('charM').setAttribute('aria-pressed', G.charId === 'm' ? 'true' : 'false');
      $('charF').setAttribute('aria-pressed', G.charId === 'f' ? 'true' : 'false');
    }
    /* first tap unlocks audio */
    const unlock = () => {
      Sfx.init();
      if (G.screen === 'game') startBgm();
      window.removeEventListener('pointerdown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    requestAnimationFrame(frame);
  }

  window.__ds = G; /* inspection hook for tests */
  window.__dsDebug = {
    G: G, newRun: newRun, loadRun: loadRun, craft: craft, useItem: useItem, die: die,
    give: addMat, place: tryPlace, startPlace: function (t) { G.place = { t: t, refund: {} }; showPlaceBar(); },
    spawn: spawnZombie, simulate: simulate, DamageZombie: damageZombie, hurt: hurtPlayer,
    save: saveRun, openPanel: openPanel, store: store, keys: K,
    enterVehicle: enterVehicle, exitVehicle: exitVehicle, vehAction: vehAction, toggleEngine: toggleEngine,
    resolveBeacon: resolveBeacon, addMate: addMate, toggleMate: toggleMate, restAtBase: restAtBase,
    updateWeather: updateWeather, repairWeapon: repairWeapon, doAttack: doAttack, doShoot: doShoot,
    WEAPONS: WEAPONS, RECIPES: RECIPES, SURVIVORS: SURVIVORS, WEATHER: WEATHER, CONSUMABLES: CONSUMABLES,
    nearFire: nearFire, activeVehicle: activeVehicle,
    CLASSES: CLASSES, MAPS: MAPS, ENDINGS: ENDINGS, ESCAPE_DEFS: ESCAPE_DEFS, EVENTS: EVENTS, WORLD_EVENTS: WORLD_EVENTS,
    STORY_ARCS: STORY_ARCS, ACHIEVEMENTS: ACHIEVEMENTS, SHOP_ITEMS: SHOP_ITEMS, ZOMBIE_CODEX: ZOMBIE_CODEX,
    travel: doTravel, tryEscape: tryEscape, tryOpenTrouble: tryOpenTrouble, tryOpenWorldEvent: tryOpenWorldEvent,
    tryOpenArc: tryOpenArc, finishEnding: finishEnding, startMission: startMission, resolveMission: resolveMission,
    evGateOpen: evGateOpen, evSafeVenue: evSafeVenue, evIsCombatArea: evIsCombatArea, evZoneInside: evZoneInside,
    updateEvZone: updateEvZone, updateTimers: updateTimers, processPending: processPending,
    portraitOf: jobPortrait, closePanel: closePanel, buildTitleUI: buildTitleUI, renderPanel: renderPanel,
    startDefense: startDefense, startHoldout: startHoldout, buildTitleUI: buildTitleUI, buyShop: buyShop,
    openTitleCodex: openTitleCodex, openLock: openLock, markZoneVisited: markZoneVisited, markAllVisited: function () { for (let i = 0; i < G.world.zones.length; i++) if (G.world.zones[i].id !== 'safe') if (G.visited.indexOf(G.world.zones[i].id) < 0) G.visited.push(G.world.zones[i].id); checkRelocReady(); },
    openRelocStory: openRelocStory, openRelocChoices: openRelocChoices, closeModal: closeModal,
    classify: function (id) { G.classId = id; }, trusted: trusted, SPFX: 1
  };

  boot();
})();
