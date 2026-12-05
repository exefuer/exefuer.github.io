/* ============================================================
   Lunch 表盘工坊 - canvas renderer
   320 × 320 design space, free-positioned widgets.
   ============================================================ */

(function (global) {
  'use strict';

  const WEEK = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  const STACKS = {
    mono: '"SFMono-Regular", Consolas, "Courier New", monospace',
    sans: '"Segoe UI", "Helvetica Neue", "PingFang SC", "Microsoft YaHei", sans-serif',
    serif: 'Georgia, "Times New Roman", "Songti SC", serif'
  };

  const TEXT_TYPES = ['time', 'battery', 'steps', 'date', 'week', 'text'];

  /* ---------- colour ---------- */

  function hexToRgba(hex, alpha) {
    if (!hex || hex[0] !== '#') return 'rgba(255,255,255,' + alpha + ')';
    let h = hex.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + alpha + ')';
  }

  /* ---------- seven segment ---------- */

  function horizSeg(ctx, x0, x1, cy, t) {
    const b = t / 2;
    ctx.beginPath();
    ctx.moveTo(x0, cy);
    ctx.lineTo(x0 + b, cy - b);
    ctx.lineTo(x1 - b, cy - b);
    ctx.lineTo(x1, cy);
    ctx.lineTo(x1 - b, cy + b);
    ctx.lineTo(x0 + b, cy + b);
    ctx.closePath();
    ctx.fill();
  }

  function vertSeg(ctx, vx, y0, y1, t) {
    const b = t / 2;
    ctx.beginPath();
    ctx.moveTo(vx, y0);
    ctx.lineTo(vx + b, y0 + b);
    ctx.lineTo(vx + b, y1 - b);
    ctx.lineTo(vx, y1);
    ctx.lineTo(vx - b, y1 - b);
    ctx.lineTo(vx - b, y0 + b);
    ctx.closePath();
    ctx.fill();
  }

  const SEGMENTS = {
    '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc',
    '5': 'afgcd', '6': 'afgecd', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg'
  };

  function segMetrics(h) {
    return { h: h, w: h * 0.64, t: h * 0.115, gap: h * 0.055, colon: h * 0.17, dash: h * 0.27, percent: h * 0.34 };
  }

  function drawDigit(ctx, ch, x, y, m) {
    const on = SEGMENTS[ch];
    if (!on) return;
    const w = m.w, h = m.h, t = m.t;
    const g = t * 0.02;
    const half = h / 2;
    const xL = x + t / 2;
    const xR = x + w - t / 2;
    const yT = y + t / 2;
    const yB = y + h - t / 2;
    const hx0 = xL + g;
    const hx1 = xR - g;

    if (on.indexOf('a') >= 0) horizSeg(ctx, hx0, hx1, yT, t);
    if (on.indexOf('g') >= 0) horizSeg(ctx, hx0, hx1, y + half, t);
    if (on.indexOf('d') >= 0) horizSeg(ctx, hx0, hx1, yB, t);

    const topA = yT + g;
    const topB = y + half - t / 2 - g;
    const botA = y + half + t / 2 + g;
    const botB = yB - g;

    if (on.indexOf('f') >= 0) vertSeg(ctx, xL, topA, topB, t);
    if (on.indexOf('b') >= 0) vertSeg(ctx, xR, topA, topB, t);
    if (on.indexOf('e') >= 0) vertSeg(ctx, xL, botA, botB, t);
    if (on.indexOf('c') >= 0) vertSeg(ctx, xR, botA, botB, t);
  }

  function drawColon(ctx, cx, cy, m) {
    const s = m.t * 0.88;
    const dy = m.h * 0.175;
    ctx.fillRect(cx - s / 2, cy - dy - s / 2, s, s);
    ctx.fillRect(cx - s / 2, cy + dy - s / 2, s, s);
  }

  function drawDash(ctx, cx, cy, m) {
    horizSeg(ctx, cx - m.dash / 2, cx + m.dash / 2, cy, m.t * 0.9);
  }

  function drawPercent(ctx, cx, cy, m) {
    const r = m.h * 0.095;
    const dy = m.h * 0.21;
    const lw = Math.max(1, m.t * 0.62);
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = lw;
    ctx.beginPath(); ctx.arc(cx, cy - dy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy + dy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + r, cy - dy * 1.7); ctx.lineTo(cx - r, cy + dy * 1.7); ctx.stroke();
    ctx.restore();
  }

  function segTextWidth(str, m) {
    let w = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === ':') w += m.colon;
      else if (ch === '-') w += m.dash;
      else if (ch === '%') w += m.percent;
      else w += m.w;
      if (i < str.length - 1) w += m.gap;
    }
    return w;
  }

  // top-left anchored
  function drawSegText(ctx, str, left, top, m, color) {
    ctx.save();
    ctx.fillStyle = color;
    let x = left;
    const centerY = top + m.h / 2;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch >= '0' && ch <= '9') {
        drawDigit(ctx, ch, x, top, m);
        x += m.w + m.gap;
      } else if (ch === ':') {
        drawColon(ctx, x + m.colon / 2, centerY, m);
        x += m.colon + m.gap;
      } else if (ch === '-') {
        drawDash(ctx, x + m.dash / 2, centerY, m);
        x += m.dash + m.gap;
      } else if (ch === '%') {
        drawPercent(ctx, x + m.percent / 2, centerY, m);
        x += m.percent + m.gap;
      }
    }
    ctx.restore();
  }

  /* ---------- text ---------- */

  function fontString(w) {
    const weight = w.weight || 400;
    const stack = STACKS[w.font] || STACKS.sans;
    return weight + ' ' + w.size + 'px ' + stack;
  }

  function textWidth(ctx, text, w) {
    ctx.save();
    ctx.font = fontString(w);
    let width = 0;
    const chars = Array.from(text);
    for (let i = 0; i < chars.length; i++) width += ctx.measureText(chars[i]).width;
    width += (w.tracking || 0) * Math.max(0, chars.length - 1);
    ctx.restore();
    return width;
  }

  function drawText(ctx, text, x, top, w, color) {
    ctx.save();
    ctx.font = fontString(w);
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
      default: return '';
    }
  }

  /* ---------- measurement ---------- */

  function measure(ctx, w, state, date) {
    if (w.type === 'line') return { w: Math.max(1, w.length), h: Math.max(1, w.size) };
    if (w.type === 'batteryIcon' || w.type === 'stepsIcon' || w.type === 'ornament') {
      return { w: w.size, h: w.size };
    }
    const text = textOf(w, state, date);
    if (w.font === 'segment') {
      const m = segMetrics(w.size);
      return { w: segTextWidth(text, m), h: m.h };
    }
    return { w: textWidth(ctx, text, w), h: w.size * 1.02 };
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

    const text = textOf(w, state, date);
    if (!text) return;
    if (w.font === 'segment') {
      drawSegText(ctx, text, p.x, p.y, segMetrics(w.size), color);
    } else {
      drawText(ctx, text, p.x, p.y, w, color);
    }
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
    drawBackground: drawBackground,
    fontString: fontString,
    drawSegText: drawSegText,
    segMetrics: segMetrics
  };

})(window);
