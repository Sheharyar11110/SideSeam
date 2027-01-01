import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import { AnimatePresence, motion, useInView, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { CaretDown, CaretRight, Minus, Plus, Star, X } from '@phosphor-icons/react'
import { photo } from '../data/products'

export const cx = (...c: (string | false | null | undefined | 0)[]) => c.filter(Boolean).join(' ')
export const EASE = [0.2, 0.8, 0.2, 1] as const

export function useTitle(title: string) {
  useEffect(() => { document.title = title === 'Sideseam' ? 'Sideseam: wear it first' : `${title} · Sideseam` }, [title])
}

/** Responsive photo from Unsplash or Pexels. */
export function Photo({ id, alt, ratio, className, sizes = '(min-width: 1024px) 33vw, 50vw', eager, style }: { id: string; alt: string; ratio?: number; className?: string; sizes?: string; eager?: boolean; style?: CSSProperties }) {
  const [ok, setOk] = useState(false)
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => { setOk(!!ref.current?.complete && !!ref.current.naturalWidth) }, [id])
  return <img ref={ref} src={photo(id, 900, ratio)} srcSet={[400, 700, 1100, 1600].map((w) => `${photo(id, w, ratio)} ${w}w`).join(', ')} sizes={sizes} alt={alt}
    loading={eager ? 'eager' : 'lazy'} decoding="async" onLoad={() => setOk(true)} style={{ aspectRatio: ratio, ...style }}
    className={cx('object-cover transition-[opacity,scale] duration-700', ok ? 'opacity-100' : 'opacity-0', className)} />
}

/**
 * Words arrive alternately from the left and the right, like the clothes do.
 * The heading itself is observed, not the words: a fully clipped word never counts as visible.
 */
export function SlideText({ text, as: Tag = 'h2', className, delay = 0 }: { text: string; as?: 'h1' | 'h2' | 'h3' | 'p'; className?: string; delay?: number }) {
  const reduce = useReducedMotion(), ref = useRef<HTMLHeadingElement>(null), seen = useInView(ref, { once: true, margin: '0px 0px -8% 0px' })
  return <Tag ref={ref} className={className} aria-label={text}>
    {text.split(' ').map((w, i) => (
      <span key={i} aria-hidden className="inline-block overflow-clip whitespace-pre pb-[.14em] -mb-[.14em] pr-[.06em] -mr-[.06em]">
        <motion.span className="inline-block" initial={reduce ? false : { x: i % 2 ? '105%' : '-105%' }} animate={{ x: seen || reduce ? 0 : i % 2 ? '105%' : '-105%' }} transition={{ duration: 0.85, delay: delay + i * 0.045, ease: EASE }}>{w}</motion.span>{' '}
      </span>
    ))}
  </Tag>
}

/** Slides a block in from one side as it enters the viewport. */
export function From({ side = 'left', children, className, delay = 0, by = 90 }: { side?: 'left' | 'right'; children: ReactNode; className?: string; delay?: number; by?: number }) {
  return <motion.div className={className} initial={{ x: side === 'left' ? -by : by, opacity: 0 }} whileInView={{ x: 0, opacity: 1 }} viewport={{ once: true, margin: '0px 0px -10% 0px' }} transition={{ duration: 0.9, delay, ease: EASE }}>{children}</motion.div>
}

/** A photo that drifts inside its frame while you scroll. */
export function Drift({ id, alt, className, ratio, sizes }: { id: string; alt: string; className?: string; ratio?: number; sizes?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['-7%', '7%'])
  return <div ref={ref} className={cx('overflow-hidden', className)} style={{ aspectRatio: ratio }}><motion.div style={{ y }} className="h-[116%] -mt-[8%]"><Photo id={id} alt={alt} className="h-full w-full" sizes={sizes} /></motion.div></div>
}

export function Crumbs({ items }: { items: [string, string?][] }) {
  return <nav aria-label="Breadcrumb" className="text-sm text-muted"><ol className="flex flex-wrap items-center gap-1.5">
    {[['Home', '/'] as [string, string?], ...items].map(([l, to], i, a) => <li key={l} className="flex items-center gap-1.5">{i > 0 && <CaretRight size={11} />}{to && i < a.length - 1 ? <Link to={to} className="hover:text-ink">{l}</Link> : <span aria-current="page" className="text-ink">{l}</span>}</li>)}
  </ol></nav>
}

export function Rating({ value, count, size = 15 }: { value: number; count?: number; size?: number }) {
  return <span className="inline-flex items-center gap-1.5 text-sm" aria-label={`Rated ${value} out of 5${count ? ` from ${count} reviews` : ''}`}>
    <Star size={size} weight="fill" className="text-stitch" /><span className="font-semibold">{value}</span>{count !== undefined && <span className="text-muted">({count})</span>}
  </span>
}

export function Qty({ value, onChange, label = 'Quantity' }: { value: number; onChange: (n: number) => void; label?: string }) {
  return <div className="inline-flex items-center rounded-xl shadow-[inset_0_0_0_1.5px_var(--line)]" role="group" aria-label={label}>
    <button className="icon-btn !w-10 !h-10" aria-label="One less" disabled={value <= 1} onClick={() => onChange(value - 1)}><Minus size={14} weight="bold" /></button>
    <span className="w-7 text-center font-semibold" aria-live="polite">{value}</span>
    <button className="icon-btn !w-10 !h-10" aria-label="One more" disabled={value >= 10} onClick={() => onChange(value + 1)}><Plus size={14} weight="bold" /></button>
  </div>
}

export function Accordion({ items, first = false }: { items: { q: string; a: ReactNode }[]; first?: boolean }) {
  const [open, setOpen] = useState<number | null>(first ? 0 : null)
  return <div className="divide-y divide-line border-y border-line">
    {items.map((it, i) => <div key={it.q}>
      <button className="flex w-full items-center justify-between gap-6 py-5 text-left" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>
        <span className="d4">{it.q}</span><CaretDown size={18} weight="bold" className={cx('shrink-0 transition-transform duration-300', open === i && 'rotate-180')} />
      </button>
      <AnimatePresence initial={false}>{open === i && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className="overflow-hidden"><div className="max-w-[68ch] pb-6 text-muted">{it.a}</div></motion.div>}</AnimatePresence>
    </div>)}
  </div>
}

/** Modal side panel with focus trap, Escape and scroll lock. */
export function Sheet({ open, onClose, side = 'right', label, children, className }: { open: boolean; onClose: () => void; side?: 'left' | 'right' | 'top'; label: string; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const close = useRef(onClose); close.current = onClose
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    document.documentElement.style.overflow = 'hidden'
    window.dispatchEvent(new CustomEvent('lock', { detail: true }))
    const nodes = () => [...(ref.current?.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input,select,textarea') ?? [])].filter((n) => n.offsetParent)
    const t = setTimeout(() => (ref.current?.querySelector<HTMLElement>('[data-autofocus]') ?? nodes()[0])?.focus(), 30)
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current()
      if (e.key !== 'Tab') return
      const n = nodes(); if (!n.length) return
      if (e.shiftKey && document.activeElement === n[0]) { e.preventDefault(); n[n.length - 1].focus() }
      else if (!e.shiftKey && document.activeElement === n[n.length - 1]) { e.preventDefault(); n[0].focus() }
    }
    document.addEventListener('keydown', key)
    return () => { clearTimeout(t); document.removeEventListener('keydown', key); document.documentElement.style.overflow = ''; window.dispatchEvent(new CustomEvent('lock', { detail: false })); prev?.focus?.() }
  }, [open])
  const off = side === 'top' ? { y: '-100%' } : { x: side === 'right' ? '100%' : '-100%' }
  return <AnimatePresence>{open && <div className="fixed inset-0 z-[80]" data-lenis-prevent>
    <motion.div className="absolute inset-0 bg-[#060920]/55" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
    <motion.div ref={ref} role="dialog" aria-modal="true" aria-label={label} initial={off} animate={{ x: 0, y: 0 }} exit={off} transition={{ duration: 0.48, ease: EASE }}
      className={cx('absolute flex flex-col bg-bg text-ink', side === 'top' ? 'inset-x-0 top-0 max-h-[92dvh]' : cx('inset-y-0 w-full max-w-[460px]', side === 'right' ? 'right-0' : 'left-0'), className)}>{children}</motion.div>
  </div>}</AnimatePresence>
}
export const CloseButton = ({ onClick, label = 'Close' }: { onClick: () => void; label?: string }) => <button className="icon-btn" onClick={onClick} aria-label={label}><X size={22} /></button>

export function Logo({ className }: { className?: string }) {
  return <span className={cx('inline-flex items-center font-extrabold tracking-[-.05em] [font-stretch:125%]', className)}>side
    <svg viewBox="0 0 6 30" className="mx-[.09em] h-[1.15em] w-[.2em] text-stitch" aria-hidden><path d="M3 1V30" stroke="currentColor" strokeWidth="3.4" strokeDasharray="5 3.400" /></svg>seam</span>
}

export function Empty({ title, body, to, cta, children }: { title: string; body: string; to?: string; cta?: string; children?: ReactNode }) {
  return <div className="mx-auto flex max-w-lg flex-col items-center gap-5 py-20 text-center">{children}<h2 className="d3">{title}</h2><p className="text-muted">{body}</p>{to && <Link to={to} className="btn btn-accent">{cta}</Link>}</div>
}

/** Standard page opening: breadcrumb, sliding title, intro. */
export function PageHead({ title, intro, crumbs, children }: { title: string; intro?: string; crumbs?: [string, string?][]; children?: ReactNode }) {
  return <header className="wrap pb-10 pt-8 md:pb-14"><Crumbs items={crumbs ?? [[title]]} /><div className="mt-8 flex flex-wrap items-end justify-between gap-6"><div><SlideText as="h1" text={title} className="d2" />{intro && <p className="lede mt-5">{intro}</p>}</div>{children}</div></header>
}
