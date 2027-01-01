import { useEffect, useRef, useState, type Ref } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Stage } from '../three/stage'
import { defaultBody, Figure, type Body, type Outfit } from './Figure'
import { cx, EASE } from './ui'

interface Props { outfit: Outfit; body?: Body; tucked?: boolean; className?: string; title?: string }
const engine = () => import('../three/stage')
let can: boolean | null = null
const has3d = () => (can ??= (() => { try { const c = document.createElement('canvas').getContext('webgl2'); c?.getExtension('WEBGL_lose_context')?.loseContext(); return !!c } catch { return false } })())

const Loading = () => <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ delay: 0.15 }} className="pointer-events-none absolute inset-0 grid place-items-center" role="status"><span className="flex items-center gap-3 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-deep shadow-sm"><span className="h-4 w-4 animate-spin rounded-full border-2 border-dashed border-stitch" />Bringing the model in</span></motion.div>

/** The live, turnable model used in the fitting room. */
export function Model3D({ outfit, body = defaultBody, tucked, className, title = 'Fitting-room model', stageRef, onTurn }: Props & { stageRef?: Ref<Stage | null>; onTurn?: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), [stage, setStage] = useState<Stage | null>(null), [ready, setReady] = useState(false), [failed, setFailed] = useState(() => !has3d()), turn = useRef(onTurn)
  turn.current = onTurn
  const give = (s: Stage | null) => { if (typeof stageRef === 'function') stageRef(s); else if (stageRef) stageRef.current = s }
  useEffect(() => {
    if (failed) return
    let s: Stage | null = null, off = false
    engine().then(({ Stage }) => { if (off || !canvas.current) return; s = new Stage(canvas.current); s.onTurn = () => turn.current?.(); give(s); setStage(s) }).catch(() => !off && setFailed(true))
    return () => { off = true; s?.dispose(); give(null); setStage(null) }
  }, [failed])
  const key = JSON.stringify([outfit, body, tucked])
  useEffect(() => { if (!stage) return; let on = true; stage.set({ outfit, body, tucked }).then(() => on && setReady(true)).catch((e) => { console.error(e); if (on && !stage.ready) setFailed(true) }); return () => { on = false } }, [stage, key])
  if (failed) return <Figure outfit={outfit} body={body} tucked={tucked} className={cx('mx-auto', className)} title={title} />
  return <div className={cx('relative', className)}><canvas ref={canvas} role="img" aria-label={`${title}. Drag to turn.`} className={cx('block h-full w-full transition-opacity duration-700', ready ? 'opacity-100' : 'opacity-0')} /><AnimatePresence>{!ready && <Loading />}</AnimatePresence></div>
}

/* Stills: one hidden stage takes every picture in turn, so a page never holds more than one 3D context for them. */
const shots = new Map<string, Promise<string>>()
let booth: Promise<Stage> | null = null, queue: Promise<unknown> = Promise.resolve(), idle = 0
function shoot(key: string, outfit: Outfit, body: Body, tucked: boolean | undefined, yaw: number) {
  if (!shots.has(key)) {
    const job = queue.then(async () => {
      clearTimeout(idle)
      booth ??= engine().then(({ Stage }) => new Stage(document.createElement('canvas'), { live: false }))
      const s = await booth; await s.set({ outfit, body, tucked })
      const blob = await new Promise<Blob | null>((ok) => s.still(620, 1180, yaw).toBlob(ok, 'image/webp', 0.92))
      return URL.createObjectURL(blob!)
    })
    queue = job.catch(() => {}).then(() => { clearTimeout(idle); idle = window.setTimeout(() => { booth?.then((s) => s.dispose()); booth = null }, 15000) })
    shots.set(key, job); job.catch(() => shots.delete(key))
  }
  return shots.get(key)!
}
/** A still of the model, rendered once it is close to the screen. */
export function Portrait({ outfit, body = defaultBody, tucked, className, title = 'Model', yaw = -0.28 }: Props & { yaw?: number }) {
  const box = useRef<HTMLDivElement>(null), [near, setNear] = useState(false), [src, setSrc] = useState(''), [failed, setFailed] = useState(() => !has3d()), key = JSON.stringify([outfit, body, tucked, yaw])
  useEffect(() => { const o = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '1400px' }); if (box.current) o.observe(box.current); return () => o.disconnect() }, [])
  useEffect(() => { if (!near || failed) return; let on = true; shoot(key, outfit, body, tucked, yaw).then((u) => on && setSrc(u)).catch((e) => { console.error(e); if (on) setFailed(true) }); return () => { on = false } }, [near, key, failed])
  if (failed) return <Figure still outfit={outfit} body={body} tucked={tucked} className={className} title={title} />
  return <div ref={box} role="img" aria-label={title} className={cx('relative', className)} style={{ aspectRatio: '620 / 1180' }}>
    <AnimatePresence initial={false}>{src && <motion.img key={src} src={src} alt="" draggable={false} initial={{ x: 120, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -120, opacity: 0 }} transition={{ duration: 0.55, ease: EASE }} className="absolute inset-0 h-full w-full !bg-transparent object-contain" />}</AnimatePresence>
    <AnimatePresence>{!src && <Loading />}</AnimatePresence>
  </div>
}
