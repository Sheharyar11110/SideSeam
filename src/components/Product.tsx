import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react'
import { CoatHanger, Heart, Plus, Scales, X } from '@phosphor-icons/react'
import { money, type Product } from '../data/products'
import { useStore } from '../store'
import { cx, EASE, Photo } from './ui'

export const Price = ({ p, className }: { p: Product; className?: string }) => <span className={cx('', className)}>{p.was ? <><span className="font-semibold text-[#c2410c] dark:text-stitch">{money(p.price)}</span> <s className="text-muted"><span className="sr-only">was </span>{money(p.was)}</s></> : <span className="font-semibold">{money(p.price)}</span>}</span>

export function Swatches({ p, value, onPick, size = 14 }: { p: Product; value?: string; onPick?: (n: string) => void; size?: number }) {
  return <span className="inline-flex items-center gap-1.5">{p.colours.map((c) => onPick
    ? <button key={c.name} type="button" aria-label={c.name} aria-pressed={value === c.name} title={c.name} onClick={() => onPick(c.name)} className={cx('rounded-[9px] border-2 p-[3px] transition-colors', value === c.name ? 'border-accent' : 'border-transparent hover:border-line')}><span className="block rounded-[5px] shadow-[inset_0_0_0_1px_#12183a30]" style={{ width: size, height: size, background: c.hex }} /></button>
    : <span key={c.name} title={c.name} className="rounded-[4px] shadow-[inset_0_0_0_1px_#12183a30]" style={{ width: size, height: size, background: c.hex }} />)}</span>
}

export function ProductCard({ p, eager, ratio = 0.8, sizes }: { p: Product; eager?: boolean; ratio?: number; sizes?: string }) {
  const [open, setOpen] = useState(false)
  const nav = useNavigate()
  const wished = useStore((s) => s.wishlist.includes(p.id)), comparing = useStore((s) => s.compare.includes(p.id))
  const { toggleWish, toggleCompare, add, wear } = useStore.getState()
  const quick = (size: string) => { add({ id: p.id, colour: p.colours[0].name, size }); setOpen(false) }
  return <article className="group relative">
    <div className="relative overflow-hidden rounded-[20px] bg-sunk">
      <Link to={`/product/${p.id}`} aria-label={p.name} className="block">
        <Photo id={p.images[0]} alt={`${p.name} in ${p.colours[0].name.toLowerCase()}`} ratio={ratio} eager={eager} sizes={sizes ?? '(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw'} className="w-full group-hover:scale-[1.045]" />
      </Link>
      {(p.was || p.isNew) && <span className={cx('pointer-events-none absolute left-3 top-3 rounded-lg px-2.5 py-1 text-[.8rem] font-bold text-deep', p.was ? 'bg-stitch' : 'bg-white')}>{p.was ? `−${Math.round((1 - p.price / p.was) * 100)}%` : 'New'}</span>}
      <div className="absolute right-2 top-2 flex flex-col gap-1.5">
        <button className="icon-btn !h-10 !w-10 bg-white/90 text-deep hover:!bg-white" aria-label={wished ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`} aria-pressed={wished} onClick={() => toggleWish(p.id)}>
          <motion.span key={String(wished)} initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 14 }}><Heart size={19} weight={wished ? 'fill' : 'regular'} className={wished ? 'text-[#d3202e]' : ''} /></motion.span>
        </button>
        <button className={cx('icon-btn !h-10 !w-10 bg-white/90 text-deep transition-all hover:!bg-white focus-visible:opacity-100 max-md:hidden', !comparing && 'md:translate-x-3 md:opacity-0 md:group-hover:translate-x-0 md:group-hover:opacity-100')} aria-label={`Compare ${p.name}`} aria-pressed={comparing} onClick={() => toggleCompare(p.id)}><Scales size={19} weight={comparing ? 'fill' : 'regular'} /></button>
      </div>
      <div className="absolute inset-x-2 bottom-2 flex gap-2 transition-all duration-300 md:translate-y-4 md:opacity-0 md:group-focus-within:translate-y-0 md:group-focus-within:opacity-100 md:group-hover:translate-y-0 md:group-hover:opacity-100">
        <button className="btn btn-sm btn-accent flex-1 max-sm:!px-2" onClick={() => { wear(p.id); nav('/try-on') }}><CoatHanger size={18} weight="bold" />Try on</button>
        <button className="btn btn-sm btn-light !px-3" aria-label={`Quick add ${p.name}`} aria-expanded={open} onClick={() => (p.sizes.length === 1 ? quick(p.sizes[0]) : setOpen(true))}><Plus size={18} weight="bold" /></button>
      </div>
      <AnimatePresence>{open && <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.35, ease: EASE }} className="absolute inset-x-0 bottom-0 rounded-t-[18px] bg-surface p-3.5">
        <div className="mb-2 flex items-center justify-between text-sm font-semibold">Pick a size<button aria-label="Close sizes" className="icon-btn !h-8 !w-8" onClick={() => setOpen(false)}><X size={16} /></button></div>
        <div className="flex flex-wrap gap-1.5">{p.sizes.map((s) => <button key={s} className="chip !min-h-9 min-w-10 justify-center !px-2" onClick={() => quick(s)}>{s}</button>)}</div>
      </motion.div>}</AnimatePresence>
    </div>
    <div className="mt-3.5 flex items-start justify-between gap-3">
      <div className="min-w-0"><h3 className="font-semibold leading-snug [font-stretch:106%]"><Link to={`/product/${p.id}`} className="hover:underline hover:decoration-dashed hover:underline-offset-4">{p.name}</Link></h3><div className="mt-1.5"><Swatches p={p} /></div></div>
      <Price p={p} className="shrink-0 text-right" />
    </div>
  </article>
}

export function Grid({ items, className }: { items: Product[]; className?: string }) {
  return <div className={cx('grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4', className)}>{items.map((p, i) => <ProductCard key={p.id} p={p} eager={i < 4} />)}</div>
}

/** A rail of cut-out garments that travels sideways with the scroll. */
export interface Hung { src: string; id: string; h?: number }
export function RailRow({ items, from, tone, title, to }: { items: Hung[]; from: 'left' | 'right'; tone: string; title: string; to: string }) {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const x = useTransform(scrollYProgress, [0, 1], from === 'left' ? ['-52%', '-4%'] : ['0%', '-48%'])
  const tx = useTransform(scrollYProgress, [0.05, 0.5], from === 'left' ? ['-30%', '0%'] : ['30%', '0%'])
  return <section ref={ref} className={cx('relative overflow-hidden py-12 md:py-16', tone)}>
    <div className="wrap"><motion.div style={{ x: tx }} className={cx('flex flex-wrap items-end justify-between gap-4', from === 'right' && 'flex-row-reverse')}>
      <h2 className={cx('d2', from === 'right' && 'text-right')}>{title}</h2>
      <Link to={to} className="btn btn-sm shadow-[inset_0_0_0_1.5px_currentColor]">Shop all</Link>
    </motion.div></div>
    <motion.ul style={{ x }} className="mt-8 flex w-max items-center gap-[clamp(1.5rem,4vw,4.5rem)] px-8 md:mt-12">
      {[...items, ...items, ...items].map((g, i) => <li key={i} aria-hidden={i >= items.length}><Link to={`/product/${g.id}`} tabIndex={i >= items.length ? -1 : 0} className="group/h block">
        <img src={`/cut/${g.src}.webp`} alt={g.id.replace(/-/g, ' ')} loading="lazy" className="w-auto !bg-transparent object-contain drop-shadow-[0_22px_22px_#060a2a40] transition-transform duration-500 group-hover/h:-translate-y-3 group-hover/h:-rotate-3" style={{ height: `calc(clamp(210px, 27vw, 420px) * ${g.h ?? 1})` }} />
      </Link></li>)}
    </motion.ul>
  </section>
}
