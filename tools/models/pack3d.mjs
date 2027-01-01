// Compresses the generated models into public/3d. Usage: node pack3d.mjs <source dir> [name filter]
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { meshopt, weld } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { mkdirSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join } from 'node:path'
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
const [src, filter] = process.argv.slice(2), keep = /^(body|hair|trainer|boot|dress-shoe|loafer|fedora|cap|square|watch|necklace)/
/** Drops triangles the eye will not miss, while protecting folds, seams and shading. */
function lighten(p, ratio) {
  const idx = p.getIndices(), n = idx.getCount(); if (n < 3000) return
  const pos = Float32Array.from(p.getAttribute('POSITION').getArray()), count = pos.length / 3, nor = p.getAttribute('NORMAL'), col = p.getAttribute('COLOR_0'), a = new Float32Array(count * 5), v = []
  for (let i = 0; i < count; i++) { nor.getElement(i, v); a.set(v, i * 5); col.getElement(i, v); a[i * 5 + 3] = v[0]; a[i * 5 + 4] = v[1] }
  const [out] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(idx.getArray()), pos, 3, a, 5, [0.35, 0.35, 0.35, 0.5, 1.2], null, Math.floor((n * ratio) / 3) * 3, 0.004, ['LockBorder'])
  idx.setArray(out)
}
let total = 0
for (const sex of ['female', 'male']) {
  mkdirSync(`public/3d/${sex}`, { recursive: true })
  for (const f of readdirSync(join(src, sex))) {
    if (filter && !f.includes(filter)) continue
    const a = join(src, sex, f), b = `public/3d/${sex}/${f}`
    if (!filter && existsSync(b) && statSync(b).mtimeMs > statSync(a).mtimeMs) { total += statSync(b).size; continue }
    const doc = await io.read(a), steps = [weld()]
    await doc.transform(...steps)
    if (!keep.test(f)) for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) lighten(p, /^(heel|round)/.test(f) ? 0.3 : 0.5)
    await doc.transform( meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14, quantizeColor: 8 }))
    await io.write(b, doc); total += statSync(b).size
    console.log(sex, f, (statSync(a).size / 1e3) | 0, '->', (statSync(b).size / 1e3) | 0, 'KB')
  }
}
console.log('total MB', (total / 1e6).toFixed(1))
