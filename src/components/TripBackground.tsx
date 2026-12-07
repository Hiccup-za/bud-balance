import { useEffect, useRef } from 'react';
import { onPulse } from '../lib/pulse';

/** Each dither cell is this many CSS pixels: crisp, deliberate, cheap to render. */
const CELL = 2;

const VERT = `
attribute vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`;

// Domain-warped flow → thin-film style iridescence → 8×8 Bayer ordered dither.
const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPointer;
uniform float uPointerOn;
uniform float uPulse;
uniform vec2 uPulseAt;
uniform float uHue;
uniform float uScroll;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return v;
}
vec3 iridescence(float t) {
  return 0.55 + 0.45 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
}
float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = frag / uRes;
  vec2 p = (frag - 0.5 * uRes) / uRes.y;
  p.y -= uScroll;
  float t = uTime * 0.035;

  vec2 q = vec2(fbm(p * 1.3 + t), fbm(p * 1.3 - t + 3.1));
  vec2 r = vec2(fbm(p * 1.3 + 2.2 * q + vec2(1.7, 9.2) + 1.3 * t),
                fbm(p * 1.3 + 2.2 * q + vec2(8.3, 2.8) - t));
  float f = fbm(p * 1.2 + 2.4 * r);

  vec3 col = iridescence(f * 1.8 + r.x * 0.7 + t * 0.6 + uHue);

  // a broad tonal field (dense dither where it's bright, open where it's dark)
  float field = smoothstep(0.38, 0.7, f + 0.1 * (r.y - 0.5));
  // ribbons of light where the flow crosses a contour
  float ribbon = smoothstep(0.03, 0.0, abs(f - 0.6 - 0.05 * sin(t * 7.0)));

  // calm where you read, alive at the edges: strongest at the top of the screen
  float top = smoothstep(0.55, 1.0, uv.y);
  float bottom = smoothstep(0.3, 0.0, uv.y);
  float sides = smoothstep(0.32, 0.5, abs(uv.x - 0.5));
  float frame = max(max(top, bottom * 0.7), sides * 0.6);
  float light = field * (0.16 + 0.5 * frame) + ribbon * (0.35 + 0.65 * frame);
  col *= 0.6 + 0.4 * frame;

  vec2 pp = (uPointer - 0.5 * uRes) / uRes.y;
  light += exp(-14.0 * dot(p - pp, p - pp)) * 0.45 * uPointerOn;

  if (uPulse < 1.6) {
    vec2 pa = (uPulseAt - 0.5 * uRes) / uRes.y;
    float d = length((frag - 0.5 * uRes) / uRes.y - pa);
    float ring = exp(-90.0 * pow(d - uPulse * 1.35, 2.0)) * (1.0 - uPulse / 1.6);
    light += ring * 1.4;
    col = mix(col, vec3(1.0), ring * 0.35);
  }

  float on = step(bayer8(frag), light);
  vec3 bg = vec3(0.023, 0.02, 0.035);
  gl_FragColor = vec4(mix(bg, col, on), 1.0);
}
`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
  return s;
}

export function TripBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) {
      canvas.dataset.fallback = 'true';
      return;
    }

    let program: WebGLProgram;
    try {
      program = gl.createProgram()!;
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(program);
      gl.useProgram(program);
    } catch {
      canvas.dataset.fallback = 'true';
      return;
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (n: string) => gl.getUniformLocation(program, n);
    const uRes = u('uRes'), uTime = u('uTime'), uPointer = u('uPointer'), uPointerOn = u('uPointerOn');
    const uPulse = u('uPulse'), uPulseAt = u('uPulseAt'), uHue = u('uHue'), uScroll = u('uScroll');

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const start = performance.now();
    let w = 0, h = 0;
    let pointer = { x: 0, y: 0, on: 0, target: 0 };
    let pulseAt = { x: 0, y: 0 }, pulseStart = -99;
    let raf = 0, last = 0;

    const resize = () => {
      w = Math.max(1, Math.round(window.innerWidth / CELL));
      h = Math.max(1, Math.round(window.innerHeight / CELL));
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    };
    const toBuf = (cx: number, cy: number) => ({ x: cx / CELL, y: h - cy / CELL });

    const draw = (now: number) => {
      const secs = (now - start) / 1000;
      pointer.on += (pointer.target - pointer.on) * 0.08;
      const hue = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hue')) || 0;
      gl.uniform2f(uRes, w, h);
      gl.uniform1f(uTime, reduce.matches ? 40 : secs);
      gl.uniform2f(uPointer, pointer.x, pointer.y);
      gl.uniform1f(uPointerOn, pointer.on);
      gl.uniform1f(uPulse, (now - pulseStart) / 1000);
      gl.uniform2f(uPulseAt, pulseAt.x, pulseAt.y);
      gl.uniform1f(uHue, hue / 360);
      gl.uniform1f(uScroll, window.scrollY / window.innerHeight * 0.35);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 1000 / 40) return; // ~40fps is plenty for slow flow
      last = now;
      draw(now);
    };

    const onMove = (e: PointerEvent) => {
      const b = toBuf(e.clientX, e.clientY);
      pointer.x = b.x;
      pointer.y = b.y;
      pointer.target = 1;
    };
    const onLeave = () => { pointer.target = 0; };
    const offPulse = onPulse(({ x, y }) => {
      pulseAt = toBuf(x, y);
      pulseStart = performance.now();
      if (reduce.matches) draw(performance.now());
    });
    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (document.visibilityState === 'visible' && !reduce.matches) raf = requestAnimationFrame(loop);
    };

    resize();
    draw(performance.now());
    if (!reduce.matches) raf = requestAnimationFrame(loop);
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    document.addEventListener('visibilitychange', onVisibility);
    const onScroll = () => { if (reduce.matches) draw(performance.now()); };
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      offPulse();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('scroll', onScroll);
      pointer = { x: 0, y: 0, on: 0, target: 0 };
    };
  }, []);

  return <canvas ref={ref} className="trip-bg" aria-hidden="true" data-testid="trip-bg" />;
}
