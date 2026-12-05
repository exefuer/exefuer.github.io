/* ============================================================
   Lunch 表盘工坊 — editor shell (free canvas)
   ============================================================ */

(function () {
  'use strict';

  const STORAGE_KEY = 'lunch-face-studio-v2';
  const BUILD = '6';
  const SIZE = 320;

  const WIDGETS = {
    time: {
      label: '时间', preview: '12:00', kind: 'text', size: 86, font: 'segment',
      prefix: 'tv_time', x: 45, y: 116
    },
    battery: {
      label: '电量', preview: '86%', kind: 'text', size: 22, font: 'segment',
      prefix: 'tv_battery', x: 26, y: 24
    },
    steps: {
      label: '步数', preview: '6432', kind: 'text', size: 22, font: 'segment',
      prefix: 'tv_steps', x: 196, y: 24
    },
    date: {
      label: '日期', preview: '12-05', kind: 'text', size: 22, font: 'segment',
      prefix: 'tv_date', x: 26, y: 278
    },
    week: {
      label: '星期', preview: 'SAT', kind: 'text', size: 19, font: 'mono',
      prefix: 'tv_week', x: 236, y: 280
    },
    text: {
      label: '文本', preview: 'Aa', kind: 'text', size: 26, font: 'sans',
      prefix: 'tv_text', x: 120, y: 148, text: 'LUNCH'
    },
    batteryIcon: {
      label: '电量图标', preview: '◫', kind: 'icon', size: 22,
      prefix: 'iv_battery', x: 8, y: 20,
      svg: '<svg viewBox="0 0 24 24" width="18" height="18"><rect x="2" y="7" width="16.5" height="10" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="4.5" y="9.5" width="9" height="5" rx="1" fill="currentColor"/><rect x="20" y="10" width="2.4" height="4" rx="1" fill="currentColor"/></svg>'
    },
    stepsIcon: {
      label: '步数图标', preview: '⚡', kind: 'icon', size: 22,
      prefix: 'iv_steps', x: 176, y: 20,
      svg: '<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="14" cy="4.4" r="2.2" fill="currentColor"/><path d="M13.4 7.6l-1.6 5.4M13.4 8.6l4 1.4M13.2 9.2l-4.4 1.2M11.8 13l3.4 2.2 1 4M11.8 13l-3.8 1.8-1.4 3.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    },
    ornament: {
      label: '装饰', preview: '✦', kind: 'ornament', size: 58,
      prefix: 'iv_ornament', x: 236, y: 74, variant: 'astro'
    },
    line: {
      label: '分割线', preview: '▬', kind: 'line', size: 2, length: 268,
      prefix: 'v_line', x: 26, y: 64
    }
  };

  const DEFAULTS = {
    name: '未命名表盘',
    fg: '#FFFFFF',
    bg: { type: 'solid', color: '#000000', color2: '#141414', angle: 135, image: null },
    widgets: [],
    hour24: true,
    showSeconds: false,
    battery: 86,
    charging: false,
    steps: 6432
  };

  const canvas = document.getElementById('face');
  const ctx = canvas.getContext('2d');
  const inspector = document.getElementById('inspector-body');
  const modal = document.getElementById('modal');
  const emptyHint = document.getElementById('empty-hint');

  let state = loadState();
  let selectedId = null;
  let dpr = 1;
  let drag = null;
  let guides = { v: false, h: false };
  let modalOpen = false;
  let modalTab = 'config';
  let codeFiles = [];
  let toastTimer = null;
  let saveTimer = null;
  let commitTimer = null;

  const history = [];
  let historyIndex = -1;

  /* ---------- storage ---------- */

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function normalize(raw) {
    const s = Object.assign({}, DEFAULTS, raw || {});
    s.bg = Object.assign({}, DEFAULTS.bg, s.bg || {});
    s.widgets = Array.isArray(s.widgets) ? s.widgets : [];
    s.widgets.forEach(function (w) {
      w.x = Number(w.x) || 0;
      w.y = Number(w.y) || 0;
      w.size = Number(w.size) || 20;
      if (w.color === undefined) w.color = '';
      if (w.tracking === undefined) w.tracking = 0;
      if (w.weight === undefined) w.weight = 400;
    });
    return s;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return normalize(JSON.parse(raw));
    } catch (err) { /* ignore */ }
    return normalize({});
  }

  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (err) {
        toast('保存失败：本地存储空间不足');
      }
    }, 200);
  }

  /* ---------- history ---------- */

  function commit() {
    const snap = JSON.stringify(state);
    if (history[historyIndex] === snap) return;
    history.splice(historyIndex + 1);
    history.push(snap);
    historyIndex = history.length - 1;
    if (history.length > 80) { history.shift(); historyIndex--; }
    save();
  }

  function scheduleCommit() {
    clearTimeout(commitTimer);
    commitTimer = setTimeout(commit, 350);
  }

  function applySnapshot(snap) {
    state = normalize(JSON.parse(snap));
    if (selectedId && !state.widgets.some(function (w) { return w.id === selectedId; })) {
      selectedId = null;
    }
    syncUI();
  }

  function undo() {
    clearTimeout(commitTimer);
    if (historyIndex > 0) {
      historyIndex--;
      applySnapshot(history[historyIndex]);
    }
  }

  function redo() {
    clearTimeout(commitTimer);
    if (historyIndex < history.length - 1) {
      historyIndex++;
      applySnapshot(history[historyIndex]);
    }
  }

  /* ---------- helpers ---------- */

  function selected() {
    return state.widgets.find(function (w) { return w.id === selectedId; }) || null;
  }

  function measureWidget(w) {
    return LunchFace.measure(ctx, w, state, new Date());
  }

  function toDesign(ev) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - r.left) / r.width * SIZE,
      y: (ev.clientY - r.top) / r.height * SIZE
    };
  }

  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

  function nextId(prefix) {
    let n = 1;
    const used = state.widgets.map(function (w) { return w.id; });
    while (used.indexOf(prefix + '_' + n) >= 0) n++;
    return prefix + '_' + n;
  }

  function labelOf(w) {
    return (WIDGETS[w.type] || {}).label || w.type;
  }

  /* ---------- widgets ---------- */

  function addWidget(type, x, y, centered) {
    const def = WIDGETS[type];
    if (!def) return;
    const w = {
      id: nextId(def.prefix),
      type: type,
      x: 0,
      y: 0,
      size: def.size,
      font: def.font || 'sans',
      weight: 400,
      tracking: 0,
      color: ''
    };
    if (type === 'text') w.text = def.text;
    if (type === 'line') { w.length = def.length; w.font = undefined; }
    if (type === 'ornament') w.variant = 'astro';

    const m = LunchFace.measure(ctx, w, state, new Date());
    if (typeof x === 'number' && typeof y === 'number') {
      w.x = Math.round(centered ? x - m.w / 2 : x);
      w.y = Math.round(centered ? y - m.h / 2 : y);
    } else {
      w.x = Math.round(160 - m.w / 2);
      w.y = Math.round(160 - m.h / 2);
    }
    w.x = clamp(w.x, -m.w + 12, SIZE - 12);
    w.y = clamp(w.y, -m.h + 12, SIZE - 12);

    state.widgets.push(w);
    selectedId = w.id;
    syncUI();
    commit();
  }

  function deleteSelected() {
    const w = selected();
    if (!w) return;
    state.widgets = state.widgets.filter(function (x) { return x.id !== w.id; });
    selectedId = null;
    syncUI();
    commit();
  }

  function duplicateSelected() {
    const w = selected();
    if (!w) return;
    const copy = clone(w);
    copy.id = nextId((WIDGETS[w.type] || {}).prefix || 'w');
    copy.x += 8;
    copy.y += 8;
    state.widgets.push(copy);
    selectedId = copy.id;
    syncUI();
    commit();
  }

  function layer(dir) {
    const w = selected();
    if (!w) return;
    const i = state.widgets.indexOf(w);
    const last = state.widgets.length - 1;
    let target = i;
    if (dir === 'up') target = Math.min(last, i + 1);
    if (dir === 'down') target = Math.max(0, i - 1);
    if (dir === 'front') target = last;
    if (dir === 'back') target = 0;
    if (target === i) return;
    state.widgets.splice(i, 1);
    state.widgets.splice(target, 0, w);
    syncUI();
    commit();
  }

  /* ---------- hit test ---------- */

  function hitTest(pt) {
    const now = new Date();
    for (let i = state.widgets.length - 1; i >= 0; i--) {
      const w = state.widgets[i];
      const m = LunchFace.measure(ctx, w, state, now);
      if (pt.x >= w.x - 2 && pt.x <= w.x + m.w + 2 && pt.y >= w.y - 2 && pt.y <= w.y + m.h + 2) {
        return w;
      }
    }
    return null;
  }

  /* ---------- canvas ---------- */

  function setupCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(SIZE * dpr);
    canvas.height = Math.round(SIZE * dpr);
  }

  function frame(ts) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const now = new Date();
    LunchFace.draw(ctx, state, now, ts / 1000);

    if (guides.v) {
      ctx.save();
      ctx.strokeStyle = 'rgba(216,255,69,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(SIZE / 2, 0);
      ctx.lineTo(SIZE / 2, SIZE);
      ctx.stroke();
      ctx.restore();
    }
    if (guides.h) {
      ctx.save();
      ctx.strokeStyle = 'rgba(216,255,69,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, SIZE / 2);
      ctx.lineTo(SIZE, SIZE / 2);
      ctx.stroke();
      ctx.restore();
    }

    const w = selected();
    if (w) {
      const m = LunchFace.measure(ctx, w, state, now);
      ctx.save();
      ctx.strokeStyle = '#d8ff45';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(w.x - 0.5, w.y - 0.5, m.w + 1, m.h + 1);
      ctx.restore();
    }

    requestAnimationFrame(frame);
  }

  function snap(w, x, y) {
    const m = LunchFace.measure(ctx, w, state, new Date());
    let sx = Math.round(x);
    let sy = Math.round(y);
    const vGuide = Math.abs(x + m.w / 2 - SIZE / 2) <= 4;
    const hGuide = Math.abs(y + m.h / 2 - SIZE / 2) <= 4;
    if (vGuide) sx = Math.round(SIZE / 2 - m.w / 2);
    if (hGuide) sy = Math.round(SIZE / 2 - m.h / 2);
    guides.v = vGuide;
    guides.h = hGuide;
    return { x: sx, y: sy };
  }

  function bindCanvas() {
    canvas.addEventListener('pointerdown', function (e) {
      const pt = toDesign(e);
      const hit = hitTest(pt);
      if (!hit) {
        selectedId = null;
        syncInspector();
        return;
      }
      selectedId = hit.id;
      syncInspector();
      const m = measureWidget(hit);
      drag = { id: hit.id, dx: pt.x - hit.x, dy: pt.y - hit.y, moved: false };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      canvas.style.cursor = 'grabbing';
      e.preventDefault();
    });

    canvas.addEventListener('pointermove', function (e) {
      if (!drag) {
        const pt = toDesign(e);
        canvas.style.cursor = hitTest(pt) ? 'move' : 'default';
        return;
      }
      const w = state.widgets.find(function (x) { return x.id === drag.id; });
      if (!w) return;
      const pt = toDesign(e);
      const pos = snap(w, pt.x - drag.dx, pt.y - drag.dy);
      const m = LunchFace.measure(ctx, w, state, new Date());
      w.x = clamp(pos.x, -m.w + 12, SIZE - 12);
      w.y = clamp(pos.y, -m.h + 12, SIZE - 12);
      drag.moved = true;
      syncPositionFields();
    });

    canvas.addEventListener('pointerup', function (e) {
      if (!drag) return;
      if (drag.moved) commit();
      drag = null;
      guides.v = false;
      guides.h = false;
      canvas.style.cursor = 'move';
      try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });

    canvas.addEventListener('pointercancel', function () {
      drag = null;
      guides.v = false;
      guides.h = false;
    });

    canvas.addEventListener('pointerleave', function () {
      if (!drag) canvas.style.cursor = 'default';
    });
  }

  /* ---------- palette ---------- */

  function renderPalette() {
    const wrap = document.getElementById('palette');
    wrap.innerHTML = '';
    Object.keys(WIDGETS).forEach(function (type) {
      const def = WIDGETS[type];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'palette-item';
      btn.dataset.type = type;

      const glyph = document.createElement('span');
      glyph.className = 'palette-glyph palette-glyph-' + type;
      if (def.svg) glyph.innerHTML = def.svg;
      else glyph.textContent = def.preview;

      const label = document.createElement('span');
      label.className = 'palette-label';
      label.textContent = def.label;

      btn.appendChild(glyph);
      btn.appendChild(label);
      bindPaletteDrag(btn, type);
      wrap.appendChild(btn);
    });
  }

  function bindPaletteDrag(btn, type) {
    btn.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      const startX = e.clientX;
      const startY = e.clientY;
      let moved = false;

      const ghost = document.createElement('div');
      ghost.className = 'drag-ghost';
      ghost.textContent = WIDGETS[type].label;
      ghost.style.left = e.clientX + 'px';
      ghost.style.top = e.clientY + 'px';
      document.body.appendChild(ghost);

      function onMove(ev) {
        if (Math.abs(ev.clientX - startX) + Math.abs(ev.clientY - startY) > 3) moved = true;
        ghost.style.left = ev.clientX + 'px';
        ghost.style.top = ev.clientY + 'px';
      }

      function onUp(ev) {
        window.removeEventListener('pointermove', onMove);
        ghost.remove();
        const r = canvas.getBoundingClientRect();
        const inside = ev.clientX >= r.left && ev.clientX <= r.right &&
          ev.clientY >= r.top && ev.clientY <= r.bottom;
        if (!moved) {
          addWidget(type);
        } else if (inside) {
          const p = toDesign(ev);
          addWidget(type, p.x, p.y, true);
        }
      }

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp, { once: true });
    });
  }

  /* ---------- inspector ---------- */

  function segControl(prop, options, value) {
    return '<div class="seg seg-sm" data-seg="' + prop + '">' +
      options.map(function (o) {
        return '<button type="button" data-value="' + o.value + '"' +
          (o.value === value ? ' class="is-active"' : '') + '>' + o.label + '</button>';
      }).join('') + '</div>';
  }

  function numberField(prop, label, value, min, max) {
    return '<label class="num-field"><span>' + label + '</span>' +
      '<input type="number" data-prop="' + prop + '" value="' + Math.round(value) + '" min="' + min + '" max="' + max + '"></label>';
  }

  function renderEmptyInspector() {
    return '' +
      '<div class="insp-head">' +
        '<div><div class="insp-type">画布</div><div class="insp-name">320 × 320 dp</div></div>' +
      '</div>' +
      '<div class="insp-section">' +
        '<div class="insp-label">表盘名称</div>' +
        '<input class="text-input" type="text" maxlength="18" id="insp-name" value="' + escapeAttr(state.name) + '">' +
      '</div>' +
      '<div class="insp-section">' +
        '<div class="insp-row insp-row-stat">' +
          '<div><span class="stat-num">' + state.widgets.length + '</span><span class="stat-label">控件</span></div>' +
          '<div><span class="stat-num">320</span><span class="stat-label">画布宽</span></div>' +
          '<div><span class="stat-num">320</span><span class="stat-label">画布高</span></div>' +
        '</div>' +
      '</div>' +
      '<p class="insp-empty">在画布上选中控件，这里会显示位置、字体、颜色等属性。<br>也可以直接把左侧组件拖到画布上。</p>';
  }

  function renderWidgetInspector(w) {
    const def = WIDGETS[w.type] || { label: w.type };
    const kind = def.kind;
    let html = '' +
      '<div class="insp-head">' +
        '<div><div class="insp-type">' + def.label + '</div><div class="insp-name">' + w.id + '</div></div>' +
        '<div class="insp-actions">' +
          '<button class="icon-btn" type="button" data-act="duplicate" title="复制 (Ctrl+D)">⧉</button>' +
          '<button class="icon-btn" type="button" data-act="delete" title="删除 (Delete)">✕</button>' +
        '</div>' +
      '</div>' +
      '<div class="insp-section">' +
        '<div class="insp-label">位置</div>' +
        '<div class="insp-row">' +
          numberField('x', 'X', w.x, -200, 400) +
          numberField('y', 'Y', w.y, -200, 400) +
        '</div>' +
      '</div>' +
      '<div class="insp-section">' +
        '<div class="insp-label">层级</div>' +
        '<div class="layer-row">' +
          '<button type="button" class="btn btn-mini" data-act="back">置底</button>' +
          '<button type="button" class="btn btn-mini" data-act="down">下移</button>' +
          '<button type="button" class="btn btn-mini" data-act="up">上移</button>' +
          '<button type="button" class="btn btn-mini" data-act="front">置顶</button>' +
        '</div>' +
      '</div>';

    if (kind === 'text') {
      const isSeg = w.font === 'segment';
      html += '<div class="insp-section"><div class="insp-label">字体</div>' +
        segControl('font', [
          { value: 'segment', label: '七段' },
          { value: 'mono', label: '等宽' },
          { value: 'sans', label: '无衬线' },
          { value: 'serif', label: '衬线' }
        ], w.font) + '</div>';

      if (!isSeg) {
        html += '<div class="insp-section"><div class="insp-label">字重</div>' +
          segControl('weight', [
            { value: '300', label: '细' },
            { value: '400', label: '常规' },
            { value: '600', label: '中粗' },
            { value: '700', label: '粗' }
          ], String(w.weight || 400)) + '</div>';
      }

      html += '<div class="insp-section">' +
        '<div class="field-head"><span>字号</span><span class="field-val" id="size-val">' + Math.round(w.size) + 'px</span></div>' +
        '<input type="range" data-prop="size" min="8" max="150" step="1" value="' + Math.round(w.size) + '">' +
        '</div>';

      if (!isSeg) {
        html += '<div class="insp-section">' +
          '<div class="field-head"><span>字距</span><span class="field-val" id="tracking-val">' + (w.tracking || 0) + 'px</span></div>' +
          '<input type="range" data-prop="tracking" min="0" max="16" step="0.5" value="' + (w.tracking || 0) + '">' +
          '</div>';
      }

      if (w.type === 'text') {
        html += '<div class="insp-section"><div class="insp-label">内容</div>' +
          '<input class="text-input" type="text" data-prop="text" value="' + escapeAttr(w.text || '') + '" maxlength="24">' +
          '</div>';
      }

      if (w.type === 'time') {
        html += '<div class="insp-section"><div class="insp-label">时间格式</div>' +
          '<div class="switch-list">' +
            '<label class="switch-row"><span class="switch-label">24 小时制</span>' +
              '<input type="checkbox" data-prop="hour24"' + (state.hour24 ? ' checked' : '') + '>' +
              '<span class="switch-track"><span class="switch-knob"></span></span></label>' +
            '<label class="switch-row"><span class="switch-label">显示秒</span>' +
              '<input type="checkbox" data-prop="showSeconds"' + (state.showSeconds ? ' checked' : '') + '>' +
              '<span class="switch-track"><span class="switch-knob"></span></span></label>' +
          '</div></div>';
      }
    }

    if (kind === 'icon' || kind === 'ornament') {
      html += '<div class="insp-section">' +
        '<div class="field-head"><span>尺寸</span><span class="field-val" id="size-val">' + Math.round(w.size) + 'px</span></div>' +
        '<input type="range" data-prop="size" min="10" max="120" step="1" value="' + Math.round(w.size) + '">' +
        '</div>';
    }

    if (kind === 'ornament') {
      html += '<div class="insp-section"><div class="insp-label">样式</div>' +
        segControl('variant', [
          { value: 'astro', label: '太空人' },
          { value: 'ring', label: '星环' }
        ], w.variant || 'astro') + '</div>';
    }

    if (kind === 'line') {
      html += '<div class="insp-section">' +
        '<div class="field-head"><span>长度</span><span class="field-val" id="len-val">' + Math.round(w.length) + 'px</span></div>' +
        '<input type="range" data-prop="length" min="10" max="320" step="1" value="' + Math.round(w.length) + '">' +
        '</div>' +
        '<div class="insp-section">' +
        '<div class="field-head"><span>粗细</span><span class="field-val" id="thick-val">' + Math.round(w.size) + 'px</span></div>' +
        '<input type="range" data-prop="size" min="1" max="24" step="1" value="' + Math.round(w.size) + '">' +
        '</div>';
    }

    html += '<div class="insp-section"><div class="insp-label">颜色</div>' +
      '<div class="color-line">' +
        '<input type="color" data-prop="colorInput" value="' + (w.color || state.fg) + '"' + (w.color ? '' : ' disabled') + '>' +
        '<label class="check-line"><input type="checkbox" data-prop="inheritColor"' + (w.color ? '' : ' checked') + '> 跟随前景色</label>' +
      '</div></div>';

    return html;
  }

  function escapeAttr(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  function syncInspector() {
    const w = selected();
    inspector.innerHTML = w ? renderWidgetInspector(w) : renderEmptyInspector();
    bindInspector(w);
  }

  function bindInspector(w) {
    const nameInput = document.getElementById('insp-name');
    if (nameInput) {
      nameInput.addEventListener('input', function () {
        state.name = nameInput.value;
        updateStageName();
        scheduleCommit();
      });
    }

    inspector.querySelectorAll('[data-act]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const act = btn.dataset.act;
        if (act === 'delete') deleteSelected();
        else if (act === 'duplicate') duplicateSelected();
        else if (act) layer(act);
      });
    });

    inspector.querySelectorAll('[data-seg]').forEach(function (seg) {
      const prop = seg.dataset.seg;
      seg.querySelectorAll('button').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const value = btn.dataset.value;
          if (prop === 'weight') w.weight = Number(value);
          else w[prop] = value;
          syncInspector();
          scheduleCommit();
        });
      });
    });

    inspector.querySelectorAll('input[data-prop]').forEach(function (el) {
      const prop = el.dataset.prop;
      if (prop === 'inheritColor') {
        el.addEventListener('change', function () {
          if (el.checked) w.color = '';
          else w.color = state.fg;
          syncInspector();
          scheduleCommit();
        });
        return;
      }
      if (prop === 'colorInput') {
        el.addEventListener('input', function () {
          w.color = el.value;
          scheduleCommit();
        });
        return;
      }
      if (prop === 'hour24' || prop === 'showSeconds') {
        el.addEventListener('change', function () {
          state[prop] = el.checked;
          scheduleCommit();
        });
        return;
      }
      el.addEventListener('input', function () {
        let value = el.type === 'checkbox' ? el.checked : el.value;
        if (el.type === 'range' || el.type === 'number') value = Number(value);
        if (prop === 'text') w.text = String(value);
        else if (prop === 'x' || prop === 'y') w[prop] = Math.round(value);
        else if (prop === 'size' || prop === 'length' || prop === 'tracking') w[prop] = value;
        else state[prop] = value;

        if (prop === 'size') {
          const el2 = document.getElementById('size-val');
          if (el2) el2.textContent = Math.round(w.size) + 'px';
        }
        if (prop === 'tracking') {
          const el2 = document.getElementById('tracking-val');
          if (el2) el2.textContent = w.tracking + 'px';
        }
        scheduleCommit();
      });
    });
  }

  function syncPositionFields() {
    const w = selected();
    if (!w) return;
    const x = inspector.querySelector('input[data-prop="x"]');
    const y = inspector.querySelector('input[data-prop="y"]');
    if (x) x.value = Math.round(w.x);
    if (y) y.value = Math.round(w.y);
  }

  /* ---------- background ---------- */

  function syncBackgroundUI() {
    const bg = state.bg;
    document.querySelectorAll('#bg-type-seg button').forEach(function (b) {
      b.classList.toggle('is-active', b.dataset.value === bg.type);
    });
    document.getElementById('bg-color').value = bg.color || '#000000';
    document.getElementById('bg-color2').value = bg.color2 || '#141414';
    document.getElementById('fg-color').value = state.fg;
    document.getElementById('bg-color-hex').textContent = String(bg.color || '#000000').toUpperCase();
    document.getElementById('bg-color2-hex').textContent = String(bg.color2 || '#141414').toUpperCase();
    document.getElementById('fg-color-hex').textContent = String(state.fg).toUpperCase();
    document.getElementById('bg-c2-wrap').style.display = bg.type === 'gradient' ? 'flex' : 'none';
    document.getElementById('bg-colors').classList.toggle('two', bg.type !== 'gradient');
    document.getElementById('bg-angle-field').style.display = bg.type === 'gradient' ? 'block' : 'none';
    document.getElementById('bg-image-field').style.display = bg.type === 'image' ? 'block' : 'none';
    document.getElementById('bg-angle').value = bg.angle || 135;
    document.getElementById('bg-angle-val').textContent = (bg.angle || 135) + '°';
    document.getElementById('bg-image-name').textContent = bg.image ? '已选择' : '未选择';
  }

  function bindBackground() {
    document.querySelectorAll('#bg-type-seg button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.bg.type = btn.dataset.value;
        syncBackgroundUI();
        scheduleCommit();
      });
    });

    document.getElementById('bg-color').addEventListener('input', function (e) {
      state.bg.color = e.target.value;
      document.getElementById('bg-color-hex').textContent = e.target.value.toUpperCase();
      scheduleCommit();
    });
    document.getElementById('bg-color2').addEventListener('input', function (e) {
      state.bg.color2 = e.target.value;
      document.getElementById('bg-color2-hex').textContent = e.target.value.toUpperCase();
      scheduleCommit();
    });
    document.getElementById('fg-color').addEventListener('input', function (e) {
      state.fg = e.target.value;
      document.getElementById('fg-color-hex').textContent = e.target.value.toUpperCase();
      scheduleCommit();
    });
    document.getElementById('bg-angle').addEventListener('input', function (e) {
      state.bg.angle = Number(e.target.value);
      document.getElementById('bg-angle-val').textContent = state.bg.angle + '°';
      scheduleCommit();
    });

    document.getElementById('btn-bg-image').addEventListener('click', function () {
      document.getElementById('bg-file').click();
    });
    document.getElementById('bg-file').addEventListener('change', function (e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        const img = new Image();
        img.onload = function () {
          const c = document.createElement('canvas');
          const max = 640;
          const k = Math.min(1, max / Math.max(img.width, img.height));
          c.width = Math.round(img.width * k);
          c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          state.bg.image = c.toDataURL('image/jpeg', 0.82);
          state.bg.type = 'image';
          syncBackgroundUI();
          scheduleCommit();
          toast('背景图已更新');
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    });
    document.getElementById('btn-bg-clear').addEventListener('click', function () {
      state.bg.image = null;
      state.bg.type = 'solid';
      syncBackgroundUI();
      scheduleCommit();
    });
  }

  /* ---------- data ---------- */

  function bindData() {
    const battery = document.getElementById('demo-battery');
    const steps = document.getElementById('demo-steps');
    const charging = document.getElementById('demo-charging');

    battery.value = state.battery;
    steps.value = state.steps;
    charging.checked = state.charging;
    document.getElementById('battery-val').textContent = Math.round(state.battery) + '%';
    document.getElementById('steps-val').textContent = Math.round(state.steps).toLocaleString('en-US');

    battery.addEventListener('input', function () {
      state.battery = Number(battery.value);
      document.getElementById('battery-val').textContent = Math.round(state.battery) + '%';
      scheduleCommit();
    });
    steps.addEventListener('input', function () {
      state.steps = Number(steps.value);
      document.getElementById('steps-val').textContent = Math.round(state.steps).toLocaleString('en-US');
      scheduleCommit();
    });
    charging.addEventListener('change', function () {
      state.charging = charging.checked;
      scheduleCommit();
    });
  }

  /* ---------- stage ---------- */

  function updateStageName() {
    document.getElementById('stage-name').textContent = state.name || '未命名表盘';
  }

  function syncEmptyHint() {
    emptyHint.style.display = state.widgets.length ? 'none' : 'flex';
  }

  function syncUI() {
    syncInspector();
    syncBackgroundUI();
    syncEmptyHint();
    updateStageName();
    document.getElementById('demo-battery').value = state.battery;
    document.getElementById('demo-steps').value = state.steps;
    document.getElementById('demo-charging').checked = state.charging;
    document.getElementById('battery-val').textContent = Math.round(state.battery) + '%';
    document.getElementById('steps-val').textContent = Math.round(state.steps).toLocaleString('en-US');
  }

  /* ---------- export png ---------- */

  function safeName(str) {
    return String(str || 'watchface').replace(/[\\/:*?"<>|]/g, '-').replace(/\s+/g, '-').slice(0, 24) || 'watchface';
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
    out.width = SIZE * scale;
    out.height = SIZE * scale;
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
    document.getElementById('code-file').textContent = file.path;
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

  function copyCurrent() {
    const file = currentCodeFile();
    if (!file) return;
    copyText(file.content).then(function (ok) {
      toast(ok ? '已复制 ' + file.label : '复制失败，请手动选择');
    });
  }

  function downloadCurrent() {
    const file = currentCodeFile();
    if (!file) return;
    downloadBlob(new Blob([file.content], { type: 'text/plain;charset=utf-8' }), file.file);
    toast('已下载 ' + file.file);
  }

  /* ---------- misc ---------- */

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

  /* ---------- keyboard ---------- */

  function bindKeyboard() {
    window.addEventListener('keydown', function (e) {
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;

      const meta = e.ctrlKey || e.metaKey;

      if (meta && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo(); else undo();
        return;
      }
      if (meta && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
      }
      if (meta && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        duplicateSelected();
        return;
      }
      if (e.key === 'Escape') {
        if (modalOpen) closeModal();
        else if (document.body.classList.contains('focus')) exitFocus();
        else { selectedId = null; syncUI(); }
        return;
      }
      if (!selectedId) return;

      const w = selected();
      if (!w) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteSelected();
        return;
      }

      const step = e.shiftKey ? 10 : 1;
      let dx = 0, dy = 0;
      if (e.key === 'ArrowLeft') dx = -step;
      else if (e.key === 'ArrowRight') dx = step;
      else if (e.key === 'ArrowUp') dy = -step;
      else if (e.key === 'ArrowDown') dy = step;
      if (dx || dy) {
        e.preventDefault();
        w.x += dx;
        w.y += dy;
        syncPositionFields();
        scheduleCommit();
      }
    });
  }

  /* ---------- init ---------- */

  function init() {
    checkBuild();
    renderPalette();
    bindCanvas();
    bindBackground();
    bindData();
    bindKeyboard();
    syncUI();
    commit();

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

    document.getElementById('btn-clear').addEventListener('click', function () {
      if (!state.widgets.length) return;
      state.widgets = [];
      selectedId = null;
      syncUI();
      commit();
      toast('画布已清空');
    });

    modal.querySelectorAll('[data-close]').forEach(function (el) {
      el.addEventListener('click', closeModal);
    });

    document.addEventListener('fullscreenchange', function () {
      if (!document.fullscreenElement) document.body.classList.remove('focus');
    });

    window.addEventListener('resize', setupCanvas);

    if (location.hash.indexOf('#export') === 0) {
      const tab = location.hash.split('-')[1];
      if (tab) modalTab = tab;
      openModal();
    }

    setupCanvas();
    requestAnimationFrame(frame);
  }

  init();
})();
