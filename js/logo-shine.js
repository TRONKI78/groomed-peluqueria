import { Renderer, Program, Mesh, Triangle, Texture } from "./ogl.min.js";

const vertex = `
attribute vec2 uv;
attribute vec2 position;
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position, 0.0, 1.0); }`;

const fragment = `
precision highp float;
uniform sampler2D tMask;
uniform float uTime;
uniform vec2 uRes;
uniform float uBoost;
varying vec2 vUv;

float mask(vec2 p){ return texture2D(tMask, vec2(p.x, 1.0 - p.y)).r; }

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main(){
  vec2 uv = vUv;
  float m = mask(uv);

  vec2 px = 1.0 / uRes;
  float glow = 0.0;
  for (int i = 0; i < 12; i++) {
    float a = float(i) * 0.5236;
    vec2 d = vec2(cos(a), sin(a));
    glow += mask(uv + d * px * 9.0) * 0.55 + mask(uv + d * px * 20.0) * 0.45;
  }
  glow /= 12.0;

  float aspect = uRes.x / uRes.y;
  float t = mod(uTime * 0.32, 2.2) - 0.6;
  float diag = uv.x + (uv.y - 0.5) * 0.35 / aspect;
  float band = exp(-pow((diag - t) * 9.0, 2.0));
  float core = exp(-pow((diag - t) * 28.0, 2.0));

  vec3 gold = vec3(0.98, 0.71, 0.06);
  vec3 white = vec3(1.0, 0.98, 0.9);

  float wave = 0.5 + 0.5 * sin(uv.x * 7.0 - uv.y * 4.0 - uTime * 1.3);
  float sweepA = m * clamp(band * 0.9 + core * 0.4 + wave * 0.07, 0.0, 0.95);
  vec3 sweepC = mix(gold, white, clamp(core * 1.4, 0.0, 1.0));

  float pulse = 0.6 + 0.4 * sin(uTime * 1.6);
  float haloA = clamp(glow * (1.0 - m) * (0.55 * pulse + band * 1.6 + uBoost * 1.2), 0.0, 0.9);

  vec2 g = uv * uRes / 22.0;
  vec2 cell = floor(g);
  float h = hash(cell);
  vec2 off = vec2(hash(cell + 7.3), hash(cell + 3.1)) * 0.6 + 0.2;
  vec2 d = fract(g) - off;
  float star = max(0.0, 1.0 - length(d) * 7.0) + max(0.0, 1.0 - abs(d.x) * 22.0) * max(0.0, 1.0 - abs(d.y) * 3.2) + max(0.0, 1.0 - abs(d.y) * 22.0) * max(0.0, 1.0 - abs(d.x) * 3.2);
  float tw = pow(max(0.0, sin(uTime * (1.2 + h * 2.0) + h * 40.0)), 16.0) * step(0.8, h);
  float sparkA = clamp(tw * star * mask((cell + off) * 22.0 / uRes), 0.0, 1.0);

  float a = max(max(sweepA, haloA), sparkA);
  vec3 c = sweepC * sweepA + gold * haloA + white * sparkA;
  float sum = sweepA + haloA + sparkA;
  gl_FragColor = vec4(sum > 0.0 ? c / sum : vec3(0.0), a);
}`;

function drawMask(el, ctx, w, h, pad, dpr) {
  const box = el.getBoundingClientRect();
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = ctx.strokeStyle = "#fff";
  const ox = box.left - pad, oy = box.top - pad;
  const style = getComputedStyle(el);
  const fs = parseFloat(style.fontSize);
  ctx.font = `${style.fontWeight} ${fs * dpr}px ${style.fontFamily}`;
  ctx.textBaseline = "alphabetic";
  const fm = ctx.measureText("GROMED");
  const asc = fm.fontBoundingBoxAscent ?? fm.actualBoundingBoxAscent;
  const desc = fm.fontBoundingBoxDescent ?? fm.actualBoundingBoxDescent;
  const star = new Path2D("M12 1.8l2.9 6.6 7.1.6-5.4 4.7 1.7 7-6.3-3.8-6.3 3.8 1.7-7L2 9l7.1-.6z");

  el.querySelectorAll(".g").forEach(g => {
    const whole = g.querySelector(".whole") || g;
    const svg = whole.querySelector("svg");
    const r = g.getBoundingClientRect();
    const cx = (r.left + r.width / 2 - ox) * dpr, cy = (r.top + r.height / 2 - oy) * dpr;
    if (svg) {
      const size = svg.getBoundingClientRect ? parseFloat(getComputedStyle(svg).width) : fs;
      const rot = g.classList.contains("st2") ? 10 : -8;
      const s = (size * dpr) / 24;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot * Math.PI / 180);
      ctx.scale(s, s);
      ctx.translate(-12, -12);
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      ctx.stroke(star);
      ctx.restore();
    } else {
      const ch = whole.textContent;
      const lh = g.offsetHeight * dpr;
      const base = (r.top - oy) * dpr + (lh - (asc + desc)) / 2 + asc;
      ctx.textAlign = "center";
      ctx.fillText(ch, cx, base);
    }
  });
}

export function initLogoShine(el) {
  if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return null;

  const wrap = el.parentElement;
  const canvas = document.createElement("canvas");
  canvas.className = "shine";
  canvas.setAttribute("aria-hidden", "true");
  wrap.appendChild(canvas);

  let renderer;
  try {
    renderer = new Renderer({ canvas, alpha: true, premultipliedAlpha: false, antialias: false, dpr: Math.min(devicePixelRatio || 1, 2) });
  } catch (e) { canvas.remove(); return null; }
  const gl = renderer.gl;
  if (!gl) { canvas.remove(); return null; }
  gl.clearColor(0, 0, 0, 0);

  const mc = document.createElement("canvas");
  const mctx = mc.getContext("2d");
  const texture = new Texture(gl, { generateMipmaps: false, minFilter: gl.LINEAR, magFilter: gl.LINEAR, flipY: false });

  const program = new Program(gl, {
    vertex, fragment, transparent: false, depthTest: false, depthWrite: false,
    uniforms: { tMask: { value: texture }, uTime: { value: 0 }, uRes: { value: [1, 1] }, uBoost: { value: 0 } }
  });
  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });

  let pad = 0;
  function layout() {
    const dpr = renderer.dpr;
    const r = el.getBoundingClientRect(), pr = wrap.getBoundingClientRect();
    if (!r.width) return;
    pad = Math.round(r.height * 0.35);
    const w = r.width + pad * 2, h = r.height + pad * 2;
    canvas.style.left = `${r.left - pr.left - pad}px`;
    canvas.style.top = `${r.top - pr.top - pad}px`;
    renderer.setSize(w, h);
    mc.width = Math.round(w * dpr); mc.height = Math.round(h * dpr);
    drawMask(el, mctx, mc.width, mc.height, pad, dpr);
    texture.image = mc;
    texture.needsUpdate = true;
    program.uniforms.uRes.value = [mc.width, mc.height];
  }

  let visible = true, raf = 0, boostUntil = 0;
  const t0 = performance.now();
  function frame(now) {
    raf = 0;
    if (!visible) return;
    const t = (now - t0) / 1000;
    program.uniforms.uTime.value = t;
    program.uniforms.uBoost.value = Math.max(0, (boostUntil - now) / 900);
    renderer.render({ scene: mesh });
    raf = requestAnimationFrame(frame);
  }
  const start = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };

  new ResizeObserver(() => layout()).observe(el);
  addEventListener("resize", layout);
  document.addEventListener("visibilitychange", () => { visible = !document.hidden; start(); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting && !document.hidden; start(); }).observe(el);

  const obs = new MutationObserver(() => {
    const live = el.classList.contains("live");
    if (canvas.classList.contains("off") && !live) boostUntil = performance.now() + 900;
    canvas.classList.toggle("off", live);
  });
  obs.observe(el, { attributes: true, attributeFilter: ["class"] });
  canvas.classList.toggle("off", el.classList.contains("live"));

  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { layout(); start(); });

  return { boost() { boostUntil = performance.now() + 900; }, layout };
}
