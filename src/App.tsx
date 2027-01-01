import { lazy, Suspense, useEffect, type ComponentType } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router'
import { MotionConfig } from 'motion/react'
import Lenis from 'lenis'
import { CartDrawer, Footer, Header, SearchPanel, Toasts } from './components/Shell'
import { ChatBubble } from './components/Chat'
import { useStore } from './store'
import Home from './pages/Home'
import NotFound from './pages/NotFound'

/** Lazy-load one named page out of a page module. */
const from = <M,>(load: () => Promise<M>, key: keyof M) => lazy(async () => ({ default: (await load())[key] as ComponentType<any> }))
const shop = () => import('./pages/Shop'), bag = () => import('./pages/Bag'), acct = () => import('./pages/Account'), ed = () => import('./pages/Editorial'), help = () => import('./pages/Help'), tryon = () => import('./pages/TryOn')
const Shop = from(shop, 'Shop'), NewIn = from(shop, 'NewIn'), Sale = from(shop, 'Sale'), Search = from(shop, 'Search'), Collections = from(shop, 'Collections'), CollectionPage = from(shop, 'CollectionPage')
const Product = lazy(() => import('./pages/Product')), TryOn = from(tryon, 'TryOn'), Looks = from(tryon, 'Looks')
const Cart = from(bag, 'Cart'), Checkout = from(bag, 'Checkout'), Confirmed = from(bag, 'Confirmed'), Track = from(bag, 'Track'), Wishlist = from(bag, 'Wishlist'), Compare = from(bag, 'Compare')
const SignIn = from(acct, 'SignIn'), Register = from(acct, 'Register'), Forgot = from(acct, 'Forgot'), AccountLayout = from(acct, 'AccountLayout'), Overview = from(acct, 'Overview'), Orders = from(acct, 'Orders'), OrderDetail = from(acct, 'OrderDetail'), Addresses = from(acct, 'Addresses'), Settings = from(acct, 'Settings'), Rewards = from(acct, 'Rewards')
const Lookbook = from(ed, 'Lookbook'), Journal = from(ed, 'Journal'), ArticlePage = from(ed, 'ArticlePage'), About = from(ed, 'About'), Materials = from(ed, 'Materials'), Stores = from(ed, 'Stores'), Careers = from(ed, 'Careers')
const Help = from(help, 'Help'), Shipping = from(help, 'Shipping'), SizeGuide = from(help, 'SizeGuide'), Contact = from(help, 'Contact'), GiftCards = from(help, 'GiftCards'), Stylist = from(help, 'Stylist'), Legal = from(help, 'Legal')

let lenis: Lenis | null = null
function Scrolling() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const l = new Lenis({ autoRaf: true, lerp: 0.12, anchors: true }); lenis = l
    const lock = (e: Event) => ((e as CustomEvent).detail ? l.stop() : l.start())
    addEventListener('lock', lock)
    return () => { removeEventListener('lock', lock); l.destroy(); lenis = null }
  }, [])
  useEffect(() => {
    if (hash) return
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true }); else window.scrollTo(0, 0)
    useStore.getState().set({ drawer: false, search: false })
    if (innerWidth < 640) useStore.getState().set({ chat: false })
  }, [pathname, hash])
  return null
}

function Theme() {
  const theme = useStore((s) => s.theme)
  useEffect(() => { if (theme === 'dark') document.documentElement.dataset.theme = 'dark'; else delete document.documentElement.dataset.theme }, [theme])
  return null
}

export default function App() {
  return <MotionConfig reducedMotion="user"><BrowserRouter><Scrolling /><Theme />
    <div className="flex min-h-screen flex-col overflow-x-clip"><Header />
      <main id="main" tabIndex={-1} className="flex-1"><Suspense fallback={<div className="grid min-h-[80vh] place-items-center"><div className="seam-h w-40 animate-pulse text-stitch" role="status" aria-label="Loading" /></div>}><Routes>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} /><Route path="shop/:cat" element={<Shop />} /><Route path="new" element={<NewIn />} /><Route path="sale" element={<Sale />} /><Route path="search" element={<Search />} />
        <Route path="collections" element={<Collections />} /><Route path="collections/:id" element={<CollectionPage />} /><Route path="product/:id" element={<Product />} />
        <Route path="try-on" element={<TryOn />} /><Route path="looks" element={<Looks />} /><Route path="stylist" element={<Stylist />} />
        <Route path="cart" element={<Cart />} /><Route path="checkout" element={<Checkout />} /><Route path="order-confirmed/:id" element={<Confirmed />} /><Route path="track" element={<Track />} /><Route path="wishlist" element={<Wishlist />} /><Route path="compare" element={<Compare />} />
        <Route path="sign-in" element={<SignIn />} /><Route path="register" element={<Register />} /><Route path="forgot" element={<Forgot />} />
        <Route path="account" element={<AccountLayout />}><Route index element={<Overview />} /><Route path="orders" element={<Orders />} /><Route path="orders/:id" element={<OrderDetail />} /><Route path="addresses" element={<Addresses />} /><Route path="rewards" element={<Rewards />} /><Route path="settings" element={<Settings />} /></Route>
        <Route path="lookbook" element={<Lookbook />} /><Route path="journal" element={<Journal />} /><Route path="journal/:id" element={<ArticlePage />} /><Route path="about" element={<About />} /><Route path="materials" element={<Materials />} /><Route path="stores" element={<Stores />} /><Route path="careers" element={<Careers />} /><Route path="rewards" element={<Rewards bare />} />
        <Route path="help" element={<Help />} /><Route path="shipping-returns" element={<Shipping />} /><Route path="size-guide" element={<SizeGuide />} /><Route path="contact" element={<Contact />} /><Route path="gift-cards" element={<GiftCards />} /><Route path="privacy" element={<Legal kind="privacy" />} /><Route path="terms" element={<Legal kind="terms" />} />
        <Route path="*" element={<NotFound />} />
      </Routes></Suspense></main><Footer /></div>
    <CartDrawer /><SearchPanel /><ChatBubble /><Toasts />
  </BrowserRouter></MotionConfig>
}
