import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { ArrowRight, CoatHanger, Pause, Play } from '@phosphor-icons/react'
import { categories, colourHex, pick, products, wornFrom, type Category } from '../data/products'
import { articles, collections } from '../data/content'
import { colourFamilies, SAMPLE_QUESTIONS } from '../lib/assistant'
import { HAIR_COLORS, SKINS, type Body, type Outfit } from '../components/Figure'
import { Portrait } from '../components/Model3D'
import { Grid, ProductCard, RailRow } from '../components/Product'
import { StitchMark } from '../components/Chat'
import { cx, Drift, EASE, From, Photo, SlideText, useTitle } from '../components/ui'
import { useStore } from '../store'

const scenes = [
  { bg: '#f6c1cf', ink: '#12183a', cta: 'btn-accent', person: 'm-scarlet', alt: 'Model in a red draped evening dress with a train', h: 97, garments: ['glasses', 'satchel'], looks: ['scarlet-drape-dress', 'round-wire-sunglasses'] },
  { bg: '#2b37c9', ink: '#ffffff', cta: 'btn-stitch', person: 'm-sunset', alt: 'Model in a flowing orange maxi dress', h: 97, garments: ['glasses', 'trainer'], looks: ['sunset-slip-maxi', 'sand-court-trainer'] },
  { bg: '#ffd66b', ink: '#12183a', cta: 'btn-accent', person: 'm-violet', alt: 'Model in a violet coat over a pleated gown', h: 97, garments: ['satchel', 'jacket-denim'], looks: ['violet-pleated-gown', 'saddle-messenger'] },
]

function Hero() {
  const [i, setI] = useState(0), reduce = useReducedMotion(), [play, setPlay] = useState(true)
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const left = useTransform(scrollYProgress, [0, 1], ['0vw', '-38vw']), right = useTransform(scrollYProgress, [0, 1], ['0vw', '34vw']), up = useTransform(scrollYProgress, [0, 1], ['0%', '12%'])
  const running = play && !reduce
  useEffect(() => { if (!running) return; const t = setTimeout(() => setI((n) => (n + 1) % scenes.length), 6000); return () => clearTimeout(t) }, [i, running])
  useEffect(() => { scenes.forEach((s) => [s.person, ...s.garments].forEach((g) => { new Image().src = `/cut/${g}.webp` })) }, [])
  const s = scenes[i], dir = i % 2 ? -1 : 1
  return <motion.section ref={ref} aria-label="Featured looks" initial={false} animate={{ backgroundColor: s.bg, color: s.ink }} transition={{ duration: 0.8, ease: EASE }} className="relative h-[calc(100svh-108px)] max-h-[1000px] min-h-[620px] overflow-hidden">
    <div className="wrap relative flex h-full flex-col">
      <motion.div style={{ x: left }} className="relative z-20 pt-[clamp(1.5rem,6vh,4.5rem)] lg:w-[58%]">
        <h1 className="d1" aria-label="Wear it first. Buy it second.">
          {['Wear', 'it first.', 'Buy it', 'second.'].map((l, k) => <span key={l} aria-hidden className={cx('block overflow-clip pb-[.1em] -mb-[.1em]', k % 2 && 'pl-[.9em] max-sm:pl-[.4em]')}><motion.span className="block" initial={reduce ? false : { x: k % 2 ? '100%' : '-100%' }} animate={{ x: 0 }} transition={{ duration: 1, delay: 0.1 + k * 0.08, ease: EASE }}>{l}</motion.span></span>)}
        </h1>
        <p className="mt-6 max-w-[34ch] text-lg font-medium leading-snug max-sm:hidden">Dress a model in any of our {products.length} pieces, swap colours, layer a coat on top, then buy the outfit that works.</p>
        <div className="mt-6 flex flex-wrap gap-3 max-sm:hidden"><Link to="/try-on" className={cx('btn', s.cta)}><CoatHanger size={20} weight="bold" />Open the fitting room</Link><Link to="/new" className="btn shadow-[inset_0_0_0_1.5px_currentColor]">Shop new in</Link></div>
      </motion.div>

      <div className="pointer-events-none absolute inset-0 z-10 lg:left-[36%]">
        <AnimatePresence initial={false}>
          <motion.div key={i} className="absolute inset-0" exit={{ opacity: 0, transition: { duration: 0.35 } }}>
            <motion.div style={{ x: left }} className="absolute left-[2%] top-[56%] w-[30%] max-lg:left-[-4%] max-lg:top-[66%] lg:left-[10%] lg:w-[27%]"><motion.img initial={{ x: '-90vw', rotate: -24 }} animate={{ x: 0, rotate: -9 }} exit={{ x: '-70vw' }} transition={{ duration: 1.1, delay: 0.15, ease: EASE }} src={`/cut/${s.garments[0]}.webp`} alt="" className="w-full !bg-transparent drop-shadow-[0_24px_24px_#060a2a45]" /></motion.div>
            <motion.div style={{ x: right }} className="absolute right-[-3%] top-[34%] w-[32%] max-lg:top-[46%] lg:right-[2%] lg:top-[14%] lg:w-[27%]"><motion.img initial={{ x: '60vw', rotate: 26 }} animate={{ x: 0, rotate: 10 }} exit={{ x: '60vw' }} transition={{ duration: 1.1, delay: 0.25, ease: EASE }} src={`/cut/${s.garments[1]}.webp`} alt="" className="w-full !bg-transparent drop-shadow-[0_24px_24px_#060a2a45]" /></motion.div>
            <motion.div style={{ y: up }} className="absolute inset-x-0 bottom-0 flex h-[62%] items-end justify-center lg:h-full"><motion.img initial={{ x: `${dir * 60}vw` }} animate={{ x: 0 }} exit={{ x: `${dir * -60}vw` }} transition={{ duration: 1, ease: EASE }} src={`/cut/${s.person}.webp`} alt={s.alt} className="w-auto max-w-none !bg-transparent object-contain object-bottom" style={{ height: `${s.h}%` }} /></motion.div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="relative z-20 mt-auto flex items-end justify-between gap-4 pb-6 sm:pb-9">
        <Link to="/try-on" className={cx('btn sm:hidden', s.cta)}><CoatHanger size={20} weight="bold" />Fitting room</Link>
        <ul className="flex gap-2.5 max-sm:hidden">{pick(...s.looks).map((p) => <li key={p.id}><Link to={`/product/${p.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-1.5 pr-4 text-deep transition-transform hover:-translate-y-1"><Photo id={p.images[0]} alt="" ratio={1} sizes="52px" className="h-12 w-12 rounded-xl" /><span className="text-sm font-semibold leading-tight">{p.name}<br /><span className="font-medium">${p.price}</span></span></Link></li>)}</ul>
        <div className="flex items-center gap-2 max-sm:ml-auto sm:mr-44">
          {scenes.map((_, k) => <button key={k} aria-label={`Show look ${k + 1}`} aria-current={k === i} onClick={() => setI(k)} className="grid h-10 w-10 place-items-center"><span className="relative block h-1.5 w-full overflow-hidden rounded bg-current/25">{k === i && <motion.span key={`${i}${running}`} className="absolute inset-0 origin-left bg-current" initial={{ scaleX: running ? 0 : 1 }} animate={{ scaleX: 1 }} transition={{ duration: running ? 6 : 0, ease: 'linear' }} />}</span></button>)}
          {!reduce && <button className="icon-btn" aria-label={play ? 'Pause slideshow' : 'Play slideshow'} onClick={() => setPlay(!play)}>{play ? <Pause size={18} weight="fill" /> : <Play size={18} weight="fill" />}</button>}
        </div>
      </div>
    </div>
  </motion.section>
}

const tiles: { c: Category; cut: string; tone: string; span: string; img: string }[] = [
  { c: 'tees', cut: 'tee-orange', tone: 'bg-wash', span: 'lg:col-span-5', img: 'h-[82%]' }, { c: 'jeans', cut: 'jeans-black', tone: 'bg-stitch', span: 'lg:col-span-3', img: 'h-[88%]' }, { c: 'outerwear', cut: 'bomber-rust', tone: 'bg-butter', span: 'lg:col-span-4', img: 'h-[84%]' },
  { c: 'bags', cut: 'backpack', tone: 'bg-blush', span: 'lg:col-span-3', img: 'h-[82%]' }, { c: 'dresses', cut: 'm-sunset', tone: 'bg-indigo', span: 'lg:col-span-4', img: 'h-[94%] !bottom-0 !translate-y-0 top-auto' }, { c: 'shoes', cut: 'trainer', tone: 'bg-wash', span: 'lg:col-span-5', img: 'h-[84%]' },
]
function Categories() {
  return <section className="wrap gap-y-section">
    <div className="mb-10 flex flex-wrap items-end justify-between gap-4"><SlideText text="What are you after?" className="d2" /><Link to="/shop" className="link">See all {products.length} pieces</Link></div>
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-12">{tiles.map((t, i) => <From key={t.c} side={i % 2 ? 'right' : 'left'} className={t.span} delay={(i % 3) * 0.06}>
      <Link to={`/shop/${t.c}`} className={cx('group relative block h-[clamp(220px,30vw,420px)] overflow-hidden rounded-[26px]', t.tone, t.tone === 'bg-indigo' ? 'text-white' : 'text-deep')}>
        <img src={`/cut/${t.cut}.webp`} alt="" loading="lazy" className={cx('absolute right-[6%] top-1/2 w-auto max-w-[78%] -translate-y-1/2 !bg-transparent object-contain drop-shadow-[0_18px_18px_#060a2a38] transition-transform duration-700 group-hover:-translate-x-4 group-hover:-rotate-3', t.img)} />
        <span className="d4 absolute bottom-3 left-3 rounded-xl bg-white px-4 py-2.5 text-deep sm:bottom-4 sm:left-4">{categories[t.c].name}</span>
        <span className="absolute right-4 top-4 grid h-11 w-11 -translate-y-16 place-items-center rounded-xl bg-white text-deep transition-transform duration-500 group-hover:translate-y-0"><ArrowRight size={20} weight="bold" /></span>
      </Link></From>)}</div>
  </section>
}

const demoLooks: { name: string; ids: string[]; body: Body; tone: string }[] = [
  { name: 'Saturday errands', ids: ['amber-boxy-tee', 'high-rise-straight-jean', 'sand-court-trainer', 'round-wire-sunglasses', 'saddle-messenger'], body: { sex: 'female', skin: SKINS[2], hair: 'ponytail', hairColor: HAIR_COLORS[0], build: 'regular' }, tone: '#c9d6f7' },
  { name: 'First interview', ids: ['pale-blue-poplin-shirt', 'khaki-tapered-chino', 'heritage-check-blazer', 'tan-cap-toe-derby'], body: { sex: 'male', skin: SKINS[3], hair: 'short', hairColor: HAIR_COLORS[0], build: 'regular' }, tone: '#ffd66b' },
  { name: 'Late table for two', ids: ['midnight-heavy-tee', 'pinstripe-palazzo', 'classic-biker-jacket', 'garden-party-heel', 'pearl-drop-necklace'], body: { sex: 'female', skin: SKINS[0], hair: 'wavy', hairColor: HAIR_COLORS[2], build: 'regular' }, tone: '#f6c1cf' },
  { name: 'January, outdoors', ids: ['chunky-rib-knit', 'pleated-midi-skirt', 'camel-wrap-coat', 'espresso-lace-boot', 'fisherman-beanie'], body: { sex: 'female', skin: SKINS[1], hair: 'long', hairColor: HAIR_COLORS[1], build: 'full' }, tone: '#c9d6f7' },
]
const outfitOf = (ids: string[]): Outfit => Object.fromEntries(pick(...ids).map((p) => [p.slot, wornFrom(p)]))

function FittingTeaser() {
  const [i, setI] = useState(0), nav = useNavigate(), l = demoLooks[i], list = pick(...l.ids)
  return <section className="wrap pb-[clamp(4rem,9vw,8.5rem)]">
    <div className="grid overflow-hidden rounded-[32px] bg-surface lg:grid-cols-[1fr_1.05fr]">
      <motion.div animate={{ backgroundColor: l.tone }} transition={{ duration: 0.6 }} className="relative order-2 flex h-[520px] items-end justify-center overflow-hidden pb-6 sm:h-[680px] lg:h-auto lg:min-h-[680px] lg:order-1"><Portrait outfit={outfitOf(l.ids)} body={l.body} className="h-[92%] max-h-[700px] w-auto" title={`Figure dressed for ${l.name.toLowerCase()}`} /></motion.div>
      <div className="order-1 flex flex-col justify-center p-7 sm:p-12 lg:order-2 lg:p-16">
        <SlideText text="The whole outfit, before you commit" className="d2" />
        <p className="lede mt-5">A shirt never gets worn alone. Put it with the trousers, the coat and the shoes and see if it still makes sense.</p>
        <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Example looks">{demoLooks.map((d, k) => <button key={d.name} className="chip" aria-pressed={k === i} onClick={() => setI(k)}>{d.name}</button>)}</div>
        <ul className="mt-7 min-h-[190px] divide-y divide-line">{list.map((p) => <motion.li key={l.name + p.id} initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.4, ease: EASE }}><Link to={`/product/${p.id}`} className="flex justify-between py-2.5 font-medium hover:text-link"><span>{p.name}</span><span>${p.price}</span></Link></motion.li>)}</ul>
        <button className="btn btn-accent mt-7 self-start" onClick={() => { useStore.getState().set({ body: l.body }); useStore.getState().wearAll(l.ids); nav('/try-on') }}><CoatHanger size={20} weight="bold" />Try this look yourself</button>
      </div>
    </div>
  </section>
}

const families = ['blue', 'orange', 'pink', 'green', 'red', 'yellow', 'brown', 'black'] as const
const famHex: Record<string, string> = { blue: colourHex['Mid blue'], orange: colourHex.Marigold, pink: colourHex['Candy pink'], green: colourHex.Bottle, red: colourHex.Scarlet, yellow: colourHex.Sunbeam, brown: colourHex.Tan, black: colourHex.Black }
function ByColour() {
  const [c, setC] = useState<(typeof families)[number]>('orange')
  const items = products.filter((p) => colourFamilies[c].includes(p.colours[0].name)).slice(0, 4)
  return <section className="wrap gap-y-section">
    <div className="grid gap-8 lg:grid-cols-[1fr_2.6fr] lg:gap-14">
      <div><SlideText text="Start with a colour" className="d2" /><div className="mt-8 grid max-w-[300px] grid-cols-4 gap-3" role="group" aria-label="Colour">{families.map((f) => <button key={f} aria-label={f} aria-pressed={c === f} onClick={() => setC(f)} className={cx('relative aspect-square rounded-2xl transition-transform duration-300', c === f ? 'scale-90 ring-[3px] ring-ink ring-offset-4 ring-offset-bg' : 'hover:scale-95')} style={{ background: famHex[f] }} />)}</div><Link to={`/shop?colour=${c}`} className="link mt-8 inline-block">Everything in {c}</Link></div>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4"><AnimatePresence mode="popLayout">{items.map((p, i) => <motion.div key={p.id} initial={{ x: 70, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -70, opacity: 0 }} transition={{ duration: 0.45, delay: i * 0.04, ease: EASE }}><ProductCard p={p} ratio={0.72} sizes="(min-width: 768px) 18vw, 50vw" /></motion.div>)}</AnimatePresence></div>
    </div>
  </section>
}

function AskStitch() {
  const ask = (q: string) => useStore.getState().set({ chat: true, ask: q })
  return <section className="overflow-hidden bg-indigo text-white"><div className="wrap grid items-center gap-10 gap-y-section lg:grid-cols-2">
    <div><StitchMark size={84} /><SlideText text="Stitch has opinions. Ask for one." className="d2 mt-7" /><p className="mt-5 max-w-[48ch] text-lg text-white/85">It knows every piece in the shop. Describe the event, the weather or the budget and it will put something together that you can try on straight away.</p></div>
    <ul className="space-y-3">{SAMPLE_QUESTIONS.slice(0, 6).map((q, i) => <From key={q} side={i % 2 ? 'left' : 'right'} delay={i * 0.05} className={cx('flex', i % 2 ? 'justify-end' : 'justify-start')}><button onClick={() => ask(q)} className={cx('rounded-[20px] px-6 py-4 text-left text-lg font-semibold transition-colors', i % 2 ? 'rounded-br-md bg-white text-deep hover:bg-stitch' : 'rounded-bl-md bg-white/15 hover:bg-white hover:text-deep')}>{q}</button></From>)}</ul>
  </div></section>
}

export default function Home() {
  useTitle('Sideseam')
  const fresh = products.filter((p) => p.isNew).slice(0, 8), [a, b, c] = collections
  return <>
    <Hero />
    <Categories />
    <RailRow title="Tees from the left" from="left" tone="bg-wash text-deep" to="/shop/tees" items={[{ src: 'tee-orange', id: 'amber-boxy-tee' }, { src: 'tee-green', id: 'bottle-pocket-tee', h: 0.88 }, { src: 'tee-black', id: 'midnight-heavy-tee' }, { src: 'tee-blue', id: 'skyline-slub-tee' }, { src: 'sweat-white', id: 'cloud-crewneck', h: 0.86 }, { src: 'shirt-chambray', id: 'dotted-chambray-shirt', h: 0.94 }]} />
    <RailRow title="Denim from the right" from="right" tone="bg-stitch text-deep" to="/shop/jeans" items={[{ src: 'jeans-black', id: 'washed-black-bootcut-jean', h: 1.1 }, { src: 'shorts', id: 'denim-cut-off-short', h: 0.78 }, { src: 'jeans-blue', id: 'mid-blue-slim-jean', h: 1.15 }, { src: 'jacket-denim', id: 'cord-collar-denim-jacket' }, { src: 'jeans-light', id: 'ice-wash-skinny-jean', h: 1.15 }, { src: 'jeans-walk', id: 'high-rise-straight-jean', h: 1.1 }]} />
    <section className="wrap gap-y-section"><div className="mb-10 flex flex-wrap items-end justify-between gap-4"><SlideText text="Just off the table" className="d2" /><Link to="/new" className="link">All new arrivals</Link></div><Grid items={fresh} /></section>
    <FittingTeaser />
    <section className="wrap grid gap-5 lg:grid-cols-12">
      <From side="left" className="lg:col-span-7"><Link to={`/collections/${a.id}`} className="group relative block h-full overflow-hidden rounded-[28px]"><Drift id={a.cover} alt="" className="h-[420px] sm:h-[560px] lg:h-[760px]" sizes="60vw" /><span className="d3 absolute bottom-4 left-4 rounded-2xl bg-white px-5 py-3.5 text-deep sm:bottom-6 sm:left-6">{a.name}</span></Link></From>
      <div className="grid gap-5 sm:max-lg:grid-cols-2 lg:col-span-5">{[b, c].map((x, i) => <From key={x.id} side="right" delay={i * 0.08}><Link to={`/collections/${x.id}`} className={cx('group grid h-full min-h-[300px] grid-cols-[1fr_1.1fr] overflow-hidden rounded-[28px]', x.tone)}><span className="flex flex-col justify-between p-6 sm:p-7"><span className="d3">{x.name}</span><span className="font-medium">{x.line}</span></span><span className="overflow-hidden"><Photo id={x.cover} alt="" className="h-full w-full group-hover:scale-105" sizes="25vw" /></span></Link></From>)}</div>
    </section>
    <ByColour />
    <AskStitch />
    <RailRow title="And the finishing bits" from="left" tone="bg-blush text-deep" to="/shop/accessories" items={[{ src: 'satchel', id: 'saddle-messenger', h: 0.72 }, { src: 'glasses', id: 'round-wire-sunglasses', h: 0.5 }, { src: 'trainer', id: 'sand-court-trainer', h: 0.95 }, { src: 'cap-white', id: 'blank-trucker-cap', h: 0.7 }, { src: 'backpack', id: 'commuter-backpack' }, { src: 'bomber-rust', id: 'terracotta-bomber' }]} />
    <section className="wrap gap-y-section"><div className="mb-10 flex flex-wrap items-end justify-between gap-4"><SlideText text="From the journal" className="d2" /><Link to="/journal" className="link">Read everything</Link></div>
      <div className="grid gap-x-5 gap-y-10 md:grid-cols-3">{articles.slice(0, 3).map((x, i) => <From key={x.id} side={i === 2 ? 'right' : 'left'} delay={i * 0.06}><Link to={`/journal/${x.id}`} className="group block"><div className="overflow-hidden rounded-[22px]"><Photo id={x.cover} alt="" ratio={1.25} className="w-full group-hover:scale-105" /></div><h3 className="d3 mt-5">{x.title}</h3><p className="mt-2 text-muted">{x.intro}</p></Link></From>)}</div></section>
  </>
}
