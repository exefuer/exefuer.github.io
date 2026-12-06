/* ============================================================
   Lunch 表盘工坊 - canvas renderer
   320 × 320 design space, free-positioned widgets.
   ============================================================ */

(function (global) {
  'use strict';

  const WEEK = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  const STACK = '"Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
  const fontFamilies = new Map();

  // 上传的字体只注册到浏览器里做预览，不会被打进导出工程
  function registerFont(id, data) {
    if (!id || !data) return null;
    if (fontFamilies.has(id)) return fontFamilies.get(id);
    const family = 'LunchFont_' + String(id).replace(/[^a-zA-Z0-9_]/g, '');
    try {
      const face = new FontFace(family, 'url("' + data + '")');
      face.load().then(function (loaded) {
        try { document.fonts.add(loaded); } catch (err) { /* ignore */ }
      }).catch(function () { /* ignore */ });
    } catch (err) { /* ignore */ }
    fontFamilies.set(id, family);
    return family;
  }

  function familyOf(w, state) {
    if (!w.fontId) return null;
    const record = state.fonts && state.fonts[w.fontId];
    if (!record) return null;
    return registerFont(w.fontId, record.data);
  }

  const TEXT_TYPES = ['time', 'battery', 'steps', 'date', 'week', 'text', 'arc'];

  /* ---------- widget images ---------- */

  const widgetImageCache = new Map();

  function imageFor(src) {
    if (!src) return null;
    let rec = widgetImageCache.get(src);
    if (!rec) {
      rec = { img: new Image(), ready: false };
      rec.img.onload = function () { rec.ready = true; };
      rec.img.src = src;
      widgetImageCache.set(src, rec);
    }
    return rec.ready ? rec.img : null;
  }

  function drawImageBox(ctx, w, p) {
    const rec = imageFor(w.image);
    const box = Math.max(1, w.size);
    if (rec) {
      const iw = rec.naturalWidth || rec.width || 1;
      const ih = rec.naturalHeight || rec.height || 1;
      const k = Math.min(box / iw, box / ih);
      const dw = iw * k;
      const dh = ih * k;
      ctx.drawImage(rec, p.x + (box - dw) / 2, p.y + (box - dh) / 2, dw, dh);
      return;
    }
    // 还没上传图片时的占位
    ctx.save();
    ctx.strokeStyle = 'rgba(140,140,150,0.9)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    roundRect(ctx, p.x + 0.5, p.y + 0.5, box - 1, box - 1, Math.min(7, box * 0.18));
    ctx.stroke();
    ctx.setLineDash([]);
    const cx = p.x + box / 2;
    const cy = p.y + box / 2;
    ctx.fillStyle = 'rgba(140,140,150,0.9)';
    ctx.beginPath();
    ctx.arc(cx - box * 0.16, cy - box * 0.15, Math.max(1, box * 0.07), 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - box * 0.32, cy + box * 0.24);
    ctx.lineTo(cx - box * 0.02, cy - box * 0.08);
    ctx.lineTo(cx + box * 0.14, cy + box * 0.08);
    ctx.lineTo(cx + box * 0.26, cy - box * 0.02);
    ctx.lineTo(cx + box * 0.36, cy + box * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* ---------- colour ---------- */

  function hexToRgba(hex, alpha) {
    if (!hex || hex[0] !== '#') return 'rgba(255,255,255,' + alpha + ')';
    let h = hex.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + alpha + ')';
  }

  /* ---------- text ---------- */

  function fontString(w, state) {
    const family = familyOf(w, state);
    return '400 ' + w.size + 'px ' + (family ? '"' + family + '", ' : '') + STACK;
  }

  function textWidth(ctx, text, w, state) {
    ctx.save();
    ctx.font = fontString(w, state);
    let width = 0;
    const chars = Array.from(text);
    for (let i = 0; i < chars.length; i++) width += ctx.measureText(chars[i]).width;
    width += (w.tracking || 0) * Math.max(0, chars.length - 1);
    ctx.restore();
    return width;
  }

  function drawText(ctx, text, x, top, w, state, color) {
    ctx.save();
    ctx.font = fontString(w, state);
    ctx.fillStyle = color;
    ctx.textBaseline = 'top';
    let cx = x;
    const chars = Array.from(text);
    for (let i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], cx, top);
      cx += ctx.measureText(chars[i]).width + (w.tracking || 0);
    }
    ctx.restore();
  }

  // 弧形文字：一个字一个字摆到圆弧上
  function drawArcText(ctx, w, state, date, color) {
    const text = textOf(w, state, date);
    if (!text) return;
    const chars = Array.from(text);
    const p = widgetXY(ctx, w, state, date);
    const radius = Math.max(24, Number(w.radius) || 120);
    const down = w.dir === 'down';
    const dir = down ? -1 : 1;
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2 + (down ? -radius : radius);

    ctx.save();
    ctx.font = fontString(w, state);
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const widths = chars.map(function (ch) { return ctx.measureText(ch).width; });
    const tracking = w.tracking || 0;
    const total = widths.reduce(function (a, b) { return a + b; }, 0) + tracking * Math.max(0, chars.length - 1);
    const span = total / radius;

    let angle = down ? Math.PI / 2 + span / 2 : -Math.PI / 2 - span / 2;
    for (let i = 0; i < chars.length; i++) {
      const adv = (widths[i] + tracking) / radius;
      const mid = angle + dir * adv / 2;
      const px = cx + radius * Math.cos(mid);
      const py = cy + radius * Math.sin(mid);
      const rot = down ? mid - Math.PI / 2 : mid + Math.PI / 2;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rot);
      ctx.fillText(chars[i], 0, 0);
      ctx.restore();
      angle += dir * adv;
    }
    ctx.restore();
  }

  /* ---------- content ---------- */

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function timeString(date, state) {
    let h = date.getHours();
    if (!state.hour24) {
      h = h % 12;
      if (h === 0) h = 12;
    }
    const hh = state.hour24 ? pad2(h) : String(h);
    let s = hh + ':' + pad2(date.getMinutes());
    if (state.showSeconds) s += ':' + pad2(date.getSeconds());
    return s;
  }

  function textOf(w, state, date) {
    switch (w.type) {
      case 'time': return timeString(date, state);
      case 'battery': return Math.round(state.battery) + '%';
      case 'steps': return String(Math.max(0, Math.round(state.steps)));
      case 'date': return pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
      case 'week': return WEEK[date.getDay()];
      case 'text': return w.text || '';
      case 'arc': return w.isTime ? timeString(date, state) : (w.text || '');
      default: return '';
    }
  }

  /* ---------- 指针 ---------- */

  // 指针角度（0° = 12 点方向，顺时针）
  function handAngle(w, date) {
    const h = date.getHours() % 12;
    const m = date.getMinutes();
    const s = date.getSeconds();
    if (w.variant === 'hour') return (h + m / 60 + s / 3600) * 30;
    if (w.variant === 'minute') return (m + s / 60) * 6;
    return s * 6;
  }

  const HAND_BOX = 28; // 编辑器里指针的选中框大小

  function drawHand(ctx, w, p, date, color) {
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;
    const len = Math.max(8, Number(w.length) || 80);
    const thick = Math.max(1, Number(w.thick) || 4);
    const rad = (handAngle(w, date) - 90) * Math.PI / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = thick;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - cos * len * 0.16, cy - sin * len * 0.16);
    ctx.lineTo(cx + cos * len, cy + sin * len);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(2, thick * 0.6), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* ---------- measurement ---------- */

  function measure(ctx, w, state, date) {
    if (w.type === 'line') return { w: Math.max(1, w.length), h: Math.max(1, w.size) };
    if (w.type === 'hand') return { w: HAND_BOX, h: HAND_BOX };
    if (w.type === 'batteryIcon' || w.type === 'stepsIcon' || w.type === 'ornament' ||
        w.type === 'image') {
      return { w: w.size, h: w.size };
    }
    const text = textOf(w, state, date);
    return { w: textWidth(ctx, text, w, state), h: w.size * 1.02 };
  }

  /* ---------- glyphs ---------- */

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function drawBatteryGlyph(ctx, color, bg, level, charging, cx, cy, size) {
    const h = size * 0.62;
    const w = size * 1.28;
    const lw = Math.max(1.1, size * 0.075);
    const capW = Math.max(2, size * 0.14);
    const gap = Math.max(0.8, size * 0.05);
    const totalW = w + gap + capW;
    const x = cx - totalW / 2;
    const y = cy - h / 2;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw;

    roundRect(ctx, x + lw / 2, y + lw / 2, w - lw, h - lw, h * 0.32);
    ctx.stroke();

    const inset = lw + 1.3;
    const innerW = w - inset * 2;
    const pct = Math.max(0, Math.min(1, level / 100));
    const fillW = innerW * pct;
    if (fillW > 0.5) {
      roundRect(ctx, x + inset, y + inset, fillW, h - inset * 2, Math.min(2.2, (h - inset * 2) / 2));
      ctx.fill();
    }

    roundRect(ctx, x + w + gap, cy - h * 0.19, capW, h * 0.38, capW * 0.45);
    ctx.fill();

    if (charging) {
      const bx = x + w * 0.5;
      const by = y - h * 0.26;
      const bh = h * 1.52;
      const bw = bh * 0.5;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(bx + bw * 0.14, by);
      ctx.lineTo(bx + bw * 0.7, by);
      ctx.lineTo(bx + bw * 0.32, by + bh * 0.45);
      ctx.lineTo(bx + bw * 0.62, by + bh * 0.45);
      ctx.lineTo(bx + bw * 0.22, by + bh);
      ctx.lineTo(bx + bw * 0.34, by + bh * 0.57);
      ctx.lineTo(bx + bw * 0.02, by + bh * 0.57);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawStepsGlyph(ctx, color, cx, cy, size) {
    const u = size / 20;
    ctx.save();
    ctx.translate(cx - size / 2, cy - size / 2);
    ctx.scale(u, u);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath(); ctx.arc(11.7, 3.2, 2.9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(11.2, 6.4); ctx.lineTo(9.9, 11.9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(11.2, 7.5); ctx.lineTo(15.8, 8.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(11.2, 7.9); ctx.lineTo(6.2, 9.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(9.9, 11.9); ctx.lineTo(13.6, 14.1); ctx.lineTo(14.6, 17.7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(9.9, 11.9); ctx.lineTo(6.1, 13.5); ctx.lineTo(4.5, 17.5); ctx.stroke();
    ctx.restore();
  }

  function drawSparkle(ctx, x, y, r, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.32, y - r * 0.32);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x + r * 0.32, y + r * 0.32);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r * 0.32, y + r * 0.32);
    ctx.lineTo(x - r, y);
    ctx.lineTo(x - r * 0.32, y - r * 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // drawn in a 60 × 60 box centered on origin
  function drawAstroArt(ctx, color, bg, t) {
    ctx.save();
    ctx.rotate(Math.sin(t * 0.55) * 0.045);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.save();
    ctx.rotate(-0.3);
    ctx.strokeStyle = hexToRgba(color, 0.26);
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 5]);
    ctx.beginPath(); ctx.ellipse(0, 0, 29, 10, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    ctx.fillStyle = hexToRgba(color, 0.75);
    drawSparkle(ctx, -26, -11, 2.2, 0.8);
    drawSparkle(ctx, 24, 11, 1.6, 0.7);
    drawSparkle(ctx, -14, 15, 1.3, 0.6);

    ctx.strokeStyle = color;
    ctx.lineWidth = 1.3;
    roundRect(ctx, -9, 2, 4.2, 9, 1.5); ctx.stroke();

    roundRect(ctx, -5.6, 2.4, 11.2, 9.6, 3.2);
    ctx.fillStyle = bg; ctx.fill();
    ctx.stroke();

    ctx.beginPath(); ctx.moveTo(-5.6, 5); ctx.lineTo(-9.6, 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5.6, 5); ctx.lineTo(9, 7.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2.4, 12); ctx.lineTo(-3.8, 15); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(2.4, 12); ctx.lineTo(3.8, 15); ctx.stroke();

    ctx.beginPath(); ctx.arc(0, -3.8, 8.4, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();

    ctx.beginPath(); ctx.arc(1.3, -5, 5.4, 0, Math.PI * 2);
    ctx.fillStyle = bg; ctx.fill();

    ctx.beginPath(); ctx.arc(1.3, -5, 5.4, 3.5, 5.5);
    ctx.strokeStyle = hexToRgba(color, 0.8); ctx.lineWidth = 1.1; ctx.stroke();

    ctx.beginPath(); ctx.arc(0.2, -7.2, 1.3, Math.PI * 0.9, Math.PI * 1.6);
    ctx.strokeStyle = hexToRgba(color, 0.95); ctx.lineWidth = 1; ctx.stroke();

    ctx.beginPath(); ctx.moveTo(3, -11.8); ctx.lineTo(3.9, -14.6);
    ctx.strokeStyle = color; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.beginPath(); ctx.arc(4.1, -15.2, 1, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();

    ctx.restore();
  }

  function drawRingArt(ctx, color, bg, t) {
    ctx.save();
    ctx.rotate(-0.26);
    ctx.strokeStyle = hexToRgba(color, 0.55);
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(0, 0, 20, 6.6, 0, 0, Math.PI * 2); ctx.stroke();

    ctx.beginPath(); ctx.arc(0, 0, 6.6, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();

    ctx.strokeStyle = hexToRgba(bg, 0.55);
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.ellipse(0, 0, 20, 6.6, 0, 0.15, Math.PI - 0.15); ctx.stroke();

    ctx.beginPath(); ctx.arc(16.6, -3.1, 1.7, 0, Math.PI * 2);
    ctx.fillStyle = hexToRgba(color, 0.9); ctx.fill();
    ctx.restore();
  }

  /* ---------- background ---------- */

  const imageCache = new Map();

  function getImage(src) {
    let img = imageCache.get(src);
    if (!img) {
      img = new Image();
      img.src = src;
      imageCache.set(src, img);
    }
    return img;
  }

  function drawCover(ctx, img, x, y, w, h) {
    const iw = img.naturalWidth || img.width;
    const ih = img.naturalHeight || img.height;
    const scale = Math.max(w / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  }

  function drawBackground(ctx, state, W, H) {
    const bg = state.bg || { type: 'solid', color: '#000000' };
    if (bg.type === 'image' && bg.image) {
      const img = getImage(bg.image);
      if (img.complete && img.naturalWidth) {
        drawCover(ctx, img, 0, 0, W, H);
        return;
      }
      ctx.fillStyle = bg.color || '#000000';
      ctx.fillRect(0, 0, W, H);
      return;
    }
    if (bg.type === 'gradient') {
      const a = (bg.angle || 0) * Math.PI / 180;
      const r = Math.max(W, H) / 2;
      const dx = Math.cos(a) * r;
      const dy = Math.sin(a) * r;
      const g = ctx.createLinearGradient(W / 2 - dx, H / 2 - dy, W / 2 + dx, H / 2 + dy);
      g.addColorStop(0, bg.color || '#000000');
      g.addColorStop(1, bg.color2 || '#111111');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      return;
    }
    ctx.fillStyle = (bg && bg.color) || '#000000';
    ctx.fillRect(0, 0, W, H);
  }

  /* ---------- widgets ---------- */

  function baseColor(w, state) {
    return w.color || state.fg;
  }

  function dims(state) {
    const c = state.canvas || {};
    return {
      w: Math.max(80, Number(c.w) || 320),
      h: Math.max(80, Number(c.h) || 320)
    };
  }

  function widgetXY(ctx, w, state, date) {
    const d = dims(state);
    const m = measure(ctx, w, state, date);
    let x = w.x;
    let y = w.y;
    if (w.align && w.align.indexOf('h') >= 0) x = (d.w - m.w) / 2;
    if (w.align && w.align.indexOf('v') >= 0) y = (d.h - m.h) / 2;
    return { x: x, y: y, w: m.w, h: m.h };
  }

  function drawWidget(ctx, w, state, date, now) {
    const color = baseColor(w, state);
    const bgSolid = (state.bg && state.bg.color) || '#000000';
    const p = widgetXY(ctx, w, state, date);

    if (w.type === 'line') {
      ctx.save();
      ctx.fillStyle = color;
      ctx.fillRect(p.x, p.y, Math.max(1, w.length), Math.max(1, w.size));
      ctx.restore();
      return;
    }

    if (w.type === 'batteryIcon') {
      drawBatteryGlyph(ctx, color, bgSolid, state.battery, state.charging, p.x + w.size / 2, p.y + w.size / 2, w.size);
      return;
    }

    if (w.type === 'stepsIcon') {
      drawStepsGlyph(ctx, color, p.x + w.size / 2, p.y + w.size / 2, w.size);
      return;
    }

    if (w.type === 'ornament') {
      ctx.save();
      ctx.translate(p.x + w.size / 2, p.y + w.size / 2);
      const k = w.size / 60;
      ctx.scale(k, k);
      if (w.variant === 'ring') drawRingArt(ctx, color, bgSolid, now);
      else drawAstroArt(ctx, color, bgSolid, now);
      ctx.restore();
      return;
    }

    if (w.type === 'image') {
      drawImageBox(ctx, w, p);
      return;
    }

    if (w.type === 'arc') {
      drawArcText(ctx, w, state, date, color);
      return;
    }

    if (w.type === 'hand') {
      drawHand(ctx, w, p, date, color);
      return;
    }

    const text = textOf(w, state, date);
    if (!text) return;
    drawText(ctx, text, p.x, p.y, w, state, color);
  }

  function draw(ctx, state, date, now) {
    const d = dims(state);
    ctx.save();
    drawBackground(ctx, state, d.w, d.h);
    const widgets = state.widgets || [];
    for (let i = 0; i < widgets.length; i++) {
      drawWidget(ctx, widgets[i], state, date, now || 0);
    }
    ctx.restore();
  }

  global.LunchFace = {
    TEXT_TYPES: TEXT_TYPES,
    dims: dims,
    draw: draw,
    measure: measure,
    widgetXY: widgetXY,
    textOf: textOf,
    timeString: timeString,
    handAngle: handAngle,
    drawBackground: drawBackground,
    fontString: fontString,
    registerFont: registerFont,
    familyOf: familyOf
  };

})(window);
