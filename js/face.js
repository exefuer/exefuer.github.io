/* ============================================================
   Lunch 表盘工坊 - watch face renderer
   320 × 320 design space, pure canvas, no dependencies.
   ============================================================ */

(function (global) {
  'use strict';

  const SIZE = 320;
  const RULE_TOP = 66;
  const RULE_BOTTOM = 254;
  const WEEK = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  /* ---------- colour helpers ---------- */

  function hexToRgba(hex, alpha) {
    if (!hex || hex[0] !== '#') return 'rgba(255,255,255,' + alpha + ')';
    let h = hex.slice(1);
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  /* ---------- seven segment primitives ---------- */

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
    '0': 'abcdef',
    '1': 'bc',
    '2': 'abged',
    '3': 'abgcd',
    '4': 'fgbc',
    '5': 'afgcd',
    '6': 'afgecd',
    '7': 'abc',
    '8': 'abcdefg',
    '9': 'abcdfg'
  };

  function segMetrics(h) {
    return {
      h: h,
      w: h * 0.64,
      t: h * 0.115,
      gap: h * 0.055,
      colon: h * 0.17,
      dash: h * 0.27,
      percent: h * 0.34
    };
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
    ctx.beginPath();
    ctx.arc(cx, cy - dy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy + dy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + r, cy - dy * 1.7);
    ctx.lineTo(cx - r, cy + dy * 1.7);
    ctx.stroke();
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

  function drawSegText(ctx, str, left, centerY, m, color) {
    ctx.save();
    ctx.fillStyle = color;
    let x = left;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch >= '0' && ch <= '9') {
        drawDigit(ctx, ch, x, centerY - m.h / 2, m);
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

  function drawSpaced(ctx, str, cx, cy, font, spacing, color) {
    ctx.save();
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const chars = Array.from(str);
    const widths = chars.map(function (c) { return ctx.measureText(c).width; });
    let total = 0;
    widths.forEach(function (w) { total += w; });
    total += spacing * (chars.length - 1);
    let x = cx - total / 2;
    for (let i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], x, cy);
      x += widths[i] + spacing;
    }
    ctx.restore();
  }

  /* ---------- icons ---------- */

  function drawBatteryIcon(ctx, s, cx, cy, size) {
    const h = size * 0.62;
    const w = size * 1.28;
    const lw = Math.max(1.1, size * 0.075);
    const capW = Math.max(2, size * 0.14);
    const gap = Math.max(0.8, size * 0.05);
    const totalW = w + gap + capW;
    const x = cx - totalW / 2;
    const y = cy - h / 2;

    ctx.save();
    ctx.strokeStyle = s.accent;
    ctx.fillStyle = s.accent;
    ctx.lineWidth = lw;

    roundRect(ctx, x + lw / 2, y + lw / 2, w - lw, h - lw, h * 0.32);
    ctx.stroke();

    // level
    const inset = lw + 1.3;
    const innerW = w - inset * 2;
    const pct = Math.max(0, Math.min(1, s.battery / 100));
    const level = innerW * pct;
    if (level > 0.5) {
      roundRect(ctx, x + inset, y + inset, level, h - inset * 2, Math.min(2.2, (h - inset * 2) / 2));
      ctx.fill();
    }

    // terminal cap
    roundRect(ctx, x + w + gap, cy - h * 0.19, capW, h * 0.38, capW * 0.45);
    ctx.fill();

    if (s.charging) {
      const bx = x + w * 0.5;
      const by = y - h * 0.26;
      const bh = h * 1.52;
      const bw = bh * 0.5;
      ctx.save();
      ctx.fillStyle = s.bg;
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
      ctx.restore();
    }
    ctx.restore();
  }

  function drawStepsIcon(ctx, s, cx, cy, size) {
    const u = size / 20;
    ctx.save();
    ctx.translate(cx - size / 2, cy - size / 2);
    ctx.scale(u, u);
    ctx.strokeStyle = s.accent;
    ctx.fillStyle = s.accent;
    ctx.lineWidth = 2.9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // head
    ctx.beginPath();
    ctx.arc(11.7, 3.2, 2.9, 0, Math.PI * 2);
    ctx.fill();

    // torso
    ctx.beginPath();
    ctx.moveTo(11.2, 6.4);
    ctx.lineTo(9.9, 11.9);
    ctx.stroke();

    // arms
    ctx.beginPath();
    ctx.moveTo(11.2, 7.5);
    ctx.lineTo(15.8, 8.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(11.2, 7.9);
    ctx.lineTo(6.2, 9.4);
    ctx.stroke();

    // legs
    ctx.beginPath();
    ctx.moveTo(9.9, 11.9);
    ctx.lineTo(13.6, 14.1);
    ctx.lineTo(14.6, 17.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(9.9, 11.9);
    ctx.lineTo(6.1, 13.5);
    ctx.lineTo(4.5, 17.5);
    ctx.stroke();

    ctx.restore();
  }

  /* ---------- ornament ---------- */

  function drawAstronaut(ctx, s, x, y, t) {
    const accent = s.accent;
    const bg = s.bg;

    ctx.save();
    ctx.translate(x, y + Math.sin(t * 1.25) * 1.7);
    ctx.rotate(Math.sin(t * 0.55) * 0.045);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // orbit
    ctx.save();
    ctx.rotate(-0.3);
    ctx.strokeStyle = hexToRgba(accent, 0.26);
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 5]);
    ctx.beginPath();
    ctx.ellipse(0, 0, 36, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // sparkles
    ctx.fillStyle = hexToRgba(accent, 0.75);
    drawSparkle(ctx, -31, -14, 2.6, 0.7 + 0.3 * Math.sin(t * 1.7));
    drawSparkle(ctx, 27, 13, 1.8, 0.6 + 0.4 * Math.sin(t * 2.1 + 1));
    drawSparkle(ctx, -17, 18, 1.5, 0.55 + 0.45 * Math.sin(t * 1.4 + 2));

    // backpack
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.4;
    roundRect(ctx, -10, 1.5, 4.6, 10, 1.6);
    ctx.stroke();

    // body
    roundRect(ctx, -6.2, 2, 12.4, 10.8, 3.6);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.stroke();

    // arms
    ctx.beginPath();
    ctx.moveTo(-6, 5.4);
    ctx.lineTo(-10.8, 9.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6, 5.4);
    ctx.lineTo(9.8, 8.6);
    ctx.stroke();

    // legs
    ctx.beginPath();
    ctx.moveTo(-2.6, 12.8);
    ctx.lineTo(-4.2, 16.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(2.6, 12.8);
    ctx.lineTo(4.2, 16.4);
    ctx.stroke();

    // helmet
    ctx.beginPath();
    ctx.arc(0, -4.6, 9.4, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();

    // visor
    ctx.beginPath();
    ctx.arc(1.5, -5.8, 6.1, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(1.5, -5.8, 6.1, 3.5, 5.5);
    ctx.strokeStyle = hexToRgba(accent, 0.8);
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // visor highlight
    ctx.beginPath();
    ctx.arc(0.2, -8.2, 1.5, Math.PI * 0.9, Math.PI * 1.6);
    ctx.strokeStyle = hexToRgba(accent, 0.95);
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // antenna
    ctx.beginPath();
    ctx.moveTo(3.4, -13.4);
    ctx.lineTo(4.4, -16.6);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(4.6, -17.2, 1.1, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();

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

  function drawRing(ctx, s, x, y, t) {
    const accent = s.accent;
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 0.9) * 1.4);
    ctx.rotate(-0.26);

    ctx.strokeStyle = hexToRgba(accent, 0.5);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 23, 7.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 7.4, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();

    ctx.strokeStyle = hexToRgba(s.bg, 0.55);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 23, 7.5, 0, 0.15, Math.PI - 0.15);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(19, -3.6, 1.9, 0, Math.PI * 2);
    ctx.fillStyle = hexToRgba(accent, 0.9);
    ctx.fill();
    ctx.restore();
  }

  /* ---------- background ---------- */

  let stars = null;
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getStars() {
    if (stars) return stars;
    const rnd = mulberry32(20250629);
    stars = [];
    for (let i = 0; i < 58; i++) {
      stars.push({
        x: rnd() * SIZE,
        y: rnd() * SIZE,
        r: 0.35 + rnd() * 0.95,
        a: 0.18 + rnd() * 0.5,
        p: rnd() * Math.PI * 2,
        sp: 0.6 + rnd() * 1.6
      });
    }
    return stars;
  }

  function drawStars(ctx, s, t) {
    const list = getStars();
    ctx.save();
    for (let i = 0; i < list.length; i++) {
      const st = list[i];
      const a = st.a * (0.55 + 0.45 * Math.sin(t * st.sp + st.p));
      ctx.globalAlpha = Math.max(0.05, a);
      ctx.fillStyle = s.accent;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- layout parts ---------- */

  function timeString(date, s) {
    let h = date.getHours();
    if (!s.hour24) {
      h = h % 12;
      if (h === 0) h = 12;
    }
    const hh = s.hour24 ? String(h).padStart(2, '0') : String(h);
    const mm = String(date.getMinutes()).padStart(2, '0');
    const ss = String(date.getSeconds()).padStart(2, '0');
    return s.showSeconds ? hh + ':' + mm + ':' + ss : hh + ':' + mm;
  }

  function drawTime(ctx, s, date, t) {
    const str = timeString(date, s);
    const baseH = 86 * s.timeScale;
    const isSeg = s.timeStyle === 'segment';

    if (isSeg) {
      let m = segMetrics(baseH);
      let w = segTextWidth(str, m);
      if (w > 292) {
        const k = 292 / w;
        m = segMetrics(baseH * k);
        w = segTextWidth(str, m);
      }
      drawSegText(ctx, str, (SIZE - w) / 2, 164, m, s.fg);
      return;
    }

    const mono = '600 ___px "SFMono-Regular", Consolas, "Courier New", monospace';
    const sans = '300 ___px "Segoe UI", "Helvetica Neue", "PingFang SC", "Microsoft YaHei", sans-serif';
    let size = baseH * (s.timeStyle === 'mono' ? 0.95 : 0.88);
    const spacing = s.timeStyle === 'mono' ? 0 : size * 0.02;
    let font = (s.timeStyle === 'mono' ? mono : sans).replace('___', Math.round(size));

    ctx.save();
    ctx.font = font;
    let w = ctx.measureText(str).width + spacing * (str.length - 1);
    if (w > 296) {
      size = size * (296 / w);
      font = (s.timeStyle === 'mono' ? mono : sans).replace('___', Math.round(size));
      ctx.font = font;
      w = ctx.measureText(str).width + spacing * (str.length - 1);
    }
    ctx.restore();

    drawSpaced(ctx, str, SIZE / 2, 166, font, spacing, s.fg);
  }

  function drawTopBand(ctx, s) {
    const cy = 33;
    const iconSize = 18;
    const gap = 7;

    if (s.showBattery) {
      const m = segMetrics(20);
      const label = Math.round(s.battery) + '%';
      const lw = segTextWidth(label, m);
      const total = iconSize + gap + lw;
      const left = 80 - total / 2;
      drawBatteryIcon(ctx, s, left + iconSize / 2, cy, iconSize);
      drawSegText(ctx, label, left + iconSize + gap, cy, m, s.fg);
    }

    if (s.showSteps) {
      const m = segMetrics(20);
      const label = String(Math.max(0, Math.round(s.steps)));
      const lw = segTextWidth(label, m);
      const total = iconSize + gap + lw;
      const left = 240 - total / 2;
      drawStepsIcon(ctx, s, left + iconSize / 2, cy, iconSize);
      drawSegText(ctx, label, left + iconSize + gap, cy, m, s.fg);
    }
  }

  function drawBottomBand(ctx, s, date) {
    const cy = 288;

    if (s.showDate) {
      const m = segMetrics(22);
      const label = String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
      const w = segTextWidth(label, m);
      drawSegText(ctx, label, 80 - w / 2, cy, m, s.fg);
    }

    if (s.showWeek) {
      const label = WEEK[date.getDay()];
      drawSpaced(ctx, label, 240, cy + 1, '500 19px Consolas, "Courier New", monospace', 3.4, s.fg);
    }
  }

  function drawRules(ctx, s) {
    if (s.divider === 'none') return;
    const t = s.divider === 'thick' ? 2.6 : 1;
    ctx.fillRect(0, RULE_TOP - t / 2, SIZE, t);
    ctx.fillRect(0, RULE_BOTTOM - t / 2, SIZE, t);
    if (s.showBattery && s.showSteps) {
      ctx.fillRect(SIZE / 2 - t / 2, 17, t, 32);
    }
    if (s.showDate && s.showWeek) {
      ctx.fillRect(SIZE / 2 - t / 2, RULE_BOTTOM + 16, t, 34);
    }
  }

  function drawScanlines(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    for (let y = 0; y < SIZE; y += 3) {
      ctx.fillRect(0, y, SIZE, 1);
    }
    ctx.restore();
  }

  /* ---------- main ---------- */

  function draw(ctx, s, date, t) {
    const now = typeof t === 'number' ? t : 0;

    ctx.save();
    ctx.fillStyle = s.bg;
    ctx.fillRect(0, 0, SIZE, SIZE);

    if (s.showStars) drawStars(ctx, s, now);

    ctx.save();
    if (s.glow) {
      ctx.shadowColor = hexToRgba(s.fg, 0.55);
      ctx.shadowBlur = 7;
    }
    ctx.fillStyle = s.fg;

    drawRules(ctx, s);
    drawTopBand(ctx, s);
    drawBottomBand(ctx, s, date);

    if (s.showOrnament && s.ornament !== 'none') {
      if (s.ornament === 'astro') drawAstronaut(ctx, s, 253, 94, now);
      else if (s.ornament === 'ring') drawRing(ctx, s, 250, 96, now);
    }

    drawTime(ctx, s, date, now);
    ctx.restore();

    if (s.scanlines) drawScanlines(ctx);
    ctx.restore();
  }

  global.LunchFace = {
    SIZE: SIZE,
    draw: draw,
    timeString: timeString
  };

})(window);
