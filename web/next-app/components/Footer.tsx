'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import graphMetaJson from '../data/graph.meta.json'
import { useAuthState } from '../hooks/useAuthState'
import { useTheme } from '../hooks/useTheme'
import { getEntitlements } from '../lib/api'
import { CREATOR_LINKS, SUPPORT_URL } from '../lib/creatorLinks'
import type { GraphMeta } from '../lib/graphPayload'
import { SITE_URL } from '../lib/site'

const graphMeta = graphMetaJson as GraphMeta

export type InverseFooterStudyId = 'triple' | 'crystal' | 'capillary'

export interface InverseFooterStudy {
  id: InverseFooterStudyId
  invertsSurface: boolean
}

export const INVERSE_FOOTER_STUDIES: readonly InverseFooterStudy[] = [
  { id: 'triple', invertsSurface: true },
  { id: 'crystal', invertsSurface: false },
  { id: 'capillary', invertsSurface: true },
] as const

const ROTATION_STORAGE_KEY = 'mathua_footer_inverse_idx'

export interface FooterProps {
  className?: string
  compactTop?: boolean
}

// ---------------------------------------------------------------------------
// 1. Felzenszwalb & Huttenlocher 2D Exact Euclidean Distance Transform (EDT)
//    Produces:
//      - outer distance (away from letter edges, for organic capillary bleed)
//      - lightly smoothed inner distance (for crisp flat-crown architectural
//        cut-crystal bevels without puffy rounded corner dots)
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

function runEdt2D(grid: Float32Array, w: number, h: number) {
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
}

function smoothGridSeparable(src: Float32Array, w: number, h: number, radius: number, passes: number): Float32Array {
  const cur = new Float32Array(src)
  const tmp = new Float32Array(w * h)
  const span = radius * 2 + 1

  for (let pass = 0; pass < passes; pass++) {
    for (let y = 0; y < h; y++) {
      const row = y * w
      let acc = 0
      for (let k = -radius; k <= radius; k++) {
        acc += cur[row + Math.max(0, Math.min(w - 1, k))]
      }
      for (let x = 0; x < w; x++) {
        tmp[row + x] = acc / span
        const xOut = Math.max(0, Math.min(w - 1, x - radius))
        const xIn = Math.max(0, Math.min(w - 1, x + radius + 1))
        acc += cur[row + xIn] - cur[row + xOut]
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0
      for (let k = -radius; k <= radius; k++) {
        acc += tmp[Math.max(0, Math.min(h - 1, k)) * w + x]
      }
      for (let y = 0; y < h; y++) {
        cur[y * w + x] = acc / span
        const yOut = Math.max(0, Math.min(h - 1, y - radius))
        const yIn = Math.max(0, Math.min(h - 1, y + radius + 1))
        acc += tmp[yIn * w + x] - tmp[yOut * w + x]
      }
    }
  }
  return cur
}

function pack16BitField(grid: Float32Array, maxVal: number): Uint8Array {
  const out = new Uint8Array(grid.length * 4)
  for (let i = 0; i < grid.length; i++) {
    const clamped = Math.max(0, Math.min(1, grid[i] / maxVal))
    const scaled = clamped * 65535
    out[i * 4] = Math.floor(scaled / 256)
    out[i * 4 + 1] = Math.floor(scaled) & 255
    out[i * 4 + 2] = 0
    out[i * 4 + 3] = 255
  }
  return out
}

function computeDistanceFields(alpha: Uint8ClampedArray, w: number, h: number) {
  const INF = 1e12
  const outer = new Float32Array(w * h)
  const inner = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) {
    const inside = alpha[i * 4 + 3] > 127
    outer[i] = inside ? 0 : INF
    inner[i] = inside ? INF : 0
  }
  runEdt2D(outer, w, h)
  runEdt2D(inner, w, h)

  let maxInner = 8
  for (let i = 0; i < inner.length; i++) {
    if (inner[i] > maxInner && inner[i] < 500) maxInner = inner[i]
  }
  const smoothInner = smoothGridSeparable(inner, w, h, 1, 2)

  return {
    outerPacked: pack16BitField(outer, 64),
    innerPacked: pack16BitField(smoothInner, maxInner),
  }
}

// ---------------------------------------------------------------------------
// 2. Shared GLSL primitives (exact architectural λ & studio softbox as Hero)
// ---------------------------------------------------------------------------

const VERT_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`

const SHARED_GLSL = `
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

// Exact architectural Greek lambda (λ) matching the Hero
float sdLambda(vec2 q) {
  float dCurl  = sdCap(q, vec2(-5.8, -11.6), vec2(-2.1, -11.8), 1.95, 2.40);
  float dSpine = sdCap(q, vec2(-2.1, -11.8), vec2(6.3, 11.6), 2.40, 2.75);
  float dLeg   = sdCap(q, vec2(0.85, -1.0), vec2(-6.5, 11.6), 2.45, 2.75);
  return smin(smin(dCurl, dSpine, 1.55), dLeg, 2.15);
}

// C2 smooth crystal-lens dome profile matching the Hero's optical crystal λ
float lambdaDome(vec2 q) {
  float d = sdLambda(q);
  if (d >= 0.0) return 0.0;
  float t = clamp(-d / 3.05, 0.0, 1.0);
  return 3.85 * sqrt(1.0 - pow(1.0 - t, 2.35));
}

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

vec3 studioEnv(vec3 r, float darkSurface) {
  vec2 p = r.xy / (abs(r.z) + 0.28);

  float winX = smoothstep(-1.35, -1.26, p.x) * (1.0 - smoothstep(-0.18, -0.10, p.x));
  float winY = smoothstep(-1.45, -1.36, p.y) * (1.0 - smoothstep(-0.22, -0.13, p.y));
  float mullion = 1.0 - 0.92 * exp(-pow((p.x + 0.72) * 18.0, 2.0));
  float softbox = winX * winY * mullion;

  float rimTube = smoothstep(0.76, 0.93, dot(normalize(r), normalize(vec3(0.66, 0.58, 0.46))));
  rimTube = pow(rimTube, 6.0);

  float topSlit = smoothstep(0.85, 0.96, dot(normalize(r), normalize(vec3(-0.22, -0.78, 0.58))));

  vec3 baseEnv = darkSurface > 0.5 ? vec3(0.015, 0.025, 0.045) : vec3(0.14, 0.17, 0.21);
  vec3 env = baseEnv;
  env += vec3(1.0, 0.995, 0.985) * softbox * (darkSurface > 0.5 ? 2.35 : 1.95);
  env += vec3(0.92, 0.97, 1.0) * topSlit * 2.0;
  env += vec3(0.55, 0.85, 1.0) * rimTube * 1.5;
  return env;
}
`

// ---------------------------------------------------------------------------
// 3. PASS 1 FOR CRYSTAL & TRIPLE-INVERSE STUDIES:
//    Solid typographic ink λ gliding behind architectural cut-crystal "Mathua"
//    with organic fibrous cobalt capillary bleed on motion.
// ---------------------------------------------------------------------------

const CRYSTAL_BG_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform vec2 u_res;
uniform float u_dpr;
uniform vec2 u_pos;
uniform float u_unit;
uniform float u_turn;
uniform float u_plateDark;
uniform vec4 u_wet[16];

${SHARED_GLSL}

void main() {
  vec2 uv = vec2(v_uv.x, 1.0 - v_uv.y);
  vec2 cssPx = (uv * u_res) / max(1.0, u_dpr);

  // Exact Mathua palette tokens: dark --bg = #0c0d0f, light --bg = #ffffff
  vec3 pageCol  = u_plateDark > 0.5 ? vec3(0.0484, 0.0520, 0.0589) : vec3(1.0, 1.0, 1.0);
  vec3 inkCol   = u_plateDark > 0.5 ? vec3(0.953, 0.937, 0.902)    : vec3(0.0484, 0.0520, 0.0589);
  vec3 bleedCol = u_plateDark > 0.5 ? vec3(0.14, 0.56, 1.0)        : vec3(0.09, 0.36, 0.86);

  vec3 col = pageCol;

  vec2 q = rot2(-u_turn) * ((cssPx - u_pos) / max(1.0, u_unit));
  float dLam = sdLambda(q);
  float aa = max(0.032, 0.85 / max(1.0, u_unit * u_dpr));
  float lamMask = smoothstep(aa, -aa, dLam);

  float wet = 0.22;
  for (int i = 0; i < 16; i++) {
    vec4 s = u_wet[i];
    if (s.w <= 0.002) continue;
    float dist = length(cssPx - s.xy);
    float falloff = smoothstep(s.z, s.z * 0.14, dist);
    wet = max(wet, falloff * s.w);
  }

  float dLamCss = max(0.0, dLam) * u_unit;
  if (wet > 0.02 && dLam > -0.15 && dLamCss < 48.0) {
    vec2 wp = cssPx * 0.072;
    vec2 warp = vec2(fbm2(wp), fbm2(wp + vec2(5.2, 1.3))) * 1.65;
    float cluster = smoothstep(0.32, 0.78, gnoise(cssPx * 0.034 + warp * 0.45));
    float vein = gnoise(cssPx * 0.12 + warp);
    float hair = gnoise(cssPx * 0.30 - warp * 1.3);
    float reach = wet * cluster * (26.0 * pow(vein, 3.0) + 12.0 * pow(hair, 2.5));
    float bleedMask = smoothstep(reach + 0.9, max(0.0, reach - 0.9), dLamCss);
    float body = bleedMask * (1.0 - lamMask);
    vec3 poolCol = mix(bleedCol * 0.82, bleedCol * 1.06, smoothstep(0.0, 14.0, dLamCss));
    col = mix(col, poolCol, body * (u_plateDark > 0.5 ? 0.92 : 0.84));
  }

  col = mix(col, inkCol, lamMask);
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`

// ---------------------------------------------------------------------------
// 4. PASS 2 FOR CRYSTAL & TRIPLE-INVERSE STUDIES:
//    Flat-crown architectural cut-crystal "Mathua" refracting the gliding ink λ
// ---------------------------------------------------------------------------

const CUT_CRYSTAL_WORD_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform sampler2D u_bg;
uniform sampler2D u_glyph;
uniform sampler2D u_inner;
uniform vec2 u_res;
uniform float u_dpr;
uniform vec2 u_lean;
uniform float u_plateDark;

${SHARED_GLSL}

float unpack16(vec2 rg) {
  return (rg.r * 255.0 * 256.0 + rg.g * 255.0) / 65535.0;
}

float chamferHeight(vec2 uv) {
  float t = unpack16(texture(u_inner, uv).rg);
  if (t <= 0.0005) return 0.0;
  float bevel = smoothstep(0.0, 0.36, t);
  return 2.65 * pow(bevel, 0.68) + 0.28 * t;
}

void main() {
  vec2 texUv = vec2(v_uv.x, 1.0 - v_uv.y);
  vec3 bgCol = texture(u_bg, v_uv).rgb;

  vec2 shadOff = vec2(7.0, 11.0) * u_dpr / u_res;
  float shadGlyph = texture(u_glyph, clamp(texUv - shadOff, 0.001, 0.999)).a;
  float glyph = texture(u_glyph, texUv).a;
  if (shadGlyph > 0.01 && glyph < 0.99) {
    bgCol *= 1.0 - shadGlyph * (1.0 - glyph) * (u_plateDark > 0.5 ? 0.52 : 0.14);
  }

  if (glyph <= 0.004) {
    outColor = vec4(bgCol, 1.0);
    return;
  }

  vec2 eps = vec2(1.8 * u_dpr) / u_res;
  float t0 = unpack16(texture(u_inner, texUv).rg);
  float h0 = chamferHeight(texUv);
  float hx = (chamferHeight(clamp(texUv + vec2(eps.x, 0.0), 0.001, 0.999)) -
              chamferHeight(clamp(texUv - vec2(eps.x, 0.0), 0.001, 0.999))) * 0.5;
  float hy = (chamferHeight(clamp(texUv + vec2(0.0, eps.y), 0.001, 0.999)) -
              chamferHeight(clamp(texUv - vec2(0.0, eps.y), 0.001, 0.999))) * 0.5;

  float bevelZone = 1.0 - smoothstep(0.18, 0.44, t0);
  float slopeGain = 2.4 + bevelZone * 2.2;
  vec3 N = normalize(vec3(-hx * slopeGain, hy * slopeGain, 1.0));
  vec3 V = normalize(vec3(u_lean.x * 0.15, -u_lean.y * 0.15, 1.0));

  float thickness = h0 + 0.65;
  vec3 refracted = vec3(0.0);
  float iors[3] = float[3](1.45, 1.50, 1.555);
  for (int c = 0; c < 3; c++) {
    vec3 rayIn = refract(-V, N, 1.0 / iors[c]);
    if (length(rayIn) < 0.001) rayIn = -V;
    vec2 shiftPx = (rayIn.xy / max(0.24, -rayIn.z)) * (thickness * 8.2 + 9.0) * u_dpr;
    vec2 sampleUv = clamp(v_uv + shiftPx / u_res, 0.001, 0.999);
    vec3 s = texture(u_bg, sampleUv).rgb;
    if (c == 0) refracted.r = s.r;
    else if (c == 1) refracted.g = s.g;
    else refracted.b = s.b;
  }

  vec3 flintTint = u_plateDark > 0.5
    ? pow(vec3(0.92, 0.97, 1.0), vec3(thickness * 0.28))
    : pow(vec3(0.90, 0.93, 0.96), vec3(thickness * 0.34));
  vec3 transmission = refracted * flintTint;

  float ndotv = max(dot(N, V), 0.0);
  float fresnel = 0.055 + 0.945 * pow(1.0 - ndotv, 3.8);
  float bevelDarken = bevelZone * smoothstep(0.14, 0.58, 1.0 - ndotv);
  transmission *= 1.0 - bevelDarken * (u_plateDark > 0.5 ? 0.38 : 0.42);

  if (u_plateDark < 0.5) {
    float faceTint = smoothstep(0.0, 0.25, t0);
    transmission = mix(transmission, transmission * vec3(0.93, 0.955, 0.985), faceTint * 0.65);
  }

  vec3 R = reflect(-V, N);
  R.xy += u_lean * 0.18;
  vec3 env = studioEnv(normalize(R), u_plateDark);

  vec3 edgePrismatic = (u_plateDark > 0.5 ? vec3(0.28, 0.72, 1.0) : vec3(0.12, 0.46, 0.92))
    * pow(1.0 - ndotv, 2.5) * bevelZone * (u_plateDark > 0.5 ? 0.48 : 0.34);

  vec3 glassCol = transmission * (1.0 - fresnel * 0.34)
    + env * (u_plateDark > 0.5 ? (0.10 + fresnel * 0.92) : (0.04 + fresnel * 0.86))
    + edgePrismatic;

  float outerLip = 1.0 - smoothstep(0.0, 0.065, t0);
  if (u_plateDark > 0.5) {
    glassCol += vec3(0.84, 0.94, 1.0) * outerLip * 0.48;
  } else {
    float topLeftLight = clamp(dot(normalize(vec2(-N.x, N.y) + 0.001), normalize(vec2(-0.7, -0.7))), 0.0, 1.0);
    vec3 lightLip = mix(vec3(0.12, 0.17, 0.26), vec3(1.0, 1.0, 1.0), topLeftLight);
    glassCol = mix(glassCol, lightLip, outerLip * 0.62);
  }

  glassCol = glassCol / (1.0 + glassCol * 0.14);
  outColor = vec4(mix(bgCol, glassCol, glyph), 1.0);
}
`

// ---------------------------------------------------------------------------
// 5. CAPILLARY NEGATIVE STUDY:
//    Inverted cotton-paper plate with organic dark-indigo letterpress bleed
//    resolved into razor-sharp dry focus by a sculpted smoked-crystal λ.
// ---------------------------------------------------------------------------

const CAPILLARY_PAPER_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform sampler2D u_glyph;
uniform sampler2D u_away;
uniform vec2 u_res;
uniform float u_dpr;
uniform vec2 u_pos;
uniform float u_unit;
uniform float u_turn;
uniform float u_plateDark;
uniform float u_time;
uniform vec4 u_clear[16];

${SHARED_GLSL}

void main() {
  vec2 uv = vec2(v_uv.x, 1.0 - v_uv.y);
  vec2 cssPx = (uv * u_res) / max(1.0, u_dpr);

  float glyphSharp = texture(u_glyph, uv).a;
  vec2 awayRG = texture(u_away, uv).rg;
  float away = ((awayRG.r * 255.0 * 256.0 + awayRG.g * 255.0) / 65535.0) * 128.0;

  vec3 pageCol = u_plateDark > 0.5 ? vec3(0.0484, 0.0520, 0.0589) : vec3(1.0, 1.0, 1.0);
  vec3 inkCol  = u_plateDark > 0.5 ? vec3(0.953, 0.937, 0.902)    : vec3(0.0484, 0.0520, 0.0589);
  vec3 indigoInk = u_plateDark > 0.5 ? vec3(0.10, 0.36, 0.82) : vec3(0.07, 0.17, 0.42);
  vec3 cobaltTip = u_plateDark > 0.5 ? vec3(0.20, 0.62, 1.0)  : vec3(0.11, 0.39, 0.86);

  float clarity = 0.0;
  float curDist = length(cssPx - u_pos);
  clarity = max(clarity, smoothstep(u_unit * 14.5, u_unit * 5.2, curDist));
  for (int i = 0; i < 16; i++) {
    vec4 s = u_clear[i];
    if (s.w <= 0.002) continue;
    float dist = length(cssPx - s.xy);
    float falloff = smoothstep(s.z, s.z * 0.20, dist);
    clarity = max(clarity, falloff * s.w);
  }
  float bleedStrength = clamp(1.0 - clarity, 0.0, 1.0);

  vec2 bOff = vec2(2.0 * u_dpr) / u_res;
  float glyphSoft = (
    glyphSharp * 0.50 +
    texture(u_glyph, clamp(uv + vec2(bOff.x, 0.0), 0.001, 0.999)).a * 0.125 +
    texture(u_glyph, clamp(uv - vec2(bOff.x, 0.0), 0.001, 0.999)).a * 0.125 +
    texture(u_glyph, clamp(uv + vec2(0.0, bOff.y), 0.001, 0.999)).a * 0.125 +
    texture(u_glyph, clamp(uv - vec2(0.0, bOff.y), 0.001, 0.999)).a * 0.125
  );
  float glyph = mix(glyphSharp, glyphSoft, bleedStrength * 0.68);
  vec3 letterInk = mix(inkCol, mix(inkCol, indigoInk, u_plateDark > 0.5 ? 0.16 : 0.28), bleedStrength);
  vec3 col = mix(pageCol, letterInk, glyph);

  // Irregular organic capillary ink soak (base floor = 0.0, zero uniform neon outline)
  if (bleedStrength > 0.01 && away < 54.0 * u_dpr) {
    vec2 fiberScale = vec2(cssPx.x * 0.055, cssPx.y * 0.088);
    vec2 warp = vec2(
      fbm2(fiberScale + vec2(u_time * 0.03, 0.0)),
      fbm2(fiberScale + vec2(5.7, 2.3 - u_time * 0.02))
    ) * 1.85;

    float patchMask = smoothstep(0.30, 0.74, gnoise(cssPx * 0.022 + warp * 0.35));
    float vein = gnoise(cssPx * 0.105 + warp);
    float microFiber = gnoise(cssPx * 0.34 - warp * 1.45);
    float reach = bleedStrength * u_dpr * patchMask * (34.0 * pow(vein, 2.75) + 14.0 * pow(microFiber, 2.4));

    float bleedMask = smoothstep(reach + 1.0 * u_dpr, max(0.0, reach - 1.1 * u_dpr), away);
    float body = bleedMask * (1.0 - glyphSharp);
    float tipT = smoothstep(0.0, 18.0 * u_dpr, away);
    vec3 capillaryCol = mix(indigoInk, cobaltTip, tipT);
    float alpha = body * mix(0.86, 0.48, tipT) * (u_plateDark > 0.5 ? 0.92 : 0.85);
    col = mix(col, capillaryCol, alpha);
  }

  // Crisp cast shadow beneath the sculpted crystal λ
  vec2 qShad = rot2(-u_turn) * ((cssPx - (u_pos + vec2(u_unit * 1.35, u_unit * 1.95))) / max(1.0, u_unit));
  float dShad = sdLambda(qShad);
  float shadow = smoothstep(2.2, -0.7, dShad);
  col *= 1.0 - shadow * (u_plateDark > 0.5 ? 0.55 : 0.22);

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`

const LAMBDA_CLARITY_LENS_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform sampler2D u_art;
uniform sampler2D u_glyph;
uniform vec2 u_res;
uniform float u_dpr;
uniform vec2 u_pos;
uniform float u_unit;
uniform float u_turn;
uniform vec2 u_lean;
uniform float u_plateDark;

${SHARED_GLSL}

vec3 sampleSharpScene(vec2 uv) {
  vec2 texUv = vec2(uv.x, 1.0 - uv.y);
  float g = texture(u_glyph, texUv).a;
  vec3 pageCol = u_plateDark > 0.5 ? vec3(0.0484, 0.0520, 0.0589) : vec3(1.0, 1.0, 1.0);
  vec3 inkCol  = u_plateDark > 0.5 ? vec3(0.953, 0.937, 0.902)    : vec3(0.0484, 0.0520, 0.0589);
  return mix(pageCol, inkCol, g);
}

vec3 sampleSmokedLambda(vec2 artUv, vec2 cssPx) {
  vec2 q = rot2(-u_turn) * ((cssPx - u_pos) / max(1.0, u_unit));
  float dExact = sdLambda(q);
  float aa = max(0.032, 0.85 / max(1.0, u_unit * u_dpr));
  float inside = smoothstep(aa, -aa, dExact);
  vec3 artCol = texture(u_art, artUv).rgb;
  if (inside <= 0.001) return artCol;

  float h0 = lambdaDome(q);
  float eps = 0.035;
  float hx = (lambdaDome(q + vec2(eps, 0.0)) - lambdaDome(q - vec2(eps, 0.0))) / (2.0 * eps);
  float hy = (lambdaDome(q + vec2(0.0, eps)) - lambdaDome(q - vec2(0.0, eps))) / (2.0 * eps);

  vec2 screenSlope = rot2(u_turn) * vec2(hx, hy);
  vec3 N = normalize(vec3(-screenSlope.x * 1.15, screenSlope.y * 1.15, 1.0));
  vec3 V = normalize(vec3(u_lean.x * 0.12, -u_lean.y * 0.12, 1.0));

  float thickness = h0 + 0.35;
  float gap = 1.6;
  vec3 refracted = vec3(0.0);
  float iors[3] = float[3](1.46, 1.50, 1.545);

  for (int c = 0; c < 3; c++) {
    vec3 rayIn = refract(-V, N, 1.0 / iors[c]);
    if (length(rayIn) < 0.001) rayIn = -V;
    vec2 shiftUnits = (rayIn.xy / max(0.24, -rayIn.z)) * (thickness * 0.56 + gap * 0.42);
    vec2 shiftUv = (shiftUnits * u_unit * u_dpr) / u_res;
    vec2 sampleUv = clamp(artUv + shiftUv, 0.001, 0.999);
    vec3 s = sampleSharpScene(sampleUv);
    if (c == 0) refracted.r = s.r;
    else if (c == 1) refracted.g = s.g;
    else refracted.b = s.b;
  }

  vec3 tintBase = u_plateDark > 0.5 ? vec3(0.90, 0.96, 1.0) : vec3(0.62, 0.67, 0.74);
  vec3 transmission = refracted * pow(tintBase, vec3(thickness * 0.50));

  float ndotv = max(dot(N, V), 0.0);
  float fresnel = 0.05 + 0.95 * pow(1.0 - ndotv, 4.0);
  float darkBevel = smoothstep(0.30, 0.62, 1.0 - ndotv) * (1.0 - smoothstep(0.72, 0.92, 1.0 - ndotv));
  transmission *= 1.0 - darkBevel * (u_plateDark > 0.5 ? 0.38 : 0.46);

  vec3 R = reflect(-V, N);
  R.xy += u_lean * 0.14;
  vec3 env = studioEnv(normalize(R), 1.0);

  vec3 edgeCol = u_plateDark > 0.5
    ? vec3(0.24, 0.68, 1.0) * pow(1.0 - ndotv, 3.0) * 0.36
    : vec3(0.10, 0.44, 0.94) * pow(1.0 - ndotv, 2.8) * 0.42;

  vec3 glassCol = transmission * (1.0 - fresnel * 0.45) + env * (0.10 + fresnel * 0.95) + edgeCol;

  float outerEdge = smoothstep(-0.26, -0.02, dExact);
  glassCol += (u_plateDark > 0.5 ? vec3(0.86, 0.95, 1.0) : vec3(0.98, 0.99, 1.0)) * outerEdge * 0.52;
  glassCol = glassCol / (1.0 + glassCol * 0.14);

  return mix(artCol, glassCol, inside);
}

void main() {
  vec2 cssBase = vec2(v_uv.x, 1.0 - v_uv.y) * u_res / max(1.0, u_dpr);
  vec2 qCenter = rot2(-u_turn) * ((cssBase - u_pos) / max(1.0, u_unit));

  if (sdLambda(qCenter) > 0.6) {
    outColor = vec4(texture(u_art, v_uv).rgb, 1.0);
    return;
  }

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
    sum += sampleSmokedLambda(sUv, sCss);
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

interface Stamp {
  x: number
  y: number
  r: number
  age: number
  w: number
}

const CREDITS = [
  'MIT License',
  'Avatars by DiceBear',
  'Lesson content: Algebrica (CC BY-NC 4.0)',
  'Lesson content: OpenStax (CC BY-NC-SA 4.0)',
  'Glossary: OpenStax, DLMF and others',
] as const

export default function Footer({ className = '', compactTop = false }: FooterProps) {
  const { theme } = useTheme()
  const pageDark = theme !== 'light'
  const { loggedIn, user } = useAuthState()

  const [variant, setVariant] = useState<InverseFooterStudyId>('triple')
  const [gpuReady, setGpuReady] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [entitledPlus, setEntitledPlus] = useState(false)
  const [shareStatus, setShareStatus] = useState<'idle' | 'copied' | 'error'>('idle')

  // Silently rotate across all three inverse studies on each visit/page load.
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(ROTATION_STORAGE_KEY)
      const prev = raw !== null ? Number.parseInt(raw, 10) : -1
      const next = Number.isFinite(prev) ? (prev + 1) % INVERSE_FOOTER_STUDIES.length : 0
      window.sessionStorage.setItem(ROTATION_STORAGE_KEY, String(next))
      setVariant(INVERSE_FOOTER_STUDIES[next].id)
    } catch {
      // Restricted storage keeps the default inverse study.
    }
  }, [])

  useEffect(() => {
    if (!loggedIn) {
      setEntitledPlus(false)
      return
    }
    if (user?.role === 'owner' || user?.role === 'admin') {
      setEntitledPlus(true)
      return
    }
    let cancelled = false
    getEntitlements()
      .then((ent) => {
        if (!cancelled) setEntitledPlus(Boolean(ent?.premium))
      })
      .catch(() => {
        if (!cancelled) setEntitledPlus(false)
      })
    return () => {
      cancelled = true
    }
  }, [loggedIn, user?.role])

  const hasPlus = loggedIn && (user?.role === 'owner' || user?.role === 'admin' || entitledPlus)

  useEffect(() => {
    if (shareStatus === 'idle') return
    const timer = window.setTimeout(() => setShareStatus('idle'), 2200)
    return () => window.clearTimeout(timer)
  }, [shareStatus])

  async function shareMathua() {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Mathua',
          text: 'Learn math with Mathua.',
          url: SITE_URL,
        })
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }

    try {
      await navigator.clipboard.writeText(SITE_URL)
      setShareStatus('copied')
    } catch {
      setShareStatus('error')
    }
  }

  const footerRef = useRef<HTMLElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const wordRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const gripRef = useRef<HTMLButtonElement | null>(null)

  const variantRef = useRef<InverseFooterStudyId>(variant)
  variantRef.current = variant

  const darkRef = useRef<boolean>(pageDark)
  darkRef.current = pageDark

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
    unit: 12,
    stageW: 1440,
    stageH: 400,
    stacked: false,
    held: null as { id: number; ox: number; oy: number } | null,
    visible: false,
    lastStampX: -9999,
    lastStampY: -9999,
    stampCursor: 0,
    stamps: Array.from({ length: 16 }, (): Stamp => ({ x: 0, y: 0, r: 0, age: 99, w: 0 })),
  })

  const clampTarget = (nx: number, ny: number) => {
    const st = stateRef.current
    const padX = st.unit * 5.0
    const padY = st.unit * 5.5
    st.tx = Math.min(Math.max(padX, st.stageW - padX), Math.max(padX, nx))
    st.ty = Math.min(Math.max(padY, st.stageH - padY), Math.max(padY, ny))
  }

  useEffect(() => {
    const footer = footerRef.current
    const stage = stageRef.current
    const word = wordRef.current
    const canvas = canvasRef.current
    if (!footer || !stage || !word || !canvas) return

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let disposed = false
    let pauseUntil = 0
    let deferredBootTimer: number | null = null
    let glCleanup: (() => void) | null = null
    let startLoop: (() => void) | null = null
    let stopLoop: (() => void) | null = null

    const isEditableTarget = (el: Element | null): boolean => {
      if (!el) return false
      const tag = el.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'MATH-FIELD') return true
      return (el as HTMLElement).isContentEditable === true
    }

    const isInputBusy = (now: number): boolean => {
      if (now < pauseUntil) return true
      if (isEditableTarget(document.activeElement)) return true
      const win: Window & { mathVirtualKeyboard?: { visible?: boolean } } = window
      return Boolean(win.mathVirtualKeyboard?.visible)
    }

    const onFocusChange = (e: FocusEvent) => {
      if (isEditableTarget(e.target as Element | null)) {
        pauseUntil = performance.now() + 700
        if (e.type === 'focusout' && stateRef.current.visible && !glCleanup) {
          if (deferredBootTimer !== null) window.clearTimeout(deferredBootTimer)
          deferredBootTimer = window.setTimeout(() => {
            deferredBootTimer = null
            if (!disposed && stateRef.current.visible && !isInputBusy(performance.now())) {
              bootWebGL()
              startLoop?.()
            }
          }, 750)
        }
      }
    }

    document.addEventListener('focusin', onFocusChange, true)
    document.addEventListener('focusout', onFocusChange, true)

    const bootWebGL = () => {
      if (disposed || glCleanup) return

      const gl = canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: false,
      })
      if (!gl) return

      const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC)
      const fsCrysBg = compileShader(gl, gl.FRAGMENT_SHADER, CRYSTAL_BG_FRAG)
      const fsCrysWord = compileShader(gl, gl.FRAGMENT_SHADER, CUT_CRYSTAL_WORD_FRAG)
      const fsCapPaper = compileShader(gl, gl.FRAGMENT_SHADER, CAPILLARY_PAPER_FRAG)
      const fsLamLens = compileShader(gl, gl.FRAGMENT_SHADER, LAMBDA_CLARITY_LENS_FRAG)
      if (!vs || !fsCrysBg || !fsCrysWord || !fsCapPaper || !fsLamLens) return

      const progCrysBg = linkProgram(gl, vs, fsCrysBg)
      const progCrysWord = linkProgram(gl, vs, fsCrysWord)
      const progCapPaper = linkProgram(gl, vs, fsCapPaper)
      const progLamLens = linkProgram(gl, vs, fsLamLens)
      if (!progCrysBg || !progCrysWord || !progCapPaper || !progLamLens) return

      const quadBuf = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW)

      const createTex = () => {
        const t = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, t)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        return t
      }

      const glyphTex = createTex()
      const awayTex = createTex()
      const innerTex = createTex()
      const pass1Tex = createTex()
      const fbo = gl.createFramebuffer()

      let curW = 1
      let curH = 1
      let curDpr = 1
      let initialized = false

      const setupWordTextures = () => {
        if (disposed) return
        const rect = stage.getBoundingClientRect()
        if (rect.width < 10 || rect.height < 10) return
        const isStacked = rect.width <= 640
        const dpr = Math.min(window.devicePixelRatio || 1, isStacked ? 1.5 : 2)
        const w = Math.max(2, Math.round(rect.width * dpr))
        const h = Math.max(2, Math.round(rect.height * dpr))
        curW = w
        curH = h
        curDpr = dpr

        canvas.width = w
        canvas.height = h

        const prevW = stateRef.current.stageW
        const prevH = stateRef.current.stageH
        const modeFlipped = initialized && stateRef.current.stacked !== isStacked
        stateRef.current.stageW = rect.width
        stateRef.current.stageH = rect.height
        stateRef.current.stacked = isStacked

        const style = window.getComputedStyle(word)
        // Scale from container width rather than viewport width so sidebar layouts never clip edges
        const cssFontSize = isStacked
          ? rect.width * 0.555
          : Math.min(370, Math.max(76, rect.width * 0.245))
        const fontSize = cssFontSize * dpr
        const fontWeight = style.fontWeight || '700'
        const fontFamily = style.fontFamily || 'sans-serif'

        const off = document.createElement('canvas')
        off.width = w
        off.height = h
        const ctx = off.getContext('2d')
        if (!ctx) return

        ctx.clearRect(0, 0, w, h)
        ctx.fillStyle = '#ffffff'
        ctx.textAlign = 'left'
        ctx.textBaseline = 'alphabetic'
        ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`

        const drawTrackedLine = (line: string, baselineY: number, trackingRatio: number) => {
          const tracking = -fontSize * trackingRatio
          const widths: number[] = []
          let totalW = 0
          for (const ch of line) {
            const wCh = ctx.measureText(ch).width
            widths.push(wCh)
            totalW += wCh
          }
          totalW += tracking * (line.length - 1)
          let cx = (w - totalW) * 0.5
          for (let i = 0; i < line.length; i++) {
            ctx.fillText(line[i], cx, baselineY)
            cx += widths[i] + tracking
          }
        }

        const metrics = ctx.measureText('M')
        const ascent = metrics.actualBoundingBoxAscent || fontSize * 0.72
        const descent = metrics.actualBoundingBoxDescent || fontSize * 0.16

        let opticalCenterY: number
        if (isStacked) {
          const lineStep = fontSize * 0.79
          const totalBlock = ascent + lineStep
          const topPad = Math.max(h * 0.04, (h - totalBlock) * 0.46)
          const base1 = topPad + ascent
          const base2 = base1 + lineStep
          drawTrackedLine('Mat', base1, 0.05)
          drawTrackedLine('hua', base2, 0.05)
          opticalCenterY = rect.height * 0.55
        } else {
          const baselineY = h * 0.52 + (ascent - descent) * 0.5
          drawTrackedLine('Mathua', baselineY, 0.048)
          opticalCenterY = baselineY / dpr - (ascent / dpr) * 0.45
        }

        gl.bindTexture(gl.TEXTURE_2D, glyphTex)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off)

        const ew = Math.max(2, Math.round(w * 0.5))
        const eh = Math.max(2, Math.round(h * 0.5))
        const edtCanvas = document.createElement('canvas')
        edtCanvas.width = ew
        edtCanvas.height = eh
        const edtCtx = edtCanvas.getContext('2d')
        if (!edtCtx) return
        edtCtx.drawImage(off, 0, 0, ew, eh)
        const imgData = edtCtx.getImageData(0, 0, ew, eh)
        const { outerPacked, innerPacked } = computeDistanceFields(imgData.data, ew, eh)

        gl.bindTexture(gl.TEXTURE_2D, awayTex)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ew, eh, 0, gl.RGBA, gl.UNSIGNED_BYTE, outerPacked)

        gl.bindTexture(gl.TEXTURE_2D, innerTex)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ew, eh, 0, gl.RGBA, gl.UNSIGNED_BYTE, innerPacked)

        gl.bindTexture(gl.TEXTURE_2D, pass1Tex)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pass1Tex, 0)
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)

        const capHeightCss = ascent / dpr
        const unit = isStacked
          ? Math.max(6.8, (capHeightCss * 1.44) / 28.0)
          : Math.max(4.8, (capHeightCss * 1.36) / 28.0)
        const st = stateRef.current
        st.unit = unit

        const restX = rect.width * (isStacked ? 0.62 : 0.52)
        if (!initialized || modeFlipped) {
          st.x = restX
          st.y = opticalCenterY
          st.tx = restX
          st.ty = opticalCenterY
          initialized = true
        } else if (prevW > 10 && prevH > 10) {
          const sx = rect.width / prevW
          const sy = rect.height / prevH
          st.x *= sx
          st.y *= sy
          st.tx *= sx
          st.ty *= sy
        }
        setGpuReady(true)
      }

      setupWordTextures()

      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          if (!disposed) setupWordTextures()
        })
      }

      const ro =
        typeof ResizeObserver !== 'undefined'
          ? new ResizeObserver(() => {
              if (!disposed && stateRef.current.visible) setupWordTextures()
            })
          : null
      ro?.observe(stage)

      const onStagePointerMove = (e: PointerEvent) => {
        const rect = stage.getBoundingClientRect()
        const px = e.clientX - rect.left
        const py = e.clientY - rect.top
        const st = stateRef.current
        st.tLeanX = Math.max(-1, Math.min(1, (px / Math.max(1, rect.width) - 0.5) * 2))
        st.tLeanY = Math.max(-1, Math.min(1, (py / Math.max(1, rect.height) - 0.5) * 2))
      }

      const onStagePointerLeave = () => {
        const st = stateRef.current
        st.tLeanX = 0
        st.tLeanY = 0
      }

      stage.addEventListener('pointermove', onStagePointerMove, { passive: true })
      stage.addEventListener('pointerleave', onStagePointerLeave)

      const stampArray = new Float32Array(16 * 4)
      const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt)
      let rafId = 0
      const startTime = performance.now()
      let lastTime = startTime

      const drawQuad = (prog: WebGLProgram) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf)
        const loc = gl.getAttribLocation(prog, 'a_pos')
        gl.enableVertexAttribArray(loc)
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
        gl.drawArrays(gl.TRIANGLES, 0, 6)
      }

      const render = (now: number) => {
        rafId = 0
        const st = stateRef.current
        if (disposed || !st.visible) return
        rafId = requestAnimationFrame(render)

        const dt = Math.min(0.04, Math.max(0.004, (now - lastTime) / 1000))
        lastTime = now

        if (curW < 2 || curH < 2 || isInputBusy(now)) return

        const t = (now - startTime) / 1000

        let gx = st.tx
        let gy = st.ty
        if (!reducedMotion && !st.held) {
          st.rest += dt
          if (st.rest > 0.8) {
            const phase = st.rest - 0.8
            const stroll = Math.min(1, phase / 1.2)
            gx = st.tx + Math.sin(phase * 0.48) * st.stageW * 0.15 * stroll
            gy = st.ty + Math.sin(phase * 0.92) * st.unit * 0.65 * stroll
          }
        }

        if (reducedMotion) {
          st.x = st.tx
          st.y = st.ty
          st.vx = 0
          st.vy = 0
          st.turn = 0
        } else {
          st.vx += ((gx - st.x) * 90 - st.vx * 15) * dt
          st.vy += ((gy - st.y) * 90 - st.vy * 15) * dt
          st.x += st.vx * dt
          st.y += st.vy * dt

          const targetTurn =
            Math.max(-0.3, Math.min(0.3, st.vx / (st.unit * 220))) + Math.sin(t * 0.37) * 0.018
          st.turn += (targetTurn - st.turn) * ease(9, dt)
          st.leanX += (st.tLeanX - st.leanX) * ease(4, dt)
          st.leanY += (st.tLeanY - st.leanY) * ease(4, dt)
        }

        const mode = variantRef.current
        if (!reducedMotion && Math.hypot(st.x - st.lastStampX, st.y - st.lastStampY) > st.unit * 3.4) {
          st.stamps[st.stampCursor] = {
            x: st.x,
            y: st.y + st.unit * 1.1,
            r: st.unit * (mode === 'capillary' ? 14.5 : 12.0),
            age: 0,
            w: 0.25,
          }
          st.stampCursor = (st.stampCursor + 1) % 16
          st.lastStampX = st.x
          st.lastStampY = st.y
        }

        const holdTime = mode === 'capillary' ? 2.6 : 1.8
        for (let i = 0; i < 16; i++) {
          const s = st.stamps[i]
          s.age += dt
          const goal = s.age < holdTime ? 1 : 0
          s.w += (goal - s.w) * ease(goal ? 2.2 : 0.6, dt)
          stampArray[i * 4] = s.x
          stampArray[i * 4 + 1] = s.y
          stampArray[i * 4 + 2] = s.r
          stampArray[i * 4 + 3] = s.w
        }

        if (gripRef.current) {
          const gw = st.unit * 20
          const gh = st.unit * 28.5
          gripRef.current.style.width = `${gw}px`
          gripRef.current.style.height = `${gh}px`
          gripRef.current.style.transform = `translate3d(${st.x - gw / 2}px, ${st.y - gh / 2}px, 0) rotate(${st.turn}rad)`
        }

        const isDark = darkRef.current

        if (mode === 'crystal' || mode === 'triple') {
          const plateDark = mode === 'triple' ? (isDark ? 0.0 : 1.0) : (isDark ? 1.0 : 0.0)

          gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
          gl.viewport(0, 0, curW, curH)
          gl.useProgram(progCrysBg)
          gl.uniform2f(gl.getUniformLocation(progCrysBg, 'u_res'), curW, curH)
          gl.uniform1f(gl.getUniformLocation(progCrysBg, 'u_dpr'), curDpr)
          gl.uniform2f(gl.getUniformLocation(progCrysBg, 'u_pos'), st.x, st.y)
          gl.uniform1f(gl.getUniformLocation(progCrysBg, 'u_unit'), st.unit)
          gl.uniform1f(gl.getUniformLocation(progCrysBg, 'u_turn'), st.turn)
          gl.uniform1f(gl.getUniformLocation(progCrysBg, 'u_plateDark'), plateDark)
          gl.uniform4fv(gl.getUniformLocation(progCrysBg, 'u_wet'), stampArray)
          drawQuad(progCrysBg)

          gl.bindFramebuffer(gl.FRAMEBUFFER, null)
          gl.viewport(0, 0, curW, curH)
          gl.useProgram(progCrysWord)
          gl.activeTexture(gl.TEXTURE0)
          gl.bindTexture(gl.TEXTURE_2D, pass1Tex)
          gl.uniform1i(gl.getUniformLocation(progCrysWord, 'u_bg'), 0)
          gl.activeTexture(gl.TEXTURE1)
          gl.bindTexture(gl.TEXTURE_2D, glyphTex)
          gl.uniform1i(gl.getUniformLocation(progCrysWord, 'u_glyph'), 1)
          gl.activeTexture(gl.TEXTURE2)
          gl.bindTexture(gl.TEXTURE_2D, innerTex)
          gl.uniform1i(gl.getUniformLocation(progCrysWord, 'u_inner'), 2)
          gl.uniform2f(gl.getUniformLocation(progCrysWord, 'u_res'), curW, curH)
          gl.uniform1f(gl.getUniformLocation(progCrysWord, 'u_dpr'), curDpr)
          gl.uniform2f(gl.getUniformLocation(progCrysWord, 'u_lean'), st.leanX, st.leanY)
          gl.uniform1f(gl.getUniformLocation(progCrysWord, 'u_plateDark'), plateDark)
          drawQuad(progCrysWord)
        } else {
          const plateDark = isDark ? 0.0 : 1.0

          gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
          gl.viewport(0, 0, curW, curH)
          gl.useProgram(progCapPaper)
          gl.activeTexture(gl.TEXTURE0)
          gl.bindTexture(gl.TEXTURE_2D, glyphTex)
          gl.uniform1i(gl.getUniformLocation(progCapPaper, 'u_glyph'), 0)
          gl.activeTexture(gl.TEXTURE1)
          gl.bindTexture(gl.TEXTURE_2D, awayTex)
          gl.uniform1i(gl.getUniformLocation(progCapPaper, 'u_away'), 1)
          gl.uniform2f(gl.getUniformLocation(progCapPaper, 'u_res'), curW, curH)
          gl.uniform1f(gl.getUniformLocation(progCapPaper, 'u_dpr'), curDpr)
          gl.uniform2f(gl.getUniformLocation(progCapPaper, 'u_pos'), st.x, st.y)
          gl.uniform1f(gl.getUniformLocation(progCapPaper, 'u_unit'), st.unit)
          gl.uniform1f(gl.getUniformLocation(progCapPaper, 'u_turn'), st.turn)
          gl.uniform1f(gl.getUniformLocation(progCapPaper, 'u_plateDark'), plateDark)
          gl.uniform1f(gl.getUniformLocation(progCapPaper, 'u_time'), t)
          gl.uniform4fv(gl.getUniformLocation(progCapPaper, 'u_clear'), stampArray)
          drawQuad(progCapPaper)

          gl.bindFramebuffer(gl.FRAMEBUFFER, null)
          gl.viewport(0, 0, curW, curH)
          gl.useProgram(progLamLens)
          gl.activeTexture(gl.TEXTURE0)
          gl.bindTexture(gl.TEXTURE_2D, pass1Tex)
          gl.uniform1i(gl.getUniformLocation(progLamLens, 'u_art'), 0)
          gl.activeTexture(gl.TEXTURE1)
          gl.bindTexture(gl.TEXTURE_2D, glyphTex)
          gl.uniform1i(gl.getUniformLocation(progLamLens, 'u_glyph'), 1)
          gl.uniform2f(gl.getUniformLocation(progLamLens, 'u_res'), curW, curH)
          gl.uniform1f(gl.getUniformLocation(progLamLens, 'u_dpr'), curDpr)
          gl.uniform2f(gl.getUniformLocation(progLamLens, 'u_pos'), st.x, st.y)
          gl.uniform1f(gl.getUniformLocation(progLamLens, 'u_unit'), st.unit)
          gl.uniform1f(gl.getUniformLocation(progLamLens, 'u_turn'), st.turn)
          gl.uniform2f(gl.getUniformLocation(progLamLens, 'u_lean'), st.leanX, st.leanY)
          gl.uniform1f(gl.getUniformLocation(progLamLens, 'u_plateDark'), plateDark)
          drawQuad(progLamLens)
        }
      }

      startLoop = () => {
        if (!rafId && !disposed && stateRef.current.visible) {
          lastTime = performance.now()
          rafId = requestAnimationFrame(render)
        }
      }
      stopLoop = () => {
        if (rafId) {
          cancelAnimationFrame(rafId)
          rafId = 0
        }
      }

      glCleanup = () => {
        stopLoop?.()
        ro?.disconnect()
        stage.removeEventListener('pointermove', onStagePointerMove)
        stage.removeEventListener('pointerleave', onStagePointerLeave)
        gl.deleteFramebuffer(fbo)
        gl.deleteTexture(glyphTex)
        gl.deleteTexture(awayTex)
        gl.deleteTexture(innerTex)
        gl.deleteTexture(pass1Tex)
        gl.deleteBuffer(quadBuf)
        gl.deleteProgram(progCrysBg)
        gl.deleteProgram(progCrysWord)
        gl.deleteProgram(progCapPaper)
        gl.deleteProgram(progLamLens)
        gl.deleteShader(vs)
        gl.deleteShader(fsCrysBg)
        gl.deleteShader(fsCrysWord)
        gl.deleteShader(fsCapPaper)
        gl.deleteShader(fsLamLens)
      }

      if (stateRef.current.visible) startLoop()
    }

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const nowVisible = entries.some((e) => e.isIntersecting)
              stateRef.current.visible = nowVisible
              if (nowVisible) {
                if (!isInputBusy(performance.now())) {
                  bootWebGL()
                  startLoop?.()
                }
              } else {
                stopLoop?.()
              }
            },
            { threshold: 0.01 },
          )
        : null
    if (io) {
      io.observe(stage)
    } else {
      stateRef.current.visible = true
      bootWebGL()
    }

    return () => {
      disposed = true
      if (deferredBootTimer !== null) window.clearTimeout(deferredBootTimer)
      io?.disconnect()
      document.removeEventListener('focusin', onFocusChange, true)
      document.removeEventListener('focusout', onFocusChange, true)
      glCleanup?.()
    }
  }, [])

  const isInvertedPlate = variant === 'capillary' || variant === 'triple'
  const surfaceDark = isInvertedPlate ? !pageDark : pageDark

  const bgClass = surfaceDark ? 'bg-[#0c0d0f] text-[#f3efe6]' : 'bg-white text-[#0c0d0f]'
  const borderCol = surfaceDark ? 'border-white/10' : 'border-black/10'
  const cropCol = surfaceDark ? 'border-white/25' : 'border-black/25'
  const mutedText = surfaceDark ? 'text-[#9aa2b1]' : 'text-[#525866]'
  const linkHover = surfaceDark ? 'hover:text-[#49a6eb]' : 'hover:text-[#2d7be5]'
  const accentText = surfaceDark ? 'text-[#49a6eb]' : 'text-[#2d7be5]'
  const accentBg = surfaceDark
    ? 'bg-[#49a6eb] text-[#0c0d0f] hover:bg-[#6cc0f5]'
    : 'bg-[#2d7be5] text-white hover:bg-[#1d64c8]'

  const spacingClass = compactTop ? '' : 'mt-12 sm:mt-16'

  return (
    <footer
      ref={footerRef}
      data-inverse-study={variant}
      className={`relative overflow-hidden border-t transition-colors duration-300 ${spacingClass} ${borderCol} ${bgClass} ${className}`}
    >
      {/* Single responsive editorial directory: compact on mobile (< md), full 5-column on desktop (>= md) */}
      <div className="mx-auto max-w-[1360px] px-4 pt-8 md:px-8 md:pt-14">
        <div
          className={`flex flex-col gap-5 border-b pb-6 md:grid md:grid-cols-[1.35fr_repeat(4,minmax(0,1fr))] md:gap-10 md:pb-10 ${borderCol}`}
        >
          {/* Brand, support & share column */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 md:block">
              <div className="font-mono text-xs font-medium tracking-tight">
                <span className={accentText}>λ</span> Mathua
              </div>
              <div className="flex flex-wrap items-center gap-2 md:mt-3">
                {!hasPlus && (
                  <Link
                    href="/upgrade"
                    className={`hidden min-h-[30px] items-center px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] transition-colors md:inline-flex ${accentBg}`}
                  >
                    Explore Mathua Plus
                  </Link>
                )}
                <a
                  href={SUPPORT_URL}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex min-h-[30px] items-center border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors ${borderCol} ${accentText} hover:border-current`}
                >
                  support the project on Selar
                </a>
              </div>
            </div>

            <p className={`hidden max-w-[34ch] font-mono text-[11px] leading-relaxed md:block ${mutedText}`}>
              Adaptive, mastery-gated learning across math and the sciences. Built in the open under MIT.
            </p>
            <p className={`hidden font-mono text-[10px] uppercase tracking-[0.14em] md:block ${mutedText}`}>
              {graphMeta.conceptCount.toLocaleString()} concepts · {graphMeta.domainCount} domains ·{' '}
              {graphMeta.connectionCount.toLocaleString()} edges
            </p>

            <div className="hidden pt-1 md:block">
              <p className={`max-w-[30ch] font-mono text-[11px] leading-relaxed ${mutedText}`}>
                Know someone who wants to learn? Share Mathua with them.
              </p>
              <button
                type="button"
                onClick={shareMathua}
                className={`mt-2 inline-flex min-h-[30px] cursor-pointer items-center border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors ${borderCol} hover:border-current`}
              >
                {shareStatus === 'copied'
                  ? 'Link copied'
                  : shareStatus === 'error'
                    ? 'Copy failed'
                    : 'Share Mathua'}
              </button>
              <span className="sr-only" aria-live="polite">
                {shareStatus === 'copied'
                  ? 'Link copied'
                  : shareStatus === 'error'
                    ? 'Copy failed'
                    : ''}
              </span>
            </div>
          </div>

          {/* 4 directory columns on desktop, collapsed into one concise link row on mobile */}
          <div className="flex flex-wrap gap-x-5 gap-y-2 md:contents">
            <nav aria-labelledby="footer-learn" className="contents md:block">
              <h2
                id="footer-learn"
                className={`hidden font-mono text-[10px] uppercase tracking-[0.18em] md:block ${mutedText}`}
              >
                Learn
              </h2>
              <ul className="contents font-mono text-xs md:mt-3 md:block md:space-y-2">
                <li>
                  <Link href="/learn" className={`inline-block py-0.5 transition-colors ${mutedText} ${linkHover}`}>
                    Start learning
                  </Link>
                </li>
                <li className="hidden md:list-item">
                  <Link href="/domains" className={`inline-block py-0.5 transition-colors ${mutedText} ${linkHover}`}>
                    Domains
                  </Link>
                </li>
                <li className="hidden md:list-item">
                  <Link href="/leaderboard" className={`inline-block py-0.5 transition-colors ${mutedText} ${linkHover}`}>
                    Leaderboard
                  </Link>
                </li>
                <li>
                  <Link href="/graph" className={`inline-block py-0.5 transition-colors ${mutedText} ${linkHover}`}>
                    Concept graph
                  </Link>
                </li>
              </ul>
            </nav>

            <nav aria-labelledby="footer-plus" className="contents md:block">
              <h2
                id="footer-plus"
                className={`hidden font-mono text-[10px] uppercase tracking-[0.18em] md:block ${mutedText}`}
              >
                Mathua Plus
              </h2>
              <ul className="contents font-mono text-xs md:mt-3 md:block md:space-y-2">
                <li>
                  <Link href="/upgrade" className={`inline-block py-0.5 transition-colors ${mutedText} ${linkHover}`}>
                    Plans &amp; pricing
                  </Link>
                </li>
                <li className="hidden md:list-item">
                  <Link href="/course-mapper" className={`inline-block py-0.5 transition-colors ${mutedText} ${linkHover}`}>
                    Course Mapper
                  </Link>
                </li>
                <li className="hidden md:list-item">
                  <Link href="/reasoning" className={`inline-block py-0.5 transition-colors ${mutedText} ${linkHover}`}>
                    Reasoning Lab
                  </Link>
                </li>
                <li className="hidden md:list-item">
                  <Link href="/agent" className={`inline-block py-0.5 transition-colors ${mutedText} ${linkHover}`}>
                    Ask docs
                  </Link>
                </li>
                <li className="hidden md:list-item">
                  <Link href="/refund-policy" className={`inline-block py-0.5 transition-colors ${mutedText} ${linkHover}`}>
                    Refund policy
                  </Link>
                </li>
              </ul>
            </nav>

            <nav aria-labelledby="footer-resources" className="contents md:block">
              <h2
                id="footer-resources"
                className={`hidden font-mono text-[10px] uppercase tracking-[0.18em] md:block ${mutedText}`}
              >
                Resources
              </h2>
              <ul className="contents font-mono text-xs md:mt-3 md:block md:space-y-2">
                <li className="hidden md:list-item">
                  <Link href="/how-it-works" className={`inline-block py-0.5 transition-colors ${mutedText} ${linkHover}`}>
                    How it works
                  </Link>
                </li>
                <li>
                  <Link href="/docs" className={`inline-block py-0.5 transition-colors ${mutedText} ${linkHover}`}>
                    Docs
                  </Link>
                </li>
                <li className="hidden md:list-item">
                  <Link href="/docs/contributing" className={`inline-block py-0.5 transition-colors ${mutedText} ${linkHover}`}>
                    Contributing
                  </Link>
                </li>
                <li className="hidden md:list-item">
                  <Link href="/note" className={`inline-block py-0.5 transition-colors ${mutedText} ${linkHover}`}>
                    Creator&apos;s Note
                  </Link>
                </li>
                <li className="hidden md:list-item">
                  <Link href="/contact" className={`inline-block py-0.5 transition-colors ${mutedText} ${linkHover}`}>
                    Contact admins
                  </Link>
                </li>
                <li>
                  <a
                    href="https://discord.gg/hY3n36S3X"
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-block py-0.5 transition-colors ${mutedText} ${linkHover}`}
                  >
                    Discord
                  </a>
                </li>
                <li>
                  <a
                    href="https://github.com/chuma-beep/mathua"
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-block py-0.5 transition-colors ${mutedText} ${linkHover}`}
                  >
                    GitHub
                  </a>
                </li>
                <li className="hidden md:list-item">
                  <a
                    href="https://x.com/mathua__"
                    target="_blank"
                    rel="noreferrer"
                    className={`inline-block py-0.5 transition-colors ${mutedText} ${linkHover}`}
                  >
                    Mathua on X
                  </a>
                </li>
              </ul>
            </nav>

            <nav aria-labelledby="footer-elsewhere" className="hidden md:block">
              <h2
                id="footer-elsewhere"
                className={`font-mono text-[10px] uppercase tracking-[0.18em] ${mutedText}`}
              >
                Elsewhere
              </h2>
              <ul className="mt-3 space-y-2 font-mono text-xs">
                {CREATOR_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      className={`inline-block py-0.5 transition-colors ${mutedText} ${linkHover}`}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      </div>

      {/* Full-bleed Interactive Inverse Wordmark stage */}
      <div className="relative mx-auto w-full px-2 py-2 sm:px-4">
        <div
          ref={stageRef}
          onPointerDown={(e) => {
            if (e.target === gripRef.current) return
            const rect = e.currentTarget.getBoundingClientRect()
            clampTarget(e.clientX - rect.left, e.clientY - rect.top)
            stateRef.current.rest = 0
          }}
          className="relative h-[clamp(320px,96vw,480px)] w-full select-none sm:h-[310px] lg:h-[390px]"
          aria-label="Interactive inverse Mathua wordmark and draggable lambda"
        >
          <span aria-hidden="true" className={`pointer-events-none absolute left-2 top-2 z-10 h-3 w-3 border-l border-t ${cropCol}`} />
          <span aria-hidden="true" className={`pointer-events-none absolute right-2 top-2 z-10 h-3 w-3 border-r border-t ${cropCol}`} />
          <span aria-hidden="true" className={`pointer-events-none absolute bottom-2 left-2 z-10 h-3 w-3 border-b border-l ${cropCol}`} />
          <span aria-hidden="true" className={`pointer-events-none absolute bottom-2 right-2 z-10 h-3 w-3 border-b border-r ${cropCol}`} />

          <div
            ref={wordRef}
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center font-serif text-[55.5vw] font-bold leading-[0.79] tracking-[-0.05em] sm:flex-row sm:text-[clamp(76px,22vw,350px)] sm:leading-none sm:tracking-[-0.048em] ${
              gpuReady ? 'opacity-0' : 'opacity-100'
            }`}
          >
            <span>Mat</span>
            <span>hua</span>
          </div>

          <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />

          <button
            ref={gripRef}
            type="button"
            aria-label="Lambda mark. Drag it across Mathua, or use the arrow keys."
            className={`absolute left-0 top-0 z-10 touch-pan-y bg-transparent focus-visible:outline focus-visible:outline-1 focus-visible:outline-mathua-blue ${
              dragging ? 'cursor-grabbing' : 'cursor-grab'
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
        </div>
      </div>

      {/* Bottom colophon, legal links & attributions */}
      <div className={`border-t ${borderCol}`}>
        <div
          className={`mx-auto max-w-[1360px] px-4 pr-16 font-mono md:px-8 ${
            compactTop ? 'py-5' : 'pb-24 pt-5 lg:pb-5'
          } ${mutedText}`}
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px]">
            {CREDITS.map((credit) => (
              <span key={credit} className="hidden md:inline after:ml-3 after:content-['·']">
                {credit}
              </span>
            ))}
            <nav aria-label="Legal links" className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
              <Link href="/licenses" className={`underline underline-offset-2 transition-colors hover:no-underline ${linkHover}`}>
                Licenses
              </Link>
              <Link href="/privacy" className={`underline underline-offset-2 transition-colors hover:no-underline ${linkHover}`}>
                Privacy
              </Link>
              <Link href="/terms" className={`underline underline-offset-2 transition-colors hover:no-underline ${linkHover}`}>
                Terms
              </Link>
              <Link href="/refund-policy" className={`underline underline-offset-2 transition-colors hover:no-underline ${linkHover}`}>
                Refunds
              </Link>
            </nav>
          </div>
          <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-4 text-[10px] leading-relaxed">
            <p className="max-w-[96ch]">
              Original source material, products with readable and accessible math content and other information are freely available at{' '}
              <a href="https://pcc.edu/orcca" className={`${accentText} underline hover:no-underline`}>
                pcc.edu/orcca
              </a>
              .
            </p>
            <span className="hidden shrink-0 uppercase tracking-[0.18em] md:inline">Q.E.D. ∎</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
