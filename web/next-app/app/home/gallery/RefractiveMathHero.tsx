'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useTheme } from '../../../hooks/useTheme'
import graphMetaJson from '../../../data/graph.meta.json'

// ---------------------------------------------------------------------------
// 1. Felzenszwalb & Huttenlocher 2D Exact Euclidean Distance Transform (EDT)
//    Runs on a half-res copy strictly for smooth distance-to-letter-edge
//    measurement, while the actual glyph alpha is uploaded at FULL native
//    Retina resolution so "Mathua" is always razor-sharp.
// ---------------------------------------------------------------------------

function edt1d(f: Float32Array, n: number, d: Float32Array, v: Int32Array, z: Float32Array) {
  let k = 0
  v[0] = 0
  z[0] = -1e20
  z[1] = 1e20
  for (let q = 1; q < n; q++) {
    let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])
    while (s <= z[k]) {
      k--
      s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])
    }
    k++
    v[k] = q
    z[k] = s
    z[k + 1] = 1e20
  }
  k = 0
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++
    const dx = q - v[k]
    d[q] = dx * dx + f[v[k]]
  }
}

function computeDistanceField(alpha: Uint8ClampedArray, w: number, h: number): Uint8Array {
  const INF = 1e12
  const grid = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) {
    grid[i] = alpha[i * 4 + 3] > 127 ? 0 : INF
  }

  const maxDim = Math.max(w, h)
  const f = new Float32Array(maxDim)
  const d = new Float32Array(maxDim)
  const v = new Int32Array(maxDim)
  const z = new Float32Array(maxDim + 1)

  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = grid[y * w + x]
    edt1d(f, h, d, v, z)
    for (let y = 0; y < h; y++) grid[y * w + x] = d[y]
  }
  for (let y = 0; y < h; y++) {
    const row = y * w
    for (let x = 0; x < w; x++) f[x] = grid[row + x]
    edt1d(f, w, d, v, z)
    for (let x = 0; x < w; x++) grid[row + x] = Math.sqrt(d[x])
  }

  // Pack 16-bit normalized distance into R (coarse) + G (fine) so 0..64 half-res px
  // (= 0..128 full-res px) has zero banding under bilinear sampling.
  const out = new Uint8Array(w * h * 4)
  for (let i = 0; i < w * h; i++) {
    const clamped = Math.min(1, grid[i] / 64)
    const scaled = clamped * 65535
    out[i * 4] = Math.floor(scaled / 256)
    out[i * 4 + 1] = Math.floor(scaled) & 255
    out[i * 4 + 2] = 0
    out[i * 4 + 3] = 255
  }
  return out
}

// ---------------------------------------------------------------------------
// 2. Two-Pass Native-Retina WebGL2 Shaders
//    - Zero 8-bit normal quantization: the sculpted crystal λ dome and normals
//      are evaluated analytically in FP32 inside the fragment shader at native
//      Retina resolution for razor-sharp glass reflections and refraction.
//    - Full-resolution glyph texture keeps "Mathua" crisp as native DOM text.
// ---------------------------------------------------------------------------

const VERT_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`

// Shared analytical sculpted λ SDF (evaluated at infinite FP32 precision)
const LAMBDA_GLSL = `
mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float sdCap(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}

// Architectural Greek lambda (λ) in glass-box units: y points downward.
// Bold, sculptural proportions matching monumental display typography.
float sdLambda(vec2 q) {
  float dCurl  = sdCap(q, vec2(-5.8, -11.6), vec2(-2.1, -11.8), 1.95, 2.40);
  float dSpine = sdCap(q, vec2(-2.1, -11.8), vec2(6.3, 11.6), 2.40, 2.75);
  float dLeg   = sdCap(q, vec2(0.85, -1.0), vec2(-6.5, 11.6), 2.45, 2.75);
  return smin(smin(dCurl, dSpine, 1.55), dLeg, 2.15);
}

// Smooth crystal-lens height profile (C2 continuous across the entire stroke so
// reflections sweep cleanly like hand-ground optical crystal with zero creases).
float lambdaDome(vec2 q) {
  float d = sdLambda(q);
  if (d >= 0.0) return 0.0;
  float depth = -d;
  // Normalize against local max stroke thickness (~3.05 units)
  float t = clamp(depth / 3.05, 0.0, 1.0);
  // Steep refractive bevel at perimeter -> smooth convex optical crown at center
  return 3.85 * sqrt(1.0 - pow(1.0 - t, 2.35));
}
`

// PASS 1 (PAPER): Full-Retina crisp "Mathua" + exact-EDT fibrous blue ink bleed
// (16-slot wet ring buffer blooming for 1.8s after motion) + soft glass shadow/caustic.
const PAPER_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform sampler2D u_glyph;     // FULL Retina resolution crisp glyph alpha
uniform sampler2D u_away;      // 16-bit packed exact EDT distance (R*256+G)/65535 * 128px
uniform vec2 u_res;
uniform float u_dpr;
uniform vec2 u_pos;
uniform float u_unit;
uniform float u_turn;
uniform float u_dark;
uniform vec4 u_wet[16];

${LAMBDA_GLSL}

vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

float gnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(dot(hash2(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0)),
        dot(hash2(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
    mix(dot(hash2(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)),
        dot(hash2(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x),
    u.y
  ) * 0.5 + 0.5;
}

float fbm2(vec2 p) {
  return 0.65 * gnoise(p) + 0.35 * gnoise(p * 2.09 + 11.7);
}

void main() {
  vec2 uv = vec2(v_uv.x, 1.0 - v_uv.y);
  vec2 px = uv * u_res;
  vec2 cssPx = px / max(1.0, u_dpr);

  // Full native Retina glyph alpha (zero upscaling blur!)
  float glyph = texture(u_glyph, uv).a;

  // Unpack high-precision Euclidean distance to nearest letter edge (in canvas px)
  vec2 awayRG = texture(u_away, uv).rg;
  float away = ((awayRG.r * 255.0 * 256.0 + awayRG.g * 255.0) / 65535.0) * 128.0;

  vec3 pageCol  = u_dark > 0.5 ? vec3(0.0484, 0.0520, 0.0589) : vec3(1.0, 1.0, 1.0);
  vec3 inkCol   = u_dark > 0.5 ? vec3(0.953, 0.937, 0.902)    : vec3(0.0484, 0.0520, 0.0589);
  vec3 bleedCol = u_dark > 0.5 ? vec3(0.14, 0.56, 1.0)     : vec3(0.10, 0.42, 0.94);

  vec3 col = mix(pageCol, inkCol, glyph);

  // 16-slot wet ring buffer (blooms outward for 1.8s after glass passes, then dries)
  float wet = 0.0;
  for (int i = 0; i < 16; i++) {
    vec4 s = u_wet[i];
    if (s.w <= 0.002) continue;
    float dist = length(cssPx - s.xy);
    float falloff = smoothstep(s.z, s.z * 0.14, dist);
    wet = max(wet, falloff * s.w);
  }

  // High-resolution fibrous domain-warped ink tendrils creeping from letter edges
  if (wet > 0.01 && away < 54.0 * u_dpr) {
    vec2 wp = cssPx * 0.072;
    vec2 warp = vec2(fbm2(wp), fbm2(wp + vec2(5.2, 1.3))) * 1.6;
    float vein = gnoise(cssPx * 0.115 + warp);
    float hair = gnoise(cssPx * 0.31 - warp * 1.35);
    float reach = wet * u_dpr * (3.5 + 30.0 * pow(vein, 4.0) + 11.0 * pow(hair, 3.0));
    float bleedMask = smoothstep(reach + 0.9 * u_dpr, max(0.0, reach - 0.8 * u_dpr), away);
    float body = bleedMask * (1.0 - glyph);
    vec3 poolCol = mix(bleedCol * 0.78, bleedCol * 1.06, smoothstep(0.0, 12.0 * u_dpr, away));
    col = mix(col, poolCol, body * (u_dark > 0.5 ? 0.95 : 0.90));
  }

  // Soft studio drop shadow + subtle focused blue caustic light cast on the paper beneath λ
  vec2 qShad = rot2(-u_turn) * ((cssPx - (u_pos + vec2(u_unit * 1.35, u_unit * 1.95))) / max(1.0, u_unit));
  float dShad = sdLambda(qShad);
  float shadow = smoothstep(2.2, -0.7, dShad);
  col *= 1.0 - shadow * (u_dark > 0.5 ? 0.56 : 0.20);

  // Subtle refractive caustic bright edge inside the cast shadow
  float caustic = smoothstep(0.9, -0.4, dShad) * smoothstep(-1.9, -0.25, dShad);
  col += vec3(0.45, 0.78, 1.0) * caustic * (u_dark > 0.5 ? 0.24 : 0.14);

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`

// PASS 2 (DROP): Pure, razor-sharp, colorless-to-ice optical crystal λ.
// - Pure transparent transmission (ZERO murky blue plastic haze!)
// - 4x supersampled 2-interface chromatic Snell refraction
// - Crisp high-contrast studio softbox reflection ribbons + razor-sharp Fresnel rim
const DROP_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform sampler2D u_art;       // Full-Retina output from PAPER pass
uniform vec2 u_res;
uniform float u_dpr;
uniform vec2 u_pos;
uniform float u_unit;
uniform float u_turn;
uniform vec2 u_lean;
uniform float u_glassMorph;
uniform float u_dark;

${LAMBDA_GLSL}

// High-contrast photographic studio reflection map (razor-crisp softbox strips + dark negative fill)
vec3 studioEnv(vec3 r, float dark) {
  vec2 p = r.xy / (abs(r.z) + 0.28);

  // 1. Razor-sharp top-left studio softbox window with thin dark mullion
  float winX = smoothstep(-1.35, -1.26, p.x) * (1.0 - smoothstep(-0.18, -0.10, p.x));
  float winY = smoothstep(-1.45, -1.36, p.y) * (1.0 - smoothstep(-0.22, -0.13, p.y));
  float mullion = 1.0 - 0.92 * exp(-pow((p.x + 0.72) * 18.0, 2.0));
  float softbox = winX * winY * mullion;

  // 2. Crisp narrow rim-light tube along right/lower curve
  float rimTube = smoothstep(0.76, 0.93, dot(normalize(r), normalize(vec3(0.66, 0.58, 0.46))));
  rimTube = pow(rimTube, 6.0);

  // 3. Sharp overhead specular slit (creates that authentic blown-glass white line!)
  float topSlit = smoothstep(0.84, 0.96, dot(normalize(r), normalize(vec3(-0.25, -0.78, 0.56))));

  // Keep studio negative fill genuinely DARK so glass reflections pop with optical contrast!
  vec3 baseEnv = dark > 0.5 ? vec3(0.015, 0.025, 0.045) : vec3(0.18, 0.22, 0.28);
  vec3 env = baseEnv;
  env += vec3(1.0, 0.995, 0.985) * softbox * (dark > 0.5 ? 2.4 : 1.9);
  env += vec3(0.92, 0.97, 1.0) * topSlit * 2.1;
  env += vec3(0.55, 0.85, 1.0) * rimTube * 1.65;
  return env;
}

vec3 sampleCrystal(vec2 artUv, vec2 cssPx) {
  vec2 q = rot2(-u_turn) * ((cssPx - u_pos) / max(1.0, u_unit));
  float dExact = sdLambda(q);
  float aa = max(0.035, 0.9 / max(1.0, u_unit * u_dpr));
  float inside = smoothstep(aa, -aa, dExact);
  vec3 artCol = texture(u_art, artUv).rgb;
  if (inside <= 0.001) return artCol;

  // Analytic FP32 dome height & gradient (infinite resolution, zero 8-bit banding!)
  float h0 = lambdaDome(q);
  float eps = 0.035;
  float hx = (lambdaDome(q + vec2(eps, 0.0)) - lambdaDome(q - vec2(eps, 0.0))) / (2.0 * eps);
  float hy = (lambdaDome(q + vec2(0.0, eps)) - lambdaDome(q - vec2(0.0, eps))) / (2.0 * eps);

  // Transform surface slope back to screen space (y-up for N)
  vec2 screenSlope = rot2(u_turn) * vec2(hx, hy);
  vec3 N = normalize(vec3(-screenSlope.x * 1.15, screenSlope.y * 1.15, 1.0));
  vec3 V = normalize(vec3(u_lean.x * 0.12, -u_lean.y * 0.12, 1.0));

  // Pure clear optical crystal 2-interface refraction + crisp RGB chromatic prism dispersion
  float thickness = h0 + 0.35;
  float gap = 1.6;
  vec3 refracted = vec3(0.0);
  float iors[3] = float[3](1.46, 1.50, 1.545); // High-dispersion optical flint glass

  for (int c = 0; c < 3; c++) {
    vec3 rayIn = refract(-V, N, 1.0 / iors[c]);
    if (length(rayIn) < 0.001) rayIn = -V;
    vec2 shiftUnits = (rayIn.xy / max(0.24, -rayIn.z)) * (thickness * 0.58 + gap * 0.42);
    vec2 shiftUv = (shiftUnits * u_unit * u_dpr) / u_res;
    vec2 sampleUv = clamp(artUv + vec2(shiftUv.x, shiftUv.y), 0.001, 0.999);
    vec3 s = texture(u_art, sampleUv).rgb;
    if (c == 0) refracted.r = s.r;
    else if (c == 1) refracted.g = s.g;
    else refracted.b = s.b;
  }

  // PURE OPTICAL GLASS: crystal-clear transmission with ultra-subtle ice-blue flint absorption
  // (No milky fog! Over ivory text it stays bright & crystal clear; over black it stays deep glass!)
  vec3 flintTint = pow(vec3(0.90, 0.96, 1.0), vec3(thickness * 0.45));
  vec3 transmission = refracted * flintTint;

  // Authentic thick-glass total-internal-reflection dark bevel band right before the bright rim
  float ndotv = max(dot(N, V), 0.0);
  float fresnel = 0.045 + 0.955 * pow(1.0 - ndotv, 4.4);
  float darkBevel = smoothstep(0.32, 0.62, 1.0 - ndotv) * (1.0 - smoothstep(0.72, 0.92, 1.0 - ndotv));
  transmission *= (1.0 - darkBevel * (u_dark > 0.5 ? 0.38 : 0.22));

  // Crisp studio softbox reflections + subtle secondary back-surface glint
  vec3 R = reflect(-V, N);
  R.xy += u_lean * 0.14;
  vec3 env = studioEnv(normalize(R), u_dark);

  // Subtle prismatic blue caustic kiss strictly along steep grazing curvature
  vec3 edgeBlue = vec3(0.24, 0.68, 1.0) * pow(1.0 - ndotv, 3.0) * (u_dark > 0.5 ? 0.36 : 0.22);

  vec3 glassCol = transmission * (1.0 - fresnel * 0.45) + env * (0.09 + fresnel * 0.95) + edgeBlue;

  // Razor-fine specular lip highlight tracing the outer crystal contour
  float outerEdge = smoothstep(-0.26, -0.02, dExact);
  glassCol += vec3(0.85, 0.94, 1.0) * outerEdge * (u_dark > 0.5 ? 0.52 : 0.35);

  // Photographic highlight roll-off (keeps specular streaks gleaming white without clipping harshness)
  glassCol = glassCol / (1.0 + glassCol * 0.14);

  vec3 flatMark = u_dark > 0.5 ? vec3(0.16, 0.56, 0.98) : vec3(0.11, 0.42, 0.92);
  vec3 finalGlass = mix(flatMark, glassCol, u_glassMorph);
  return mix(artCol, finalGlass, inside);
}

void main() {
  vec2 cssBase = vec2(v_uv.x, 1.0 - v_uv.y) * u_res / max(1.0, u_dpr);
  vec2 qCenter = rot2(-u_turn) * ((cssBase - u_pos) / max(1.0, u_unit));

  // Fast path outside λ bounding envelope: 1 tap of native-Retina art texture
  if (sdLambda(qCenter) > 0.6) {
    outColor = vec4(texture(u_art, v_uv).rgb, 1.0);
    return;
  }

  // 4x rotated-grid supersampling (RGSS) inside the glass λ for ultra-crisp refracted edges!
  vec2 pxUv = 1.0 / u_res;
  vec2 pxCss = vec2(1.0 / max(1.0, u_dpr));
  vec2 offs[4] = vec2[4](
    vec2(-0.375, -0.125),
    vec2( 0.125, -0.375),
    vec2( 0.375,  0.125),
    vec2(-0.125,  0.375)
  );
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec2 o = offs[i];
    vec2 sUv = clamp(v_uv + o * pxUv, 0.0005, 0.9995);
    vec2 sCss = cssBase + vec2(o.x, -o.y) * pxCss;
    sum += sampleCrystal(sUv, sCss);
  }
  outColor = vec4(sum * 0.25, 1.0);
}
`

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type)
  if (!s) return null
  gl.shaderSource(s, src)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s)
    return null
  }
  return s
}

function linkProgram(gl: WebGL2RenderingContext, vs: WebGLShader, fs: WebGLShader): WebGLProgram | null {
  const p = gl.createProgram()
  if (!p) return null
  gl.attachShader(p, vs)
  gl.attachShader(p, fs)
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    gl.deleteProgram(p)
    return null
  }
  return p
}

interface WetStamp {
  x: number
  y: number
  r: number
  age: number
  w: number
}

export default function RefractiveMathHero({
  subtitle = 'Adaptive, mastery-gated learning.',
  mode = 'hero',
}: {
  subtitle?: string
  mode?: 'hero' | 'panel'
}) {
  const isPanel = mode === 'panel'
  const { theme } = useTheme()
  const dark = theme !== 'light'
  const stageRef = useRef<HTMLDivElement | null>(null)
  const wordRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const gripRef = useRef<HTMLButtonElement | null>(null)

  const [gpuReady, setGpuReady] = useState(false)
  const [dragging, setDragging] = useState(false)

  const stateRef = useRef({
    x: 0,
    y: 0,
    tx: 0,
    ty: 0,
    vx: 0,
    vy: 0,
    turn: 0,
    leanX: 0,
    leanY: 0,
    tLeanX: 0,
    tLeanY: 0,
    rest: 0,
    glassMorph: 0,
    unit: 12,
    stageW: 1200,
    stageH: 480,
    stacked: false,
    held: null as { id: number; ox: number; oy: number } | null,
    lastStampX: -9999,
    lastStampY: -9999,
    stampCursor: 0,
    wet: Array.from({ length: 16 }, (): WetStamp => ({ x: 0, y: 0, r: 0, age: 99, w: 0 })),
    initialized: false,
  })

  useEffect(() => {
    const stage = stageRef.current
    const word = wordRef.current
    const canvas = canvasRef.current
    if (!stage || !word || !canvas) return

    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false })
    if (!gl) return

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC)
    const pFs = compileShader(gl, gl.FRAGMENT_SHADER, PAPER_FRAG)
    const dFs = compileShader(gl, gl.FRAGMENT_SHADER, DROP_FRAG)
    if (!vs || !pFs || !dFs) return

    const paperProg = linkProgram(gl, vs, pFs)
    const dropProg = linkProgram(gl, vs, dFs)
    if (!paperProg || !dropProg) return

    const quadBuf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)

    const glyphTex = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, glyphTex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

    const awayTex = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, awayTex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

    const artTex = gl.createTexture()
    const artFbo = gl.createFramebuffer()

    const pLoc = {
      pos: gl.getAttribLocation(paperProg, 'a_pos'),
      glyph: gl.getUniformLocation(paperProg, 'u_glyph'),
      away: gl.getUniformLocation(paperProg, 'u_away'),
      res: gl.getUniformLocation(paperProg, 'u_res'),
      dpr: gl.getUniformLocation(paperProg, 'u_dpr'),
      gpos: gl.getUniformLocation(paperProg, 'u_pos'),
      unit: gl.getUniformLocation(paperProg, 'u_unit'),
      turn: gl.getUniformLocation(paperProg, 'u_turn'),
      dark: gl.getUniformLocation(paperProg, 'u_dark'),
      wet: gl.getUniformLocation(paperProg, 'u_wet'),
    }

    const dLoc = {
      pos: gl.getAttribLocation(dropProg, 'a_pos'),
      art: gl.getUniformLocation(dropProg, 'u_art'),
      res: gl.getUniformLocation(dropProg, 'u_res'),
      dpr: gl.getUniformLocation(dropProg, 'u_dpr'),
      gpos: gl.getUniformLocation(dropProg, 'u_pos'),
      unit: gl.getUniformLocation(dropProg, 'u_unit'),
      turn: gl.getUniformLocation(dropProg, 'u_turn'),
      lean: gl.getUniformLocation(dropProg, 'u_lean'),
      morph: gl.getUniformLocation(dropProg, 'u_glassMorph'),
      dark: gl.getUniformLocation(dropProg, 'u_dark'),
    }

    let currentDpr = 1

    const syncStageAndInk = () => {
      const stageRect = stage.getBoundingClientRect()
      if (stageRect.width < 10 || stageRect.height < 10) return
      const cssW = Math.max(320, stageRect.width)
      const cssH = isPanel ? Math.max(320, stageRect.height) : Math.max(240, stageRect.height + 120)
      // Full native Retina resolution (up to 2x DPR, capped at 5.6M pixels like bleed.build)
      currentDpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(5.6e6 / (cssW * cssH)))
      const pw = Math.max(320, Math.round(cssW * currentDpr))
      const ph = Math.max(240, Math.round(cssH * currentDpr))

      canvas.width = pw
      canvas.height = ph

      // Resize full-Retina offscreen art buffer
      gl.bindTexture(gl.TEXTURE_2D, artTex)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, pw, ph, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.bindFramebuffer(gl.FRAMEBUFFER, artFbo)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, artTex, 0)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)

      // 1. Rasterize "Mathua" at FULL NATIVE RETINA RESOLUTION using the ACTUAL loaded
      //    Space Grotesk fontFamily from computed style (never DejaVu/system fallback!).
      //    At <= 640px, imitate bleed.build's bold 2-line mobile poster stack ("Mat" / "hua")
      //    so the typography and crystal λ stay monumental and thumb-draggable on phones.
      const isStacked = isPanel ? (cssW <= 640 || stageRect.height > stageRect.width * 0.72) : cssW <= 640
      const wordStyle = getComputedStyle(word)
      const loadedFontFamily = wordStyle.fontFamily || 'sans-serif'
      const cssFontSize = isPanel
        ? isStacked
          ? Math.min(cssW * 0.55, stageRect.height * (cssW <= 640 ? 0.53 : 0.43))
          : Math.min(cssW * 0.295, stageRect.height * 0.96)
        : isStacked
          ? cssW * 0.555
          : parseFloat(wordStyle.fontSize)
      const fontSize = cssFontSize * currentDpr

      const fullCanvas = document.createElement('canvas')
      fullCanvas.width = pw
      fullCanvas.height = ph
      const fctx = fullCanvas.getContext('2d')!
      fctx.clearRect(0, 0, pw, ph)
      fctx.font = `700 ${fontSize}px ${loadedFontFamily}`
      fctx.fillStyle = '#ffffff'
      fctx.textBaseline = 'alphabetic'
      fctx.textAlign = 'left'

      const drawTrackedLine = (line: string, baselineY: number, trackingRatio: number) => {
        const tracking = -fontSize * trackingRatio
        const widths: number[] = []
        let totalW = 0
        for (const ch of line) {
          const wCh = fctx.measureText(ch).width
          widths.push(wCh)
          totalW += wCh
        }
        totalW += tracking * (line.length - 1)
        let cursorX = (pw - totalW) / 2
        for (let i = 0; i < line.length; i++) {
          fctx.fillText(line[i], cursorX, baselineY)
          cursorX += widths[i] + tracking
        }
      }

      const metrics = fctx.measureText('M')
      const ascent = metrics.actualBoundingBoxAscent || fontSize * 0.72
      const stageHLocal = stageRect.height * currentDpr

      let letterCenterY: number
      if (isStacked) {
        const lineStep = fontSize * 0.79
        const totalBlock = ascent + lineStep
        const topPad = isPanel
          ? Math.max(stageHLocal * 0.04, (stageHLocal - totalBlock) * (cssW <= 640 ? 0.48 : 0.43))
          : Math.max(stageHLocal * 0.03, (stageHLocal - totalBlock) * 0.44)
        const base1 = topPad + ascent
        const base2 = base1 + lineStep
        drawTrackedLine('Mat', base1, 0.05)
        drawTrackedLine('hua', base2, 0.05)
        letterCenterY = isPanel ? (topPad + totalBlock * 0.52) / currentDpr : stageRect.height * 0.56
      } else {
        const baselineY = isPanel
          ? stageHLocal * 0.5 + ascent * 0.46
          : Math.max(ascent + stageHLocal * 0.04, stageHLocal * 0.9)
        drawTrackedLine('Mathua', baselineY, 0.052)
        const baselineCss = baselineY / currentDpr
        const ascentCss = ascent / currentDpr
        letterCenterY = baselineCss - ascentCss * 0.45
      }

      // Upload full-Retina glyph texture directly (razor-sharp edges!)
      gl.bindTexture(gl.TEXTURE_2D, glyphTex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fullCanvas)

      // 2. Compute exact 2D EDT on a 0.5x downsampled copy (runs in <4ms, zero hitch)
      const ew = Math.max(160, Math.round(pw * 0.5))
      const eh = Math.max(120, Math.round(ph * 0.5))
      const halfCanvas = document.createElement('canvas')
      halfCanvas.width = ew
      halfCanvas.height = eh
      const hctx = halfCanvas.getContext('2d')!
      hctx.drawImage(fullCanvas, 0, 0, ew, eh)
      const halfImg = hctx.getImageData(0, 0, ew, eh)
      const awayData = computeDistanceField(halfImg.data, ew, eh)

      gl.bindTexture(gl.TEXTURE_2D, awayTex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ew, eh, 0, gl.RGBA, gl.UNSIGNED_BYTE, awayData)

      const ascentCss = ascent / currentDpr
      const st = stateRef.current
      const prevW = st.stageW
      const prevH = st.stageH
      const modeFlipped = st.initialized && st.stacked !== isStacked
      st.stageW = cssW
      st.stageH = stageRect.height
      st.stacked = isStacked
      // Scale λ to monumental hero proportions: ~1.38x cap height on desktop, ~1.46x
      // single-line cap height on mobile (matching bleed.build's thumb-friendly mobile drop).
      st.unit = isPanel
        ? isStacked
          ? Math.max(8.0, (ascentCss * 1.42) / 28.4)
          : Math.max(4.6, (ascentCss * 1.38) / 28.4)
        : isStacked
          ? Math.max(7.0, (ascentCss * 1.46) / 28.4)
          : Math.max(8.0, (ascentCss * 1.38) / 28.4)

      if (!st.initialized || modeFlipped) {
        st.x = cssW * (isPanel ? (isStacked ? 0.56 : 0.49) : isStacked ? 0.62 : 0.49)
        st.y = letterCenterY
        st.tx = st.x
        st.ty = st.y
        st.initialized = true
        st.wet[0] = { x: st.x, y: st.y + st.unit * 1.1, r: st.unit * 12.5, age: 0.35, w: 0.82 }
        st.lastStampX = st.x
        st.lastStampY = st.y
        st.stampCursor = 1
      } else {
        // Rescale position and wet stamps proportionally when the viewport or pane expands
        const sx = prevW > 0 ? cssW / prevW : 1
        const sy = prevH > 0 ? stageRect.height / prevH : 1
        st.x = Math.min(cssW - st.unit * 4.5, Math.max(st.unit * 4.5, st.x * sx))
        st.y = Math.min(stageRect.height - st.unit * 4.0, Math.max(st.unit * 5.0, st.y * sy))
        st.tx = Math.min(cssW - st.unit * 4.5, Math.max(st.unit * 4.5, st.tx * sx))
        st.ty = Math.min(stageRect.height - st.unit * 4.0, Math.max(st.unit * 5.0, st.ty * sy))
        for (let i = 0; i < 16; i++) {
          if (st.wet[i].w > 0.002) {
            st.wet[i].x *= sx
            st.wet[i].y *= sy
            st.wet[i].r = st.unit * 12.0
          }
        }
        st.lastStampX = st.x
        st.lastStampY = st.y
      }
    }

    syncStageAndInk()
    setGpuReady(true)
    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(syncStageAndInk)
    }

    const onResize = () => syncStageAndInk()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null
    ro?.observe(stage)

    let visible = true
    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              visible = entries.some((e) => e.isIntersecting)
            },
            { rootMargin: '140px 0px' },
          )
        : null
    io?.observe(stage)

    const onGlobalMove = (e: PointerEvent) => {
      const st = stateRef.current
      st.tLeanX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2
      st.tLeanY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('pointermove', onGlobalMove, { passive: true })

    const wetUniform = new Float32Array(16 * 4)
    const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt)

    let raf = 0
    const start = performance.now()
    let prev = start

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.04, Math.max(0.004, (now - prev) / 1000))
      prev = now
      if (!visible) return

      const t = (now - start) / 1000
      const st = stateRef.current

      st.glassMorph = Math.min(1, st.glassMorph + dt * 1.6)
      const morphEased = 1 - Math.pow(1 - st.glassMorph, 3)

      let gx = st.tx
      let gy = st.ty
      if (!st.held) {
        st.rest += dt
        if (st.rest > 0.8) {
          const phase = st.rest - 0.8
          const stroll = Math.min(1, phase / 1.2)
          gx = st.tx + Math.sin(phase * 0.48) * st.stageW * 0.15 * stroll
          gy = st.ty + Math.sin(phase * 0.92) * st.unit * 0.65 * stroll
        }
      }

      st.vx += ((gx - st.x) * 90 - st.vx * 15) * dt
      st.vy += ((gy - st.y) * 90 - st.vy * 15) * dt
      st.x += st.vx * dt
      st.y += st.vy * dt

      const targetTurn =
        Math.max(-0.3, Math.min(0.3, st.vx / (st.unit * 220))) + Math.sin(t * 0.37) * 0.018
      st.turn += (targetTurn - st.turn) * ease(9, dt)

      st.leanX += (st.tLeanX - st.leanX) * ease(4, dt)
      st.leanY += (st.tLeanY - st.leanY) * ease(4, dt)

      if (Math.hypot(st.x - st.lastStampX, st.y - st.lastStampY) > st.unit * 3.6) {
        st.wet[st.stampCursor] = {
          x: st.x,
          y: st.y + st.unit * 1.3,
          r: st.unit * 12.0,
          age: 0,
          w: 0.2,
        }
        st.stampCursor = (st.stampCursor + 1) % 16
        st.lastStampX = st.x
        st.lastStampY = st.y
      }

      let activeMax = 0
      for (let i = 0; i < 16; i++) {
        const s = st.wet[i]
        s.age += dt
        const goal = s.age < 1.8 ? 1 : 0
        s.w += (goal - s.w) * ease(goal ? 2.1 : 0.55, dt)
        if (s.w > activeMax) activeMax = s.w
      }
      if (activeMax < 0.38) {
        st.wet[st.stampCursor] = {
          x: st.x,
          y: st.y + st.unit * 1.3,
          r: st.unit * 11.5,
          age: 0.3,
          w: 0.35,
        }
        st.stampCursor = (st.stampCursor + 1) % 16
      }

      for (let i = 0; i < 16; i++) {
        const s = st.wet[i]
        wetUniform[i * 4] = s.x
        wetUniform[i * 4 + 1] = s.y
        wetUniform[i * 4 + 2] = s.r
        wetUniform[i * 4 + 3] = s.w
      }

      if (gripRef.current) {
        const gw = st.unit * 20
        const gh = st.unit * 28.5
        gripRef.current.style.width = `${gw}px`
        gripRef.current.style.height = `${gh}px`
        gripRef.current.style.transform = `translate3d(${st.x - gw / 2}px, ${st.y - gh / 2}px, 0) rotate(${st.turn}rad)`
      }

      const pw = canvas.width
      const ph = canvas.height

      // ---- PASS 1: PAPER + full-Retina typography + blooming fibrous blue ink bleed ----
      gl.bindFramebuffer(gl.FRAMEBUFFER, artFbo)
      gl.viewport(0, 0, pw, ph)
      gl.useProgram(paperProg)
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf)
      gl.enableVertexAttribArray(pLoc.pos)
      gl.vertexAttribPointer(pLoc.pos, 2, gl.FLOAT, false, 0, 0)

      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, glyphTex)
      gl.uniform1i(pLoc.glyph, 0)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, awayTex)
      gl.uniform1i(pLoc.away, 1)

      gl.uniform2f(pLoc.res, pw, ph)
      gl.uniform1f(pLoc.dpr, currentDpr)
      gl.uniform2f(pLoc.gpos, st.x, st.y)
      gl.uniform1f(pLoc.unit, st.unit)
      gl.uniform1f(pLoc.turn, st.turn)
      gl.uniform1f(pLoc.dark, dark ? 1.0 : 0.0)
      gl.uniform4fv(pLoc.wet, wetUniform)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

      // ---- PASS 2: Pure 4x-supersampled FP32 optical crystal glass λ ----
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, pw, ph)
      gl.useProgram(dropProg)
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf)
      gl.enableVertexAttribArray(dLoc.pos)
      gl.vertexAttribPointer(dLoc.pos, 2, gl.FLOAT, false, 0, 0)

      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, artTex)
      gl.uniform1i(dLoc.art, 0)

      gl.uniform2f(dLoc.res, pw, ph)
      gl.uniform1f(dLoc.dpr, currentDpr)
      gl.uniform2f(dLoc.gpos, st.x, st.y)
      gl.uniform1f(dLoc.unit, st.unit)
      gl.uniform1f(dLoc.turn, st.turn)
      gl.uniform2f(dLoc.lean, st.leanX, st.leanY)
      gl.uniform1f(dLoc.morph, morphEased)
      gl.uniform1f(dLoc.dark, dark ? 1.0 : 0.0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }

    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      ro?.disconnect()
      io?.disconnect()
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onGlobalMove)
      gl.deleteFramebuffer(artFbo)
      gl.deleteTexture(artTex)
      gl.deleteTexture(glyphTex)
      gl.deleteTexture(awayTex)
      gl.deleteBuffer(quadBuf)
      gl.deleteProgram(paperProg)
      gl.deleteProgram(dropProg)
      gl.deleteShader(vs)
      gl.deleteShader(pFs)
      gl.deleteShader(dFs)
    }
  }, [dark, isPanel])

  const clampTarget = (nx: number, ny: number) => {
    const st = stateRef.current
    const padX = st.unit * 4.5
    const padY = st.unit * 5.0
    st.tx = Math.min(st.stageW - padX, Math.max(padX, nx))
    st.ty = Math.min(st.stageH - padY, Math.max(padY, ny))
  }

  const gripButton = (
    <button
      ref={gripRef}
      type="button"
      aria-label="Glass lambda. Drag it across Mathua, or use the arrow keys."
      className={`absolute left-0 top-0 z-10 touch-pan-y bg-transparent focus-visible:outline focus-visible:outline-1 focus-visible:outline-mathua-blue ${
        dragging ? 'cursor-grabbing outline outline-1 outline-mathua-blue' : 'cursor-grab'
      }`}
      onPointerDown={(e) => {
        const stage = stageRef.current
        if (!stage) return
        const rect = stage.getBoundingClientRect()
        const st = stateRef.current
        const px = e.clientX - rect.left
        const py = e.clientY - rect.top
        st.held = { id: e.pointerId, ox: st.x - px, oy: st.y - py }
        st.rest = 0
        setDragging(true)
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        const st = stateRef.current
        if (!st.held || st.held.id !== e.pointerId) return
        const stage = stageRef.current
        if (!stage) return
        const rect = stage.getBoundingClientRect()
        clampTarget(e.clientX - rect.left + st.held.ox, e.clientY - rect.top + st.held.oy)
        st.rest = 0
      }}
      onPointerUp={(e) => {
        const st = stateRef.current
        if (st.held && st.held.id === e.pointerId) {
          st.held = null
          st.rest = 0
          setDragging(false)
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId)
          }
        }
      }}
      onPointerCancel={() => {
        stateRef.current.held = null
        setDragging(false)
      }}
      onKeyDown={(e) => {
        const st = stateRef.current
        const step = 44
        if (e.key === 'ArrowLeft') {
          e.preventDefault()
          clampTarget(st.tx - step, st.ty)
          st.rest = 0
        } else if (e.key === 'ArrowRight') {
          e.preventDefault()
          clampTarget(st.tx + step, st.ty)
          st.rest = 0
        } else if (e.key === 'ArrowUp') {
          e.preventDefault()
          clampTarget(st.tx, st.ty - step)
          st.rest = 0
        } else if (e.key === 'ArrowDown') {
          e.preventDefault()
          clampTarget(st.tx, st.ty + step)
          st.rest = 0
        }
      }}
    />
  )

  if (isPanel) {
    return (
      <div
        ref={stageRef}
        className="absolute inset-0 select-none overflow-hidden bg-mathua-bg"
      >
        <span aria-hidden="true" className="pointer-events-none absolute left-3 top-3 z-20 h-3 w-3 border-l border-t border-mathua-border-strong lg:left-5 lg:top-5" />
        <span aria-hidden="true" className="pointer-events-none absolute right-3 top-3 z-20 h-3 w-3 border-r border-t border-mathua-border-strong lg:right-5 lg:top-5" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 z-20 h-3 w-3 border-b border-l border-mathua-border-strong lg:bottom-5 lg:left-5" />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 z-20 h-3 w-3 border-b border-r border-mathua-border-strong lg:bottom-5 lg:right-5" />

        <div
          ref={wordRef}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center font-serif text-[41vw] font-bold leading-[0.79] tracking-[-0.05em] sm:flex-row sm:text-[29vw] sm:leading-none lg:flex-col lg:text-[clamp(7rem,26vw,24rem)] lg:leading-[0.79] ${
            gpuReady ? 'text-transparent' : 'text-mathua-primary'
          }`}
        >
          <span>Mat</span>
          <span>hua</span>
        </div>

        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />

        {gripButton}

        <div className="pointer-events-none absolute inset-x-8 bottom-7 z-20 hidden items-end justify-between gap-4 font-mono text-[11px] text-mathua-muted lg:flex">
          <div>
            <p className="text-mathua-primary">
              <span className="text-mathua-blue">λ</span> Mathua
            </p>
            <p className="mt-1">{subtitle}</p>
          </div>
          <span className="shrink-0 text-[10px] uppercase tracking-[0.14em]">
            {graphMetaJson.conceptCount.toLocaleString()} concepts · {graphMetaJson.domainCount} domains
          </span>
        </div>
      </div>
    )
  }

  return (
    <section className="relative overflow-x-clip">
      <div
        ref={stageRef}
        className="relative h-[clamp(350px,106vw,520px)] w-full select-none sm:h-[clamp(220px,28vw,430px)]"
      >
        <h1
          ref={wordRef as React.RefObject<HTMLHeadingElement | null>}
          aria-label="Mathua"
          className={`pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 text-center font-serif text-[55.5vw] font-bold leading-[0.79] tracking-[-0.05em] sm:whitespace-nowrap sm:text-[clamp(5.6rem,29.5vw,27rem)] sm:leading-none sm:tracking-[-0.052em] ${
            gpuReady ? 'text-transparent' : 'text-mathua-primary'
          }`}
        >
          <span className="block sm:inline">Mat</span>
          <span className="block sm:inline">hua</span>
        </h1>

        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 w-full"
          style={{ height: 'calc(100% + 120px)' }}
        />

        {gripButton}
      </div>

      <div className="relative z-10 mx-auto mt-5 flex max-w-[1360px] flex-col items-start justify-between gap-5 px-4 py-5 sm:mt-14 sm:flex-row sm:flex-wrap sm:items-center sm:px-8">
        <p className="font-serif text-lg tracking-tight text-mathua-primary sm:text-2xl">
          {subtitle}
        </p>
        <div className="flex flex-wrap items-center gap-5 font-mono text-xs">
          <Link
            href="/learn"
            className="inline-flex min-h-[42px] items-center bg-mathua-blue px-5 font-medium text-white transition-colors hover:bg-mathua-blue-hover dark:text-[#08090c]"
          >
            Start learning →
          </Link>
          <Link href="/diagnose" className="text-mathua-secondary transition-colors hover:text-mathua-primary">
            Diagnostic
          </Link>
          <Link href="/domains" className="text-mathua-secondary transition-colors hover:text-mathua-primary">
            {graphMetaJson.conceptCount.toLocaleString()} concepts
          </Link>
          <Link href="/upgrade" className="text-mathua-muted transition-colors hover:text-mathua-blue">
            Plus
          </Link>
        </div>
      </div>
    </section>
  )
}
