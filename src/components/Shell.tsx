import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Bag, CoatHanger, Heart, InstagramLogo, List, MagnifyingGlass, Moon, PinterestLogo, Sun, TiktokLogo, Trash, User } from '@phosphor-icons/react'
import { catKeys, categories, getProduct, money, products, type Category } from '../data/products'
import { searchProducts } from '../lib/assistant'
import { FREE_SHIP, priceOf, useStore } from '../store'
import { CloseButton, cx, EASE, Logo, Photo, Qty, Sheet } from './ui'
import { Price } from './Product'

const menus: { label: string; to: string; cats?: Category[]; query?: string; photo?: string; feature?: [string, string] }[] = [
  { label: 'Women', to: '/shop?for=women', query: 'for=women', cats: ['tees', 'sweats', 'shirts', 'knitwear', 'jeans', 'trousers', 'skirts', 'dresses', 'outerwear', 'shoes', 'bags', 'accessories'], photo: 'u1539109136881-3be0616acf4b', feature: ['Coats in colour', '/collections/colour-theory'] },
  { label: 'Men', to: '/shop?for=men', query: 'for=men', cats: ['tees', 'sweats', 'shirts', 'knitwear', 'jeans', 'trousers', 'outerwear', 'shoes', 'bags', 'accessories'], photo: 'u1487222477894-8943e31ef7b2', feature: ['Built from denim', '/collections/blue-hour-denim'] },
  { label: 'New in', to: '/new' }, { label: 'Collections', to: '/collections' }, { label: 'Lookbook', to: '/lookbook' }, { label: 'Sale', to: '/sale' },
]

function Announce() {
  const lines = ['Free delivery over $120', 'STITCH15 takes 15% off your first bag', '30 days to change your mind, returns are free']
  const [i, set] = useState(0)
  useEffect(() => { const t = setInterval(() => set((n) => (n + 1) % lines.length), 4200); return () => clearInterval(t) }, [lines.length])
  return <div className="relative h-9 overflow-hidden bg-deep text-sm font-medium text-white"><AnimatePresence initial={false}><motion.p key={i} initial={{ x: i % 2 ? '60%' : '-60%', opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: i % 2 ? '-60%' : '60%', opacity: 0 }} transition={{ duration: 0.6, ease: EASE }} className="absolute inset-0 grid place-items-center px-4 text-center">{lines[i]}</motion.p></AnimatePresence></div>
}

export function Header() {
  const [menu, setMenu] = useState<number | null>(null), [nav, setNav] = useState(false), [hidden, setHidden] = useState(false)
  const loc = useLocation()
  const timer = useRef(0)
  const count = useStore((s) => s.cart.reduce((n, l) => n + l.qty, 0)), wishes = useStore((s) => s.wishlist.length), theme = useStore((s) => s.theme), user = useStore((s) => s.user)
  const set = useStore((s) => s.set)
  useEffect(() => { setMenu(null); setNav(false) }, [loc])
  useEffect(() => {
    let last = scrollY
    const on = () => { const y = scrollY; if (Math.abs(y - last) > 6) { setHidden(y > 300 && y > last); last = y } }
    addEventListener('scroll', on, { passive: true }); return () => removeEventListener('scroll', on)
  }, [])
  useEffect(() => { document.documentElement.style.setProperty('--head', hidden && menu === null ? '0px' : '72px') }, [hidden, menu])
  const hover = (i: number | null) => { clearTimeout(timer.current); timer.current = window.setTimeout(() => setMenu(i), i === null ? 180 : 90) }
  const active = menu !== null ? menus[menu] : null
  return <>
    <a href="#main" className="btn btn-accent fixed left-3 top-3 z-[100] -translate-y-24 focus:translate-y-0">Skip to content</a>
    <Announce />
    <motion.header animate={{ y: hidden && menu === null ? '-100%' : 0 }} transition={{ duration: 0.4, ease: EASE }} className="sticky top-0 z-50 bg-bg" onMouseLeave={() => hover(null)} onKeyDown={(e) => e.key === 'Escape' && setMenu(null)}>
      <div className="wrap flex h-[72px] items-center gap-3">
        <button className="icon-btn -ml-2 lg:hidden" aria-label="Open menu" onClick={() => setNav(true)}><List size={24} /></button>
        <Link to="/" aria-label="Sideseam home" className="shrink-0"><Logo className="text-[1.45rem] md:text-[1.7rem]" /></Link>
        <nav aria-label="Main" className="ml-6 hidden items-center lg:flex">{menus.map((m, i) => <div key={m.label} className="flex" onMouseEnter={() => hover(m.cats ? i : null)}>
          <NavLink to={m.to} className={cx('rounded-lg px-3 py-2 font-semibold transition-colors hover:text-link', m.label === 'Sale' && 'text-[#c2410c] dark:text-stitch', menu === i && 'text-link')} aria-expanded={m.cats ? menu === i : undefined} onFocus={() => m.cats && setMenu(i)}>{m.label}</NavLink></div>)}
        </nav>
        <div className="ml-auto flex items-center">
          <Link to="/try-on" className="btn btn-sm btn-stitch mr-2 max-sm:hidden"><CoatHanger size={19} weight="bold" />Fitting room</Link>
          <button className="icon-btn" aria-label="Search" onClick={() => set({ search: true })}><MagnifyingGlass size={22} /></button>
          <button className="icon-btn max-md:hidden" aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'} onClick={() => set({ theme: theme === 'dark' ? 'light' : 'dark' })}>{theme === 'dark' ? <Sun size={22} /> : <Moon size={22} />}</button>
          <Link to={user ? '/account' : '/sign-in'} className="icon-btn max-md:hidden" aria-label="Account"><User size={22} /></Link>
          <Link to="/wishlist" className="icon-btn max-sm:hidden" aria-label={`Wishlist, ${wishes} saved`}><Heart size={22} />{wishes > 0 && <Dot n={wishes} />}</Link>
          <button className="icon-btn -mr-2" aria-label={`Bag, ${count} items`} onClick={() => set({ drawer: true })}><Bag size={22} />{count > 0 && <Dot n={count} />}</button>
        </div>
      </div>
      <AnimatePresence>{active?.cats && <motion.div key="mega" initial={{ opacity: 0, clipPath: 'inset(0 0 100% 0)' }} animate={{ opacity: 1, clipPath: 'inset(0 0 0% 0)' }} exit={{ opacity: 0, clipPath: 'inset(0 0 100% 0)' }} transition={{ duration: 0.38, ease: EASE }} onMouseEnter={() => hover(menu)} className="absolute inset-x-0 top-full hidden bg-bg pb-10 shadow-[0_40px_60px_-30px_#060a2a55] lg:block">
        <div className="wrap grid grid-cols-[1.7fr_1fr] gap-12 pt-4">
          <ul className="grid grid-cols-3 content-start gap-x-6 gap-y-1">{active.cats.map((c, i) => <motion.li key={active.label + c} initial={{ x: active.label === 'Men' ? 40 : -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: i * 0.018, duration: 0.45, ease: EASE }}><Link to={`/shop/${c}?${active.query}`} className="group flex items-center gap-4 rounded-2xl p-2 hover:bg-sunk"><Photo id={categories[c].image} alt="" ratio={1} sizes="64px" className="h-16 w-16 rounded-xl" /><span className="d4">{categories[c].name}</span></Link></motion.li>)}</ul>
          <Link to={active.feature![1]} className="group relative block overflow-hidden rounded-[22px]"><Photo id={active.photo!} alt="" ratio={1.5} className="h-full max-h-[330px] w-full group-hover:scale-105" /><span className="absolute bottom-4 left-4 rounded-xl bg-white px-4 py-2.5 font-bold text-deep">{active.feature![0]} <ArrowRight className="ml-1 inline" weight="bold" /></span></Link>
        </div>
      </motion.div>}</AnimatePresence>
    </motion.header>

    <Sheet open={nav} onClose={() => setNav(false)} side="left" label="Menu">
      <div className="flex items-center justify-between p-4"><Logo className="text-2xl" /><CloseButton onClick={() => setNav(false)} /></div>
      <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-5 pb-8">
        <Link to="/try-on" className="btn btn-stitch my-3 w-full"><CoatHanger size={20} weight="bold" />Open the fitting room</Link>
        {menus.map((m, i) => <motion.div key={m.label} initial={{ x: -50, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.1 + i * 0.05, ease: EASE, duration: 0.5 }}><Link to={m.to} className="d3 block py-2.5">{m.label}</Link></motion.div>)}
        <div className="mt-6 grid grid-cols-2 gap-x-4 border-t border-line pt-5">{catKeys.map((c) => <Link key={c} to={`/shop/${c}`} className="py-2 font-medium text-muted">{categories[c].name}</Link>)}</div>
        <div className="mt-5 grid grid-cols-2 gap-x-4 border-t border-line pt-5">{[['Account', user ? '/account' : '/sign-in'], ['Wishlist', '/wishlist'], ['Track order', '/track'], ['Stores', '/stores'], ['Help', '/help'], ['Journal', '/journal']].map(([l, t]) => <Link key={l} to={t} className="py-2 font-medium">{l}</Link>)}</div>
        <button className="btn btn-line mt-6 w-full" onClick={() => set({ theme: theme === 'dark' ? 'light' : 'dark' })}>{theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}{theme === 'dark' ? 'Light theme' : 'Dark theme'}</button>
      </nav>
    </Sheet>
  </>
}
const Dot = ({ n }: { n: number }) => <motion.span key={n} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 15 }} className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-md bg-stitch px-1 text-[.7rem] font-bold leading-none text-deep">{n}</motion.span>

export function CartLines({ compact }: { compact?: boolean }) {
  const cart = useStore((s) => s.cart), { setQty, removeLine } = useStore.getState()
  return <ul className="divide-y divide-line"><AnimatePresence initial={false}>{cart.map((l, i) => {
    const p = getProduct(l.id); if (!p) return null
    return <motion.li key={l.id + l.colour + l.size} layout exit={{ x: 120, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className={cx('flex gap-4', compact ? 'py-4' : 'py-6')}>
      <Link to={`/product/${p.id}`} className="shrink-0"><Photo id={p.images[0]} alt={p.name} ratio={0.8} sizes="140px" className={cx('rounded-2xl', compact ? 'w-[86px]' : 'w-[104px] sm:w-[132px]')} /></Link>
      <div className="flex min-w-0 flex-1 flex-col"><div className="flex justify-between gap-3"><Link to={`/product/${p.id}`} className={cx('font-semibold', !compact && 'd4')}>{p.name}</Link><span className="font-semibold">{money(p.price * l.qty)}</span></div>
        <p className="text-sm text-muted">{l.colour}{l.size !== 'One size' && `, size ${l.size}`}</p>
        <div className="mt-auto flex items-center justify-between pt-3"><Qty value={l.qty} onChange={(q) => setQty(i, q)} label={`Quantity of ${p.name}`} /><button className="icon-btn text-muted" aria-label={`Remove ${p.name}`} onClick={() => removeLine(i)}><Trash size={19} /></button></div>
      </div></motion.li>
  })}</AnimatePresence></ul>
}
export function ShipMeter({ sum }: { sum: number }) {
  const left = FREE_SHIP - sum
  return <div className="rounded-2xl bg-wash p-4 text-sm font-semibold text-deep"><p>{left > 0 ? `${money(left)} more for free delivery` : 'Delivery is on us'}</p>
    <div className="relative mt-3 h-1" role="presentation"><div className="seam-h absolute inset-x-0 top-0 opacity-30" /><motion.div className="seam-h absolute left-0 top-0 text-indigo" initial={false} animate={{ width: `${Math.min(100, (sum / FREE_SHIP) * 100)}%` }} transition={{ duration: 0.6, ease: EASE }} style={{ borderTopWidth: 4, marginTop: -1 }} /></div></div>
}

export function CartDrawer() {
  const open = useStore((s) => s.drawer), cart = useStore((s) => s.cart), set = useStore((s) => s.set)
  const close = () => set({ drawer: false }), sum = priceOf(cart)
  return <Sheet open={open} onClose={close} label="Your bag">
    <div className="flex items-center justify-between px-5 py-4"><h2 className="d3">Your bag</h2><CloseButton onClick={close} /></div>
    {cart.length ? <><div className="flex-1 overflow-y-auto px-5"><ShipMeter sum={sum} /><CartLines compact /></div>
      <div className="border-t border-line p-5"><div className="mb-4 flex justify-between d4"><span>Subtotal</span><span>{money(sum)}</span></div><div className="grid grid-cols-2 gap-3"><Link to="/cart" onClick={close} className="btn btn-line">View bag</Link><Link to="/checkout" onClick={close} className="btn btn-accent">Checkout</Link></div></div></>
      : <div className="flex flex-1 flex-col items-center justify-center gap-5 px-8 text-center"><img src="/cut/satchel.webp" alt="" className="w-52 !bg-transparent" /><p className="d3">Nothing in here yet</p><p className="text-muted">Dress the model first, then send the whole look to your bag.</p><div className="flex gap-3"><Link to="/shop" onClick={close} className="btn btn-accent">Browse</Link><Link to="/try-on" onClick={close} className="btn btn-line">Fitting room</Link></div></div>}
  </Sheet>
}

export function SearchPanel() {
  const open = useStore((s) => s.search), set = useStore((s) => s.set), nav = useNavigate()
  const [q, setQ] = useState('')
  const close = () => set({ search: false })
  const hits = useMemo(() => (q.trim() ? searchProducts(q) : products.filter((p) => p.best)).slice(0, 5), [q])
  return <Sheet open={open} onClose={close} side="top" label="Search">
    <div className="wrap overflow-y-auto pb-10 pt-5">
      <form className="flex items-center gap-3 border-b-2 border-ink" role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) { nav(`/search?q=${encodeURIComponent(q.trim())}`); close() } }}>
        <MagnifyingGlass size={28} /><input data-autofocus value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" placeholder="Try “blue jacket” or “linen”" className="d3 min-w-0 flex-1 bg-transparent py-4 outline-none placeholder:text-muted/60" /><CloseButton onClick={close} label="Close search" />
      </form>
      <div className="mt-6 flex flex-wrap gap-2">{['denim jacket', 'white tee', 'wool coat', 'summer dress', 'backpack', 'gift'].map((s) => <button key={s} className="chip" onClick={() => setQ(s)}>{s}</button>)}</div>
      <p className="mb-4 mt-8 font-semibold">{q.trim() ? (hits.length ? 'Matches' : `Nothing for “${q}”. Try a colour or a garment.`) : 'Popular right now'}</p>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">{hits.map((p) => <Link key={p.id} to={`/product/${p.id}`} onClick={close} className="group"><div className="overflow-hidden rounded-2xl"><Photo id={p.images[0]} alt="" ratio={0.9} sizes="20vw" className="w-full group-hover:scale-105" /></div><p className="mt-2 font-semibold">{p.name}</p><Price p={p} className="text-sm" /></Link>)}</div>
    </div>
  </Sheet>
}

export function Toasts() {
  const toasts = useStore((s) => s.toasts)
  return <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-[90] flex flex-col items-center gap-2 px-4"><AnimatePresence>{toasts.map((t) => <motion.div key={t.id} layout initial={{ x: -140, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 140, opacity: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 28 }} className="pointer-events-auto flex items-center gap-4 rounded-2xl border border-white/10 bg-deep px-5 py-3.5 font-medium text-white shadow-2xl">{t.text}{t.to && <Link to={t.to} className="font-bold text-butter underline decoration-dashed underline-offset-4">{t.cta}</Link>}</motion.div>)}</AnimatePresence></div>
}

const foot: [string, [string, string][]][] = [
  ['Shop', [['New in', '/new'], ['All products', '/shop'], ['Collections', '/collections'], ['Sale', '/sale'], ['Gift cards', '/gift-cards'], ['Fitting room', '/try-on'], ['Saved looks', '/looks']]],
  ['Help', [['Help centre', '/help'], ['Track an order', '/track'], ['Delivery and returns', '/shipping-returns'], ['Size guide', '/size-guide'], ['Ask Stitch', '/stylist'], ['Contact', '/contact']]],
  ['Sideseam', [['About us', '/about'], ['Materials and care', '/materials'], ['Journal', '/journal'], ['Lookbook', '/lookbook'], ['Stores', '/stores'], ['Careers', '/careers'], ['Rewards', '/rewards']]],
]
const Rivet = ({ className }: { className: string }) => <span aria-hidden className={cx('absolute h-4 w-4 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffdcb4,#c77f43_45%,#6b3a17)] shadow-[0_1px_3px_#0008]', className)} />

/** The footer is the back of a pair of jeans: denim, a stitched pocket and a leather patch. */
export function Footer() {
  const [email, setEmail] = useState(''), toast = useStore((s) => s.toast)
  return <footer className="denim relative mt-auto overflow-hidden text-white">
    <div aria-hidden className="absolute inset-x-0 top-0 h-7 bg-gradient-to-b from-black/35 to-transparent" />
    <div aria-hidden className="absolute inset-x-0 top-3 space-y-1.5 text-stitch"><div className="thread" /><div className="thread" /></div>
    <div className="wrap relative grid items-start gap-16 pb-14 pt-32 lg:grid-cols-[minmax(0,470px)_1fr] lg:gap-24 lg:pb-20 lg:pt-40">
      <div className="relative mx-auto w-full max-w-[470px]">
        <motion.img initial={{ y: 130, rotate: -2 }} whileInView={{ y: 0, rotate: -9 }} viewport={{ once: true, margin: '0px 0px -20% 0px' }} transition={{ type: 'spring', stiffness: 90, damping: 13, delay: 0.15 }} src="/cut/glasses.webp" alt="" loading="lazy" className="absolute -top-16 right-8 w-52 !bg-transparent drop-shadow-[0_8px_8px_#0007] sm:-top-20 sm:w-64" />
        <div className="relative drop-shadow-[0_16px_18px_#00000073]">
          <div className="denim-light px-8 pb-28 pt-11 sm:px-12 sm:pb-32" style={{ clipPath: 'polygon(0 0, 100% 0, 97% 82%, 50% 100%, 3% 82%)' }}>
            <h2 className="d3 pt-5">New pieces, every other Thursday</h2>
            <p className="mt-3 text-white/90">One short email. Nothing in between.</p>
            <form className="mt-6 space-y-3" onSubmit={(e) => { e.preventDefault(); toast('You’re on the list (demo, nothing was sent)'); setEmail('') }}>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email address" placeholder="you@example.com" className="min-h-[3.1rem] w-full rounded-[14px] bg-white px-4 text-deep outline-none placeholder:text-[#565e82] focus:ring-[3px] focus:ring-stitch" />
              <button className="btn btn-stitch w-full">Sign up</button>
            </form>
          </div>
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full text-stitch" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="8 5" strokeLinecap="round">
            {['M2.4 2L5.2 80.6L50 97.6L94.8 80.6L97.6 2', 'M4.2 2L6.9 79.4L50 95.7L93.1 79.4L95.8 2', 'M2.4 2H97.6', 'M3 9.5H97'].map((d) => <path key={d} d={d} vectorEffect="non-scaling-stroke" />)}
          </svg>
          <Rivet className="left-0.5 top-0" /><Rivet className="right-0.5 top-0" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-12 sm:grid-cols-3">{foot.map(([h, ls]) => <nav key={h} aria-label={h} className="last:max-sm:col-span-2"><h3 className="d4 mb-4">{h}</h3><ul>{ls.map(([l, t]) => <li key={t}><Link to={t} className="group inline-flex items-center py-[.42rem] font-medium text-white/85 transition-colors hover:text-white"><span aria-hidden className="w-0 overflow-hidden transition-[width] duration-300 group-hover:w-6"><span className="block w-4 border-t-2 border-dashed border-stitch" /></span>{l}</Link></li>)}</ul></nav>)}</div>
    </div>
    <div aria-hidden className="relative space-y-1.5 text-stitch"><div className="thread" /><div className="thread" /></div>
    <div className="wrap relative flex flex-wrap items-center gap-x-10 gap-y-7 py-9 max-lg:pb-24">
      <Link to="/" aria-label="Sideseam home" className="leather relative block rounded-[10px] px-9 py-5 transition-transform duration-500 hover:-rotate-2"><span aria-hidden className="absolute inset-1.5 rounded-md border-2 border-dashed border-[#ffe2bd]/80" /><Logo className="text-[1.9rem] text-[#3a1d0c] [&_svg]:text-[#fff0dc]" /></Link>
      <div className="min-w-[240px] flex-1 text-sm text-white/85"><p>A design demo. No real orders are taken. Photos from Unsplash and Pexels.</p><div className="mt-2 flex gap-5 font-semibold"><Link to="/privacy" className="hover:underline hover:decoration-dashed hover:underline-offset-4">Privacy</Link><Link to="/terms" className="hover:underline hover:decoration-dashed hover:underline-offset-4">Terms</Link></div></div>
      <div className="flex gap-2 lg:mr-44">{[InstagramLogo, TiktokLogo, PinterestLogo].map((I, i) => <a key={i} href={['https://instagram.com', 'https://tiktok.com', 'https://pinterest.com'][i]} target="_blank" rel="noreferrer" aria-label={['Instagram', 'TikTok', 'Pinterest'][i]} className="icon-btn bg-white/12 hover:!bg-stitch hover:text-deep"><I size={23} /></a>)}</div>
    </div>
  </footer>
}
