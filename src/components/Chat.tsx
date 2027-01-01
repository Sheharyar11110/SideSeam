import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowUp, CoatHanger, Plus, Trash, X } from '@phosphor-icons/react'
import { getProduct, pick, type Product } from '../data/products'
import { reply, SAMPLE_QUESTIONS, type Reply } from '../lib/assistant'
import { useStore } from '../store'
import { cx, EASE, Photo } from './ui'
import { Price } from './Product'

interface Msg { id: number; me?: boolean; text: string; reply?: Reply }
const hello: Msg = { id: 0, text: 'Hi, I’m Stitch. I can put an outfit together, find your size or chase an order. What do you need?' }
// One conversation shared by the bubble and the full page.
let history: Msg[] = [hello]
const listeners = new Set<() => void>()
const push = (m: Msg[]) => { history = m; listeners.forEach((l) => l()) }
let uid = 1

export const StitchMark = ({ size = 40, className }: { size?: number; className?: string }) => <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden>
  <circle cx="24" cy="24" r="21" fill="#ff7a1a" /><circle cx="24" cy="24" r="17" fill="none" stroke="#12183a" strokeWidth="1.800" strokeDasharray="4 3" style={{ animation: 'stitch 2.4s linear infinite' }} />
  <circle cx="18.500" cy="21" r="3" fill="#12183a" /><circle cx="29.500" cy="21" r="3" fill="#12183a" /><path d="M17 29Q24 34.500 31 29" fill="none" stroke="#12183a" strokeWidth="2.600" strokeLinecap="round" /></svg>

function Mini({ p }: { p: Product }) {
  const add = useStore((s) => s.add), toast = useStore((s) => s.toast)
  return <li className="flex items-center gap-3 rounded-2xl bg-surface p-2"><Link to={`/product/${p.id}`} className="shrink-0"><Photo id={p.images[0]} alt={p.name} ratio={1} sizes="64px" className="h-16 w-16 rounded-xl" /></Link>
    <div className="min-w-0 flex-1"><Link to={`/product/${p.id}`} className="block truncate font-semibold">{p.name}</Link><Price p={p} className="text-sm" /></div>
    <button className="icon-btn" aria-label={`Add ${p.name} to bag`} onClick={() => { const size = p.sizes[Math.floor((p.sizes.length - 1) / 2)]; add({ id: p.id, colour: p.colours[0].name, size }, 1, true); toast(`${p.name} added${size === 'One size' ? '' : `, size ${size}`}`, '/cart', 'Bag') }}><Plus size={18} weight="bold" /></button></li>
}

export function Conversation({ full }: { full?: boolean }) {
  const [, tick] = useState(0), [text, setText] = useState(''), [busy, setBusy] = useState(false)
  const box = useRef<HTMLDivElement>(null), nav = useNavigate(), loc = useLocation()
  const ask = useStore((s) => s.ask), set = useStore((s) => s.set)
  useEffect(() => { const l = () => tick((n) => n + 1); listeners.add(l); return () => { listeners.delete(l) } }, [])
  useEffect(() => { const b = box.current; if (b) b.scrollTo({ top: b.scrollHeight, behavior: 'smooth' }) }, [history.length, busy])
  const send = (t: string) => {
    const q = t.trim(); if (!q || busy) return
    push([...history, { id: uid++, me: true, text: q }]); setText(''); setBusy(true)
    const current = getProduct(loc.pathname.match(/^\/product\/(.+)/)?.[1])
    const r = reply(q, { orders: useStore.getState().orders, current })
    // A short beat so the answer reads as a reply rather than a page change.
    setTimeout(() => { push([...history, { id: uid++, text: r.text, reply: r }]); setBusy(false) }, 650)
  }
  useEffect(() => { if (ask) { set({ ask: null }); send(ask) } })
  const last = history[history.length - 1]
  const chips = history.length === 1 ? SAMPLE_QUESTIONS.slice(0, full ? 8 : 5) : !busy ? last.reply?.chips : undefined
  return <>
    <div ref={box} data-lenis-prevent className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-5" role="log" aria-live="polite" aria-label="Conversation with Stitch">
      {history.map((m) => <motion.div key={m.id} initial={{ x: m.me ? 50 : -50, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.4, ease: EASE }} className={cx('flex flex-col gap-2.5', m.me ? 'items-end' : 'items-start')}>
        <p className={cx('max-w-[86%] whitespace-pre-line rounded-[18px] px-4 py-2.5', m.me ? 'rounded-br-md bg-accent text-white' : 'rounded-bl-md bg-surface')}>{m.text}</p>
        {m.reply?.products?.length ? <ul className={cx('mt-2 grid w-full gap-2', full && 'sm:grid-cols-2')}>{m.reply.products.map((p) => <Mini key={p.id} p={p} />)}</ul> : null}
        {(m.reply?.look || m.reply?.links) && <div className="mt-2 flex flex-wrap gap-2">
          {m.reply.look && <button className="btn btn-sm btn-stitch" onClick={() => { useStore.getState().wearAll(pick(...m.reply!.look!).map((p) => p.id)); nav('/try-on') }}><CoatHanger size={18} weight="bold" />Try the whole look</button>}
          {m.reply.links?.map((l) => <Link key={l.to} to={l.to} className="btn btn-sm btn-line">{l.label}</Link>)}
        </div>}
      </motion.div>)}
      {busy && <div className="flex w-fit gap-1.5 rounded-[18px] rounded-bl-md bg-surface px-4 py-4" aria-label="Stitch is typing">{[0, 1, 2].map((i) => <i key={i} className="h-2 w-2 rounded-full bg-ink" style={{ animation: `blink 1.1s ${i * 0.14}s infinite` }} />)}</div>}
      {chips && <div className="flex flex-wrap gap-2 pt-1">{chips.map((c) => <button key={c} className="chip bg-surface text-left" onClick={() => send(c)}>{c}</button>)}</div>}
    </div>
    <form className="border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); send(text) }}>
      <div className="flex items-center gap-2"><input value={text} onChange={(e) => setText(e.target.value)} aria-label="Message Stitch" placeholder="Ask about outfits, sizes, orders" className="field min-w-0" /><button className="btn btn-accent !px-3.5" aria-label="Send" disabled={!text.trim() || busy}><ArrowUp size={20} weight="bold" /></button></div>
      <p className="mt-2 px-1 text-[.8rem] text-muted">Demo assistant. Runs in your browser from this shop’s catalogue.</p>
    </form>
  </>
}

export const ResetChat = () => <button className="icon-btn" aria-label="Clear conversation" title="Clear conversation" onClick={() => push([{ ...hello, id: uid++ }])}><Trash size={19} /></button>

export function ChatBubble() {
  const open = useStore((s) => s.chat), set = useStore((s) => s.set), { pathname } = useLocation()
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => { if (open && matchMedia('(hover:hover)').matches) panel.current?.querySelector('input')?.focus() }, [open])
  if (pathname === '/stylist') return null
  return <>
    <AnimatePresence>{open && <motion.div ref={panel} role="dialog" aria-label="Chat with Stitch" onKeyDown={(e) => e.key === 'Escape' && set({ chat: false })} initial={{ x: 60, y: 30, opacity: 0, scale: 0.94 }} animate={{ x: 0, y: 0, opacity: 1, scale: 1 }} exit={{ x: 60, y: 30, opacity: 0, scale: 0.94 }} transition={{ duration: 0.4, ease: EASE }} style={{ transformOrigin: '100% 100%' }} className="fixed inset-x-2 bottom-2 top-16 z-[70] flex flex-col overflow-hidden rounded-[26px] border border-line bg-bg shadow-[0_40px_90px_-20px_#060a2a80] sm:inset-auto sm:bottom-6 sm:right-6 sm:h-[min(680px,calc(100dvh-7rem))] sm:w-[410px]">
      <div className="flex items-center gap-3 bg-indigo px-4 py-3 text-white"><StitchMark /><div className="flex-1"><p className="d4">Stitch</p><p className="text-sm text-white/80">Your styling assistant</p></div><ResetChat /><button className="icon-btn" aria-label="Close chat" onClick={() => set({ chat: false })}><X size={20} /></button></div>
      <Conversation />
    </motion.div>}</AnimatePresence>
    {!open && <motion.button initial={{ x: 120 }} animate={{ x: 0 }} transition={{ delay: 0.8, type: 'spring', stiffness: 200, damping: 20 }} onClick={() => set({ chat: true })} className={cx('group fixed bottom-4 right-4 z-[60] flex items-center gap-2.5 rounded-[20px] bg-deep p-2 font-bold text-white shadow-xl ring-1 ring-white/15 sm:bottom-6 sm:right-6', pathname === '/try-on' ? 'lg:bottom-4 lg:right-[388px]' : 'sm:pr-5')} aria-label="Ask Stitch"><StitchMark size={44} className="transition-transform duration-500 group-hover:rotate-[20deg]" />{pathname !== '/try-on' && <span className="max-sm:hidden">Ask Stitch</span>}</motion.button>}
  </>
}
