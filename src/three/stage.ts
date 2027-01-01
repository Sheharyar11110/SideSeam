import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { SKINS, type Body, type Outfit, type Slot, type Worn } from '../components/Figure'
import { clothOf, enrich, kindOf, print, tex, type Uniforms } from './fabric'

type Sex = Body['sex']
interface Joint { name: string; parent: number; at: [number, number, number] }
interface Part { name: string; geo: THREE.BufferGeometry; morphs: string[] }
interface Model { parts: Part[]; extras: { joints?: Joint[]; lift?: number } }
export interface Look { outfit: Outfit; body: Body; tucked?: boolean }

const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), models = new Map<string, Promise<Model>>()
/** Loads a model once and unpacks its compressed vertices into plain metres. */
function load(sex: Sex, name: string): Promise<Model> {
  const k = `${sex}/${name}`
  if (!models.has(k)) models.set(k, gltf.loadAsync(`/3d/${k}.glb`).then((g) => {
    const parts: Part[] = []
    g.scene.updateMatrixWorld(true)
    g.scene.traverse((o) => {
      const m = o as THREE.Mesh; if (!m.isMesh) return
      const src = m.geometry, geo = new THREE.BufferGeometry(), e = m.matrixWorld.elements, s = [e[0], e[5], e[10]], t = [e[12], e[13], e[14]]
      const plain = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, n: number, k?: number[], d?: number[]) => { const out = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) out[i * n + j] = a.getComponent(i, j) * (k ? k[j] : 1) + (d ? d[j] : 0); return new THREE.BufferAttribute(out, n) }
      geo.setIndex(src.index); geo.setAttribute('position', plain(src.attributes.position, 3, s, t)); geo.setAttribute('normal', plain(src.attributes.normal, 3)); geo.setAttribute('uv', plain(src.attributes.uv, 2))
      geo.setAttribute('dat', src.attributes.color); geo.setAttribute('skinIndex', src.attributes.skinIndex); geo.setAttribute('skinWeight', src.attributes.skinWeight)
      if (src.morphAttributes.position) { geo.morphAttributes.position = src.morphAttributes.position.map((a) => plain(a, 3, s)); geo.morphTargetsRelative = true }
      const names = Object.entries(m.morphTargetDictionary ?? {}).sort((a, b) => a[1] - b[1]).map((x) => x[0])
      parts.push({ name: (m.material as THREE.Material).name, geo, morphs: names })
    })
    return { parts, extras: g.scene.userData as Model['extras'] }
  }))
  return models.get(k)!
}

const isDark = (hex: string) => { const c = new THREE.Color(hex); return c.r * 0.3 + c.g * 0.59 + c.b * 0.11 < 0.12 }
const shade = (hex: string, k: number) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString()
const modelName = (w: Worn) => (w.type === 'knit' && w.fabric !== 'knit' ? 'vneck' : w.type)
const TILED = new Set(['trainer', 'boot', 'dress-shoe', 'loafer', 'heel', 'fedora'])
const SIDE: Partial<Record<Slot, number>> = { top: -1, outer: 1, bottom: 1, dress: 1, shoes: -1, bag: 1 }

async function materialsFor(w: Worn, slot: Slot, u: Uniforms, look: Look) {
  const dark = isDark(w.color), out: Record<string, THREE.Material> = {}, name = modelName(w)
  if (TILED.has(name)) {
    const bumpy = ['boot', 'loafer', 'heel', 'fedora'].includes(name), long = slot === 'shoes' && ['trainer', 'dress-shoe', 'loafer'].includes(name)
    const m = new THREE.MeshPhysicalMaterial({ map: await tex(name, true), color: new THREE.Color(w.color).lerp(new THREE.Color('#fff'), 0.06).multiplyScalar(1.15), normalMap: bumpy ? await tex(`${name}-n`) : null, roughness: name === 'fedora' ? 0.9 : name === 'trainer' ? 0.7 : 0.38, clearcoat: name === 'dress-shoe' ? 0.5 : 0, clearcoatRoughness: 0.3, side: THREE.DoubleSide })
    out.main = enrich(m, u, { cutAbove: long ? 0.1 : undefined }); return out
  }
  if (w.type === 'round' || w.type === 'square') {
    const metal = w.type === 'round'
    out.main = enrich(new THREE.MeshPhysicalMaterial({ color: w.color, metalness: metal ? 1 : 0, roughness: metal ? 0.25 : 0.3, clearcoat: metal ? 0 : 1, side: THREE.DoubleSide }), u)
    out.lens = enrich(new THREE.MeshPhysicalMaterial({ color: w.accent ?? '#22304a', roughness: 0.06, metalness: 0.15, transparent: true, opacity: 0.84, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.6, side: THREE.DoubleSide }), u)
    return out
  }
  const c = clothOf(w), kind = kindOf(w), denim = kind === 'denim', bag = slot === 'bag'
  const cloth = async (color: string, fabric: Worn['fabric'], accent: string | undefined, k = c, extra: Parameters<typeof enrich>[2] = {}) => {
    const [map, size] = await print(color, fabric, accent), nm = await tex(k.normal)
    const a = map.clone(), b = nm.clone(); a.repeat.setScalar(1 / size); b.repeat.setScalar(1 / k.tile)
    const m = new THREE.MeshPhysicalMaterial({ map: a, normalMap: b, normalScale: new THREE.Vector2(k.bump, k.bump), roughness: k.rough, metalness: k.metal ?? 0, sheen: k.sheen, sheenRoughness: 0.55, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#fff'), 0.35), clearcoat: k.coat ?? 0, clearcoatRoughness: 0.45, side: THREE.DoubleSide, envMapIntensity: 0.9 })
    return enrich(m, u, { ...extra, fine: k.fine, weave: fabric === 'denim' })
  }
  const noSeam = ['knit', 'poncho', 'beanie', 'necklace', 'watch', 'gown', 'wrapdress', 'minidress', 'midi'].includes(w.type) || bag
  const stitch = denim ? '#d98a3d' : noSeam ? undefined : shade(w.color, dark ? 2.6 : 0.62), low = slot === 'top' && look.tucked ? (look.body.sex === 'female' ? 1.0 : 1.045) : undefined
  const extra = { stitch, fade: denim && slot === 'bottom' ? (dark ? 0.35 : 0.8) : denim ? 0.35 : 0, cutBelow: low, cutWide: look.body.sex === 'female' ? 0.2 : 0.235, pull: slot === 'bottom' ? 0.055 : 0 }
  out.main = await cloth(w.color, w.fabric, w.accent, c, extra)
  const ribbed = { ...clothOf({ type: 'knit', color: '#fff' }), tile: 0.05, bump: 0.9 }
  out.rib = w.type === 'beanie' || w.type === 'knit' ? out.main : await cloth(w.type === 'tee' || w.type === 'longtee' ? w.color : shade(w.color, 0.92), 'plain', undefined, ribbed, { cutBelow: low, cutWide: look.body.sex === 'female' ? 0.2 : 0.235 })
  const trimColor = bag ? w.accent ?? shade(w.color, 0.6) : w.type === 'trucker' ? w.accent ?? w.color : w.type === 'necklace' || w.type === 'watch' ? '#fbf7ef' : w.type.includes('dress') || w.type === 'gown' ? w.color : w.color
  out.trim = w.type === 'necklace' || w.type === 'watch' ? enrich(new THREE.MeshPhysicalMaterial({ color: trimColor, roughness: 0.2, clearcoat: 1, iridescence: w.type === 'necklace' ? 0.5 : 0 }), u) : await cloth(trimColor, bag || w.type === 'trucker' || w.type === 'bomber' ? 'plain' : w.fabric, w.accent, w.type === 'trucker' ? clothOf({ type: 'coat', color: '#fff' }) : bag ? clothOf({ type: 'belt', color: '#fff' }) : c, extra)
  out.inner = bag ? out.main : denim ? await cloth(shade(w.color, 0.9), 'denim', undefined, c, extra) : out.main
  out.button = enrich(new THREE.MeshPhysicalMaterial({ color: w.type === 'shirt' ? '#f6f3ea' : shade(w.color, dark ? 2.2 : 0.35), roughness: 0.35, clearcoat: 0.6 }), u, { cutBelow: low, cutWide: look.body.sex === 'female' ? 0.2 : 0.235 })
  const gold = w.type === 'necklace' ? w.color : w.type === 'watch' ? '#d9a08a' : w.type === 'belt' || w.type === 'bomber' || w.type === 'puffer' || w.type === 'biker' ? '#cfd3da' : w.type === 'crossbody' && w.accent === '#c9ccd6' ? '#c9ccd6' : denim ? '#b87a45' : '#d6b06a'
  out.metal = enrich(new THREE.MeshPhysicalMaterial({ color: gold, metalness: 1, roughness: 0.28 }), u)
  out.cord = enrich(new THREE.MeshPhysicalMaterial({ color: dark ? '#e9ecf6' : '#f7f8fc', roughness: 0.9 }), u, { cutBelow: low, cutWide: look.body.sex === 'female' ? 0.2 : 0.235 })
  out.sole = out.main
  return out
}

const LIGHT = { female: [206, 160, 132], male: [226, 171, 138] }, DEEP = { female: [105, 59, 43], male: [90, 58, 40] }
const HAT_LINE: Partial<Record<string, [number, number]>> = { beanie: [0.075, 0.2], cap: [0.085, 0.1], fedora: [0.085, 0.08] }

interface Worn3D { key: string; meshes: THREE.SkinnedMesh[]; u: Uniforms; t: number; out: boolean }

export class Stage {
  readonly renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene(); private camera = new THREE.PerspectiveCamera(22, 1, 0.1, 30); private figure = new THREE.Group(); private bones: THREE.Bone[] = []; private rest: THREE.Vector3[] = []; private skeleton: THREE.Skeleton | null = null
  private bodyMeshes: THREE.SkinnedMesh[] = []; private bodyKey = ''; private sex: Sex | null = null; private worn = new Map<string, Worn3D>(); private job = 0; private raf = 0; private last = 0; private clock = 0; private lift = 0; private liftTo = 0; private height = 1.8
  private yaw = -0.3; private yawTo = 0; private pitch = 0.04; private pitchTo = 0.04; private zoom = 1; private zoomTo = 1; private spin = false; private drag: { x: number; y: number; id: number } | null = null; private live: boolean; private shown = false; private brim = 0; private spread = 0; private spreadTo = 0; private covered = { value: 0 }; private covers = { vest: false, shorts: false }; private visible = true; private observers: { disconnect(): void }[] = []
  onTurn?: () => void

  constructor(private canvas: HTMLCanvasElement, opts: { live?: boolean } = {}) {
    this.live = opts.live ?? true
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !this.live }))
    r.debug.checkShaderErrors = import.meta.env.DEV; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.92; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.setPixelRatio(Math.min(devicePixelRatio, 2))
    const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.scene.environmentIntensity = 0.38; pm.dispose()
    const key = new THREE.DirectionalLight('#fff1e2', 2.25); key.position.set(-1.9, 3.3, 2.9); key.target.position.set(0, 0.95, 0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -0.0012; key.shadow.normalBias = 0.022
    Object.assign(key.shadow.camera, { left: -0.95, right: 0.95, top: 1.15, bottom: -1.15, near: 1, far: 8 })
    const rimL = new THREE.DirectionalLight('#cfdcff', 1.1), rimR = new THREE.DirectionalLight('#ffd9c0', 0.8), fill = new THREE.DirectionalLight('#eef1ff', 0.5); rimL.position.set(-2.4, 2.2, -2.6); rimR.position.set(2.8, 1.8, -2); fill.position.set(2.5, 1.2, 3)
    const g = document.createElement('canvas'); g.width = g.height = 128; const c = g.getContext('2d')!, gr = c.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(10,13,43,.55)'); gr.addColorStop(0.45, 'rgba(10,13,43,.2)'); gr.addColorStop(1, 'rgba(10,13,43,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128)
    const contact = new THREE.Mesh(this.live ? new THREE.PlaneGeometry(1.15, 0.85) : new THREE.PlaneGeometry(0.92, 0.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(g), transparent: true, depthWrite: false })); contact.rotation.x = -Math.PI / 2; contact.position.set(0, 0.002, 0.04)
    this.scene.add(key, key.target, rimL, rimR, fill, contact, this.figure)
    if (!this.live) return
    canvas.style.touchAction = 'pan-y'; canvas.style.cursor = 'grab'
    canvas.addEventListener('pointerdown', this.down); canvas.addEventListener('pointermove', this.move); canvas.addEventListener('pointerup', this.up); canvas.addEventListener('pointercancel', this.up)
    const ro = new ResizeObserver(() => this.resize()), io = new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this.wake() }); ro.observe(canvas); io.observe(canvas); this.observers.push(ro, io); this.resize()
  }
  private down = (e: PointerEvent) => { this.drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; this.canvas.setPointerCapture(e.pointerId); this.canvas.style.cursor = 'grabbing'; this.spin = false; this.onTurn?.() }
  private move = (e: PointerEvent) => { if (!this.drag || e.pointerId !== this.drag.id) return; this.yawTo += (e.clientX - this.drag.x) * 0.0095; this.pitchTo = THREE.MathUtils.clamp(this.pitchTo + (e.clientY - this.drag.y) * 0.003, -0.05, 0.5); this.drag.x = e.clientX; this.drag.y = e.clientY }
  private up = () => { this.drag = null; this.canvas.style.cursor = 'grab' }
  turn(by: number) { this.spin = false; this.yawTo += by; this.wake() }
  face(at = 0) { this.yawTo = at + Math.round((this.yawTo - at) / (Math.PI * 2)) * Math.PI * 2 }
  setSpin(on: boolean) { this.spin = on; this.wake() }
  setZoom(z: number) { this.zoomTo = z; this.wake() }
  private wake() { if (this.live && !this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(this.tick) } }
  private resize() { const { clientWidth: w, clientHeight: h } = this.canvas; if (w && h) { this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.wake() } }

  /** Dresses the figure. Only what changed is loaded and animated. */
  async set(look: Look): Promise<void> {
    const job = ++this.job, { body, outfit } = look
    const entries = (Object.entries(outfit) as [Slot, Worn][]).filter(([, w]) => w), wanted = new Map<string, () => Promise<Worn3D>>(), skirt = outfit.bottom?.type === 'mini' || outfit.bottom?.type === 'midi', tucked = !!outfit.bottom && !!outfit.top && (!!look.tucked || skirt) && outfit.top.type !== 'poncho', state = { ...look, tucked }
    const bm = await load(body.sex, 'body'); if (job !== this.job) return
    const fresh = this.sex !== body.sex
    for (const [slot, w] of entries) { const key = [body.sex, slot, w.type, w.color, w.fabric, w.accent, slot === 'top' ? tucked : ''].join('|'); wanted.set(key, () => this.garment(key, slot, w, state)) }
    for (const p of ['vest', 'shorts']) wanted.set(`${body.sex}|base|${p}`, () => this.baseLayer(`${body.sex}|base|${p}`, p, body.sex))
    const made = await Promise.all([...wanted].filter(([k]) => fresh || !this.worn.has(k) || this.worn.get(k)!.out).map(([, f]) => f()))
    const skinParts = await this.bodyParts(bm, body, outfit); if (job !== this.job) return [...made.map((g) => g.meshes), skinParts?.ms ?? []].forEach((ms) => this.free(ms))
    await this.prepare([...made.flatMap((g) => g.meshes), ...(skinParts?.ms ?? [])]); if (job !== this.job) return [...made.map((g) => g.meshes), skinParts?.ms ?? []].forEach((ms) => this.free(ms))
    if (fresh) { this.worn.forEach((g) => { this.figure.remove(...g.meshes); this.free(g.meshes) }); this.worn.clear(); this.build(bm); this.sex = body.sex }
    if (skinParts) { this.figure.remove(...this.bodyMeshes); this.free(this.bodyMeshes); this.bodyKey = skinParts.key; this.bodyMeshes = skinParts.ms; this.bind(skinParts.ms) }
    for (const [k, g] of this.worn) if (!wanted.has(k)) g.out = true
    const entering = fresh && !this.shown
    for (const g of made) { if (fresh) { g.t = 1; g.u.uShow.value = 1 }; const old = this.worn.get(g.key); if (old) { this.figure.remove(...old.meshes); this.free(old.meshes) } this.bind(g.meshes); this.worn.set(g.key, g); if (!this.live) { g.t = 1; g.u.uShow.value = 1 } }
    if (!this.live) for (const [k, g] of this.worn) if (g.out) { this.figure.remove(...g.meshes); this.free(g.meshes); this.worn.delete(k) }
    if (entering) this.shown = true
    this.covers = { vest: !!(outfit.top || outfit.dress), shorts: !!(outfit.bottom || outfit.dress) }; this.cover()
    const gather = !!outfit.outer && (outfit.bottom?.type === 'midi' || outfit.dress?.type === 'gown' || outfit.dress?.type === 'wrapdress')
    for (const [k, g] of this.worn) { const slot = k.split('|')[1]; g.u.uWaist!.value = slot === 'outer' ? 0.03 : slot === 'top' ? (tucked ? 0 : 0.014) : slot === 'bottom' ? (tucked ? 0.014 : 0) : slot === 'bag' ? 0.05 : slot === 'belt' ? 0.02 : 0; g.u.uSlim!.value = gather && (slot === 'dress' || slot === 'bottom') ? 1 : 0 } this.covered.value = gather ? 1 : 0; this.brim = outfit.hat ? 0.045 : 0; this.spreadTo = outfit.bottom?.type === 'mini' || outfit.dress?.type === 'minidress' ? 0.2 : outfit.dress || outfit.bottom?.type === 'midi' ? 0.05 : 0; if (!this.live) this.spread = this.spreadTo
    const shoes = outfit.shoes; this.liftTo = shoes ? (await load(body.sex, shoes.type)).extras.lift ?? 0 : 0; if (!this.live) this.lift = this.liftTo
    const feet = this.bodyMeshes.find((m) => m.name === 'feet'); if (feet) feet.visible = !shoes
    for (const m of [...this.bodyMeshes, ...[...this.worn.values()].flatMap((g) => g.meshes)]) {
      const names = m.userData.morphs as string[], inf = m.morphTargetInfluences; if (!inf) continue
      names.forEach((n, i) => { inf[i] = n === 'slim' ? +(body.build === 'slim') : n === 'full' ? +(body.build === 'full') : n === 'under' ? +!!outfit.outer : +(tucked && !outfit.outer) })
    }
    this.wake()
  }
  private async prepare(ms: THREE.SkinnedMesh[]) {
    if (!ms.length) return
    const group = new THREE.Group().add(...ms), seen = new Set<THREE.Texture>()
    await this.renderer.compileAsync(group, this.camera, this.scene)
    for (const m of ms) for (const t of [(m.material as THREE.MeshPhysicalMaterial).map, (m.material as THREE.MeshPhysicalMaterial).normalMap]) if (t && !seen.has(t)) { seen.add(t); this.renderer.initTexture(t); if (this.live && this.shown) await new Promise((ok) => setTimeout(ok)) }
    group.clear()
  }
  private free(ms: THREE.SkinnedMesh[]) { for (const m of ms) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose()) }
  private build(m: Model) {
    this.bones.forEach((b) => b.removeFromParent()); const js = m.extras.joints!
    this.bones = js.map((j) => { const b = new THREE.Bone(); b.name = j.name; return b }); this.rest = js.map((j) => new THREE.Vector3(...j.at))
    js.forEach((j, i) => { const b = this.bones[i]; if (j.parent < 0) { b.position.copy(this.rest[i]); this.figure.add(b) } else { b.position.copy(this.rest[i]).sub(this.rest[j.parent]); this.bones[j.parent].add(b) } })
    this.skeleton = new THREE.Skeleton(this.bones, this.rest.map((p) => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z))); this.height = this.rest[4].y + 0.165; this.lift = this.liftTo
  }
  private bind(ms: THREE.SkinnedMesh[]) { for (const m of ms) { m.bind(this.skeleton!, new THREE.Matrix4()); this.figure.add(m) } }
  private mesh(p: Part, mat: THREE.Material) { const m = new THREE.SkinnedMesh(p.geo, mat); m.name = p.name; m.userData.morphs = p.morphs; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.updateMorphTargets(); return m }
  private reveal(parts: Part[], side = 0): Uniforms { let hi = -9, lo = 9; for (const p of parts) { p.geo.computeBoundingBox(); hi = Math.max(hi, p.geo.boundingBox!.max.y); lo = Math.min(lo, p.geo.boundingBox!.min.y) } return { uShow: { value: 0 }, uSide: { value: side }, uTop: { value: hi }, uLow: { value: lo }, uWaist: { value: 0 }, uSlim: { value: 0 } } }
  private async garment(key: string, slot: Slot, w: Worn, look: Look): Promise<Worn3D> {
    const m = await load(look.body.sex, modelName(w)), u = this.reveal(m.parts, SIDE[slot]), mats = await materialsFor(w, slot, u, look)
    return { key, u, t: 0, out: false, meshes: m.parts.map((p) => this.mesh(p, mats[p.name] ?? mats.main)) }
  }
  private async baseLayer(key: string, part: string, sex: Sex): Promise<Worn3D> {
    const m = await load(sex, 'base'), ps = m.parts.filter((p) => p.name === part), u = this.reveal(ps), mats = await materialsFor({ type: 'tee', color: '#d3d8e4' }, 'neck', u, { outfit: {}, body: { sex } as Body })
    return { key, u, t: 0, out: false, meshes: ps.map((p) => this.mesh(p, mats.main)) }
  }
  private async bodyParts(m: Model, b: Body, o: Outfit) {
    const key = [b.sex, b.skin, b.hair, b.hairColor, o.hat?.type].join('|'); if (key === this.bodyKey) return null
    const i = SKINS.indexOf(b.skin), deep = i >= 3, src = (deep ? DEEP : LIGHT)[b.sex], want = new THREE.Color(b.skin), have = new THREE.Color().setRGB(src[0] / 255, src[1] / 255, src[2] / 255, THREE.SRGBColorSpace), tint = new THREE.Color(want.r / have.r, want.g / have.g, want.b / have.b)
    const on: Uniforms = { uShow: { value: 1 }, uSide: { value: 0 }, uTop: { value: 2 }, uLow: { value: 0 }, uSlim: this.covered }, [map, eye, lash, brow, hair, hm] = await Promise.all([tex(`skin-${b.sex}-${deep ? 'dark' : 'light'}`, true), tex('eye', true), tex('lashes', true), tex(`brows-${b.sex}`, true), load(b.sex, `hair-${b.hair}`), tex(`hair-${b.hair}`, true)])
    const skin = enrich(new THREE.MeshPhysicalMaterial({ map, color: tint, roughness: 0.52, sheen: 0.1, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffb9a0'), specularIntensity: 0.45, envMapIntensity: 0.9 }), on, { skin: true })
    const hc = new THREE.Color(b.hairColor), cut = { alphaTest: 0.35, alphaToCoverage: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor } as const, line = o.hat && HAT_LINE[o.hat.type], top = this.top(m)
    const mats: Record<string, THREE.Material> = { skin, feet: skin, eyes: enrich(new THREE.MeshPhysicalMaterial({ map: eye, color: new THREE.Color(1.15, 1.2, 1.25), roughness: 0.35, envMapIntensity: 0.6 }), on), cornea: new THREE.MeshPhysicalMaterial({ color: '#000', roughness: 0.04, transparent: true, opacity: 0.16, envMapIntensity: 2.2, depthWrite: false, blending: THREE.AdditiveBlending }), lashes: enrich(new THREE.MeshPhysicalMaterial({ map: lash, color: '#120c0a', roughness: 0.8, ...cut, alphaTest: b.sex === 'male' ? 0.62 : 0.3 }), on), brows: enrich(new THREE.MeshPhysicalMaterial({ map: brow, color: hc.clone().lerp(new THREE.Color('#1a0f0b'), 0.45), roughness: 0.9, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }), on) }
    const hmat = enrich(new THREE.MeshPhysicalMaterial({ map: hm, color: hc.clone().multiplyScalar(1.5).addScalar(0.008), roughness: 0.55, sheen: 0.25, sheenRoughness: 0.4, sheenColor: hc.clone().lerp(new THREE.Color('#fff'), 0.12), specularIntensity: 0.6, envMapIntensity: 0.7, ...cut }), on, line ? { cutAbove: top - line[0], slope: line[1] } : {})
    const ms = m.parts.map((p) => this.mesh(p, mats[p.name] ?? skin)).concat(hair.parts.map((p) => this.mesh({ ...p, name: 'hair' }, hmat))); ms.forEach((x) => { if (x.name === 'brows' || x.name === 'lashes' || x.name === 'cornea') x.castShadow = false }); return { key, ms }
  }
  private top(m: Model) { const g = m.parts.find((p) => p.name === 'skin')!.geo; g.computeBoundingBox(); return g.boundingBox!.max.y }

  private animate(dt: number) {
    this.clock += dt; const k = 1 - Math.exp(-dt * 9); let busy = false
    if (this.spin) this.yawTo += dt * 0.55
    this.yaw += (this.yawTo - this.yaw) * k; this.pitch += (this.pitchTo - this.pitch) * k; this.zoom += (this.zoomTo - this.zoom) * k; this.lift += (this.liftTo - this.lift) * k; this.spread += (this.spreadTo - this.spread) * k
    for (const [key, g] of this.worn) {
      g.t = THREE.MathUtils.clamp(g.t + (g.out ? -dt / 0.35 : dt / 0.95), 0, 1); g.u.uShow.value = g.t * g.t * (3 - 2 * g.t); if (g.t < 1) busy = true
      if (g.out && g.t <= 0) { this.figure.remove(...g.meshes); this.free(g.meshes); this.worn.delete(key) }
    }
    this.cover(); return busy
  }
  private cover() {
    const still = [...this.worn.values()].every((g) => g.t >= 1 && !g.out)
    for (const p of ['vest', 'shorts'] as const) { const g = this.worn.get(`${this.sex}|base|${p}`); if (g) for (const m of g.meshes) m.visible = !(still && this.covers[p]) }
  }
  private posture() {
    if (!this.bones.length) return
    const t = this.live && !matchMedia('(prefers-reduced-motion: reduce)').matches ? this.clock : 0, b = Object.fromEntries(this.bones.map((x) => [x.name, x])), s = Math.sin, br = s(t * 1.5), sway = s(t * 0.55)
    this.figure.rotation.y = this.yaw; b.hips.position.set(this.rest[0].x + sway * 0.006, this.rest[0].y + this.lift, this.rest[0].z)
    b.hips.rotation.z = sway * 0.006; b.thighL.rotation.z = b.thighR.rotation.z = -sway * 0.0125; b.spine.rotation.set(br * 0.004, s(t * 0.4) * 0.012, -sway * 0.01); b.chest.rotation.set(-br * 0.007, s(t * 0.4) * 0.01, -sway * 0.004)
    b.armL.rotation.set(s(t * 0.75) * 0.014, 0, br * 0.005 + this.spread); b.armR.rotation.set(s(t * 0.75 + 1) * 0.014, 0, -br * 0.005 - this.spread); b.foreL.rotation.x = s(t * 0.9) * 0.016; b.foreR.rotation.x = s(t * 0.9 + 1.4) * 0.016
    const gaze = THREE.MathUtils.clamp(-Math.atan2(s(this.yaw), Math.cos(this.yaw)), -0.5, 0.5) * 0.4; b.neck.rotation.set(0, gaze * 0.5 + s(t * 0.33) * 0.03, 0); b.head.rotation.set(s(t * 0.5) * 0.012, gaze * 0.5 + s(t * 0.33) * 0.03, sway * 0.01)
  }
  private aim() {
    const tall = this.height + this.lift + 0.045 + this.brim, h = this.canvas.clientHeight || 800, [pt, pb] = this.live ? [72 / h, (this.canvas.clientWidth < 640 ? 62 : 42) / h] : [0.03, 0.025], z = this.zoom
    const span = Math.max(tall / (1 - pt - pb), 0.92 / this.camera.aspect), d = span / 2 / Math.tan((this.camera.fov * Math.PI) / 360) / z, y = tall + (span * pt) / z - span / 2 / z
    this.camera.position.set(0, y + Math.sin(this.pitch) * d, Math.cos(this.pitch) * d); this.camera.lookAt(0, y, 0)
  }
  private tick = (now: number) => {
    this.raf = 0; if (!this.visible || document.hidden) return
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.animate(dt); this.posture(); this.aim(); this.renderer.render(this.scene, this.camera); this.raf = requestAnimationFrame(this.tick)
  }
  /** Renders one still frame and returns it with a transparent background. */
  still(w: number, h: number, yaw = this.yaw, ratio = 1): HTMLCanvasElement {
    const size = this.renderer.getSize(new THREE.Vector2()), pr = this.renderer.getPixelRatio(), a = this.camera.aspect, y0 = this.yaw, z0 = this.zoom; this.renderer.setPixelRatio(ratio); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.yaw = yaw; if (!this.live) this.pitch = 0.04; this.zoom = 1
    this.posture(); this.aim(); this.renderer.render(this.scene, this.camera); const out = document.createElement('canvas'); out.width = w * ratio; out.height = h * ratio; out.getContext('2d')!.drawImage(this.canvas, 0, 0)
    this.yaw = y0; this.zoom = z0; this.renderer.setPixelRatio(pr); if (this.live) { this.renderer.setSize(size.x, size.y, false); this.camera.aspect = a; this.camera.updateProjectionMatrix() } return out
  }
  get ready() { return this.bones.length > 0 }
  dispose() { cancelAnimationFrame(this.raf); this.job++; this.visible = false; this.observers.forEach((o) => o.disconnect()); this.worn.forEach((g) => this.free(g.meshes)); this.free(this.bodyMeshes); this.scene.environment?.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss() }
}
