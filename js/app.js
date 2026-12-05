/* ============================================================
   Lunch 表盘工坊 — app shell & interactions
   ============================================================ */

(function () {
  'use strict';

  const STORAGE_KEY = 'lunch-face-studio-v1';

  const DEFAULTS = {
    name: '数码太空人',
    bg: '#000000',
    fg: '#FFFFFF',
    accent: '#FFFFFF',
    timeStyle: 'segment',
    timeScale: 1,
    showBattery: true,
    showSteps: true,
    showDate: true,
    showWeek: true,
    showOrnament: true,
    ornament: 'astro',
    hour24: true,
    showSeconds: false,
    charging: false,
    battery: 86,
    steps: 6432
  };

  const STYLE_KEYS = [
    'bg', 'fg', 'accent', 'timeStyle', 'ornament', 'showOrnament',
    'showBattery', 'showSteps', 'showDate', 'showWeek'
  ];

  const PRESETS = [
    {
      id: 'classic', label: '数码太空人',
      style: {
        bg: '#000000', fg: '#FFFFFF', accent: '#FFFFFF', timeStyle: 'segment',
        ornament: 'astro', showOrnament: true,
        showBattery: true, showSteps: true, showDate: true, showWeek: true
      }
    },
    {
      id: 'amber', label: '琥珀时刻',
      style: {
        bg: '#0B0704', fg: '#FFB25B', accent: '#FFB25B', timeStyle: 'segment',
        ornament: 'ring', showOrnament: true,
        showBattery: true, showSteps: true, showDate: true, showWeek: true
      }
    },
    {
      id: 'ocean', label: '深海',
      style: {
        bg: '#02131A', fg: '#7DF2FF', accent: '#7DF2FF', timeStyle: 'segment',
        ornament: 'ring', showOrnament: true,
        showBattery: true, showSteps: true, showDate: true, showWeek: true
      }
    },
    {
      id: 'crt', label: '绿光',
      style: {
        bg: '#04120A', fg: '#7CFF9B', accent: '#7CFF9B', timeStyle: 'segment',
        ornament: 'none', showOrnament: false,
        showBattery: true, showSteps: true, showDate: true, showWeek: true
      }
    },
    {
      id: 'paper', label: '纸白',
      style: {
        bg: '#F1ECE1', fg: '#161616', accent: '#161616', timeStyle: 'segment',
        ornament: 'none', showOrnament: false,
        showBattery: true, showSteps: true, showDate: true, showWeek: true
      }
    },
    {
      id: 'minimal', label: '极简',
      style: {
        bg: '#000000', fg: '#FFFFFF', accent: '#FFFFFF', timeStyle: 'sans',
        ornament: 'none', showOrnament: false,
        showBattery: false, showSteps: false, showDate: false, showWeek: false
      }
    }
  ];

  const OUT_FORMAT = {
    timeScale: function (v) { return Number(v).toFixed(2) + '×'; },
    battery: function (v) { return Math.round(v) + '%'; },
    steps: function (v) { return Math.round(v).toLocaleString('en-US'); }
  };

  const canvas = document.getElementById('face');
  const ctx = canvas.getContext('2d');
  const stage = document.getElementById('stage');
  const modal = document.getElementById('modal');

  let state = loadState();
  let dpr = 1;
  let modalOpen = false;
  let modalTab = 'config';
  let codeFiles = [];
  let toastTimer = null;

  /* ---------- state ---------- */

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const merged = Object.assign({}, DEFAULTS);
        Object.keys(DEFAULTS).forEach(function (key) {
          if (parsed[key] !== undefined) merged[key] = parsed[key];
        });
        return merged;
      }
    } catch (err) { /* ignore */ }
    return Object.assign({}, DEFAULTS);
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (err) { /* ignore */ }
  }

  function currentPresetId() {
    for (let i = 0; i < PRESETS.length; i++) {
      const p = PRESETS[i];
      if (STYLE_KEYS.every(function (k) { return state[k] === p.style[k]; })) return p.id;
    }
    return null;
  }

  /* ---------- canvas ---------- */

  function setupCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(320 * dpr);
    canvas.height = Math.round(320 * dpr);
  }

  function frame(ts) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    LunchFace.draw(ctx, state, new Date(), ts / 1000);
    requestAnimationFrame(frame);
  }

  /* ---------- controls ---------- */

  function syncControls() {
    document.querySelectorAll('[data-bind]').forEach(function (el) {
      const key = el.dataset.bind;
      if (el.type === 'checkbox') el.checked = !!state[key];
      else el.value = state[key];
    });
    document.querySelectorAll('[data-seg]').forEach(function (seg) {
      const key = seg.dataset.seg;
      seg.querySelectorAll('button').forEach(function (btn) {
        btn.classList.toggle('is-active', state[key] === btn.dataset.value);
      });
    });
    updateOutputs();
    updateCaption();
    syncPresetActive();
  }

  function updateOutputs() {
    document.querySelectorAll('[data-out]').forEach(function (el) {
      const key = el.dataset.out;
      const fmt = OUT_FORMAT[key];
      el.textContent = fmt ? fmt(state[key]) : state[key];
    });
    document.querySelectorAll('[data-hex]').forEach(function (el) {
      el.textContent = String(state[el.dataset.hex]).toUpperCase();
    });
  }

  function updateCaption() {
    document.getElementById('stage-name').textContent = state.name || '未命名表盘';
  }

  function syncPresetActive() {
    const id = currentPresetId();
    document.querySelectorAll('.preset').forEach(function (el) {
      el.classList.toggle('is-active', el.dataset.preset === id);
    });
  }

  function afterChange() {
    updateOutputs();
    updateCaption();
    syncPresetActive();
    saveState();
    if (modalOpen) refreshCode();
  }

  function bindControls() {
    document.querySelectorAll('[data-bind]').forEach(function (el) {
      el.addEventListener('input', function () {
        const key = el.dataset.bind;
        let value;
        if (el.type === 'checkbox') value = el.checked;
        else if (el.type === 'range') value = Number(el.value);
        else value = el.value;
        state[key] = value;
        afterChange();
      });
    });

    document.querySelectorAll('[data-seg]').forEach(function (seg) {
      const key = seg.dataset.seg;
      seg.querySelectorAll('button').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state[key] = btn.dataset.value;
          seg.querySelectorAll('button').forEach(function (b) {
            b.classList.toggle('is-active', b === btn);
          });
          afterChange();
        });
      });
    });
  }

  function renderPresets() {
    const wrap = document.getElementById('presets');
    wrap.innerHTML = '';
    PRESETS.forEach(function (p) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset';
      btn.dataset.preset = p.id;
      const swatch = document.createElement('span');
      swatch.className = 'swatch';
      swatch.style.background = 'linear-gradient(90deg, ' + p.style.bg + ' 0 50%, ' + p.style.fg + ' 50% 100%)';
      const label = document.createElement('span');
      label.textContent = p.label;
      btn.appendChild(swatch);
      btn.appendChild(label);
      btn.addEventListener('click', function () {
        Object.assign(state, p.style, { name: p.label });
        syncControls();
        saveState();
        if (modalOpen) refreshCode();
        toast('已应用预设 · ' + p.label);
      });
      wrap.appendChild(btn);
    });
    document.getElementById('preset-note').textContent = PRESETS.length + ' 套';
    syncPresetActive();
  }

  /* ---------- export png ---------- */

  function safeName(str) {
    return String(str || 'watchface')
      .replace(/[\\/:*?"<>|]/g, '-')
      .replace(/\s+/g, '-')
      .slice(0, 24) || 'watchface';
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
  }

  function exportPng() {
    const scale = 3;
    const out = document.createElement('canvas');
    out.width = 320 * scale;
    out.height = 320 * scale;
    const g = out.getContext('2d');
    g.scale(scale, scale);
    LunchFace.draw(g, state, new Date(), performance.now() / 1000);
    out.toBlob(function (blob) {
      downloadBlob(blob, 'lunch-' + safeName(state.name) + '.png');
      toast('PNG 已导出 · 960 × 960');
    }, 'image/png');
  }

  /* ---------- code modal ---------- */

  function refreshCode() {
    codeFiles = LunchCodeGen.files(state);
    const tabs = document.getElementById('export-tabs');
    tabs.innerHTML = '';
    codeFiles.forEach(function (f) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = f.label;
      b.classList.toggle('is-active', f.key === modalTab);
      b.addEventListener('click', function () {
        modalTab = f.key;
        refreshCode();
      });
      tabs.appendChild(b);
    });

    let file = codeFiles.find(function (f) { return f.key === modalTab; });
    if (!file) { file = codeFiles[0]; modalTab = file.key; }
    document.getElementById('code-file').textContent = file.path || file.file;
    document.getElementById('code-body').textContent = file.content;
  }

  function openModal() {
    modalOpen = true;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    refreshCode();
  }

  function closeModal() {
    modalOpen = false;
    modal.hidden = true;
    document.body.style.overflow = '';
  }

  function currentCodeFile() {
    return codeFiles.find(function (f) { return f.key === modalTab; }) || codeFiles[0];
  }

  function copyCurrent() {
    const file = currentCodeFile();
    if (!file) return;
    copyText(file.content).then(function (ok) {
      toast(ok ? '已复制 ' + file.label : '复制失败，请手动选择');
    });
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    ta.remove();
    return ok;
  }

  function downloadCurrent() {
    const file = currentCodeFile();
    if (!file) return;
    downloadBlob(new Blob([file.content], { type: 'text/plain;charset=utf-8' }), file.file);
    toast('已下载 ' + file.file);
  }

  /* ---------- misc ui ---------- */

  function toast(message) {
    const el = document.getElementById('toast');
    el.textContent = message;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 1900);
  }

  function enterFocus() {
    document.body.classList.add('focus');
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(function () { /* ignore */ });
    }
  }

  function exitFocus() {
    document.body.classList.remove('focus');
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(function () { /* ignore */ });
    }
  }

  /* ---------- wiring ---------- */

  const BUILD = '4';

  function hardReload() {
    try {
      const url = new URL(location.href);
      url.searchParams.set('r', String(Date.now()));
      location.replace(url.toString());
    } catch (err) {
      location.reload();
    }
  }

  function checkBuild() {
    const tag = document.getElementById('build-tag');
    if (tag) tag.textContent = 'build ' + BUILD;

    const genVersion = (window.LunchCodeGen && window.LunchCodeGen.version) || '';
    if (genVersion !== BUILD) {
      const warn = document.getElementById('build-warn');
      if (warn) warn.hidden = false;
      const btn = document.getElementById('btn-reload');
      if (btn) btn.addEventListener('click', hardReload);
    }
  }

  function init() {
    checkBuild();
    renderPresets();
    syncControls();
    bindControls();

    document.getElementById('btn-export').addEventListener('click', openModal);
    document.getElementById('btn-png').addEventListener('click', exportPng);
    document.getElementById('btn-copy').addEventListener('click', copyCurrent);
    document.getElementById('btn-dl').addEventListener('click', downloadCurrent);

    document.getElementById('btn-focus').addEventListener('click', function () {
      if (document.body.classList.contains('focus')) exitFocus();
      else enterFocus();
    });

    const watchEl = document.querySelector('.watch');
    const shapeBtn = document.getElementById('btn-shape');
    const ICON_CIRCLE = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.6" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
    const ICON_SQUARE = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="3" width="10" height="10" rx="2.2" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';

    shapeBtn.addEventListener('click', function () {
      const round = watchEl.classList.toggle('is-round');
      shapeBtn.innerHTML = (round ? ICON_SQUARE + '方形预览' : ICON_CIRCLE + '圆形预览');
      toast(round ? '圆形预览：靠近边缘的内容会被裁切' : '方形预览：完整显示表盘布局');
    });

    document.getElementById('btn-reset').addEventListener('click', function () {
      state = Object.assign({}, DEFAULTS);
      syncControls();
      saveState();
      if (modalOpen) refreshCode();
      toast('已恢复默认设计');
    });

    modal.querySelectorAll('[data-close]').forEach(function (el) {
      el.addEventListener('click', closeModal);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (modalOpen) closeModal();
        else if (document.body.classList.contains('focus')) exitFocus();
      }
    });

    document.addEventListener('fullscreenchange', function () {
      if (!document.fullscreenElement) document.body.classList.remove('focus');
    });

    window.addEventListener('resize', function () {
      setupCanvas();
    });

    setupCanvas();
    requestAnimationFrame(frame);

    if (location.hash.indexOf('round') >= 0) {
      watchEl.classList.add('is-round');
      shapeBtn.innerHTML = ICON_SQUARE + '方形预览';
    }

    if (location.hash.indexOf('#export') === 0) {
      const tab = location.hash.split('-')[1];
      if (tab) modalTab = tab;
      openModal();
    }
  }

  init();
})();
