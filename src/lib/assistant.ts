import { categories, catKeys, colourHex, getProduct, money, pairsWith, pick, products, type Category, type Product } from '../data/products'
import type { Order } from '../store'

/**
 * "Stitch", the shop assistant. This is a local, rule-based demo: it reads the
 * catalogue and store policies in the browser and calls no outside service.
 * Swap `reply` for a request to your own backend to put a real model behind it.
 */
export interface Reply { text: string; products?: Product[]; look?: string[]; links?: { label: string; to: string }[]; chips?: string[] }

export const SAMPLE_QUESTIONS = [
  'Build me a wedding guest outfit', 'Show me jackets under $150', 'What size am I at 175 cm and 70 kg?',
  'Where is my order?', 'What goes with black jeans?', 'How do returns work?', 'Gift ideas under $60', 'Do you have a discount code?',
]

const words: [RegExp, Category][] = [
  [/\b(t-?shirts?|tees?|tops?)\b/, 'tees'], [/\b(hoodies?|sweatshirts?|sweats?|crewnecks?)\b/, 'sweats'], [/\b(shirts?|flannels?|oxfords?|blouses?)\b/, 'shirts'],
  [/\b(knits?|knitwear|jumpers?|sweaters?|cardigans?|ponchos?)\b/, 'knitwear'], [/\b(jeans?|denims?|shorts)\b/, 'jeans'], [/\b(trousers?|pants?|chinos?|joggers?)\b/, 'trousers'],
  [/\b(skirts?)\b/, 'skirts'], [/\b(dress|dresses|gowns?)\b/, 'dresses'], [/\b(jackets?|coats?|bombers?|blazers?|outerwear|puffers?|leather)\b/, 'outerwear'],
  [/\b(shoes?|sneakers?|trainers?|boots?|heels?|loafers?)\b/, 'shoes'], [/\b(bags?|backpacks?|satchels?|handbags?)\b/, 'bags'],
  [/\b(accessor\w*|hats?|caps?|beanies?|sunglasses|watch(es)?|belts?|necklaces?|jewell?ery)\b/, 'accessories'],
]
const family: Record<string, string[]> = {
  black: ['Black', 'Washed black'], white: ['White'], blue: ['Sky', 'Pale blue', 'Ice blue', 'Mid blue', 'Light blue', 'Sea breeze', 'Indigo', 'Navy', 'Chambray', 'Slate', 'Teal'], navy: ['Navy', 'Indigo'],
  green: ['Bottle', 'Olive', 'Pine'], red: ['Cherry', 'Scarlet', 'Garnet'], pink: ['Blush', 'Dusty rose', 'Candy pink', 'Pink wool', 'Rosewood', 'Shell', 'Rose'], orange: ['Marigold', 'Amber', 'Terracotta', 'Coral', 'Saddle', 'Sunset'],
  yellow: ['Sunbeam', 'Canary', 'Mustard', 'Ochre'], brown: ['Espresso', 'Tan', 'Timber', 'Chestnut', 'Camel', 'Taupe', 'Walnut'], beige: ['Oat', 'Sand', 'Khaki', 'Champagne'], grey: ['Grey marl', 'Slate'], gray: ['Grey marl', 'Slate'], purple: ['Plum', 'Lilac', 'Violet'],
}
export const colourFamilies = family

const outfits: [RegExp, string, string[], string[]][] = [
  [/wedding|guest|formal|ceremony/, 'For a wedding, let one piece do the talking and keep the rest quiet.', ['sea-breeze-wrap-dress', 'garden-party-heel', 'chevron-chain-bag', 'pearl-drop-necklace'], ['lilac-oxford-shirt', 'khaki-tapered-chino', 'heritage-check-blazer', 'tan-cap-toe-derby', 'chestnut-belt']],
  [/interview|office|work|meeting/, 'Sharp but comfortable enough to think in.', ['relaxed-black-tee', 'blush-cuffed-trouser', 'camel-wrap-coat', 'teal-top-handle-bag', 'sand-court-trainer'], ['pale-blue-poplin-shirt', 'khaki-tapered-chino', 'heritage-check-blazer', 'double-monk-shoe', 'commuter-backpack']],
  [/date|dinner|evening|night|party/, 'Something with a bit of edge that still lets you eat.', ['plum-off-shoulder-dress', 'garden-party-heel', 'chevron-chain-bag', 'pearl-drop-necklace'], ['midnight-heavy-tee', 'mid-blue-slim-jean', 'classic-biker-jacket', 'espresso-lace-boot']],
  [/travel|flight|airport|trip|holiday|vacation/, 'Layers that fold small and survive a long day.', ['everyday-white-tee', 'high-rise-straight-jean', 'terracotta-bomber', 'sand-court-trainer', 'berry-leather-backpack'], ['bottle-pocket-tee', 'khaki-tapered-chino', 'quilted-navy-jacket', 'mesh-runner', 'olive-rucksack']],
  [/weekend|casual|everyday|coffee|brunch|festival|summer|beach/, 'Easy pieces that look like you did not try.', ['amber-boxy-tee', 'high-rise-straight-jean', 'cord-collar-denim-jacket', 'sand-court-trainer', 'round-wire-sunglasses'], ['sunbeam-tee', 'mid-blue-slim-jean', 'cord-collar-denim-jacket', 'sand-court-trainer', 'blank-trucker-cap']],
]

export function sizeFor(cm: number, kg: number, fit: 'close' | 'regular' | 'loose' = 'regular') {
  const names = ['XS', 'S', 'M', 'L', 'XL', 'XXL']
  let i = kg < 52 ? 0 : kg < 62 ? 1 : kg < 74 ? 2 : kg < 86 ? 3 : kg < 99 ? 4 : 5
  if (cm > 188 && i < 5) i++
  if (fit === 'loose' && i < 5) i++
  if (fit === 'close' && i > 0) i--
  return { top: names[i], waist: ['26', '28', '30', '32', '34', '36'][i] }
}

export function searchProducts(q: string): Product[] {
  const terms = q.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter((t) => t.length > 1)
  if (!terms.length) return []
  return products.map((p) => {
    const hay = `${p.name} ${categories[p.cat].name} ${p.cat} ${p.material} ${p.tags.join(' ')} ${p.for.join(' ')}`.toLowerCase()
    const cols = p.colours.map((c) => c.name.toLowerCase()).join(' ')
    let s = 0
    for (const t of terms) {
      const stem = t.length > 3 ? t.replace(/(es|s)$/, '') : t
      const fam = family[t]
      // The photographed colour counts for more than an alternative one.
      if (fam?.includes(p.colours[0].name)) s += 4.5
      else if (p.name.toLowerCase().includes(stem)) s += 4
      else if (hay.includes(stem)) s += 2
      else if (cols.includes(stem) || fam?.some((f) => p.colours.some((c) => c.name === f))) s += 1.5
      else return { p, s: 0 }
    }
    return { p, s }
  }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map((x) => x.p)
}

export function reply(raw: string, ctx: { orders: Order[]; current?: Product }): Reply {
  const q = raw.toLowerCase().trim()
  const has = (r: RegExp) => r.test(q)
  const men = has(/\b(men|mens|men's|man|him|husband|boyfriend|dad|brother|groom)\b/), women = has(/\b(women|womens|women's|woman|her|wife|girlfriend|mum|mom|sister|bride)\b/)
  const budget = q.match(/(?:under|below|less than|max|up to|within)\s*\$?\s*(\d+)/)?.[1]
  const cat = words.find(([r]) => r.test(q))?.[1]
  const colour = Object.keys(family).find((c) => new RegExp(`\\b${c}\\b`).test(q))

  if (has(/^(hi|hey|hello|yo|good (morning|afternoon|evening))\b/) && q.length < 24) return { text: 'Hi, I’m Stitch. Tell me what you’re dressing for, or ask about sizes, orders and returns.', chips: SAMPLE_QUESTIONS.slice(0, 4) }
  if (has(/\b(thanks|thank you|cheers)\b/)) return { text: 'Any time. I’ll be here if you need a second opinion.' }

  if (has(/order|track|parcel|package|delivery status/) && !has(/return/)) {
    const o = ctx.orders[0]
    if (!o) return { text: 'I can’t see an order on this device yet. If you have an order number, the tracking page will find it.', links: [{ label: 'Track an order', to: '/track' }] }
    const stage = ['confirmed', 'being packed', 'on its way', 'out for delivery', 'delivered'][o.stage]
    return { text: `Your latest order, ${o.id}, is ${stage}. It has ${o.lines.reduce((s, l) => s + l.qty, 0)} items and is going to ${o.address}.`, links: [{ label: 'See the full timeline', to: `/track?order=${o.id}` }, { label: 'All orders', to: '/account/orders' }] }
  }
  if (has(/return|refund|exchange|send (it )?back/)) return { text: 'You have 30 days from delivery. Keep the tags on, start the return from your order, and drop it at any parcel point for free. Refunds land within 5 working days of us receiving it.', links: [{ label: 'Returns in detail', to: '/shipping-returns' }, { label: 'Start from an order', to: '/account/orders' }] }
  if (has(/ship|deliver/)) return { text: 'Standard delivery takes 3–5 working days and is free over $120. Otherwise it’s $8. Express is $18 and arrives in 1–2 days.', links: [{ label: 'Delivery options', to: '/shipping-returns' }] }

  const nums = q.match(/(\d{3})\s*cm/), kg = q.match(/(\d{2,3})\s*(?:kg|kilos?)/), ft = q.match(/(\d)\s*(?:'|ft|foot|feet)\s*(\d{1,2})?/), lb = q.match(/(\d{2,3})\s*(?:lbs?|pounds)/)
  if (has(/\bsize|\bfit\b|measure/) || ((nums || ft) && (kg || lb))) {
    const cm = nums ? +nums[1] : ft ? +ft[1] * 30.48 + +(ft[2] ?? 0) * 2.54 : 0
    const k = kg ? +kg[1] : lb ? +lb[1] * 0.4536 : 0
    if (cm && k) { const s = sizeFor(cm, k); return { text: `At ${Math.round(cm)} cm and ${Math.round(k)} kg I’d start with ${s.top} in tops and a ${s.waist} waist. Go one up if you like tees and hoodies loose. It’s an estimate, so check the chart for anything fitted.`, links: [{ label: 'Open the size guide', to: '/size-guide' }] } }
    return { text: 'Give me your height and weight, like “175 cm and 70 kg”, and I’ll suggest a size.', chips: ['What size am I at 175 cm and 70 kg?', 'I’m 5 ft 6 and 130 lbs'], links: [{ label: 'Size guide', to: '/size-guide' }] }
  }
  if (has(/discount|code|coupon|promo|voucher/)) return { text: 'Use STITCH15 at checkout for 15% off. There’s also a sale section with a few good jackets left in it.', links: [{ label: 'See the sale', to: '/sale' }] }
  if (has(/wash|care|iron|shrink/)) return { text: 'Wash cold, inside out, and hang to dry. Denim wants as few washes as you can stand. Wool and leather should go to a specialist.', links: [{ label: 'Materials and care', to: '/materials' }] }
  if (has(/store|shop near|open(ing)? hours|visit/)) return { text: 'We have six stores, and all of them have fitting rooms with the same try-on mirror you see here.', links: [{ label: 'Find a store', to: '/stores' }] }
  if (has(/human|agent|person|speak|call|email|contact/)) return { text: 'Of course. The team answers messages Monday to Saturday, 9 to 6.', links: [{ label: 'Contact us', to: '/contact' }] }
  if (has(/are you (a )?(real|ai|bot|human)|who are you/)) return { text: 'I’m a demo assistant. I answer from this shop’s catalogue and policies, and I run entirely in your browser.' }
  if (has(/gift card/)) return { text: 'Gift cards run from $25 to $250, and you can pick the design and write a note.', links: [{ label: 'Choose a gift card', to: '/gift-cards' }] }

  const filter = (list: Product[]) => list
    .filter((p) => (!cat || p.cat === cat) && (!budget || p.price <= +budget) && (!men || p.for.includes('men')) && (!women || p.for.includes('women')))
    .filter((p) => !colour || p.colours.some((c) => family[colour].includes(c.name)))
    .sort((a, b) => Number(!!colour && family[colour].includes(b.colours[0].name)) - Number(!!colour && family[colour].includes(a.colours[0].name)) || Number(b.best) - Number(a.best))

  if (has(/gift|present/)) {
    const g = filter(products).filter((p) => p.tags.includes('gift')).slice(0, 4)
    return { text: g.length ? `Good gifts${budget ? ` under $${budget}` : ''} that don’t depend on knowing a size:` : 'Nothing at that price, but a gift card always fits.', products: g, links: [{ label: 'Gift cards', to: '/gift-cards' }] }
  }
  if (has(/go(es)? with|match|pair|wear with|style (this|my|it)/)) {
    const hit = (has(/\b(this|it)\b/) && ctx.current) || filter(products)[0] || ctx.current || getProduct('washed-black-bootcut-jean')!
    const mates = pairsWith(hit)
    return { text: `With the ${hit.name} I’d go for the ${mates.map((m) => m.name).join(', ').replace(/, ([^,]*)$/, ' and the $1')}. You can see it all together in the fitting room.`, products: mates, look: [hit.id, ...mates.map((m) => m.id)] }
  }
  const o = outfits.find(([r]) => r.test(q))
  if (o && (!cat || has(/outfit|look|wear|dress me/))) {
    const ids = men ? o[3] : o[2], list = pick(...ids)
    return { text: `${o[1]} The full look comes to ${money(list.reduce((s, p) => s + p.price, 0))}.`, products: list, look: ids, chips: men ? undefined : [`${raw.replace(/[?.!]$/, '')} for men`] }
  }
  if (cat || colour || budget) {
    const hits = filter(products)
    const what = `${colour ? colour + ' ' : ''}${cat ? categories[cat].name.toLowerCase() : 'pieces'}${budget ? ` under $${budget}` : ''}`
    const params = new URLSearchParams({ ...(colour && { colour }), ...(budget && { max: budget }) })
    if (hits.length) return { text: hits.length === 1 ? `One match for ${what}:` : `I found ${hits.length} ${what}. These are the ones I’d look at first:`, products: hits.slice(0, 4), links: [{ label: 'See them all', to: `/shop${cat ? '/' + cat : ''}?${params}` }] }
    return { text: `No ${what} right now. Want to try a different colour or budget?`, chips: cat ? [`Show me ${categories[cat].name.toLowerCase()}`] : undefined }
  }
  if (has(/new|latest|just in/)) return { text: 'Fresh off the cutting table:', products: products.filter((p) => p.isNew).slice(0, 4), links: [{ label: 'All new arrivals', to: '/new' }] }
  if (has(/best|popular|recommend|outfit|look/)) return { text: 'These are what people keep coming back for:', products: products.filter((p) => p.best).slice(0, 4), chips: ['Build me a wedding guest outfit', 'A weekend outfit for men'] }
  const loose = searchProducts(q)
  if (loose.length) return { text: 'Here’s what I found:', products: loose.slice(0, 4) }
  return { text: 'I’m not sure about that one. I’m best with outfits, products, sizes, orders and returns.', chips: SAMPLE_QUESTIONS.slice(0, 4), links: [{ label: 'Ask the team', to: '/contact' }] }
}
export const hexFor = (name: string) => colourHex[name]
export { catKeys }
