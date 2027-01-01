import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { defaultBody, type Body, type Slot } from './components/Figure'
import { getProduct } from './data/products'

export interface Line { id: string; colour: string; size: string; qty: number }
export interface Address { id: string; label: string; name: string; street: string; city: string; zip: string; country: string }
export interface Order { id: string; placed: string; lines: Line[]; total: number; stage: number; address: string; delivery: string }
export type Picks = Partial<Record<Slot, { id: string; colour: string }>>
export interface Look { id: string; name: string; picks: Picks; body: Body; tucked: boolean; scene: string }
export interface Toast { id: number; text: string; to?: string; cta?: string }

export const CODES: Record<string, { label: string; off: number }> = {
  STITCH15: { label: '15% off', off: 0.15 }, FIRSTFIT: { label: '10% off', off: 0.1 },
}
const ago = (d: number) => new Date(Date.now() - d * 864e5).toISOString()
const demoOrders: Order[] = [
  { id: 'SS-48213', placed: ago(3), stage: 2, total: 226, delivery: 'Standard', address: '18 Mill Lane, Portland 97205', lines: [{ id: 'terracotta-bomber', colour: 'Terracotta', size: 'M', qty: 1 }, { id: 'everyday-white-tee', colour: 'White', size: 'M', qty: 2 }, { id: 'sunbeam-tee', colour: 'Sunbeam', size: 'M', qty: 1 }] },
  { id: 'SS-47106', placed: ago(41), stage: 4, total: 184, delivery: 'Express', address: '18 Mill Lane, Portland 97205', lines: [{ id: 'mid-blue-slim-jean', colour: 'Mid blue', size: '32', qty: 1 }, { id: 'sand-court-trainer', colour: 'Sand', size: '42', qty: 1 }] },
]

export const priceOf = (lines: Line[]) => lines.reduce((s, l) => s + (getProduct(l.id)?.price ?? 0) * l.qty, 0)
export const FREE_SHIP = 120

interface State {
  cart: Line[]; wishlist: string[]; compare: string[]; recent: string[]; orders: Order[]; looks: Look[]
  picks: Picks; body: Body; tucked: boolean; scene: string; code: string | null; theme: 'light' | 'dark'
  user: { name: string; email: string } | null; addresses: Address[]; points: number
  drawer: boolean; chat: boolean; search: boolean; ask: string | null; toasts: Toast[]
  add: (l: Omit<Line, 'qty'>, qty?: number, quiet?: boolean) => void
  setQty: (i: number, qty: number) => void; removeLine: (i: number) => void
  toggleWish: (id: string) => void; toggleCompare: (id: string) => void; seen: (id: string) => void
  wear: (id: string, colour?: string) => void; takeOff: (s: Slot) => void; wearAll: (ids: string[]) => void
  set: (p: Partial<State>) => void; toast: (text: string, to?: string, cta?: string) => void; placeOrder: (o: Order) => void
}
let n = 0

export const useStore = create<State>()(persist((set, get) => ({
  cart: [], wishlist: ['cord-collar-denim-jacket', 'sea-breeze-wrap-dress'], compare: [], recent: [], orders: demoOrders, looks: [],
  picks: { top: { id: 'amber-boxy-tee', colour: 'Amber' }, bottom: { id: 'high-rise-straight-jean', colour: 'Light blue' }, shoes: { id: 'sand-court-trainer', colour: 'Sand' } },
  body: defaultBody, tucked: false, scene: 'studio', code: null, theme: 'light', user: null, points: 640,
  addresses: [{ id: 'a1', label: 'Home', name: 'Sam Rivera', street: '18 Mill Lane', city: 'Portland', zip: '97205', country: 'United States' }],
  drawer: false, chat: false, search: false, ask: null, toasts: [],
  add: (l, qty = 1, quiet) => {
    const cart = [...get().cart], i = cart.findIndex((c) => c.id === l.id && c.colour === l.colour && c.size === l.size)
    if (i >= 0) cart[i] = { ...cart[i], qty: Math.min(10, cart[i].qty + qty) }
    else cart.push({ ...l, qty })
    set({ cart, drawer: quiet ? get().drawer : true })
  },
  setQty: (i, qty) => set({ cart: get().cart.map((l, k) => (k === i ? { ...l, qty: Math.max(1, Math.min(10, qty)) } : l)) }),
  removeLine: (i) => set({ cart: get().cart.filter((_, k) => k !== i) }),
  toggleWish: (id) => {
    const has = get().wishlist.includes(id)
    set({ wishlist: has ? get().wishlist.filter((x) => x !== id) : [id, ...get().wishlist] })
    get().toast(has ? 'Removed from wishlist' : 'Saved to wishlist', '/wishlist', 'View')
  },
  toggleCompare: (id) => {
    const c = get().compare
    if (c.includes(id)) return set({ compare: c.filter((x) => x !== id) })
    if (c.length >= 4) return get().toast('You can compare four at a time', '/compare', 'Open')
    set({ compare: [...c, id] }); get().toast('Added to compare', '/compare', 'Compare')
  },
  seen: (id) => set({ recent: [id, ...get().recent.filter((x) => x !== id)].slice(0, 8) }),
  wear: (id, colour) => {
    const p = getProduct(id); if (!p) return
    const picks: Picks = { ...get().picks, [p.slot]: { id, colour: colour ?? p.colours[0].name } }
    if (p.slot === 'dress') { delete picks.top; delete picks.bottom }
    if (p.slot === 'top' || p.slot === 'bottom') delete picks.dress
    set({ picks })
  },
  takeOff: (s) => { const picks = { ...get().picks }; delete picks[s]; set({ picks }) },
  wearAll: (ids) => { set({ picks: {} }); ids.forEach((id) => get().wear(id)) },
  set: (p) => set(p),
  toast: (text, to, cta) => {
    const id = ++n
    set({ toasts: [...get().toasts.slice(-2), { id, text, to, cta }] })
    setTimeout(() => set({ toasts: get().toasts.filter((t) => t.id !== id) }), 3200)
  },
  placeOrder: (o) => set({ orders: [o, ...get().orders], cart: [], code: null, points: get().points + Math.round(o.total) }),
}), {
  name: 'sideseam', version: 2,
  migrate: (old) => { const s = old as State, sex = (b: Body): Body => ({ ...b, sex: b.sex ?? 'female' }); return { ...s, body: sex(s.body ?? defaultBody), looks: (s.looks ?? []).map((l) => ({ ...l, body: sex(l.body) })) } },
  partialize: ({ cart, wishlist, compare, recent, orders, looks, picks, body, tucked, scene, code, theme, user, addresses, points }) => ({ cart, wishlist, compare, recent, orders, looks, picks, body, tucked, scene, code, theme, user, addresses, points }),
}))
