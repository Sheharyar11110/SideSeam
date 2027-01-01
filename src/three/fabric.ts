import * as THREE from 'three'
import type { Fabric, FitType, Worn } from '../components/Figure'

const base = '/3d/tex/', loader = new THREE.TextureLoader()
const cache = new Map<string, Promise<THREE.Texture>>()
/** Textures are shared between every garment that uses them. */
export function tex(name: string, srgb = false) {
  const k = name + srgb
  if (!cache.has(k)) cache.set(k, loader.loadAsync(`${base}${name}.webp`).then((t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t }))
  return cache.get(k)!
}
const image = (t: THREE.Texture) => t.image as CanvasImageSource

interface Cloth { normal: string; fine?: number; tile: number; bump: number; rough: number; sheen: number; metal?: number; coat?: number }
const CLOTH: Record<string, Cloth> = {
  jersey: { normal: 'f-jersey', fine: 0.0011, tile: 0.045, bump: 0.5, rough: 0.9, sheen: 0.35 }, fleece: { normal: 'f-wool', tile: 0.1, bump: 0.5, rough: 0.95, sheen: 0.55 },
  poplin: { normal: 'f-poplin', fine: 0.0008, tile: 0.05, bump: 0.4, rough: 0.78, sheen: 0.2 }, denim: { normal: 'f-denim', fine: 0.0019, tile: 0.06, bump: 0.75, rough: 0.88, sheen: 0.1 },
  wool: { normal: 'f-wool', tile: 0.13, bump: 0.8, rough: 0.95, sheen: 0.6 }, knit: { normal: 'f-knit', fine: 0.0055, tile: 0.085, bump: 1.25, rough: 0.95, sheen: 0.5 },
  leather: { normal: 'f-leather', tile: 0.09, bump: 0.55, rough: 0.42, sheen: 0, coat: 0.25 }, satin: { normal: 'f-satin', fine: 0.0025, tile: 0.12, bump: 0.35, rough: 0.5, sheen: 0.7 },
  nylon: { normal: 'f-poplin', fine: 0.0006, tile: 0.03, bump: 0.25, rough: 0.46, sheen: 0.3 }, canvas: { normal: 'f-poplin', fine: 0.0014, tile: 0.09, bump: 0.9, rough: 0.9, sheen: 0.1 },
}
const BY_TYPE: Partial<Record<FitType, string>> = {
  sweat: 'fleece', hoodie: 'fleece', jogger: 'fleece', shirt: 'poplin', coat: 'wool', blazer: 'wool', knit: 'knit', poncho: 'knit', beanie: 'knit', bomber: 'nylon', puffer: 'nylon', field: 'canvas', trucker: 'denim', biker: 'leather',
  chino: 'canvas', wide: 'poplin', gown: 'satin', wrapdress: 'satin', minidress: 'satin', shirtdress: 'poplin', mini: 'wool', midi: 'satin', handbag: 'leather', crossbody: 'leather', backpack: 'canvas', belt: 'leather', watch: 'leather', cap: 'canvas',
}
export const clothOf = (w: Worn) => CLOTH[w.fabric && w.fabric in CLOTH ? w.fabric : BY_TYPE[w.type] ?? 'jersey']
export const kindOf = (w: Worn) => (w.fabric && w.fabric in CLOTH ? w.fabric : BY_TYPE[w.type] ?? 'jersey')

/** Draws the cloth colour and its print as one repeating tile. Returns the tile and its size in metres. */
export async function print(color: string, fabric?: Fabric, accent = '#ffffff'): Promise<[THREE.Texture, number]> {
  const k = `p${color}${fabric}${accent}`, size = { check: 0.12, stripe: 0.06, pinstripe: 0.03, floral: 0.2, dots: 0.05, denim: 0.06 }[fabric as string] ?? 0.1
  if (!cache.has(k)) cache.set(k, (async () => {
    const n = 512, cv = document.createElement('canvas'); cv.width = cv.height = fabric && !['plain', 'knit', 'leather', 'pleat'].includes(fabric) ? n : 8
    const c = cv.getContext('2d')!; c.fillStyle = color; c.fillRect(0, 0, n, n); c.fillStyle = c.strokeStyle = accent
    const bar = (x: number, w: number, a: number) => { c.globalAlpha = a; c.fillRect(x, 0, w, n); c.fillRect(0, x, n, w); c.globalAlpha = 1 }
    if (fabric === 'check') { bar(60, 110, 0.42); bar(196, 14, 0.75); bar(330, 50, 0.3); bar(440, 10, 0.75); c.globalAlpha = 0.07; c.fillStyle = '#000'; for (let i = -n; i < n; i += 8) { c.save(); c.translate(i, 0); c.rotate(-Math.PI / 4); c.fillRect(0, 0, 3, n * 2); c.restore() } c.globalAlpha = 1 }
    if (fabric === 'stripe') { c.fillRect(0, 0, 128, n); c.fillRect(256, 0, 128, n) }
    if (fabric === 'pinstripe') { c.globalAlpha = 0.8; c.fillRect(120, 0, 22, n); c.fillRect(376, 0, 22, n) }
    if (fabric === 'dots') for (const [x, y] of [[128, 128], [384, 384]]) { c.beginPath(); c.arc(x, y, 46, 0, 7); c.fill() }
    if (fabric === 'floral') {
      let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, spots: number[][] = []
      for (let i = 0; i < 400 && spots.length < 26; i++) { const x = r() * n, y = r() * n, q = 18 + r() * 26, d = (a: number, b: number) => Math.min(Math.abs(a - b), n - Math.abs(a - b)); if (spots.every((p) => Math.hypot(d(p[0], x), d(p[1], y)) > (p[2] + q) * 1.25)) spots.push([x, y, q, r() * 6]) }
      for (const [x, y, q, t] of spots) for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { c.save(); c.translate(x + ox, y + oy); c.rotate(t); c.globalAlpha = 0.55; c.fillStyle = '#2f5a3c'; for (const a of [0.4, 3.3]) { c.save(); c.rotate(a); c.beginPath(); c.ellipse(q * 1.15, 0, q * 0.5, q * 0.17, 0, 0, 7); c.fill(); c.restore() } c.globalAlpha = 1; c.fillStyle = accent; for (let i = 0; i < 5; i++) { c.rotate(Math.PI * 0.4); c.beginPath(); c.ellipse(q * 0.48, 0, q * 0.46, q * 0.34, 0, 0, 7); c.fill() } c.fillStyle = color; c.globalAlpha = 0.7; c.beginPath(); c.arc(0, 0, q * 0.2, 0, 7); c.fill(); c.restore() }
    }
    if (fabric === 'denim') { c.globalCompositeOperation = 'multiply'; c.drawImage(image(await tex('f-denim-a')), 0, 0, n, n); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.1; c.globalCompositeOperation = 'screen'; c.drawImage(image(await tex('f-denim-a')), 0, 0, n, n) }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
  })())
  return [await cache.get(k)!, size]
}

export interface Uniforms { uShow: { value: number }; uSide: { value: number }; uTop: { value: number }; uLow: { value: number }; uWaist?: { value: number }; uSlim?: { value: number } }
interface Extra { stitch?: string; fade?: number; cutAbove?: number; cutBelow?: number; cutWide?: number; slope?: number; skin?: boolean; grow?: number; fine?: number; weave?: boolean; pull?: number }

/** Adds seams, wear, baked fold shading and the dressing effect on top of three's physical material. */
export function enrich<T extends THREE.MeshPhysicalMaterial>(m: T, u: Uniforms, x: Extra = {}): T {
  const un = { ...u, uStitch: { value: new THREE.Color(x.stitch ?? '#fff') }, uStitchOn: { value: x.stitch ? 1 : 0 }, uFade: { value: x.fade ?? 0 }, uCut: { value: new THREE.Vector4(x.cutAbove ?? 9, x.cutBelow ?? -9, x.slope ?? 0, x.cutWide ?? 9) }, uPull: { value: x.pull ?? 0 }, uWaist: u.uWaist ?? { value: 0 }, uSlim: u.uSlim ?? { value: 0 }, uGrow: { value: x.grow ?? 0 }, uFine: { value: new THREE.Vector2(x.fine ?? 0, x.weave ? 1 : 0) } }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, un)
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 dat; varying vec4 vDat; varying vec3 vBind; varying vec2 vM; uniform float uShow, uSide, uTop, uLow, uGrow, uPull, uWaist, uSlim;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vDat = dat; vBind = position; vM = uv;`)
      .replace('#include <skinning_vertex>', `transformed += objectNormal * uGrow; ${x.skin ? '' : 'if (uSlim > 0.) transformed.xz = mix(transformed.xz, transformed.xz * vec2(.74, .72), uSlim * smoothstep(1.06, .86, position.y));'}
#include <skinning_vertex>
float line = mix(uTop + .12, uLow - .12, uShow), fresh = 1. - smoothstep(0., .3, position.y - line);
fresh *= step(uShow, .999); transformed += normalize(objectNormal) * fresh * .03; transformed.x += uSide * fresh * .1;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 near = projectionMatrix * (mvPosition + vec4(0., 0., uPull * (1. - smoothstep(.14, .3, position.y)) + uWaist * smoothstep(.72, .84, position.y), 0.)); gl_Position.z = near.z / near.w * gl_Position.w; }`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vDat; varying vec3 vBind; varying vec2 vM; uniform float uShow, uTop, uLow, uStitchOn, uFade; uniform vec3 uStitch; uniform vec4 uCut; uniform vec2 uFine; uniform float uSlim;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
if (vBind.y > uCut.x + uCut.z * vBind.z || (vBind.y < uCut.y && abs(vBind.x) < uCut.w)) discard;
${x.skin ? 'if (uSlim > 0. && vBind.y > .42 && vBind.y < .95 && abs(vBind.x) < .2) discard;' : ''}
float edge = vBind.y - mix(uTop + .12, uLow - .12, uShow) + (vn(vBind.xy * 60.) - .5) * .05;
if (uShow < .999 && edge < 0.) discard;`)
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * (uFine.x > 0. ? smoothstep(uFine.x * .55, uFine.x * .22, max(length(dFdx(vM)), length(dFdy(vM)))) : 1.);'))
      .replace('#include <map_fragment>', `#include <map_fragment>
${x.weave ? 'diffuseColor.rgb = mix(textureLod(map, vMapUv, 9.).rgb * diffuse, diffuseColor.rgb, smoothstep(uFine.x * .55, uFine.x * .22, max(length(dFdx(vM)), length(dFdy(vM)))));' : ''}
float ao = vDat.r, sd = vDat.g * 30.;
${x.skin ? 'diffuseColor.rgb *= mix(vec3(.62, .36, .3), vec3(1.), smoothstep(.35, 1., ao));' : `
diffuseColor.rgb *= mix(.34, 1.06, pow(ao, 1.25));
if (uFade > 0.) {
  vec2 p = vec2(abs(vBind.x) - .115, vBind.y); float cloud = vn(vM * 26.) * .5 + vn(vM * 70.) * .5;
  float thigh = exp(-pow(p.x / .05, 2.) - pow((p.y - .76) / .17, 2.)) * smoothstep(0., .06, vBind.z), knee = .5 * exp(-pow(p.x / .05, 2.) - pow((p.y - .5) / .08, 2.)) * smoothstep(0., .06, vBind.z);
  float worn = (thigh + knee) * (.6 + .5 * cloud) + (1. - smoothstep(0., 7., sd)) * .5 * cloud + smoothstep(.93, 1., ao) * .16 * cloud;
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.25 + vec3(.1, .125, .15), clamp(worn * uFade, 0., .85));
}
diffuseColor.rgb *= mix(.72, 1., smoothstep(.0, 1.6, sd));
if (uStitchOn > 0.) { float w = max(fwidth(sd), .3), l = (1. - smoothstep(.35, .35 + w, abs(sd - 5.))) * step(.3, fract((vM.x + vM.y * 1.03) * 230.)); diffuseColor.rgb = mix(diffuseColor.rgb, uStitch, l * min(1., .9 / w) * .85); }`}`)
      .replace('#include <opaque_fragment>', `${x.skin ? 'float rim = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.5); outgoingLight += diffuseColor.rgb * vec3(.5, .16, .09) * rim * .3;' : ''}
#include <opaque_fragment>
if (uShow < .999) gl_FragColor.rgb = mix(vec3(1., .48, .1), gl_FragColor.rgb, smoothstep(.0, .016, edge));`)
  }
  m.customProgramCacheKey = () => (x.skin ? 'skin' : x.weave ? 'weave' : 'cloth')
  return m
}
