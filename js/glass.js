/* ============================================================
   Liquid Glass — WebGL 折射背景
   仅当主题为 glass 时运行；玻璃面板用 backdrop-filter 采样这层画布
   ============================================================ */

(function (global) {
  'use strict';

  const VERT = [
    'attribute vec2 a_pos;',
    'void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }'
  ].join('\n');

  const FRAG = [
    'precision highp float;',
    'uniform vec2 u_res;',
    'uniform float u_time;',
    'uniform float u_dark;',
    '',
    'float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float noise(vec2 p) {',
    '    vec2 i = floor(p), f = fract(p);',
    '    f = f * f * (3.0 - 2.0 * f);',
    '    float a = hash(i);',
    '    float b = hash(i + vec2(1.0, 0.0));',
    '    float c = hash(i + vec2(0.0, 1.0));',
    '    float d = hash(i + vec2(1.0, 1.0));',
    '    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);',
    '}',
    'float fbm(vec2 p) {',
    '    float v = 0.0;',
    '    float a = 0.5;',
    '    for (int i = 0; i < 4; i++) {',
    '        v += a * noise(p);',
    '        p = p * 2.03 + 17.1;',
    '        a *= 0.5;',
    '    }',
    '    return v;',
    '}',
    'vec3 field(vec2 uv) {',
    '    vec3 a = mix(vec3(0.32, 0.68, 0.98), vec3(0.03, 0.07, 0.18), u_dark);',
    '    vec3 b = mix(vec3(0.72, 0.60, 0.99), vec3(0.18, 0.08, 0.40), u_dark);',
    '    vec3 c = mix(vec3(1.00, 0.62, 0.82), vec3(0.02, 0.22, 0.30), u_dark);',
    '    vec3 col = mix(a, b, smoothstep(-0.15, 1.15, uv.x));',
    '    col = mix(col, c, smoothstep(0.10, 1.25, uv.y) * 0.9);',
    '    float glow = smoothstep(0.75, 0.0, length(uv - vec2(0.22, 0.20)));',
    '    col += glow * mix(vec3(0.18, 0.24, 0.30), vec3(0.04, 0.10, 0.26), u_dark);',
    '    return col;',
    '}',
    'void main() {',
    '    vec2 uv = gl_FragCoord.xy / u_res;',
    '    vec2 p = uv * vec2(u_res.x / u_res.y, 1.0);',
    '    float t = u_time * 0.05;',
    '    vec2 q1 = p * 1.6 + vec2(t, -t * 0.8);',
    '    vec2 q2 = p * 2.3 - vec2(t * 0.7, t) + 3.7;',
    '    float n1 = fbm(q1);',
    '    float n2 = fbm(q2);',
    '    vec2 grad = vec2(n1 - fbm(q1 + vec2(0.035, 0.0)), n2 - fbm(q2 + vec2(0.0, 0.035)));',
    '    vec2 refr = uv + grad * 0.55;',
    '    float ca = 0.0035 + 0.004 * length(grad);',
    '    vec3 col;',
    '    col.r = field(refr + vec2(ca, 0.0)).r;',
    '    col.g = field(refr).g;',
    '    col.b = field(refr - vec2(ca, 0.0)).b;',
    '    float streak = smoothstep(0.03, 0.0, abs(fbm(p * 0.9 + t * 1.4) - 0.52));',
    '    col += streak * 0.05;',
    '    gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  let canvas = null;
  let gl = null;
  let program = null;
  let buffer = null;
  let locRes = null;
  let locTime = null;
  let locDark = null;
  let raf = 0;
  let running = false;
  let dark = false;
  let t0 = 0;
  let reduced = false;
  let lastError = '';

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      lastError = gl.getShaderInfoLog(sh) || 'shader compile failed';
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function init() {
    if (canvas) return !!gl;
    canvas = document.createElement('canvas');
    canvas.id = 'glass-bg';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(canvas, document.body.firstChild);

    gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false });
    if (!gl) return false;

    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return false;
    program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      lastError = gl.getProgramInfoLog(program) || 'program link failed';
      return false;
    }
    gl.useProgram(program);

    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const locPos = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    locRes = gl.getUniformLocation(program, 'u_res');
    locTime = gl.getUniformLocation(program, 'u_time');
    locDark = gl.getUniformLocation(program, 'u_dark');
    gl.uniform1f(locDark, dark ? 1 : 0);

    reduced = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    resize();
    global.addEventListener('resize', resize);
    return true;
  }

  function resize() {
    if (!gl) return;
    const scale = 0.5;
    const w = Math.max(1, Math.round(global.innerWidth * scale));
    const h = Math.max(1, Math.round(global.innerHeight * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(locRes, w, h);
  }

  function frame(now) {
    if (!running || !gl) return;
    if (!t0) t0 = now;
    // reduced-motion 时保持静态画面，但仍然走 rAF，确保能正常合成
    const t = reduced ? 0 : (now - t0) / 1000;
    gl.uniform1f(locTime, t);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    raf = global.requestAnimationFrame(frame);
  }

  function start() {
    if (!init()) return;
    if (running) return;
    running = true;
    t0 = 0;
    gl.uniform1f(locTime, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    raf = global.requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    if (raf) {
      global.cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  function setDark(value) {
    dark = !!value;
    if (gl) {
      gl.useProgram(program);
      gl.uniform1f(locDark, dark ? 1 : 0);
    }
  }

  global.LunchGlass = {
    start: start,
    stop: stop,
    setDark: setDark,
    isRunning: function () { return running; },
    getError: function () { return lastError; }
  };

})(window);
