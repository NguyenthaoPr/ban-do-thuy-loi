(function (global) {
  'use strict';

  const App = global.ThuyLoiApp = global.ThuyLoiApp || {};

  const SVG_ATTRS = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

  const PATHS = {
    droplet: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
    pump: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    dam: '<path d="M3 18h18"/><path d="M5 18V8l4-2v12"/><path d="M9 10h6"/><path d="M15 18V6l4 2v10"/>',
    gate: '<rect x="4" y="4" width="16" height="16" rx="2"/><line x1="12" y1="4" x2="12" y2="20"/><line x1="4" y1="12" x2="20" y2="12"/>',
    canal: '<path d="M2 15c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-2 5 0"/><path d="M2 9c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-2 5 0"/>',
    spillway: '<path d="M3 6h6l4 10h8"/><path d="M3 12h4l3 6"/>',
    bridge: '<path d="M3 12h18"/><path d="M4 12a8 8 0 0 1 16 0"/><line x1="7" y1="12" x2="7" y2="18"/><line x1="17" y1="12" x2="17" y2="18"/>',
    pipe: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3"/>',
    area: '<polygon points="3 7 10 4 21 8 17 19 6 17 3 7"/>',
    pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>',
    close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
  };

  function svg(name, size) {
    const px = size || 16;
    const body = PATHS[name] || PATHS.pin;
    return `<svg width="${px}" height="${px}" ${SVG_ATTRS}>${body}</svg>`;
  }

  function iconKeyForFacility(type) {
    const map = {
      ho: 'droplet',
      tram_bom: 'pump',
      dap: 'dam',
      dap_dang: 'dam',
      cong: 'gate',
      kenh: 'canal',
      tran: 'spillway',
      cau: 'bridge',
      ong: 'pipe',
      khu_tuoi: 'area',
    };
    return map[type] || 'pin';
  }

  App.icons = {
    svg: svg,
    iconKeyForFacility: iconKeyForFacility,
  };
})(window);
