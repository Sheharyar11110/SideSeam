import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, FadersHorizontal, MagnifyingGlass, X } from '@phosphor-icons/react'
import { catKeys, categories, products, type Category, type Product } from '../data/products'
import { collections } from '../data/content'
import { colourFamilies, hexFor, searchProducts } from '../lib/assistant'
import { ProductCard } from '../components/Product'
import { CloseButton, Crumbs, cx, Drift, EASE, Empty, From, PageHead, Photo, Sheet, SlideText, useTitle } from '../components/ui'
import NotFound from './NotFound'

const famSwatch: Record<string, string> = { black: 'Black', white: 'White', blue: 'Mid blue', green: 'Bottle', red: 'Scarlet', pink: 'Candy pink', orange: 'Marigold', yellow: 'Sunbeam', brown: 'Tan', beige: 'Oat', grey: 'Grey marl', purple: 'Plum' }
const sorts: Record<string, [string, (a: Product, b: Product) => number]> = {
  featured: ['Featured', (a, b) => Number(b.best) - Number(a.best)], new: ['Newest', (a, b) => Number(b.isNew) - Number(a.isNew)],
  low: ['Price, low to high', (a, b) => a.price - b.price], high: ['Price, high to low', (a, b) => b.price - a.price], rated: ['Top rated', (a, b) => b.rating - a.rating],
}
const PAGE = 12

/** Filterable product list. All filter state lives in the URL, so it can be shared. */
function Listing({ base, showCats = true }: { base: Product[]; showCats?: boolean }) {
  const [sp, setSp] = useSearchParams(), [open, setOpen] = useState(false), [n, setN] = useState(PAGE)
  const get = (k: string) => sp.get(k)?.split(',').filter(Boolean) ?? []
  const who = sp.get('for'), cats = get('cat'), cols = get('colour'), sizes = get('size'), max = Number(sp.get('max')) || 350, sale = sp.get('sale') === '1', sort = sp.get('sort') ?? 'featured'
  const put = (k: string, v: string | null) => { const s = new URLSearchParams(sp); if (v) s.set(k, v); else s.delete(k); setSp(s, { replace: true, preventScrollReset: true }) }
  const flip = (k: string, v: string) => { const c = get(k); put(k, (c.includes(v) ? c.filter((x) => x !== v) : [...c, v]).join(',') || null) }
  useEffect(() => setN(PAGE), [sp, base])
  const list = useMemo(() => base.filter((p) => (!who || p.for.includes(who as 'men')) && (!cats.length || cats.includes(p.cat)) && (!cols.length || cols.some((c) => p.colours.some((x) => colourFamilies[c]?.includes(x.name)))) && (!sizes.length || sizes.some((s) => p.sizes.includes(s))) && p.price <= max && (!sale || p.was)).sort((sorts[sort] ?? sorts.featured)[1]), [base, sp]) // eslint-disable-line
  const sizeOpts = useMemo(() => [...new Set(base.flatMap((p) => p.sizes))].filter((s) => s !== 'One size'), [base])
  const active = [...(who ? [['for', who, who === 'men' ? 'Men' : 'Women']] : []), ...cats.map((c) => ['cat', c, categories[c as Category]?.name ?? c]), ...cols.map((c) => ['colour', c, c]), ...sizes.map((s) => ['size', s, `Size ${s}`]), ...(max < 350 ? [['max', '', `Up to $${max}`]] : []), ...(sale ? [['sale', '', 'On sale']] : [])]
  const keep = new URLSearchParams(sp.get('q') ? { q: sp.get('q')! } : {})
  const H = ({ children }: { children: string }) => <h3 className="mb-3 font-bold">{children}</h3>
  const filters = <div className="space-y-8">
    <div><H>For</H><div className="flex flex-wrap gap-2">{[['women', 'Women'], ['men', 'Men']].map(([v, l]) => <button key={v} className="chip" aria-pressed={who === v} onClick={() => put('for', who === v ? null : v)}>{l}</button>)}<button className="chip" aria-pressed={sale} onClick={() => put('sale', sale ? null : '1')}>On sale</button></div></div>
    {showCats && <div><H>Category</H><div className="flex flex-wrap gap-2">{catKeys.filter((c) => base.some((p) => p.cat === c)).map((c) => <button key={c} className="chip" aria-pressed={cats.includes(c)} onClick={() => flip('cat', c)}>{categories[c].name}</button>)}</div></div>}
    <div><H>Colour</H><div className="grid grid-cols-6 gap-2.5">{Object.entries(famSwatch).map(([f, name]) => <button key={f} title={f} aria-label={f} aria-pressed={cols.includes(f)} onClick={() => flip('colour', f)} className={cx('aspect-square max-w-11 rounded-xl shadow-[inset_0_0_0_1px_#12183a2e] transition-transform', cols.includes(f) ? 'scale-90 ring-2 ring-accent ring-offset-2 ring-offset-bg' : 'hover:scale-95')} style={{ background: hexFor(name) }} />)}</div></div>
    {sizeOpts.length > 0 && <div><H>Size</H><div className="flex flex-wrap gap-2">{sizeOpts.map((s) => <button key={s} className="chip min-w-11 justify-center !px-2" aria-pressed={sizes.includes(s)} onClick={() => flip('size', s)}>{s}</button>)}</div></div>}
    <div><label className="mb-4 flex justify-between font-bold" htmlFor="max">Price<span className=" text-muted">up to ${max}</span></label><input id="max" type="range" className="range" min={20} max={350} step={10} value={max} onChange={(e) => put('max', +e.target.value >= 350 ? null : e.target.value)} /></div>
  </div>
  return <div className="wrap pb-28">
    <div className="sticky top-[var(--head,72px)] z-30 -mx-2 mb-7 transition-[top] duration-300 flex items-center gap-2 bg-bg px-2 py-3">
      <button className="btn btn-line btn-sm lg:hidden" onClick={() => setOpen(true)}><FadersHorizontal size={18} />Filter{active.length > 0 && ` (${active.length})`}</button>
      <div className="no-bar hidden flex-1 items-center gap-2 overflow-x-auto sm:flex" aria-live="polite"><span className="mr-2 shrink-0 font-semibold">{list.length} {list.length === 1 ? 'piece' : 'pieces'}</span><AnimatePresence>{active.map(([k, v, l]) => <motion.button key={k + v} layout initial={{ x: -24, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ opacity: 0, x: 24 }} className="chip !min-h-9 shrink-0 capitalize" aria-label={`Remove filter ${l}`} onClick={() => (v && k !== 'for' ? flip(k, v) : put(k, null))}>{l}<X size={13} weight="bold" /></motion.button>)}</AnimatePresence>{active.length > 1 && <button className="link shrink-0 text-sm" onClick={() => setSp(keep, { replace: true })}>Clear all</button>}</div>
      <label className="ml-auto flex shrink-0 items-center gap-2"><span className="text-sm text-muted max-sm:sr-only">Sort</span><select value={sort} onChange={(e) => put('sort', e.target.value === 'featured' ? null : e.target.value)} className="field !min-h-10 !w-auto !py-1.5 font-semibold">{Object.entries(sorts).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select></label>
    </div>
    <div className="grid gap-10 lg:grid-cols-[250px_1fr]">
      <aside className="hidden lg:block" aria-label="Filters"><div data-lenis-prevent className="no-bar sticky top-36 max-h-[calc(100dvh-10rem)] overflow-y-auto p-1 pb-10">{filters}</div></aside>
      <div>{list.length ? <>
        <div className="grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 md:grid-cols-3">{list.slice(0, n).map((p, i) => <motion.div key={p.id} layout="position" initial={{ x: i % 3 === 0 ? -50 : i % 3 === 2 ? 50 : 0, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.55, delay: (i % PAGE) * 0.025, ease: EASE }}><ProductCard p={p} eager={i < 6} sizes="(min-width: 768px) 27vw, 50vw" /></motion.div>)}</div>
        {n < list.length && <div className="mt-14 text-center"><p className="mb-4 text-muted">{n} of {list.length}</p><button className="btn btn-ink" onClick={() => setN(n + PAGE)}>Show more</button></div>}
      </> : <Empty title="Nothing matches all of that" body="Loosen a filter or two. Price and size usually do it."><button className="btn btn-accent order-last" onClick={() => setSp(keep)}>Clear filters</button></Empty>}</div>
    </div>
    <Sheet open={open} onClose={() => setOpen(false)} side="left" label="Filters"><div className="flex items-center justify-between px-5 py-4"><h2 className="d3">Filter</h2><CloseButton onClick={() => setOpen(false)} /></div><div className="flex-1 overflow-y-auto px-5 pb-6">{filters}</div><div className="border-t border-line p-4"><button className="btn btn-accent w-full" onClick={() => setOpen(false)}>Show {list.length} pieces</button></div></Sheet>
  </div>
}

export function Shop() {
  const { cat } = useParams(), [sp] = useSearchParams()
  const c = cat ? categories[cat as Category] : undefined, who = sp.get('for')
  const base = useMemo(() => (cat ? products.filter((p) => p.cat === cat) : products), [cat])
  const title = c?.name ?? (who === 'women' ? 'Women' : who === 'men' ? 'Men' : 'Everything')
  useTitle(c || !cat ? title : 'Not found')
  if (cat && !c) return <NotFound />
  return <>
    {c ? <header className="wrap pb-8 pt-8"><Crumbs items={[['Shop', '/shop'], [c.name]]} /><div className="relative mt-5 overflow-hidden rounded-[28px] bg-deep"><Drift id={c.image} alt="" className="h-[240px] opacity-75 sm:h-[340px]" sizes="100vw" /><div className="absolute inset-0 bg-gradient-to-t from-deep/85 to-transparent" /><div className="absolute bottom-6 left-6 right-6 text-white sm:bottom-9 sm:left-10"><SlideText key={cat} as="h1" text={c.name} className="d1 !text-[clamp(2.4rem,7vw,6.5rem)]" /><p className="mt-3 max-w-[50ch] text-lg text-white/90">{c.blurb}</p></div></div></header>
      : <PageHead key={title} title={title} crumbs={[['Shop']]} intro={`${products.filter((p) => !who || p.for.includes(who as 'men')).length} pieces, all of them ready for the fitting room.`} />}
    {!c && <nav aria-label="Categories" className="wrap mb-8"><div className="no-bar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">{catKeys.filter((k) => !who || products.some((p) => p.cat === k && p.for.includes(who as 'men'))).map((k) => <Link key={k} to={`/shop/${k}${who ? `?for=${who}` : ''}`} className="group w-[120px] shrink-0"><span className="block overflow-hidden rounded-2xl"><Photo id={categories[k].image} alt="" ratio={1} sizes="120px" className="w-full group-hover:scale-110" /></span><span className="mt-2 block text-sm font-semibold">{categories[k].name}</span></Link>)}</div></nav>}
    <Listing base={base} showCats={!c} />
  </>
}

const fresh = products.filter((p) => p.isNew), reduced = products.filter((p) => p.was)
export function NewIn() {
  useTitle('New in')
  return <><section className="overflow-hidden bg-butter text-deep"><div className="wrap relative flex min-h-[420px] items-center py-14 sm:min-h-[520px]"><div className="relative z-10"><SlideText as="h1" text="New this fortnight" className="d1 max-w-[8ch]" /><p className="mt-6 max-w-[19ch] text-lg font-medium sm:max-w-[36ch]">{fresh.length} arrivals, from a tartan trouser to a cap with an ice cream on it.</p></div>
    <motion.img initial={{ x: '60vw' }} animate={{ x: 0 }} transition={{ duration: 1.1, ease: EASE }} src="/cut/m-pink.webp" alt="Model kicking a leg in a long pink coat" className="absolute bottom-0 right-0 h-[88%] w-auto !bg-transparent object-contain max-md:opacity-90 max-sm:-right-24 max-sm:h-[60%] lg:right-[6%] lg:h-[98%]" /></div></section><div className="pt-8"><Listing base={fresh} /></div></>
}
export function Sale() {
  useTitle('Sale')
  const end = useMemo(() => { const d = new Date(); d.setDate(d.getDate() + 3); d.setHours(23, 59, 59, 0); return +d }, [])
  const [left, setLeft] = useState(end - Date.now())
  useEffect(() => { const t = setInterval(() => setLeft(end - Date.now()), 1000); return () => clearInterval(t) }, [end])
  const parts = [[Math.floor(left / 864e5), 'days'], [Math.floor(left / 36e5) % 24, 'hours'], [Math.floor(left / 6e4) % 60, 'min'], [Math.floor(left / 1e3) % 60, 'sec']] as const
  return <><section className="overflow-hidden bg-stitch text-deep"><div className="wrap grid items-center gap-8 py-14 lg:grid-cols-[1.4fr_1fr] lg:py-20"><div><SlideText as="h1" text="Last sizes, lower prices" className="d1" /><p className="mt-6 max-w-[44ch] text-lg font-medium">End-of-run pieces at up to 25% off. When a size is gone we don’t recut it.</p>
    <div className="mt-8 flex gap-2.5" role="timer" aria-label="Time left in the sale">{parts.map(([v, l]) => <div key={l} className="w-[76px] rounded-2xl bg-deep py-3 text-center text-white sm:w-24"><div className="d3">{String(v).padStart(2, '0')}</div><div className="text-sm text-white/75">{l}</div></div>)}</div></div>
    <div className="relative h-[300px] max-lg:hidden"><motion.img initial={{ x: 500, rotate: 20 }} animate={{ x: 0, rotate: -6 }} transition={{ duration: 1, ease: EASE }} src="/cut/shorts.webp" alt="" className="absolute right-[30%] top-16 w-[62%] !bg-transparent drop-shadow-2xl" /><motion.img initial={{ x: 500, rotate: 30 }} animate={{ x: 0, rotate: 9 }} transition={{ duration: 1, delay: 0.1, ease: EASE }} src="/cut/tee-green.webp" alt="" className="absolute -top-6 right-0 w-[58%] !bg-transparent drop-shadow-2xl" /></div></div></section><div className="pt-8"><Listing base={reduced} /></div></>
}
export function Search() {
  const [sp, setSp] = useSearchParams(), q = sp.get('q') ?? '', [v, setV] = useState(q)
  useEffect(() => setV(q), [q]); useTitle(q ? `“${q}”` : 'Search')
  const base = useMemo(() => (q ? searchProducts(q) : products), [q])
  return <><header className="wrap pb-8 pt-8"><Crumbs items={[['Search']]} /><h1 className="sr-only">Search</h1><form role="search" className="mt-8 flex items-center gap-3 border-b-2 border-ink" onSubmit={(e) => { e.preventDefault(); setSp(v.trim() ? { q: v.trim() } : {}) }}><MagnifyingGlass size={34} /><input value={v} onChange={(e) => setV(e.target.value)} aria-label="Search products" placeholder="What are you looking for?" className="d2 min-w-0 flex-1 bg-transparent py-3 outline-none placeholder:text-muted/50" /><button className="btn btn-accent max-sm:hidden">Search</button></form></header>
    {base.length ? <Listing base={base} /> : <Empty title={`No results for “${q}”`} body="Try a garment, a colour or an occasion, like “coat”, “green” or “wedding”." to="/shop" cta="Browse everything" />}</>
}

export function Collections() {
  useTitle('Collections')
  return <><PageHead title="Collections" intro="Small edits with a point of view. Each one is a wardrobe you could pack tonight." /><div className="wrap space-y-5 pb-28">{collections.map((c, i) => <From key={c.id} side={i % 2 ? 'right' : 'left'} by={140}><Link to={`/collections/${c.id}`} className={cx('group grid overflow-hidden rounded-[30px] md:grid-cols-2', c.tone)}><div className={cx('flex flex-col justify-between gap-10 p-8 sm:p-12', i % 2 && 'md:order-2')}><div><h2 className="d2">{c.name}</h2><p className="mt-4 text-lg font-medium">{c.line}</p></div><span className="flex items-center gap-3 font-bold">{c.items.length} pieces<ArrowRight size={22} weight="bold" className="transition-transform duration-500 group-hover:translate-x-3" /></span></div><div className="h-[300px] overflow-hidden md:h-[440px]"><Photo id={c.cover} alt="" className="h-full w-full group-hover:scale-105" sizes="(min-width: 768px) 50vw, 100vw" /></div></Link></From>)}</div></>
}
export function CollectionPage() {
  const { id } = useParams(), c = collections.find((x) => x.id === id); useTitle(c?.name ?? 'Not found')
  if (!c) return <NotFound />
  const next = collections[(collections.indexOf(c) + 1) % collections.length]
  return <><section className={cx('overflow-hidden', c.tone)}><div className="wrap grid gap-10 py-12 lg:grid-cols-[1.1fr_1fr] lg:py-16"><div className="flex flex-col justify-between gap-10"><Link to="/collections" className="font-semibold underline decoration-dashed underline-offset-4">All collections</Link><div><SlideText as="h1" text={c.name} className="d1" /><p className="mt-6 max-w-[46ch] text-lg font-medium">{c.body}</p></div></div><div className="grid grid-cols-[1.6fr_1fr] items-end gap-4"><From side="right"><Drift id={c.cover} alt="" className="h-[340px] rounded-[24px] sm:h-[520px]" /></From><From side="right" delay={0.12}><Drift id={c.second} alt="" className="h-[200px] rounded-[20px] sm:h-[300px]" /></From></div></div></section>
    <div className="pt-8"><Listing base={c.items} /></div>
    <Link to={`/collections/${next.id}`} className={cx('group block', next.tone)}><div className="wrap flex items-center justify-between gap-6 py-14"><span className="d2">Next: {next.name}</span><ArrowRight size={52} weight="bold" className="shrink-0 transition-transform duration-500 group-hover:translate-x-5" /></div></Link></>
}
