import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowCounterClockwise, BookmarkSimple, Camera, CoatHanger, MagnifyingGlassMinus, MagnifyingGlassPlus, Pause, Play, Shuffle, Trash, X } from '@phosphor-icons/react'
import { getProduct, money, photo, products, wornFrom, type Product } from '../data/products'
import { HAIR, HAIR_COLORS, SKINS, type Body, type Outfit, type Slot } from '../components/Figure'
import { Model3D, Portrait } from '../components/Model3D'
import type { Stage } from '../three/stage'
import { Swatches } from '../components/Product'
import { cx, EASE, Empty, PageHead, Photo, useTitle } from '../components/ui'
import { useStore, type Picks } from '../store'

export const sceneList: Record<string, { name: string; color: string; photo?: string }> = {
  studio: { name: 'Studio', color: '#c9d6f7' }, blush: { name: 'Blush', color: '#f6c1cf' }, butter: { name: 'Butter', color: '#ffd66b' }, indigo: { name: 'Indigo', color: '#2b37c9' },
  store: { name: 'Shop floor', color: '#8a7b6a', photo: 'u1441984904996-e0b6ba687e04' }, arcade: { name: 'Arcade', color: '#6a6676', photo: 'u1532453288672-3a27e9be9efd' }, skyline: { name: 'Rooftop', color: '#c7b6a6', photo: 'p1755385' },
}
const groups: { id: string; name: string; slots: Slot[] }[] = [
  { id: 'top', name: 'Tops', slots: ['top'] }, { id: 'bottom', name: 'Bottoms', slots: ['bottom'] }, { id: 'dress', name: 'Dresses', slots: ['dress'] }, { id: 'outer', name: 'Jackets', slots: ['outer'] },
  { id: 'shoes', name: 'Shoes', slots: ['shoes'] }, { id: 'bag', name: 'Bags', slots: ['bag'] }, { id: 'extra', name: 'Extras', slots: ['hat', 'eyewear', 'neck', 'belt', 'wrist'] },
]
export const toOutfit = (picks: Picks): Outfit => Object.fromEntries(Object.entries(picks).flatMap(([s, v]) => { const p = v && getProduct(v.id); return p ? [[s, wornFrom(p, v.colour)]] : [] }))
const order: Slot[] = ['hat', 'eyewear', 'neck', 'outer', 'top', 'dress', 'belt', 'bottom', 'wrist', 'bag', 'shoes']
const midSize = (p: Product) => p.sizes[Math.floor((p.sizes.length - 1) / 2)]

async function exportPng(stage: Stage, scene: string) {
  const W = 1080, H = 1600, cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const ctx = cv.getContext('2d')!, sc = sceneList[scene] ?? sceneList.studio
  const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = no; i.src = src })
  ctx.fillStyle = sc.color; ctx.fillRect(0, 0, W, H)
  if (sc.photo) try { const b = await load(photo(sc.photo, 1080, W / H)); ctx.drawImage(b, 0, 0, W, H); ctx.fillStyle = '#12183a40'; ctx.fillRect(0, 0, W, H) } catch { /* plain colour is a fine backdrop */ }
  ctx.drawImage(stage.still(W, H), 0, 0)
  const a = document.createElement('a'); a.download = 'sideseam-look.png'; a.href = cv.toDataURL('image/png'); a.click()
}

const Tool = ({ label, on, children, off }: { label: string; on: () => void; children: ReactNode; off?: boolean }) => <button className="icon-btn bg-white text-deep shadow-sm hover:!bg-white/85 disabled:opacity-45" aria-label={label} title={label} disabled={off} onClick={on}>{children}</button>

export function TryOn() {
  useTitle('Fitting room')
  const { picks, body, tucked, scene } = useStore(), { set, wear, takeOff, add, toast } = useStore.getState()
  const [tab, setTab] = useState('top'), [who, setWho] = useState<'all' | 'women' | 'men'>('all'), [zoom, setZoom] = useState(1), [over, setOver] = useState(false), [past, setPast] = useState<Picks[]>([]), [sizes, setSizes] = useState<Record<string, string>>({}), [panel, setPanel] = useState<'clothes' | 'outfit' | 'model'>('clothes'), [naming, setNaming] = useState<string | null>(null)
  const stage = useRef<Stage>(null), [spin, setSpin] = useState(false)
  const act = (f: () => void) => { setPast((p) => [...p.slice(-24), picks]); f() }
  const undo = () => { const p = past[past.length - 1]; if (p) { set({ picks: p }); setPast(past.slice(0, -1)) } }
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); undo() } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) })
  const list = useMemo(() => { const g = groups.find((x) => x.id === tab)!; return products.filter((p) => g.slots.includes(p.slot) && (who === 'all' || p.for.includes(who))) }, [tab, who])
  const worn = order.flatMap((s) => { const v = picks[s], p = v && getProduct(v.id); return p ? [{ s, p, colour: v.colour }] : [] }), total = worn.reduce((n, w) => n + w.p.price, 0)
  const shuffle = () => act(() => {
    const rnd = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)], from = (s: Slot) => rnd(products.filter((p) => p.slot === s && p.for.includes(who === 'all' ? (body.sex === 'male' ? 'men' : 'women') : who)))
    const next: Picks = {}, put = (p?: Product) => { if (p) next[p.slot] = { id: p.id, colour: rnd(p.colours).name } }
    if ((who === 'women' || (who === 'all' && body.sex === 'female')) && Math.random() < 0.28) put(from('dress')); else { put(from('top')); put(from('bottom')) }
    put(from('shoes')); if (Math.random() < 0.6) put(from('outer')); if (Math.random() < 0.55) put(from('bag')); if (Math.random() < 0.4) put(from('hat')); if (Math.random() < 0.4) put(from('eyewear'))
    set({ picks: next })
  })
  const save = () => { const name = naming?.trim() || 'Untitled look'; set({ looks: [{ id: String(Date.now()), name, picks, body, tucked, scene }, ...useStore.getState().looks] }); setNaming(null); toast(`Saved “${name}”`, '/looks', 'See looks') }
  const buyAll = () => { worn.forEach(({ p, colour }) => add({ id: p.id, colour, size: sizes[p.id] ?? midSize(p) }, 1, true)); set({ drawer: true }) }
  const sc = sceneList[scene] ?? sceneList.studio, dark = scene === 'indigo' || !!sc.photo
  const setBody = (b: Partial<Body>) => set({ body: { ...body, ...b } })
  const setSex = (sex: Body['sex']) => { if (sex === body.sex) return; setBody({ sex, hair: HAIR[sex][0][0] }); setWho(sex === 'female' ? 'women' : 'men') }
  const turn = () => { stage.current?.setSpin(!spin); setSpin(!spin) }
  useEffect(() => stage.current?.setZoom(zoom), [zoom])
  const sexes = (big?: boolean) => <div className={cx('flex gap-1 rounded-2xl p-1', big ? 'bg-white shadow-sm' : 'bg-sunk')} role="group" aria-label="Choose a model">{(['female', 'male'] as const).map((x) => <button key={x} aria-pressed={body.sex === x} onClick={() => setSex(x)} className={cx('relative flex-1 rounded-xl px-4 py-2 text-sm font-bold capitalize transition-colors', body.sex === x ? 'text-white' : big ? 'text-deep hover:text-indigo' : 'text-muted hover:text-ink')}>{body.sex === x && <motion.span layoutId={big ? 'sex-big' : 'sex'} className="absolute inset-0 rounded-xl bg-accent" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}<span className="relative">{x}</span></button>)}</div>

  const clothes = <div className="flex min-h-0 flex-1 flex-col">
    <div className="no-bar flex shrink-0 gap-2 overflow-x-auto px-4 pt-4" role="tablist" aria-label="Garment type">{groups.map((g) => <button key={g.id} role="tab" aria-selected={tab === g.id} className="chip shrink-0" onClick={() => setTab(g.id)}>{g.name}</button>)}</div>
    <div className="flex shrink-0 items-center gap-4 px-4 py-3 text-sm" role="group" aria-label="Show">{(['all', 'women', 'men'] as const).map((w) => <button key={w} aria-pressed={who === w} onClick={() => setWho(w)} className={cx('py-1 font-semibold capitalize', who === w ? 'text-link underline decoration-dashed decoration-2 underline-offset-[6px]' : 'text-muted hover:text-ink')}>{w}</button>)}<span className="ml-auto text-muted max-lg:hidden">Drag or tap to wear</span></div>
    <div data-lenis-prevent className="grid grid-cols-3 content-start gap-2.5 overflow-y-auto px-4 pb-6 sm:grid-cols-4 lg:flex-1 lg:grid-cols-2">{list.map((p, i) => { const on = picks[p.slot]?.id === p.id; return <motion.button key={p.id} initial={{ x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: Math.min(i, 9) * 0.025, duration: 0.4, ease: EASE }} aria-pressed={on} aria-label={`${on ? 'Take off' : 'Wear'} ${p.name}`} onClick={() => act(() => (on ? takeOff(p.slot) : wear(p.id)))} className={cx('group relative rounded-2xl p-1.5 text-left transition-colors', on ? 'bg-accent text-white' : 'bg-surface hover:bg-sunk')}>
      <span draggable onDragStart={(e) => { e.dataTransfer.setData('text/plain', p.id); e.dataTransfer.effectAllowed = 'copy' }} className="block"><span className="block overflow-hidden rounded-xl"><Photo id={p.images[0]} alt="" ratio={0.95} sizes="160px" className="pointer-events-none w-full" /></span><span className="block truncate px-1 pt-1.5 text-sm font-semibold">{p.name}</span><span className={cx('block px-1 pb-1 text-sm', on ? 'text-white/85' : 'text-muted')}>{money(p.price)}</span></span></motion.button> })}</div>
  </div>

  const outfitPanel = <div className="flex min-h-0 flex-1 flex-col">
    <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto px-4">{worn.length ? <ul className="divide-y divide-line"><AnimatePresence initial={false}>{worn.map(({ s, p, colour }) => <motion.li key={s + p.id} layout="position" initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 60, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} className="flex gap-3 py-3.5"><Link to={`/product/${p.id}`} className="shrink-0"><Photo id={p.images[0]} alt="" ratio={0.85} sizes="64px" className="w-16 rounded-xl" /></Link><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><Link to={`/product/${p.id}`} className="font-semibold leading-tight">{p.name}</Link><button className="icon-btn -mr-2 -mt-1.5 !h-8 !w-8 text-muted" aria-label={`Take off ${p.name}`} onClick={() => act(() => takeOff(s))}><X size={16} /></button></div><div className="mt-1 flex flex-wrap items-center justify-between gap-2"><span className="-ml-1"><Swatches p={p} value={colour} onPick={(c) => act(() => wear(p.id, c))} size={17} /></span><span className="flex items-center gap-2">{p.sizes.length > 1 && <select aria-label={`Size for ${p.name}`} value={sizes[p.id] ?? midSize(p)} onChange={(e) => setSizes({ ...sizes, [p.id]: e.target.value })} className="rounded-lg bg-sunk px-2 py-1 text-sm font-semibold">{p.sizes.map((z) => <option key={z}>{z}</option>)}</select>}<span className="text-sm font-semibold">{money(p.price)}</span></span></div></div></motion.li>)}</AnimatePresence></ul> : <div className="px-4 py-14 text-center"><CoatHanger size={44} className="mx-auto text-muted" /><p className="d4 mt-3">Nothing on yet</p><p className="mt-1 text-muted">Pick a piece, or let us shuffle an outfit.</p><button className="btn btn-line btn-sm mt-4" onClick={shuffle}><Shuffle size={17} />Surprise me</button></div>}</div>
    {worn.length > 0 && <div className="shrink-0 border-t border-line p-4">
      {picks.top && picks.bottom && <label className="mb-4 flex items-center justify-between font-semibold">Tuck the top in<input type="checkbox" role="switch" checked={tucked} onChange={(e) => set({ tucked: e.target.checked })} className="peer sr-only" /><span aria-hidden className="relative h-7 w-12 rounded-[10px] bg-line transition-colors after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-[7px] after:bg-white after:shadow after:transition-transform peer-checked:bg-accent peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-dashed peer-focus-visible:outline-stitch" /></label>}
      <div className="mb-3 flex items-baseline justify-between"><span className="text-muted">{worn.length} pieces</span><span className="d3">{money(total)}</span></div><button className="btn btn-accent w-full" onClick={buyAll}>Add outfit to bag</button></div>}
  </div>

  const dots = (label: string, vals: string[], cur: string, f: (v: string) => void, names: string[]) => <div><h3 className="mb-2.5 font-semibold">{label}</h3><div className="flex gap-2.5" role="group" aria-label={label}>{vals.map((v, i) => <button key={v} aria-label={names[i]} aria-pressed={cur === v} onClick={() => f(v)} className={cx('h-10 w-10 rounded-xl transition-transform', cur === v ? 'scale-90 ring-2 ring-accent ring-offset-2 ring-offset-bg' : 'hover:scale-95')} style={{ background: v }} />)}</div></div>
  const model = <div data-lenis-prevent className="min-h-0 flex-1 space-y-7 overflow-y-auto p-4 pb-8">
    <div><h3 className="mb-2.5 font-semibold">Model</h3>{sexes()}</div>
    {dots('Skin', SKINS, body.skin, (skin) => setBody({ skin }), ['Fair', 'Light', 'Medium', 'Brown', 'Deep'])}
    <div><h3 className="mb-2.5 font-semibold">Hair</h3><div className="flex flex-wrap gap-2">{HAIR[body.sex].map(([h, l]) => <button key={h} className="chip" aria-pressed={body.hair === h} onClick={() => setBody({ hair: h })}>{l}</button>)}</div></div>
    {dots('Hair colour', HAIR_COLORS, body.hairColor, (hairColor) => setBody({ hairColor }), ['Black', 'Brown', 'Copper', 'Blonde', 'Red'])}
    <div><h3 className="mb-2.5 font-semibold">Build</h3><div className="flex flex-wrap gap-2">{([['slim', 'Slim'], ['regular', 'Regular'], ['full', 'Full']] as const).map(([b, l]) => <button key={b} className="chip" aria-pressed={body.build === b} onClick={() => setBody({ build: b })}>{l}</button>)}</div></div>
    <div><h3 className="mb-2.5 font-semibold">Backdrop</h3><div className="grid grid-cols-4 gap-2">{Object.entries(sceneList).map(([k, v]) => <button key={k} aria-pressed={scene === k} onClick={() => set({ scene: k })} className={cx('rounded-xl text-left text-sm font-medium', scene === k && 'text-link')}><span className={cx('mb-1 block h-14 overflow-hidden rounded-xl', scene === k && 'ring-2 ring-accent ring-offset-2 ring-offset-bg')} style={{ background: v.color }}>{v.photo && <Photo id={v.photo} alt="" ratio={1.3} sizes="80px" className="h-full w-full" />}</span>{v.name}</button>)}</div></div>
    <p className="text-sm text-muted">The model shows colour, drape and layering. For your size, use the <Link to="/size-guide" className="link">size guide</Link>.</p>
  </div>

  const tabs = [['clothes', 'Clothes'], ['outfit', `Outfit (${worn.length})`], ['model', 'Model']] as const

  return <div className="grid grid-cols-1 lg:h-[calc(100dvh-108px)] lg:min-h-[640px] lg:grid-cols-[350px_1fr_370px]">
    <h1 className="sr-only">Fitting room</h1>
    <aside className="hidden min-h-0 flex-col lg:flex" aria-label="Wardrobe">{clothes}</aside>
    <motion.section aria-label="Model" initial={false} animate={{ backgroundColor: sc.color }} transition={{ duration: 0.5 }} onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); const p = getProduct(e.dataTransfer.getData('text/plain')); if (p) act(() => wear(p.id)) }} className="relative h-[62svh] min-h-[420px] overflow-hidden max-lg:sticky max-lg:top-0 max-lg:z-20 lg:mb-5 lg:h-auto lg:rounded-[30px]">
      <AnimatePresence>{sc.photo && <motion.div key={scene} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0"><Photo id={sc.photo} alt="" className="h-full w-full scale-105 blur-[3px]" sizes="60vw" /><div className="absolute inset-0 bg-deep/25" /></motion.div>}</AnimatePresence>
      {!sc.photo && <div className="absolute inset-0 bg-[radial-gradient(70%_50%_at_50%_38%,rgb(255_255_255/.5),transparent_75%),linear-gradient(transparent_72%,rgb(18_24_58/.12)_100%)]" />}
      <Model3D stageRef={stage} onTurn={() => setSpin(false)} outfit={toOutfit(picks)} body={body} tucked={tucked} className="!absolute inset-0" title={worn.length ? `${body.sex === 'male' ? 'Male' : 'Female'} model wearing ${worn.map((w) => `${w.p.name} in ${w.colour}`).join(', ')}` : 'Model in a plain base layer'} />
      <div className="pointer-events-none absolute inset-x-0 top-4 flex justify-center lg:top-5"><div className="pointer-events-auto">{sexes(true)}</div></div>
      <div className="absolute left-3 top-3 flex flex-col gap-2 sm:left-5 sm:top-5"><Tool label="Undo" on={undo} off={!past.length}><ArrowCounterClockwise size={20} weight="bold" /></Tool><Tool label="Shuffle outfit" on={shuffle}><Shuffle size={20} weight="bold" /></Tool><Tool label="Take everything off" on={() => act(() => set({ picks: {} }))} off={!worn.length}><Trash size={20} /></Tool></div>
      <div className="absolute right-3 top-3 flex flex-col gap-2 sm:right-5 sm:top-5"><Tool label={spin ? 'Stop turning' : 'Turn the model'} on={turn}>{spin ? <Pause size={20} weight="fill" /> : <Play size={20} weight="fill" />}</Tool><Tool label="Zoom in" on={() => setZoom(Math.min(2.2, zoom + 0.4))} off={zoom >= 2.2}><MagnifyingGlassPlus size={20} /></Tool><Tool label="Zoom out" on={() => setZoom(Math.max(1, zoom - 0.4))} off={zoom <= 1}><MagnifyingGlassMinus size={20} /></Tool><Tool label="Download as image" on={() => stage.current && exportPng(stage.current, scene).catch(() => toast('The image could not be created'))}><Camera size={20} /></Tool><Tool label="Save look" on={() => setNaming('')} off={!worn.length}><BookmarkSimple size={20} weight="bold" /></Tool></div>
      <AnimatePresence>{over && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={cx('pointer-events-none absolute inset-4 rounded-[24px] border-[3px] border-dashed', dark ? 'border-white' : 'border-indigo')} />}</AnimatePresence>
      <AnimatePresence>{naming !== null && <motion.form initial={{ y: 90 }} animate={{ y: 0 }} exit={{ y: 120 }} onSubmit={(e) => { e.preventDefault(); save() }} className="absolute inset-x-4 bottom-4 mx-auto flex max-w-md gap-2 rounded-[20px] bg-surface p-2 shadow-2xl"><input autoFocus value={naming} onChange={(e) => setNaming(e.target.value)} placeholder="Name this look" aria-label="Look name" maxLength={40} className="min-w-0 flex-1 bg-transparent px-3 outline-none" /><button className="btn btn-accent btn-sm">Save</button><button type="button" className="icon-btn !h-10 !w-10" aria-label="Cancel" onClick={() => setNaming(null)}><X size={18} /></button></motion.form>}</AnimatePresence>
    </motion.section>
    <aside className="hidden min-h-0 flex-col lg:flex" aria-label="Outfit and model"><div className="flex gap-2 p-4 pb-1" role="tablist">{tabs.slice(1).map(([k, l]) => <button key={k} role="tab" aria-selected={panel === k || (k === 'outfit' && panel === 'clothes')} className="chip flex-1 justify-center" onClick={() => setPanel(k)}>{l}</button>)}</div>{panel === 'model' ? model : outfitPanel}</aside>
    <div className="relative z-30 -mt-5 flex min-h-[60svh] flex-col rounded-t-[26px] bg-bg pb-24 lg:hidden"><div className="grid grid-cols-3 gap-2 p-3 pb-0" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={panel === k} className="chip justify-center !px-1" onClick={() => setPanel(k)}>{l}</button>)}</div>{panel === 'clothes' ? clothes : panel === 'model' ? model : outfitPanel}</div>
  </div>
}

export function Looks() {
  useTitle('Saved looks')
  const looks = useStore((s) => s.looks), { set, toast } = useStore.getState(), nav = useNavigate()
  return <><PageHead title="Saved looks" intro="Outfits you put together in the fitting room, kept on this device."><Link to="/try-on" className="btn btn-stitch"><CoatHanger size={20} weight="bold" />New look</Link></PageHead>
    <div className="wrap pb-28">{looks.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{looks.map((l, i) => { const ps = Object.values(l.picks).flatMap((v) => getProduct(v?.id) ?? []); return <motion.article key={l.id} layout initial={{ x: i % 2 ? 80 : -80, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.5, ease: EASE }} className="card overflow-hidden"><div className="flex h-[440px] justify-center" style={{ background: sceneList[l.scene]?.color }}><Portrait outfit={toOutfit(l.picks)} body={l.body} tucked={l.tucked} className="mt-6 h-[92%] w-auto" title={l.name} /></div><div className="p-5"><div className="flex items-baseline justify-between"><h2 className="d4">{l.name}</h2><span className="font-semibold">{money(ps.reduce((s, p) => s + p.price, 0))}</span></div><p className="mt-1 text-sm text-muted">{ps.map((p) => p.name).join(', ')}</p><div className="mt-4 flex gap-2"><button className="btn btn-accent btn-sm flex-1" onClick={() => { set({ picks: l.picks, body: l.body, tucked: l.tucked, scene: l.scene }); nav('/try-on') }}>Wear it again</button><button className="icon-btn !h-10 !w-10" aria-label={`Delete ${l.name}`} onClick={() => { set({ looks: looks.filter((x) => x.id !== l.id) }); toast('Look deleted') }}><Trash size={18} /></button></div></div></motion.article> })}</div>
      : <Empty title="No looks saved yet" body="Dress the model, press the bookmark and it will show up here." to="/try-on" cta="Open the fitting room"><Portrait outfit={{}} className="h-64 w-auto" /></Empty>}</div></>
}
