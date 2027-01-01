import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router'
import { AnimatePresence, motion, useInView } from 'motion/react'
import { ArrowsClockwise, CoatHanger, Heart, Ruler, Scales, Star, Truck } from '@phosphor-icons/react'
import { categories, getProduct, money, pairsWith, related, wornFrom, type Product } from '../data/products'
import { reviewPool } from '../data/content'
import { sizeFor } from '../lib/assistant'
import { HAIR, type Body, type Outfit } from '../components/Figure'
import { Portrait } from '../components/Model3D'
import { Grid, Price, Swatches } from '../components/Product'
import { Accordion, Crumbs, cx, EASE, Photo, Qty, Rating, SlideText, useTitle } from '../components/ui'
import { useStore } from '../store'
import NotFound from './NotFound'

export default function ProductPage() { const { id } = useParams(), p = getProduct(id); return p ? <Detail key={p.id} p={p} /> : <NotFound /> }

/** A plain outfit round the product, so it is shown in context on the figure. */
function dressed(p: Product, colour: string): Outfit {
  const base: Outfit = p.slot === 'dress' ? {} : { top: { type: 'tee', color: '#f8f8fa' }, bottom: { type: 'straight', color: '#3f6699', fabric: 'denim' } }
  return { ...base, shoes: { type: 'trainer', color: '#f1f2f6' }, [p.slot]: wornFrom(p, colour) }
}

function Detail({ p }: { p: Product }) {
  useTitle(p.name)
  const nav = useNavigate()
  const [colour, setColour] = useState(p.colours[0].name), [size, setSize] = useState(p.sizes.length === 1 ? p.sizes[0] : ''), [qty, setQty] = useState(1), [warn, setWarn] = useState(false), [fit, setFit] = useState(false)
  const [cm, setCm] = useState(172), [kg, setKg] = useState(68)
  const wished = useStore((s) => s.wishlist.includes(p.id)), mine = useStore((s) => s.body), recent = useStore((s) => s.recent)
  const { add, seen, toggleWish, toggleCompare, wear, wearAll, toast } = useStore.getState()
  const sex: Body['sex'] = p.for.includes(mine.sex === 'male' ? 'men' : 'women') ? mine.sex : mine.sex === 'male' ? 'female' : 'male', body: Body = sex === mine.sex ? mine : { ...mine, sex, hair: HAIR[sex][0][0] }
  const buy = useRef<HTMLDivElement>(null), inView = useInView(buy, { initial: true }), tile = useRef<HTMLDivElement>(null)
  useEffect(() => { seen(p.id) }, [p.id, seen])
  const photographed = colour === p.colours[0].name, mates = pairsWith(p), set = [p, ...mates], rec = sizeFor(cm, kg)
  const clothing = ['XS', '26'].includes(p.sizes[0]), suggestion = p.sizes[0] === '26' ? rec.waist : rec.top
  const addIt = () => { if (!size) { setWarn(true); document.getElementById('sizes')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return } add({ id: p.id, colour, size }, qty) }
  const pickColour = (c: string) => { setColour(c); if (c !== p.colours[0].name && innerWidth < 1024) tile.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }) }
  const last = recent.map(getProduct).filter((x): x is Product => !!x && x.id !== p.id).slice(0, 4)

  return <>
    <div className="wrap pt-6"><Crumbs items={[['Shop', '/shop'], [categories[p.cat].name, `/shop/${p.cat}`], [p.name]]} /></div>
    <div className="wrap grid gap-8 pb-20 pt-6 lg:grid-cols-[1.5fr_1fr] lg:gap-14">
      <div className="no-bar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 lg:mx-0 lg:grid lg:grid-cols-2 lg:gap-4 lg:overflow-visible lg:px-0">
        <div className="w-[86%] shrink-0 snap-center overflow-hidden rounded-[24px] lg:col-span-2 lg:w-auto"><Photo id={p.images[0]} alt={`${p.name}, shown in ${p.colours[0].name.toLowerCase()}`} eager className="h-full w-full max-lg:aspect-[.8] lg:max-h-[820px] lg:min-h-[560px]" sizes="(min-width: 1024px) 58vw, 90vw" /></div>
        <motion.div ref={tile} animate={{ backgroundColor: photographed ? '#c9d6f7' : '#ffd66b' }} className="relative flex w-[86%] shrink-0 snap-center justify-center overflow-hidden rounded-[24px] text-deep lg:h-[600px] lg:w-auto"><Portrait outfit={dressed(p, colour)} body={body} className="mt-6 h-[93%] max-h-[560px] w-auto" title={`${p.name} in ${colour} on the figure`} /><span className="absolute left-4 top-4 rounded-lg bg-white px-3 py-1.5 text-sm font-bold">On the model in {colour.toLowerCase()}</span></motion.div>
        {p.images[1] ? <div className="w-[86%] shrink-0 snap-center overflow-hidden rounded-[24px] lg:h-[600px] lg:w-auto"><Photo id={p.images[1]} alt={`${p.name}, another view`} className="h-full w-full" /></div>
          : <div className="w-[86%] shrink-0 snap-center overflow-hidden rounded-[24px] lg:h-[600px] lg:w-auto"><Photo id={p.images[0]} alt={`${p.name}, fabric close-up`} className="h-full w-full scale-[1.9]" /></div>}
      </div>

      <div><div className="lg:sticky lg:top-6">
        <div className="flex items-start justify-between gap-4"><h1 className="d2 !text-[clamp(2rem,3.4vw,3.3rem)]">{p.name}</h1><button className="icon-btn shrink-0" aria-pressed={wished} aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'} onClick={() => toggleWish(p.id)}><Heart size={26} weight={wished ? 'fill' : 'regular'} className={wished ? 'text-[#d3202e]' : ''} /></button></div>
        <div className="mt-4 flex items-center justify-between gap-4"><Price p={p} className="text-2xl" /><a href="#reviews"><Rating value={p.rating} count={p.reviews} /></a></div>
        <p className="mt-5 text-lg text-muted">{p.blurb}</p>
        <div className="mt-7"><p className="mb-2 font-semibold">Colour: <span className="font-normal">{colour}</span></p><Swatches p={p} value={colour} onPick={pickColour} size={32} />{!photographed && <p className="mt-2 text-sm text-muted">Photographed in {p.colours[0].name.toLowerCase()}. The figure shows {colour.toLowerCase()}.</p>}</div>
        {p.sizes.length > 1 && <fieldset id="sizes" className="mt-7"><div className="mb-3 flex items-center justify-between"><legend className="font-semibold">Size{size && <>: <span className="font-normal">{size}</span></>}</legend><button type="button" className="link flex items-center gap-1.5 text-sm" aria-expanded={fit} onClick={() => (clothing ? setFit(!fit) : nav('/size-guide'))}><Ruler size={17} />{clothing ? 'Find my size' : 'Size guide'}</button></div>
          <AnimatePresence>{fit && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden"><div className="mb-4 rounded-2xl bg-sunk p-4"><div className="grid grid-cols-2 gap-5">{([['Height', cm, setCm, 145, 205, 'cm'], ['Weight', kg, setKg, 40, 130, 'kg']] as const).map(([l, v, f, a, b, u]) => <label key={l} className="text-sm font-semibold">{l} <span className="font-normal">{v} {u}</span><input type="range" className="range mt-3" min={a} max={b} value={v} onChange={(e) => f(+e.target.value)} /></label>)}</div><button type="button" className="btn btn-ink btn-sm mt-4 w-full" onClick={() => { setSize(suggestion); setWarn(false) }}>Use {suggestion}, our best guess</button></div></motion.div>}</AnimatePresence>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">{p.sizes.map((s) => <label key={s} className="chip relative !min-h-12 justify-center has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-dashed has-[:focus-visible]:outline-stitch"><input type="radio" name="size" className="sr-only" checked={size === s} onChange={() => { setSize(s); setWarn(false) }} />{s}</label>)}</div>{warn && <motion.p role="alert" initial={{ x: -12 }} animate={{ x: 0 }} transition={{ type: 'spring', stiffness: 700, damping: 9 }} className="mt-2.5 font-semibold text-[#c2410c] dark:text-stitch">Choose a size first</motion.p>}</fieldset>}
        <div ref={buy} className="mt-7 flex gap-3"><Qty value={qty} onChange={setQty} /><button className="btn btn-accent flex-1" onClick={addIt}>Add to bag</button></div>
        <button className="btn btn-stitch mt-3 w-full" onClick={() => { wear(p.id, colour); nav('/try-on') }}><CoatHanger size={20} weight="bold" />Try it on in {colour.toLowerCase()}</button>
        <button className="btn btn-line mt-3 w-full" onClick={() => toggleCompare(p.id)}><Scales size={19} />Compare</button>
        <ul className="mt-7 space-y-2.5 text-[.96rem]"><li className="flex items-center gap-3"><Truck size={21} />Free delivery over $120, 3–5 working days</li><li className="flex items-center gap-3"><ArrowsClockwise size={21} />Free returns for 30 days</li></ul>
        <div className="mt-8"><Accordion first items={[{ q: 'Material', a: <>{p.material}. <Link className="link" to="/materials">How we choose fabric</Link></> }, { q: 'Care', a: p.fabric === 'leather' || /wool|suede|leather/i.test(p.material) ? 'Brush or wipe clean. Take it to a specialist once a season.' : 'Wash cold, inside out, with similar colours. Hang to dry and iron while slightly damp.' }, { q: 'Delivery and returns', a: 'Standard delivery is $8, or free over $120. Express is $18. Send anything back within 30 days at no cost.' }]} /></div>
      </div></div>
    </div>

    {mates.length > 0 && <section className="bg-wash text-deep"><div className="wrap grid items-center gap-10 py-16 lg:grid-cols-[1fr_1.4fr] lg:py-24"><div className="flex h-[480px] justify-center lg:h-[640px]"><Portrait outfit={Object.fromEntries(set.map((x) => [x.slot, wornFrom(x, x.id === p.id ? colour : undefined)]))} body={body} className="h-full w-auto" title="Suggested outfit" /></div>
      <div><SlideText text="Wear it with" className="d2" /><ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">{set.map((x) => <li key={x.id}><Link to={`/product/${x.id}`} className="group block"><div className="overflow-hidden rounded-2xl"><Photo id={x.images[0]} alt="" ratio={0.85} sizes="20vw" className="w-full group-hover:scale-105" /></div><p className="mt-2 text-sm font-semibold leading-snug">{x.name}</p><p className="text-sm">{money(x.price)}</p></Link></li>)}</ul>
        <div className="mt-8 flex flex-wrap gap-3"><button className="btn btn-accent" onClick={() => { set.forEach((x) => add({ id: x.id, colour: x.id === p.id ? colour : x.colours[0].name, size: (x.id === p.id && size) || x.sizes[Math.floor((x.sizes.length - 1) / 2)] }, 1, true)); toast('Outfit added in middle sizes. Check them in your bag.', '/cart', 'Bag') }}>Add all, {money(set.reduce((s, x) => s + x.price, 0))}</button><button className="btn shadow-[inset_0_0_0_1.5px_currentColor]" onClick={() => { wearAll(set.map((x) => x.id)); wear(p.id, colour); nav('/try-on') }}>Edit in the fitting room</button></div></div></div></section>}

    <Reviews p={p} />
    <section className="wrap pb-24"><h2 className="d3 mb-8">More {categories[p.cat].name.toLowerCase()}</h2><Grid items={related(p)} /></section>
    {last.length > 0 && <section className="wrap pb-28"><h2 className="d3 mb-8">You were looking at</h2><Grid items={last} /></section>}

    <AnimatePresence>{!inView && <motion.div initial={{ y: '120%' }} animate={{ y: 0 }} exit={{ y: '120%' }} transition={{ duration: 0.4, ease: EASE }} className="fixed inset-x-3 bottom-3 z-[55] flex items-center gap-3 rounded-[20px] border border-line bg-surface p-2 shadow-2xl sm:inset-x-auto sm:left-1/2 sm:w-[520px] sm:-translate-x-1/2"><Photo id={p.images[0]} alt="" ratio={1} sizes="48px" className="h-12 w-12 rounded-xl" /><div className="min-w-0 flex-1"><p className="truncate font-semibold leading-tight">{p.name}</p><p className="text-sm text-muted">{colour}{size && `, ${size}`}</p></div><button className="btn btn-accent btn-sm max-sm:mr-16" onClick={addIt}>{size ? `Add, ${money(p.price * qty)}` : 'Choose size'}</button></motion.div>}</AnimatePresence>
  </>
}

function Reviews({ p }: { p: Product }) {
  const [mine, setMine] = useState<typeof reviewPool>([]), [form, setForm] = useState(false), [stars, setStars] = useState(5), [text, setText] = useState(''), [who, setWho] = useState('')
  const k = p.name.length % reviewPool.length, list = [...mine, ...reviewPool.slice(k), ...reviewPool.slice(0, k)].slice(0, 4 + mine.length)
  const five = Math.round((p.rating - 3.9) * 82), dist = [five, 92 - five, 5, 2, 1]
  return <section id="reviews" className="wrap grid gap-12 py-20 lg:grid-cols-[1fr_2fr] lg:py-28"><div><h2 className="d2">{p.rating} out of 5</h2><p className="mt-2 text-muted">{p.reviews + mine.length} demo reviews</p><ul className="mt-7 space-y-2.5">{dist.map((v, i) => <li key={i} className="flex items-center gap-3 text-sm"><span className="w-3">{5 - i}</span><div className="h-2 flex-1 overflow-hidden rounded bg-sunk"><motion.div initial={{ width: 0 }} whileInView={{ width: `${v}%` }} viewport={{ once: true }} transition={{ duration: 0.9, delay: i * 0.06, ease: EASE }} className="h-full rounded bg-stitch" /></div><span className="w-9 text-right text-muted">{v}%</span></li>)}</ul><button className="btn btn-line mt-7" aria-expanded={form} onClick={() => setForm(!form)}>Write a review</button></div>
    <div>{form && <form className="card mb-6 space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); setMine([{ who, size: '', stars, text }, ...mine]); setForm(false); setText(''); setWho('') }}><div className="flex gap-1" role="radiogroup" aria-label="Stars">{[1, 2, 3, 4, 5].map((n) => <button type="button" role="radio" aria-checked={stars === n} aria-label={`${n} stars`} key={n} onClick={() => setStars(n)}><Star size={30} weight={n <= stars ? 'fill' : 'regular'} className="text-stitch" /></button>)}</div><input required className="field" placeholder="Your first name" aria-label="Your first name" value={who} onChange={(e) => setWho(e.target.value)} /><textarea required minLength={10} className="field min-h-28" placeholder="How does it fit and wear?" aria-label="Review" value={text} onChange={(e) => setText(e.target.value)} /><button className="btn btn-accent">Post review</button></form>}
      <ul className="grid gap-4 sm:grid-cols-2">{list.map((r, i) => <li key={i} className={cx('card p-6')}><div className="mb-3 flex gap-0.5 text-stitch" aria-label={`${r.stars} stars`}>{Array.from({ length: 5 }, (_, n) => <Star key={n} size={17} weight={n < r.stars ? 'fill' : 'regular'} />)}</div><p className="text-lg leading-snug">{r.text}</p><p className="mt-4 text-sm text-muted">{r.who}{r.size && p.sizes.includes(r.size) && `, bought size ${r.size}`}</p></li>)}</ul></div></section>
}
