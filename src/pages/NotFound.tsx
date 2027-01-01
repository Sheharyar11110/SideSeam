import { Link } from 'react-router'
import { motion } from 'motion/react'
import { SlideText, useTitle } from '../components/ui'
export default function NotFound() {
  useTitle('Page not found')
  return <section className="wrap grid min-h-[70vh] items-center gap-10 py-16 md:grid-cols-2"><div><SlideText as="h1" text="This one came unstitched" className="d1 !text-[clamp(2.6rem,6.5vw,6rem)]" /><p className="lede mt-6">The page you asked for doesn’t exist, or it sold out and took its link with it.</p><div className="mt-8 flex flex-wrap gap-3"><Link to="/" className="btn btn-accent">Go home</Link><Link to="/shop" className="btn btn-line">Browse the shop</Link></div></div><motion.img initial={{ rotate: -30, x: 300 }} animate={{ rotate: [12, -8, 5, 0], x: 0 }} transition={{ duration: 1.6 }} src="/cut/tee-blue.webp" alt="" className="mx-auto max-h-[460px] !bg-transparent drop-shadow-2xl" style={{ transformOrigin: '50% 0' }} /></section>
}
